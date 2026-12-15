import {
    obtenerEstadoIntegracion,
    obtenerUrlAutorizacionGoogle,
    validarEstadoOAuth,
    intercambiarCodigoPorTokens,
    crearCitacionGoogleCalendarConMeet,
    reprogramarCitacionGoogleCalendar,
    consultarEventoGoogleCalendar,
} from "../services/googleCalendarService.js";
import { escaparHtml } from "../services/emailService.js";

function frontendBaseUrl() {
    const url = (process.env.FRONTEND_URL || "http://localhost:5173").trim();
    return /^https?:\/\//i.test(url) ? url : "http://localhost:5173";
}

export const calendarController = {
    /**
     * GET /api/calendar/estado
     */
    obtenerEstado(req, res) {
        const estado = obtenerEstadoIntegracion();
        return res.status(200).json(estado);
    },

    /**
     * GET /api/calendar/auth-url
     */
    obtenerUrlAuth(req, res) {
        const url = obtenerUrlAutorizacionGoogle();
        if (!url) {
            return res.status(400).json({
                ok: false,
                mensaje:
                    "Para generar el enlace de autorización, debe configurar GOOGLE_CLIENT_ID en el archivo .env del backend.",
            });
        }
        return res.status(200).json({
            ok: true,
            url,
        });
    },

    /**
     * GET /api/calendar/oauth2callback
     * Protegido contra XSS reflejado, CSRF (`state`) y exposición de refresh tokens en HTML.
     */
    async oauth2Callback(req, res) {
        const { code, error, state } = req.query;
        const urlVolver = escaparHtml(`${frontendBaseUrl()}/empleados`);

        if (error) {
            return res.status(400).send(`
                <!doctype html><html lang="es">
                    <body style="font-family: Arial, sans-serif; padding: 40px; text-align: center;">
                        <h2 style="color: #c92a2a;">Autorización de Google Cancelada</h2>
                        <p>${escaparHtml(error)}</p>
                        <a href="${urlVolver}">Volver a Aqua-Contratos</a>
                    </body>
                </html>
            `);
        }

        if (!code || !validarEstadoOAuth(state)) {
            return res.status(400).send(`
                <!doctype html><html lang="es">
                    <body style="font-family: Arial, sans-serif; padding: 40px; text-align: center;">
                        <h2 style="color: #c92a2a;">Solicitud OAuth inválida o expirada</h2>
                        <p>El parámetro de verificación (state) o el código de autorización no es válido. Inicie el proceso nuevamente desde Aqua-Contratos.</p>
                        <a href="${urlVolver}">Volver a Aqua-Contratos</a>
                    </body>
                </html>
            `);
        }

        try {
            const tokens = await intercambiarCodigoPorTokens(String(code));
            if (tokens.refreshToken && process.env.NODE_ENV !== "production") {
                console.log("[google-calendar] Refresh token OAuth obtenido y activo en memoria del servidor.");
            }
            return res.status(200).send(`
                <!doctype html><html lang="es">
                    <body style="font-family: Arial, sans-serif; padding: 40px; text-align: center;">
                        <h2 style="color: #2b8a3e;">Google Calendar y Meet Conectados Exitosamente</h2>
                        <p>Aqua-Contratos ya cuenta con permisos activos para crear y reprogramar eventos con salas Google Meet.</p>
                        <p style="font-size: 13px; color: #495057;">Por seguridad, los tokens OAuth se mantienen exclusivamente en el servidor y no se exponen en el navegador.</p>
                        <a href="${urlVolver}" style="display: inline-block; background: #0b3b60; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold;">
                            Volver a la Plataforma
                        </a>
                    </body>
                </html>
            `);
        } catch (err) {
            return res.status(500).send(`
                <!doctype html><html lang="es">
                    <body style="font-family: Arial, sans-serif; padding: 40px; text-align: center;">
                        <h2 style="color: #c92a2a;">Error al conectar con Google</h2>
                        <p>${escaparHtml(err.message || "Error interno de conexión OAuth.")}</p>
                        <a href="${urlVolver}">Volver a Aqua-Contratos</a>
                    </body>
                </html>
            `);
        }
    },

    /**
     * POST /api/calendar/citacion
     */
    async crearCitacion(req, res) {
        try {
            const {
                titulo,
                cargo,
                candidatoNombre,
                candidatoEmail,
                evaluadorEmail,
                fechaHora,
                fechaEntrevista,
                tipoCitacion,
                evaluador,
                planta,
                observaciones,
                duracionMinutos,
                eventoIdExistente,
            } = req.body || {};

            const fechaFinal = fechaHora || fechaEntrevista;
            if (!fechaFinal) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "Debe indicar la fecha y hora de la citación.",
                });
            }

            const resultado = await crearCitacionGoogleCalendarConMeet({
                titulo,
                cargo,
                candidatoNombre,
                candidatoEmail,
                evaluadorEmail: evaluadorEmail || req.usuario?.email,
                fechaHora: fechaFinal,
                tipoCitacion,
                evaluador,
                planta,
                observaciones,
                duracionMinutos,
                eventoIdExistente,
            });

            return res.status(200).json(resultado);
        } catch (err) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error al generar citación de Google Calendar.",
            });
        }
    },

    /**
     * PATCH /api/calendar/citacion/:eventoId
     */
    async reprogramarCitacion(req, res) {
        try {
            const { eventoId } = req.params;
            const {
                titulo,
                cargo,
                candidatoNombre,
                candidatoEmail,
                evaluadorEmail,
                fechaHora,
                fechaEntrevista,
                tipoCitacion,
                evaluador,
                planta,
                observaciones,
                duracionMinutos,
            } = req.body || {};

            const fechaFinal = fechaHora || fechaEntrevista;
            if (!fechaFinal) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "Debe indicar la nueva fecha y hora para reprogramar la reserva.",
                });
            }

            const resultado = await reprogramarCitacionGoogleCalendar(eventoId, {
                titulo,
                cargo,
                candidatoNombre,
                candidatoEmail,
                evaluadorEmail: evaluadorEmail || req.usuario?.email,
                fechaHora: fechaFinal,
                tipoCitacion,
                evaluador,
                planta,
                observaciones,
                duracionMinutos,
            });

            return res.status(200).json(resultado);
        } catch (err) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error al reprogramar citación en Google Calendar.",
            });
        }
    },

    /**
     * GET /api/calendar/citacion/:eventoId
     */
    async consultarCitacion(req, res) {
        try {
            const { eventoId } = req.params;
            const resultado = await consultarEventoGoogleCalendar(eventoId);
            return res.status(resultado.ok ? 200 : 404).json(resultado);
        } catch (err) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error al consultar la reserva en Google Calendar.",
            });
        }
    },
};
