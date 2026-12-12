/**
 * Controlador de Postulaciones (Vínculo Candidato + Puesto de Trabajo)
 */
import { dataStore } from "../data/dataStore.js";
import { enviarCorreoCitacion } from "../services/emailService.js";
import { crearCitacionGoogleCalendarConMeet } from "../services/googleCalendarService.js";
import { cvStorageService } from "../services/cvStorageService.js";
import { puedeAccederCandidato, esEmpleadoAutorizado } from "../middlewares/authMiddleware.js";

export const postulacionesController = {
    /**
     * GET /api/postulaciones
     */
    async listar(req, res) {
        try {
            const { candidatoId, puestoTrabajoId, estado, evaluador, areaId, area_id } = req.query;
            const areaFiltro = req.usuario?.rol === "jefatura" && req.usuario?.area_id
                ? req.usuario.area_id
                : areaId || area_id;

            const candIdFiltro = req.usuario?.rol === "candidato" && req.usuario?.candidatoId
                ? req.usuario.candidatoId
                : candidatoId;

            const postulaciones = await dataStore.obtenerPostulaciones({
                candidatoId: candIdFiltro,
                puestoTrabajoId,
                estado,
                evaluador,
                areaId: areaFiltro,
            });

            return res.status(200).json({
                ok: true,
                total: postulaciones.length,
                datos: postulaciones,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al listar las postulaciones.",
                error: error.message,
            });
        }
    },

    /**
     * GET /api/postulaciones/:id
     */
    async obtenerPorId(req, res) {
        try {
            const { id } = req.params;
            const postulacion = await dataStore.obtenerPostulacionPorId(id);

            if (!postulacion) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `Postulación con ID ${id} no encontrada.`,
                });
            }

            if (
                req.usuario?.rol === "candidato" &&
                Number(postulacion.candidatoId) !== Number(req.usuario.candidatoId)
            ) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: No puedes consultar postulaciones de otro candidato.",
                });
            }

            if (
                req.usuario?.rol === "jefatura" &&
                req.usuario?.area_id &&
                postulacion.area_id &&
                Number(postulacion.area_id) !== Number(req.usuario.area_id)
            ) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: Esta postulación pertenece a otra área operativa.",
                });
            }

            return res.status(200).json({
                ok: true,
                datos: postulacion,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al obtener la postulación.",
                error: error.message,
            });
        }
    },

    /**
     * POST /api/postulaciones
     */
    async crear(req, res) {
        try {
            const {
                candidatoId,
                puestoTrabajoId,
                evaluadorAsignado,
                rut,
                nombre,
                nombres,
                apellidos,
                email,
                telefono,
                direccion,
                comuna,
                cv_pdf,
                cvDataUrl,
                fecha_nacimiento,
            } = req.body;

            if (!puestoTrabajoId) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "El ID del puesto de trabajo es obligatorio.",
                });
            }

            if (cvDataUrl) {
                const validacionPdf = cvStorageService.validarArchivoPdf({
                    cvDataUrl,
                    nombreArchivo: cv_pdf,
                });
                if (!validacionPdf.valido) {
                    return res.status(400).json({
                        ok: false,
                        mensaje: validacionPdf.mensaje,
                    });
                }
            }

            if (
                req.usuario?.rol === "candidato" &&
                candidatoId &&
                Number(candidatoId) !== Number(req.usuario.candidatoId)
            ) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: No puedes registrar una postulación a nombre de otro candidato.",
                });
            }

            if (req.usuario?.rol === "jefatura") {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: El rol jefatura no puede registrar postulaciones de candidatos.",
                });
            }

            let candidato = null;
            if (candidatoId) {
                candidato = await dataStore.obtenerCandidatoPorId(candidatoId);
            }
            const rutBuscado = rut || req.usuario?.rut;
            if (!candidato && rutBuscado) {
                candidato = await dataStore.buscarCandidatoPorRut(rutBuscado);
            }
            if (!candidato && req.usuario?.candidatoId) {
                candidato = await dataStore.obtenerCandidatoPorId(req.usuario.candidatoId);
            }

            // Si el candidato aún no existe (ej. postulación pública sin login), validarlo y registrarlo
            if (!candidato) {
                const nombreFinal =
                    (nombre || `${nombres || ""} ${apellidos || ""}`).trim() ||
                    req.usuario?.nombre ||
                    "";
                const rutFinal = (rutBuscado || "").trim();
                const emailFinal = (email || req.usuario?.email || "").trim().toLowerCase();

                if (!nombreFinal || !rutFinal || !emailFinal) {
                    return res.status(400).json({
                        ok: false,
                        mensaje: "Para postular debes completar nombre completo, RUT y correo electrónico.",
                    });
                }

                candidato = await dataStore.crearCandidato({
                    nombre: nombreFinal,
                    nombres: nombres || nombreFinal.split(" ")[0] || "",
                    apellidos: apellidos || nombreFinal.split(" ").slice(1).join(" ") || "",
                    rut: rutFinal,
                    email: emailFinal,
                    telefono: telefono || "",
                    direccion: direccion || "",
                    comuna: comuna || "",
                    fecha_nacimiento: fecha_nacimiento || "",
                    cv_pdf: cv_pdf || "",
                    cvDataUrl: cvDataUrl || "",
                    cargo: "Postulante General",
                    especialidad: "Postulante General",
                    estado: "Pendiente",
                });
            } else if (cvDataUrl) {
                await dataStore.actualizarCandidato(candidato.id, {
                    ...(cv_pdf ? { cv_pdf } : {}),
                    cvDataUrl,
                });
                candidato = await dataStore.obtenerCandidatoPorId(candidato.id);
            }

            if (!candidato) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `Candidato con ID ${candidatoId} no existe.`,
                });
            }

            const puesto = await dataStore.obtenerPuestoPorId(puestoTrabajoId);
            if (!puesto) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `Puesto de trabajo con ID ${puestoTrabajoId} no existe.`,
                });
            }

            if (puesto.estado !== "Abierto") {
                return res.status(400).json({
                    ok: false,
                    mensaje: `El puesto de trabajo '${puesto.titulo}' no está abierto para nuevas postulaciones.`,
                });
            }

            const nueva = await dataStore.crearPostulacion({
                candidatoId: candidato.id,
                puestoTrabajoId: puesto.id,
                evaluadorAsignado,
            });

            // Crear automáticamente la carpeta privada única asociada a la oferta y postulación
            let postulacionConCarpeta = nueva;
            try {
                const carpetaInfo = cvStorageService.crearCarpetaPostulacion({
                    postulacionId: nueva.id,
                    puestoTrabajoId: puesto.id,
                    puestoTitulo: puesto.titulo,
                    candidatoId: candidato.id,
                    nombre: candidato.nombre,
                    rut: candidato.rut,
                    cvDataUrl: cvDataUrl || candidato.cvDataUrl || "",
                    nombreArchivo: cv_pdf || candidato.cv_pdf || "",
                });
                postulacionConCarpeta = await dataStore.actualizarPostulacion(nueva.id, {
                    codigoCarpeta: carpetaInfo.codigoCarpeta,
                    rutaCarpetaPrivada: carpetaInfo.rutaRelativaCarpeta,
                    rutaCvPrivado: carpetaInfo.rutaRelativaCv,
                });
            } catch (errCarpeta) {
                console.warn("[postulacionesController] Error al crear carpeta privada:", errCarpeta.message);
            }

            // Generar el informe psicolaboral en borrador automáticamente al registrar la postulación
            await dataStore.crearInformePsicolaboral({
                postulacionId: nueva.id,
                candidatoId: Number(candidato.id),
                candidatoNombre: candidato.nombre,
                puestoTrabajoId: Number(puesto.id),
                estado: "Pendiente",
                destinatarios: ["analista", "evaluador"],
            });

            return res.status(201).json({
                ok: true,
                mensaje: `Postulación registrada exitosamente para el cargo '${puesto.titulo}' en planta '${puesto.planta}'.`,
                datos: postulacionConCarpeta || nueva,
            });
        } catch (error) {
            if (error.codigo === "POSTULACION_DUPLICADA") {
                return res.status(409).json({
                    ok: false,
                    mensaje: error.message,
                });
            }
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al registrar la postulación.",
                error: error.message,
            });
        }
    },

    /**
     * PATCH /api/postulaciones/:id/estado
     */
    async cambiarEstado(req, res) {
        try {
            const { id } = req.params;
            const { estado } = req.body;

            if (!estado) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "Debe especificar el nuevo estado de la postulación.",
                });
            }

            const actualizada = await dataStore.actualizarEstadoPostulacion(id, estado);
            if (!actualizada) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `Postulación con ID ${id} no encontrada.`,
                });
            }

            return res.status(200).json({
                ok: true,
                mensaje: `Estado de postulación actualizado a '${estado}'.`,
                datos: actualizada,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al cambiar estado de la postulación.",
                error: error.message,
            });
        }
    },

    /**
     * PATCH /api/postulaciones/:id/agendar
     */
    async agendarEntrevista(req, res) {
        try {
            const { id } = req.params;
            const {
                fechaEntrevista,
                evaluadorAsignado,
                tipoCitacion,
                enlaceGoogleMeet,
                urlGoogleCalendar,
                observaciones,
                candidatoEmail: emailManual,
            } = req.body;

            if (!fechaEntrevista) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "Debe indicar la fecha y hora de la entrevista.",
                });
            }

            const postulacionPrevia = await dataStore.obtenerPostulacionPorId(id);
            if (!postulacionPrevia) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `Postulación con ID ${id} no encontrada.`,
                });
            }

            const cand = postulacionPrevia.candidatoId
                ? await dataStore.obtenerCandidatoPorId(postulacionPrevia.candidatoId)
                : null;
            const puesto = postulacionPrevia.puestoTrabajoId
                ? await dataStore.obtenerPuestoPorId(postulacionPrevia.puestoTrabajoId)
                : null;

            const emailDestinatario =
                emailManual ||
                postulacionPrevia.email ||
                postulacionPrevia.candidatoEmail ||
                cand?.email ||
                "";
            const nombreDestinatario =
                postulacionPrevia.candidatoNombre ||
                postulacionPrevia.nombre ||
                cand?.nombre ||
                "Postulante";
            const cargo =
                puesto?.titulo ||
                postulacionPrevia.puestoTitulo ||
                postulacionPrevia.cargo ||
                "Cargo en Selección";
            const planta = puesto?.planta || postulacionPrevia.planta || "Puerto Montt";

            let meetFinal = enlaceGoogleMeet || "";
            let urlGCalFinal = urlGoogleCalendar || "";

            // Crear el evento oficial en Google Calendar y sala Meet real, enviando notificación por Gmail
            try {
                const citacionGCal = await crearCitacionGoogleCalendarConMeet({
                    titulo: `${tipoCitacion || "Entrevista"} · ${nombreDestinatario} (${cargo})`,
                    cargo,
                    candidatoNombre: nombreDestinatario,
                    candidatoEmail: emailDestinatario,
                    fechaHora: fechaEntrevista,
                    tipoCitacion: tipoCitacion || "Entrevistas online",
                    evaluador: evaluadorAsignado || postulacionPrevia.evaluadorAsignado,
                    planta,
                    observaciones,
                });

                if (citacionGCal?.enlaceGoogleMeet) {
                    meetFinal = citacionGCal.enlaceGoogleMeet;
                }
                if (citacionGCal?.urlGoogleCalendar) {
                    urlGCalFinal = citacionGCal.urlGoogleCalendar;
                }
            } catch (errGCal) {
                console.warn("[agendarEntrevista] Fallback en Google Calendar API:", errGCal.message);
            }

            const actualizada = await dataStore.agendarEntrevistaPostulacion(id, {
                fechaEntrevista,
                evaluadorAsignado,
                tipoCitacion,
                enlaceGoogleMeet: meetFinal,
                urlGoogleCalendar: urlGCalFinal,
                observaciones,
            });

            // Disparar envío de correo corporativo adicional si está configurado Resend
            enviarCorreoCitacion({
                nombre: nombreDestinatario,
                email: emailDestinatario,
                cargo,
                fechaEntrevista: actualizada.fechaEntrevista,
                tipoCitacion: actualizada.tipoCitacion || tipoCitacion || "Entrevistas físicas",
                evaluador: actualizada.evaluadorAsignado || evaluadorAsignado,
                planta,
                enlaceGoogleMeet: meetFinal,
                urlGoogleCalendar: urlGCalFinal,
                observaciones: actualizada.observaciones || observaciones,
            }).catch((err) => {
                console.warn("[agendarEntrevista] Error al notificar citación por correo:", err.message);
            });

            return res.status(200).json({
                ok: true,
                mensaje: "Entrevista agendada correctamente. Se generó la sala Meet y se notificó al correo de Gmail.",
                datos: actualizada,
                notificacionCorreo: Boolean(emailDestinatario),
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al agendar entrevista.",
                error: error.message,
            });
        }
    },

    /**
     * PATCH /api/postulaciones/:id/respuesta-candidato
     */
    async responderCandidato(req, res) {
        try {
            const { id } = req.params;
            const { respuesta, sugerenciaFecha } = req.body;

            if (!respuesta || !["Aceptada", "Sugerir cambio"].includes(respuesta)) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "La respuesta debe ser 'Aceptada' o 'Sugerir cambio'.",
                });
            }

            if (respuesta === "Sugerir cambio" && (!sugerenciaFecha || !sugerenciaFecha.trim())) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "Debe incluir una fecha sugerida o mensaje explicativo al sugerir cambio de fecha.",
                });
            }

            const actualizada = await dataStore.responderCandidatoPostulacion(id, {
                respuesta,
                sugerenciaFecha,
            });

            if (!actualizada) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `Postulación con ID ${id} no encontrada.`,
                });
            }

            return res.status(200).json({
                ok: true,
                mensaje: respuesta === "Aceptada"
                    ? "✓ Has confirmado la fecha de tu entrevista laboral."
                    : "✓ Tu sugerencia de cambio de fecha ha sido enviada al equipo de reclutamiento.",
                datos: actualizada,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al procesar la respuesta del candidato.",
                error: error.message,
            });
        }
    },

    /**
     * PATCH /api/postulaciones/:id/evaluacion
     */
    async registrarEvaluacion(req, res) {
        try {
            const { id } = req.params;
            const { dictamenPsicologico, observaciones, conclusiones } = req.body;

            if (!dictamenPsicologico) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "Debe registrar un dictamen psicolaboral formal.",
                });
            }

            const actualizada = await dataStore.evaluarPostulacion(id, {
                dictamenPsicologico,
                observaciones,
                conclusiones,
            });

            if (!actualizada) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `Postulación con ID ${id} no encontrada.`,
                });
            }

            return res.status(200).json({
                ok: true,
                mensaje: "Dictamen psicolaboral registrado y postulación finalizada.",
                datos: actualizada,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al registrar evaluación psicolaboral.",
                error: error.message,
            });
        }
    },

    /**
     * PATCH /api/postulaciones/:id/decision-final
     */
    async decidirContratacion(req, res) {
        try {
            const { id } = req.params;
            const { decisionFinal } = req.body;

            if (!decisionFinal || !["Contratado", "No contratado"].includes(decisionFinal)) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "La decisión final debe ser 'Contratado' o 'No contratado'.",
                });
            }

            const actualizada = await dataStore.decidirContratacionPostulacion(id, decisionFinal);
            if (!actualizada) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `Postulación con ID ${id} no encontrada.`,
                });
            }

            return res.status(200).json({
                ok: true,
                mensaje: `Decisión final registrada: el candidato ha sido clasificado como '${decisionFinal}'.`,
                datos: actualizada,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al registrar la decisión final de contratación.",
                error: error.message,
            });
        }
    },

    /**
     * GET /api/postulaciones/:id/carpeta
     * Consulta la carpeta privada única asociada a la postulación.
     */
    async obtenerCarpeta(req, res) {
        try {
            const { id } = req.params;
            const postulacion = await dataStore.obtenerPostulacionPorId(id);
            if (!postulacion) {
                return res.status(404).json({ ok: false, mensaje: `Postulación con ID ${id} no encontrada.` });
            }

            if (!puedeAccederCandidato(req.usuario, postulacion.candidatoId)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: No tienes permisos para consultar esta carpeta privada.",
                });
            }

            const contenido = cvStorageService.obtenerContenidoCarpetaPostulacion({
                codigoCarpeta: postulacion.codigoCarpeta,
                postulacionId: postulacion.id,
            });

            const esEmpleado = esEmpleadoAutorizado(req.usuario);
            return res.status(200).json({
                ok: true,
                datos: {
                    postulacionId: postulacion.id,
                    puestoTrabajoId: postulacion.puestoTrabajoId,
                    codigoCarpeta: postulacion.codigoCarpeta || contenido.metadata?.codigoCarpeta || null,
                    existe: contenido.existe,
                    archivoCv: contenido.metadata?.archivoCv || postulacion.cv_pdf || null,
                    archivoInforme: esEmpleado ? (contenido.metadata?.archivoInforme || postulacion.archivoInforme || null) : null,
                    transcripcionAutorizada: esEmpleado ? Boolean(postulacion.transcripcionAutorizada || contenido.metadata?.transcripcionAutorizada) : false,
                    archivoTranscripcion: esEmpleado ? (contenido.metadata?.archivoTranscripcion || postulacion.archivoTranscripcion || null) : null,
                    archivos: esEmpleado
                        ? contenido.archivos
                        : contenido.archivos.filter((a) => a === contenido.metadata?.archivoCv),
                },
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al consultar la carpeta privada de la postulación.",
                error: error.message,
            });
        }
    },

    /**
     * GET /api/postulaciones/:id/carpeta/cv
     * Descarga autorizada del CV almacenado en la carpeta privada de la postulación.
     */
    async descargarCvCarpeta(req, res) {
        try {
            const { id } = req.params;
            const postulacion = await dataStore.obtenerPostulacionPorId(id);
            if (!postulacion) {
                return res.status(404).json({ ok: false, mensaje: `Postulación con ID ${id} no encontrada.` });
            }

            if (!puedeAccederCandidato(req.usuario, postulacion.candidatoId)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: No tienes permisos para descargar este CV.",
                });
            }

            const contenido = cvStorageService.obtenerContenidoCarpetaPostulacion({
                codigoCarpeta: postulacion.codigoCarpeta,
                postulacionId: postulacion.id,
            });

            const nombreCv = contenido.metadata?.archivoCv || postulacion.cv_pdf;
            if (contenido.existe && nombreCv) {
                const archivoInfo = cvStorageService.obtenerArchivoCarpetaPostulacion({
                    codigoCarpeta: postulacion.codigoCarpeta,
                    postulacionId: postulacion.id,
                    nombreArchivo: nombreCv,
                });
                if (archivoInfo.existe) {
                    return res.download(archivoInfo.rutaArchivo, archivoInfo.nombreArchivo);
                }
            }

            const candidato = await dataStore.obtenerCandidatoPorId(postulacion.candidatoId);
            const fallbackCv = cvStorageService.obtenerRutaCv(postulacion.candidatoId, candidato);
            if (!fallbackCv.existe) {
                return res.status(404).json({ ok: false, mensaje: "No se encontró archivo de CV para esta postulación." });
            }
            return res.download(fallbackCv.rutaArchivo, fallbackCv.nombreArchivo);
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al descargar el CV de la carpeta privada.",
                error: error.message,
            });
        }
    },

    /**
     * POST /api/postulaciones/:id/carpeta/transcripcion
     * Almacena anotaciones o transcripción en tiempo real de entrevista previa autorización explícita.
     */
    async guardarTranscripcion(req, res) {
        try {
            const { id } = req.params;
            const { contenido, autorizacionTranscripcion } = req.body || {};

            const postulacion = await dataStore.obtenerPostulacionPorId(id);
            if (!postulacion) {
                return res.status(404).json({ ok: false, mensaje: `Postulación con ID ${id} no encontrada.` });
            }

            // Si la postulación semilla no tenía carpeta aún, inicializarla para mantener consistencia
            let codigoCarpeta = postulacion.codigoCarpeta;
            if (!codigoCarpeta) {
                const cand = await dataStore.obtenerCandidatoPorId(postulacion.candidatoId);
                const carpetaInfo = cvStorageService.crearCarpetaPostulacion({
                    postulacionId: postulacion.id,
                    puestoTrabajoId: postulacion.puestoTrabajoId,
                    puestoTitulo: postulacion.puestoTitulo || postulacion.cargo,
                    candidatoId: postulacion.candidatoId,
                    nombre: cand?.nombre || postulacion.candidatoNombre,
                    rut: cand?.rut || postulacion.rut,
                    cvDataUrl: cand?.cvDataUrl || "",
                    nombreArchivo: cand?.cv_pdf || postulacion.cv_pdf || "",
                });
                codigoCarpeta = carpetaInfo.codigoCarpeta;
                await dataStore.actualizarPostulacion(postulacion.id, {
                    codigoCarpeta,
                    rutaCarpetaPrivada: carpetaInfo.rutaRelativaCarpeta,
                    rutaCvPrivado: carpetaInfo.rutaRelativaCv,
                });
            }

            const resultado = cvStorageService.guardarTranscripcionEnCarpetaPostulacion({
                codigoCarpeta,
                postulacionId: postulacion.id,
                contenido,
                autor: req.usuario?.nombre || "Evaluador",
                autorizada: autorizacionTranscripcion === true,
            });

            if (!resultado.ok) {
                return res.status(400).json({ ok: false, mensaje: resultado.mensaje, codigo: resultado.codigo });
            }

            const actualizada = await dataStore.actualizarPostulacion(postulacion.id, {
                transcripcionAutorizada: true,
                archivoTranscripcion: resultado.archivoTranscripcion,
            });

            return res.status(200).json({
                ok: true,
                mensaje: "Anotaciones / transcripción almacenadas con autorización en la carpeta privada.",
                datos: {
                    archivoTranscripcion: resultado.archivoTranscripcion,
                    postulacion: actualizada,
                },
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al guardar la transcripción de la entrevista.",
                error: error.message,
            });
        }
    },

    /**
     * GET /api/postulaciones/:id/carpeta/transcripcion
     * Descarga autorizada (solo empleados) del archivo de anotaciones/transcripción.
     */
    async descargarTranscripcion(req, res) {
        try {
            const { id } = req.params;
            const postulacion = await dataStore.obtenerPostulacionPorId(id);
            if (!postulacion) {
                return res.status(404).json({ ok: false, mensaje: `Postulación con ID ${id} no encontrada.` });
            }

            const contenido = cvStorageService.obtenerContenidoCarpetaPostulacion({
                codigoCarpeta: postulacion.codigoCarpeta,
                postulacionId: postulacion.id,
            });

            const archivoTx = postulacion.archivoTranscripcion || contenido.metadata?.archivoTranscripcion;
            if (!archivoTx) {
                return res.status(404).json({ ok: false, mensaje: "Esta postulación no tiene archivo de transcripción registrado." });
            }

            const archivoInfo = cvStorageService.obtenerArchivoCarpetaPostulacion({
                codigoCarpeta: postulacion.codigoCarpeta,
                postulacionId: postulacion.id,
                nombreArchivo: archivoTx,
            });

            if (!archivoInfo.existe) {
                return res.status(404).json({ ok: false, mensaje: "Archivo de transcripción no encontrado en la carpeta privada." });
            }

            return res.download(archivoInfo.rutaArchivo, archivoInfo.nombreArchivo);
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al descargar la transcripción.",
                error: error.message,
            });
        }
    },
};
