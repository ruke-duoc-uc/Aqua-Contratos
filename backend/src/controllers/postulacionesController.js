/**
 * Controlador de Postulaciones (Vínculo Candidato + Puesto de Trabajo)
 * Integra carpetas privadas únicas (EFT-E07), Resend con trazabilidad (EFT-E08),
 * Google Calendar / Meet con reprogramación (EFT-E09) y seguridad RBAC/área (EFT-E05).
 */
import { dataStore } from "../data/dataStore.js";
import {
    enviarCorreosPostulacion,
    enviarCorreoCitacion,
    enviarCorreoEventoProceso,
} from "../services/emailService.js";
import { crearCitacionGoogleCalendarConMeet } from "../services/googleCalendarService.js";
import { cvStorageService } from "../services/cvStorageService.js";
import {
    puedeAccederCandidato,
    puedeAccederArea,
    esEmpleadoAutorizado,
} from "../middlewares/authMiddleware.js";
import {
    validarRutChileno,
    validarEmail,
    sanitizarPostulacionParaCandidato,
    resumirComprobantePostulacionPublica,
} from "../utils/validaciones.js";

const ESTADOS_POSTULACION_VALIDOS = [
    "Postulado",
    "Pendiente",
    "En revisión",
    "Entrevista agendada",
    "En proceso",
    "Finalizado",
    "Finalizada",
];

const DICTAMENES_VALIDOS = [
    "Pendiente",
    "Sin observaciones",
    "Recomendable",
    "Recomendado",
    "Con reservas",
    "Recomendado con observaciones",
    "No recomendable",
    "No recomendado",
];

async function resolverCorreoEvaluador(evaluadorAsignado, usuarioActual) {
    if (evaluadorAsignado && evaluadorAsignado !== "Sin Asignar") {
        const usuarios = await dataStore.obtenerUsuarios();
        const objetivo = String(evaluadorAsignado).trim().toLowerCase();
        const match = usuarios.find(
            (u) =>
                (u.nombre || "").toLowerCase().includes(objetivo) ||
                objetivo.includes((u.nombre || "").toLowerCase())
        );
        if (match?.email) return match.email;
    }
    return usuarioActual?.email || "";
}

export const postulacionesController = {
    /**
     * GET /api/postulaciones
     */
    async listar(req, res) {
        try {
            const { candidatoId, puestoTrabajoId, estado, evaluador, areaId, area_id } = req.query;
            const areaFiltro =
                req.usuario?.rol === "jefatura" && req.usuario?.area_id
                    ? req.usuario.area_id
                    : areaId || area_id;

            const candIdFiltro =
                req.usuario?.rol === "candidato" && req.usuario?.candidatoId
                    ? req.usuario.candidatoId
                    : candidatoId;

            const postulaciones = await dataStore.obtenerPostulaciones({
                candidatoId: candIdFiltro,
                puestoTrabajoId,
                estado,
                evaluador,
                areaId: areaFiltro,
            });

            const datosSalida =
                req.usuario?.rol === "candidato"
                    ? postulaciones.map(sanitizarPostulacionParaCandidato)
                    : postulaciones;

            return res.status(200).json({
                ok: true,
                total: datosSalida.length,
                datos: datosSalida,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al listar las postulaciones.",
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

            if (!puedeAccederArea(req.usuario, postulacion.area_id)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: Esta postulación pertenece a otra área operativa.",
                });
            }

            const datosSalida =
                req.usuario?.rol === "candidato"
                    ? sanitizarPostulacionParaCandidato(postulacion)
                    : postulacion;

            return res.status(200).json({
                ok: true,
                datos: datosSalida,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al obtener la postulación.",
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
            } = req.body || {};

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

            const esAnonimo = !req.usuario;
            let candidato = null;
            let candidatoPreexistente = false;

            if (!esAnonimo && candidatoId) {
                candidato = await dataStore.obtenerCandidatoPorId(candidatoId);
            }
            const rutBuscado = rut || req.usuario?.rut;
            if (!candidato && rutBuscado) {
                candidato = await dataStore.buscarCandidatoPorRut(rutBuscado);
                if (candidato) candidatoPreexistente = true;
            }
            if (!candidato && req.usuario?.candidatoId) {
                candidato = await dataStore.obtenerCandidatoPorId(req.usuario.candidatoId);
                if (candidato) candidatoPreexistente = true;
            }

            // Si el candidato aún no existe (postulación pública sin login), validar y registrar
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
                if (!validarRutChileno(rutFinal)) {
                    return res.status(400).json({
                        ok: false,
                        mensaje: "El RUT ingresado no es válido (verifique el dígito verificador).",
                    });
                }
                if (!validarEmail(emailFinal)) {
                    return res.status(400).json({
                        ok: false,
                        mensaje: "El correo electrónico ingresado no tiene un formato válido.",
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
            } else if (cvDataUrl && !esAnonimo && puedeAccederCandidato(req.usuario, candidato.id)) {
                // Solo actualizar el CV global del candidato si el usuario está autenticado y autorizado
                await dataStore.actualizarCandidato(candidato.id, {
                    ...(cv_pdf ? { cv_pdf } : {}),
                    cvDataUrl,
                });
                candidato = await dataStore.obtenerCandidatoPorId(candidato.id);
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
            let codigoCarpeta = "";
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
                codigoCarpeta = carpetaInfo.codigoCarpeta;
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

            // Notificar mediante Resend: confirmación al postulante + aviso al analista (EFT-E08)
            const correoNotif =
                (email && validarEmail(email) ? email.trim().toLowerCase() : "") ||
                candidato.email ||
                "";
            let resultadoCorreos = { enviados: [], errores: [] };
            try {
                resultadoCorreos = await enviarCorreosPostulacion({
                    nombre: candidato.nombre,
                    email: correoNotif,
                    rut: candidato.rut,
                    cargo: puesto.titulo,
                    codigoCarpeta,
                    postulacionId: nueva.id,
                    candidatoId: candidato.id,
                });
            } catch (errCorreo) {
                console.warn("[postulacionesController] Error en envío de correos:", errCorreo.message);
            }

            // Evitar fuga de PII cuando la postulación pública reutiliza un candidato preexistente sin login
            const payloadRespuesta =
                esAnonimo && candidatoPreexistente
                    ? resumirComprobantePostulacionPublica(postulacionConCarpeta || nueva)
                    : req.usuario?.rol === "candidato" || esAnonimo
                    ? sanitizarPostulacionParaCandidato(postulacionConCarpeta || nueva)
                    : postulacionConCarpeta || nueva;

            return res.status(201).json({
                ok: true,
                mensaje: `Postulación registrada exitosamente para el cargo '${puesto.titulo}' en planta '${puesto.planta}'.`,
                datos: payloadRespuesta,
                notificaciones: {
                    enviados: resultadoCorreos.enviados,
                    errores: resultadoCorreos.errores,
                },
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
            });
        }
    },

    /**
     * PATCH /api/postulaciones/:id/estado
     */
    async cambiarEstado(req, res) {
        try {
            const { id } = req.params;
            const { estado, evaluadorAsignado } = req.body || {};

            if (!estado) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "Debe especificar el nuevo estado de la postulación.",
                });
            }

            const estadoNormalizado = ESTADOS_POSTULACION_VALIDOS.find(
                (e) => e.toLowerCase() === String(estado).trim().toLowerCase()
            );
            if (!estadoNormalizado) {
                return res.status(400).json({
                    ok: false,
                    mensaje: `Estado inválido. Valores permitidos: ${ESTADOS_POSTULACION_VALIDOS.join(", ")}.`,
                });
            }

            const previa = await dataStore.obtenerPostulacionPorId(id);
            if (!previa) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `Postulación con ID ${id} no encontrada.`,
                });
            }

            const payload = { estado: estadoNormalizado };
            if (evaluadorAsignado) payload.evaluadorAsignado = evaluadorAsignado;

            const actualizada = await dataStore.actualizarPostulacion(id, payload);

            // Notificar por Resend el avance de estado o asignación de evaluador (EFT-E08)
            const emailDest = actualizada?.candidatoEmail || actualizada?.email || "";
            if (emailDest) {
                const esAsignacion =
                    Boolean(evaluadorAsignado) &&
                    evaluadorAsignado !== previa.evaluadorAsignado;
                enviarCorreoEventoProceso({
                    evento: esAsignacion ? "asignacion_evaluador" : "cambio_estado",
                    email: emailDest,
                    nombre: actualizada.candidatoNombre || actualizada.nombre,
                    cargo: actualizada.puestoTitulo || actualizada.cargo,
                    estadoNuevo: estadoNormalizado,
                    evaluador: actualizada.evaluadorAsignado,
                    postulacionId: actualizada.id,
                    candidatoId: actualizada.candidatoId,
                }).catch((err) => {
                    console.warn("[cambiarEstado] Error al notificar por correo:", err.message);
                });
            }

            return res.status(200).json({
                ok: true,
                mensaje: `Estado de postulación actualizado a '${estadoNormalizado}'.`,
                datos: actualizada,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al cambiar estado de la postulación.",
            });
        }
    },

    /**
     * PATCH /api/postulaciones/:id/agendar
     * Crea o reprograma la reserva en Google Calendar + Meet, persiste eventoId y notifica vía Resend.
     */
    async agendarEntrevista(req, res) {
        try {
            const { id } = req.params;
            const {
                fechaEntrevista,
                evaluadorAsignado,
                evaluadorEmail: evaluadorEmailBody,
                tipoCitacion,
                enlaceGoogleMeet,
                urlGoogleCalendar,
                observaciones,
                candidatoEmail: emailManual,
            } = req.body || {};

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

            if (!puedeAccederArea(req.usuario, postulacionPrevia.area_id)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: No puedes agendar entrevistas de otra área operativa.",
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
            const tipoCitacionFinal =
                tipoCitacion || postulacionPrevia.tipoCitacion || "Entrevistas online";
            const evaluadorFinal =
                evaluadorAsignado || postulacionPrevia.evaluadorAsignado || req.usuario?.nombre || "Evaluador AquaChile";
            const evaluadorEmailFinal =
                evaluadorEmailBody ||
                postulacionPrevia.evaluadorEmail ||
                (await resolverCorreoEvaluador(evaluadorFinal, req.usuario));

            const esReprogramacion = Boolean(
                postulacionPrevia.fechaEntrevista || postulacionPrevia.eventoCalendarId
            );

            let meetFinal = enlaceGoogleMeet || "";
            let urlGCalFinal = urlGoogleCalendar || "";
            let eventoCalendarIdFinal = postulacionPrevia.eventoCalendarId || "";
            let modoCalendar = "fallback_plantilla_web";

            try {
                const citacionGCal = await crearCitacionGoogleCalendarConMeet({
                    titulo: `${tipoCitacionFinal} · ${nombreDestinatario} (${cargo})`,
                    cargo,
                    candidatoNombre: nombreDestinatario,
                    candidatoEmail: emailDestinatario,
                    evaluadorEmail: evaluadorEmailFinal,
                    fechaHora: fechaEntrevista,
                    tipoCitacion: tipoCitacionFinal,
                    evaluador: evaluadorFinal,
                    planta,
                    observaciones,
                    eventoIdExistente: postulacionPrevia.eventoCalendarId || "",
                    esReprogramacion,
                });

                if (citacionGCal?.enlaceGoogleMeet !== undefined) {
                    meetFinal = citacionGCal.enlaceGoogleMeet || "";
                }
                if (citacionGCal?.urlGoogleCalendar) {
                    urlGCalFinal = citacionGCal.urlGoogleCalendar;
                }
                if (citacionGCal?.eventoId) {
                    eventoCalendarIdFinal = citacionGCal.eventoId;
                }
                if (citacionGCal?.modo) {
                    modoCalendar = citacionGCal.modo;
                }
            } catch (errGCal) {
                console.warn("[agendarEntrevista] Fallback en Google Calendar API:", errGCal.message);
            }

            const historialPrevio = Array.isArray(postulacionPrevia.historialReservas)
                ? postulacionPrevia.historialReservas
                : [];
            const historialReservas = [
                ...historialPrevio,
                {
                    accion: esReprogramacion ? "Reprogramada" : "Agendada",
                    fechaEntrevista,
                    tipoCitacion: tipoCitacionFinal,
                    evaluador: evaluadorFinal,
                    eventoCalendarId: eventoCalendarIdFinal,
                    modoCalendar,
                    registradoPor: req.usuario?.nombre || "Equipo AquaChile",
                    fechaRegistro: new Date().toISOString(),
                },
            ];

            const actualizada = await dataStore.agendarEntrevistaPostulacion(id, {
                fechaEntrevista,
                evaluadorAsignado: evaluadorFinal,
                evaluadorEmail: evaluadorEmailFinal,
                tipoCitacion: tipoCitacionFinal,
                eventoCalendarId: eventoCalendarIdFinal,
                estadoReserva: esReprogramacion ? "Reprogramada" : "Agendada",
                historialReservas,
                enlaceGoogleMeet: meetFinal,
                urlGoogleCalendar: urlGCalFinal,
                observaciones,
            });

            // Enviar notificación vía Resend con registro persistente
            const resCorreo = await enviarCorreoCitacion({
                nombre: nombreDestinatario,
                email: emailDestinatario,
                cargo,
                fechaEntrevista: actualizada.fechaEntrevista,
                tipoCitacion: tipoCitacionFinal,
                evaluador: evaluadorFinal,
                planta,
                enlaceGoogleMeet: meetFinal,
                urlGoogleCalendar: urlGCalFinal,
                observaciones: actualizada.observaciones || observaciones,
                esReprogramacion,
                postulacionId: actualizada.id,
                candidatoId: actualizada.candidatoId,
            });

            const esOnline = tipoCitacionFinal === "Entrevistas online";
            const mensajeAccion = esReprogramacion
                ? "Entrevista reprogramada correctamente."
                : "Entrevista agendada correctamente.";
            const detalleMeet = esOnline && meetFinal ? " Se generó enlace de Google Meet." : "";

            return res.status(200).json({
                ok: true,
                mensaje: `${mensajeAccion}${detalleMeet}`,
                datos: actualizada,
                calendar: {
                    modo: modoCalendar,
                    eventoId: eventoCalendarIdFinal,
                    reprogramado: esReprogramacion,
                },
                notificacionCorreo: resCorreo,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al agendar entrevista.",
            });
        }
    },

    /**
     * PATCH /api/postulaciones/:id/respuesta-candidato
     */
    async responderCandidato(req, res) {
        try {
            const { id } = req.params;
            const { respuesta, sugerenciaFecha } = req.body || {};

            const postulacion = await dataStore.obtenerPostulacionPorId(id);
            if (!postulacion) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `Postulación con ID ${id} no encontrada.`,
                });
            }

            // Prevenir IDOR: el candidato solo puede responder sobre sus propias postulaciones
            if (
                req.usuario?.rol === "candidato" &&
                Number(postulacion.candidatoId) !== Number(req.usuario.candidatoId)
            ) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: No puedes responder citaciones de otro candidato.",
                });
            }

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

            return res.status(200).json({
                ok: true,
                mensaje:
                    respuesta === "Aceptada"
                        ? "Has confirmado la fecha de tu entrevista laboral."
                        : "Tu sugerencia de cambio de fecha ha sido enviada al equipo de reclutamiento.",
                datos: sanitizarPostulacionParaCandidato(actualizada),
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al procesar la respuesta del candidato.",
            });
        }
    },

    /**
     * PATCH /api/postulaciones/:id/evaluacion
     */
    async registrarEvaluacion(req, res) {
        try {
            const { id } = req.params;
            const { dictamenPsicologico, observaciones, conclusiones, fortalezas, debilidades } =
                req.body || {};

            if (!dictamenPsicologico) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "Debe registrar un dictamen psicolaboral formal.",
                });
            }

            const dictamenValido = DICTAMENES_VALIDOS.find(
                (d) => d.toLowerCase() === String(dictamenPsicologico).trim().toLowerCase()
            );
            if (!dictamenValido) {
                return res.status(400).json({
                    ok: false,
                    mensaje: `Dictamen inválido. Opciones válidas: ${DICTAMENES_VALIDOS.join(", ")}.`,
                });
            }

            const actualizada = await dataStore.evaluarPostulacion(id, {
                dictamenPsicologico: dictamenValido,
                observaciones,
                conclusiones,
                evaluador: req.usuario?.nombre,
                fortalezas,
                debilidades,
            });

            if (!actualizada) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `Postulación con ID ${id} no encontrada.`,
                });
            }

            // Respaldar informe actualizado en carpeta privada
            try {
                const guardado = cvStorageService.guardarInformeEnCarpetaPostulacion({
                    codigoCarpeta: actualizada.codigoCarpeta,
                    postulacionId: actualizada.id,
                    informe: {
                        postulacionId: actualizada.id,
                        candidatoId: actualizada.candidatoId,
                        dictamen: dictamenValido,
                        conclusiones: conclusiones || "",
                        evaluador: req.usuario?.nombre || actualizada.evaluadorAsignado,
                        fechaEvaluacion: new Date().toISOString().split("T")[0],
                    },
                });
                if (guardado.ok) {
                    await dataStore.actualizarPostulacion(actualizada.id, {
                        archivoInforme: guardado.archivoInforme,
                    });
                }
            } catch (errRespaldo) {
                console.warn("[registrarEvaluacion] Error al respaldar informe:", errRespaldo.message);
            }

            // Notificar cierre de evaluación por correo vía Resend
            const emailDest = actualizada.candidatoEmail || actualizada.email || "";
            if (emailDest) {
                enviarCorreoEventoProceso({
                    evento: "cierre_proceso",
                    email: emailDest,
                    nombre: actualizada.candidatoNombre || actualizada.nombre,
                    cargo: actualizada.puestoTitulo || actualizada.cargo,
                    estadoNuevo: "Finalizado",
                    postulacionId: actualizada.id,
                    candidatoId: actualizada.candidatoId,
                }).catch((err) => {
                    console.warn("[registrarEvaluacion] Error al notificar por correo:", err.message);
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
            });
        }
    },

    /**
     * PATCH /api/postulaciones/:id/decision-final
     */
    async decidirContratacion(req, res) {
        try {
            const { id } = req.params;
            const { decisionFinal } = req.body || {};

            if (!decisionFinal || !["Contratado", "No contratado"].includes(decisionFinal)) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "La decisión final debe ser 'Contratado' o 'No contratado'.",
                });
            }

            const previa = await dataStore.obtenerPostulacionPorId(id);
            if (!previa) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `Postulación con ID ${id} no encontrada.`,
                });
            }

            if (!puedeAccederArea(req.usuario, previa.area_id)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: No puedes registrar decisiones de contratación para otra área.",
                });
            }

            const actualizada = await dataStore.decidirContratacionPostulacion(id, decisionFinal);

            // Comunicar de manera respetuosa la decisión final vía Resend (EFT-E08 / Req. 7)
            const emailDest = actualizada?.candidatoEmail || actualizada?.email || "";
            if (emailDest) {
                enviarCorreoEventoProceso({
                    evento: "decision_final",
                    email: emailDest,
                    nombre: actualizada.candidatoNombre || actualizada.nombre,
                    cargo: actualizada.puestoTitulo || actualizada.cargo,
                    decisionFinal,
                    postulacionId: actualizada.id,
                    candidatoId: actualizada.candidatoId,
                }).catch((err) => {
                    console.warn("[decidirContratacion] Error al notificar por correo:", err.message);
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
            });
        }
    },

    /**
     * GET /api/postulaciones/:id/carpeta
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

            if (!puedeAccederArea(req.usuario, postulacion.area_id)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: Esta carpeta pertenece a otra área operativa.",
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
                    archivoInforme: esEmpleado
                        ? contenido.metadata?.archivoInforme || postulacion.archivoInforme || null
                        : null,
                    transcripcionAutorizada: esEmpleado
                        ? Boolean(
                              postulacion.transcripcionAutorizada ||
                                  contenido.metadata?.transcripcionAutorizada
                          )
                        : false,
                    archivoTranscripcion: esEmpleado
                        ? contenido.metadata?.archivoTranscripcion ||
                          postulacion.archivoTranscripcion ||
                          null
                        : null,
                    archivos: esEmpleado
                        ? contenido.archivos
                        : contenido.archivos.filter((a) => a === contenido.metadata?.archivoCv),
                },
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al consultar la carpeta privada de la postulación.",
            });
        }
    },

    /**
     * GET /api/postulaciones/:id/carpeta/cv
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

            if (!puedeAccederArea(req.usuario, postulacion.area_id)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: Este CV pertenece a otra área operativa.",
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
            });
        }
    },

    /**
     * POST /api/postulaciones/:id/carpeta/transcripcion
     */
    async guardarTranscripcion(req, res) {
        try {
            const { id } = req.params;
            const { contenido, autorizacionTranscripcion } = req.body || {};

            const postulacion = await dataStore.obtenerPostulacionPorId(id);
            if (!postulacion) {
                return res.status(404).json({ ok: false, mensaje: `Postulación con ID ${id} no encontrada.` });
            }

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
            });
        }
    },

    /**
     * GET /api/postulaciones/:id/carpeta/transcripcion
     */
    async descargarTranscripcion(req, res) {
        try {
            const { id } = req.params;
            const postulacion = await dataStore.obtenerPostulacionPorId(id);
            if (!postulacion) {
                return res.status(404).json({ ok: false, mensaje: `Postulación con ID ${id} no encontrada.` });
            }

            if (!puedeAccederArea(req.usuario, postulacion.area_id)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: Esta transcripción pertenece a otra área operativa.",
                });
            }

            const contenido = cvStorageService.obtenerContenidoCarpetaPostulacion({
                codigoCarpeta: postulacion.codigoCarpeta,
                postulacionId: postulacion.id,
            });

            const archivoTx = postulacion.archivoTranscripcion || contenido.metadata?.archivoTranscripcion;
            if (!archivoTx) {
                return res.status(404).json({
                    ok: false,
                    mensaje: "Esta postulación no tiene archivo de transcripción registrado.",
                });
            }

            const archivoInfo = cvStorageService.obtenerArchivoCarpetaPostulacion({
                codigoCarpeta: postulacion.codigoCarpeta,
                postulacionId: postulacion.id,
                nombreArchivo: archivoTx,
            });

            if (!archivoInfo.existe) {
                return res.status(404).json({
                    ok: false,
                    mensaje: "Archivo de transcripción no encontrado en la carpeta privada.",
                });
            }

            return res.download(archivoInfo.rutaArchivo, archivoInfo.nombreArchivo);
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al descargar la transcripción.",
            });
        }
    },
};
