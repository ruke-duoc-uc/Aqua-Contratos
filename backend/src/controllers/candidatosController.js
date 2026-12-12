/**
 * Controlador de Candidatos / Postulantes
 * Reglas de negocio y manejo de peticiones HTTP asíncronas sobre MongoDB.
 */
import { dataStore } from "../data/dataStore.js";
import { enviarCorreosPostulacion } from "../services/emailService.js";
import { cvStorageService } from "../services/cvStorageService.js";
import { puedeAccederCandidato } from "../middlewares/authMiddleware.js";

/**
 * Dispara las notificaciones por correo sin bloquear la respuesta HTTP.
 * Si Resend falla, la postulación ya quedó guardada y solo se registra el aviso.
 */
function notificarPostulacion({ nombre, email, rut, cargo }) {
    enviarCorreosPostulacion({ nombre, email, rut, cargo }).catch((error) => {
        console.error("[correo] Error inesperado al enviar notificaciones:", error);
    });
}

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
     * POST /api/candidatos
     */
    async crear(req, res) {
        try {
            const {
                nombre,
                nombres,
                apellidos,
                rut,
                email,
                telefono,
                direccion,
                comuna,
                fecha_nacimiento,
                cv_pdf,
                cvDataUrl,
                especialidad,
                planta,
                cargo,
                familiaCargo,
                antecedentes,
                infoMedica,
                experienciaLaboral,
                evaluador,
                fecha,
                estado,
                resultadoPsicologico,
            } = req.body;

            const nombreFinal = (nombre || `${nombres || ""} ${apellidos || ""}`).trim();

            if (!nombreFinal || !rut) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "Faltan campos obligatorios: nombre y rut son requeridos.",
                });
            }

            const candidatoExistente = await dataStore.buscarCandidatoPorRut(rut);
            if (candidatoExistente) {
                const candidatoActualizado = await dataStore.actualizarCandidato(candidatoExistente.id, {
                    nombre: nombreFinal,
                    nombres,
                    apellidos,
                    rut,
                    email,
                    telefono,
                    direccion,
                    comuna,
                    fecha_nacimiento,
                    cv_pdf,
                    cvDataUrl,
                    especialidad: especialidad || cargo || candidatoExistente.especialidad,
                    planta,
                    cargo,
                    familiaCargo,
                    antecedentes,
                    infoMedica,
                    experienciaLaboral,
                    evaluador,
                    estado,
                    resultadoPsicologico,
                    fecha: fecha || new Date().toISOString(),
                });

                notificarPostulacion({ nombre: nombreFinal, email, rut, cargo });

                return res.status(200).json({
                    ok: true,
                    mensaje: `Se actualizó el candidato con RUT ${rut}: sus datos y CV anteriores fueron reemplazados por los nuevos.`,
                    datos: candidatoActualizado,
                });
            }

            const nuevoCandidato = await dataStore.crearCandidato({
                nombre: nombreFinal,
                nombres,
                apellidos,
                rut,
                email,
                telefono,
                direccion,
                comuna,
                fecha_nacimiento,
                cv_pdf,
                cvDataUrl,
                especialidad: especialidad || cargo || "Postulante General",
                planta,
                cargo: cargo || especialidad || "Postulante General",
                familiaCargo,
                antecedentes,
                infoMedica,
                experienciaLaboral,
                evaluador,
                fecha,
                estado,
                resultadoPsicologico,
            });

            notificarPostulacion({ nombre: nombreFinal, email, rut, cargo });

            return res.status(201).json({
                ok: true,
                mensaje: "Candidato registrado exitosamente.",
                datos: nuevoCandidato,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al crear el candidato.",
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

            let candidatoExistente = await dataStore.obtenerCandidatoPorId(id);

            const rutBuscado = esCandidatoPropio ? null : (req.body?.rut || req.usuario?.rut);
            if (!candidatoExistente && rutBuscado) {
                candidatoExistente = await dataStore.buscarCandidatoPorRut(rutBuscado);
            }
            if (!candidatoExistente && req.usuario?.candidatoId) {
                candidatoExistente = await dataStore.obtenerCandidatoPorId(req.usuario.candidatoId);
            }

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
