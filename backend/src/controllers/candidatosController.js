/**
 * Controlador de Candidatos / Postulantes
 * Reglas de negocio y manejo de peticiones HTTP asíncronas sobre MongoDB.
 */
import { dataStore } from "../data/dataStore.js";
import { cvStorageService } from "../services/cvStorageService.js";
import { puedeAccederCandidato } from "../middlewares/authMiddleware.js";
import { validarRutChileno, validarEmail } from "../utils/validaciones.js";

export const candidatosController = {
    /**
     * GET /api/candidatos
     */
    async listar(req, res) {
        try {
            const { busqueda, planta, areaId, area_id } = req.query;
            const areaFiltro = req.usuario?.rol === "jefatura" && req.usuario?.area_id
                ? req.usuario.area_id
                : areaId || area_id;

            const candidatos = await dataStore.obtenerCandidatos({ busqueda, planta, areaId: areaFiltro });
            return res.status(200).json({
                ok: true,
                total: candidatos.length,
                datos: candidatos,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al obtener el listado de candidatos.",
                error: error.message,
            });
        }
    },

    /**
     * GET /api/candidatos/:id
     */
    async obtenerPorId(req, res) {
        try {
            const { id } = req.params;
            if (!puedeAccederCandidato(req.usuario, id)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: No tienes permisos para consultar la ficha privada de este candidato.",
                });
            }

            const candidato = await dataStore.obtenerCandidatoPorId(id);

            if (!candidato) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `No se encontró ningún candidato con el ID ${id}.`,
                });
            }

            const postulaciones = await dataStore.obtenerPostulaciones({ candidatoId: Number(id) });

            return res.status(200).json({
                ok: true,
                datos: {
                    ...candidato,
                    postulaciones,
                },
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al consultar el candidato.",
                error: error.message,
            });
        }
    },

    /**
     * PUT /api/candidatos/:id
     */
    async actualizar(req, res) {
        try {
            const { id } = req.params;
            const esCandidatoPropio = req.usuario?.rol === "candidato";

            if (esCandidatoPropio && Number(req.usuario.candidatoId) !== Number(id)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: Solo puedes modificar tu propio perfil de postulante.",
                });
            }

            const candidatoExistente = await dataStore.obtenerCandidatoPorId(id);

            if (!candidatoExistente) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `No se encontró ningún candidato con el ID ${id}.`,
                });
            }

            const idReal = candidatoExistente.id;
            if (!puedeAccederCandidato(req.usuario, idReal)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: No tienes permisos para modificar este candidato.",
                });
            }

            if (req.body.rut && !validarRutChileno(req.body.rut)) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "El RUT ingresado no es válido (verifique el dígito verificador).",
                });
            }
            if (req.body.email && !validarEmail(req.body.email)) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "El correo electrónico ingresado no tiene un formato válido.",
                });
            }
            if (req.body.cvDataUrl) {
                const valPdf = cvStorageService.validarArchivoPdf({
                    cvDataUrl: req.body.cvDataUrl,
                    nombreArchivo: req.body.cv_pdf,
                });
                if (!valPdf.valido) {
                    return res.status(400).json({ ok: false, mensaje: valPdf.mensaje });
                }
            }
            if (Array.isArray(req.body.documentos)) {
                for (const doc of req.body.documentos) {
                    if (doc?.dataUrl) {
                        const valDoc = cvStorageService.validarArchivoPdf({
                            cvDataUrl: doc.dataUrl,
                            nombreArchivo: doc.archivo || doc.nombre,
                        });
                        if (!valDoc.valido) {
                            return res.status(400).json({ ok: false, mensaje: valDoc.mensaje });
                        }
                    }
                }
            }

            if (req.body.rut && req.body.rut !== candidatoExistente.rut) {
                const rutColision = await dataStore.buscarCandidatoPorRut(req.body.rut);
                if (rutColision && Number(rutColision.id) !== Number(idReal)) {
                    return res.status(409).json({
                        ok: false,
                        mensaje: `El RUT ${req.body.rut} ya se encuentra asignado a otro candidato.`,
                    });
                }
            }

            const payloadActualizar = { ...req.body };
            if (esCandidatoPropio) {
                // Evita que un candidato altere campos internos de evaluación psicolaboral
                delete payloadActualizar.estado;
                delete payloadActualizar.resultadoPsicologico;
                delete payloadActualizar.evaluador;
                delete payloadActualizar.fechaEvaluacion;
                delete payloadActualizar.conclusiones;
                delete payloadActualizar.fortalezas;
                delete payloadActualizar.debilidades;
                delete payloadActualizar.historial;
            }

            const candidatoActualizado = await dataStore.actualizarCandidato(idReal, payloadActualizar);

            if (req.body.cvDataUrl) {
                try {
                    cvStorageService.guardarCvEnCarpetaPrivada({
                        candidatoId: idReal,
                        nombre: candidatoActualizado?.nombre || candidatoExistente.nombre,
                        rut: candidatoActualizado?.rut || candidatoExistente.rut,
                        cargo: candidatoActualizado?.cargo || candidatoExistente.cargo,
                        cvDataUrl: req.body.cvDataUrl,
                        nombreArchivo: req.body.cv_pdf || candidatoActualizado?.cv_pdf || `CV_${idReal}.pdf`,
                    });
                } catch (errCv) {
                    console.warn("[candidatosController] Error al actualizar CV en carpeta privada:", errCv.message);
                }
            }

            if (Array.isArray(req.body.documentos)) {
                for (const doc of req.body.documentos) {
                    if (doc?.dataUrl) {
                        try {
                            cvStorageService.guardarDocumentoEnCarpetaPrivada({
                                candidatoId: idReal,
                                nombre: candidatoActualizado?.nombre || candidatoExistente.nombre,
                                archivo: doc.archivo || doc.nombre,
                                dataUrl: doc.dataUrl,
                            });
                        } catch (errDoc) {
                            console.warn("[candidatosController] Error al guardar documento PDF adicional:", errDoc.message);
                        }
                    }
                }
            }

            return res.status(200).json({
                ok: true,
                mensaje: "Perfil del candidato actualizado exitosamente.",
                datos: candidatoActualizado,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al actualizar el candidato.",
                error: error.message,
            });
        }
    },

    /**
     * DELETE /api/candidatos/:id
     */
    async eliminar(req, res) {
        try {
            const { id } = req.params;
            const eliminado = await dataStore.eliminarCandidato(id);

            if (!eliminado) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `No se encontró ningún candidato con el ID ${id} para eliminar.`,
                });
            }

            return res.status(200).json({
                ok: true,
                mensaje: `Candidato con ID ${id} eliminado correctamente.`,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al eliminar el candidato.",
                error: error.message,
            });
        }
    },

    /**
     * GET /api/candidatos/:id/cv
     * Descarga el CV almacenado en la carpeta privada del postulante
     */
    async descargarCv(req, res) {
        try {
            const { id } = req.params;
            if (!puedeAccederCandidato(req.usuario, id)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: No tienes permisos para descargar el CV privado de este candidato.",
                });
            }

            const candidato = await dataStore.obtenerCandidatoPorId(id);
            if (!candidato) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `No se encontró el candidato con ID ${id}.`,
                });
            }

            const infoCv = cvStorageService.obtenerRutaCv(id, candidato);
            if (!infoCv.existe || !infoCv.rutaArchivo) {
                return res.status(404).json({
                    ok: false,
                    mensaje: "El candidato no cuenta con un archivo de CV registrado.",
                });
            }

            return res.download(infoCv.rutaArchivo, infoCv.nombreArchivo);
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al descargar el archivo de CV.",
                error: error.message,
            });
        }
    },

    /**
     * GET /api/candidatos/:id/documentos/:archivo
     * Descarga un documento PDF adicional desde la carpeta privada del postulante
     */
    async descargarDocumento(req, res) {
        try {
            const { id, archivo } = req.params;
            if (!puedeAccederCandidato(req.usuario, id)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: No tienes permisos para descargar documentos privados de este candidato.",
                });
            }

            const infoDoc = cvStorageService.obtenerRutaDocumento(id, decodeURIComponent(archivo || ""));
            if (!infoDoc.existe || !infoDoc.rutaArchivo) {
                return res.status(404).json({
                    ok: false,
                    mensaje: "El documento PDF solicitado no existe en el servidor.",
                });
            }
            return res.download(infoDoc.rutaArchivo, infoDoc.nombreArchivo);
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al descargar el documento PDF.",
                error: error.message,
            });
        }
    },
};
