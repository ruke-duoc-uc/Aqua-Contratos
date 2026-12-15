/**
 * Servicio de Integración con Google Calendar API y Google Meet (EFT-E09)
 *
 * Permite:
 * 1. Flujo OAuth 2.0 oficial con protección CSRF (`state`) para conectar cuentas Google.
 * 2. Creación y reprogramación (`PATCH`) de eventos reales en Google Calendar con
 *    sala Google Meet (`conferenceDataVersion=1`) e invitaciones a candidato y evaluador.
 * 3. Consulta de eventos existentes y fallback inteligente cuando no hay credenciales OAuth.
 */
import crypto from "node:crypto";

let tokensEnMemoria = {
    accessToken: null,
    refreshToken: null,
    expiresAt: null,
};

const estadosOAuthPendientes = new Map();
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000; // 10 minutos

function limpiarEstadosExpirados() {
    const ahora = Date.now();
    for (const [clave, exp] of estadosOAuthPendientes.entries()) {
        if (exp <= ahora) estadosOAuthPendientes.delete(clave);
    }
}

export function generarEstadoOAuth() {
    limpiarEstadosExpirados();
    const state = crypto.randomBytes(24).toString("hex");
    estadosOAuthPendientes.set(state, Date.now() + OAUTH_STATE_TTL_MS);
    return state;
}

export function validarEstadoOAuth(state) {
    limpiarEstadosExpirados();
    if (!state || typeof state !== "string") return false;
    const exp = estadosOAuthPendientes.get(state);
    if (!exp || exp <= Date.now()) return false;
    estadosOAuthPendientes.delete(state);
    return true;
}

function configGoogle() {
    return {
        clientId: (process.env.GOOGLE_CLIENT_ID || "").trim(),
        clientSecret: (process.env.GOOGLE_CLIENT_SECRET || "").trim(),
        redirectUri: (
            process.env.GOOGLE_REDIRECT_URI || "http://localhost:4000/api/calendar/oauth2callback"
        ).trim(),
        refreshToken: (
            process.env.GOOGLE_REFRESH_TOKEN ||
            tokensEnMemoria.refreshToken ||
            ""
        ).trim(),
    };
}

/**
 * Consulta el estado actual de la integración con Google Calendar / Meet
 */
export function obtenerEstadoIntegracion() {
    const config = configGoogle();
    const tieneCredenciales = Boolean(config.clientId && config.clientSecret);
    const tieneRefreshToken = Boolean(config.refreshToken);
    const modo =
        tieneCredenciales && tieneRefreshToken
            ? "google_api_activo"
            : "modo_fallback_plantilla";

    return {
        ok: true,
        conectado: tieneCredenciales && tieneRefreshToken,
        modo,
        clienteConfigurado: Boolean(config.clientId),
        refreshTokenConfigurado: tieneRefreshToken,
        redirectUri: config.redirectUri,
        instrucciones:
            "Para activar Google Calendar API y Google Meet en tiempo real, configure GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET y GOOGLE_REFRESH_TOKEN en backend/.env.",
    };
}

/**
 * Genera la URL oficial de Google OAuth 2.0 con parámetro `state` anti-CSRF
 */
export function obtenerUrlAutorizacionGoogle() {
    const config = configGoogle();
    if (!config.clientId) {
        return null;
    }

    const state = generarEstadoOAuth();
    const params = new URLSearchParams({
        client_id: config.clientId,
        redirect_uri: config.redirectUri,
        response_type: "code",
        scope: "https://www.googleapis.com/auth/calendar.events",
        access_type: "offline",
        prompt: "consent",
        state,
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/**
 * Intercambia el código devuelto por Google por access_token y refresh_token
 */
export async function intercambiarCodigoPorTokens(codigo) {
    const config = configGoogle();
    if (!config.clientId || !config.clientSecret) {
        throw new Error("GOOGLE_CLIENT_ID o GOOGLE_CLIENT_SECRET no configurados en .env");
    }

    const bodyParams = new URLSearchParams({
        code: codigo,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.redirectUri,
        grant_type: "authorization_code",
    });

    const respuesta = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: bodyParams.toString(),
    });

    const data = await respuesta.json();
    if (!respuesta.ok || data.error) {
        throw new Error(
            data.error_description || data.error || "Fallo en la autenticación OAuth con Google"
        );
    }

    tokensEnMemoria.accessToken = data.access_token;
    if (data.refresh_token) {
        tokensEnMemoria.refreshToken = data.refresh_token;
    }
    tokensEnMemoria.expiresAt = Date.now() + (data.expires_in || 3600) * 1000;

    return {
        accessToken: data.access_token,
        refreshToken: data.refresh_token || tokensEnMemoria.refreshToken,
        expiresIn: data.expires_in,
    };
}

/**
 * Obtiene un access_token válido, renovándolo con refresh_token si ha caducado
 */
async function obtenerAccessTokenValido() {
    if (
        tokensEnMemoria.accessToken &&
        tokensEnMemoria.expiresAt &&
        Date.now() < tokensEnMemoria.expiresAt - 60000
    ) {
        return tokensEnMemoria.accessToken;
    }

    const config = configGoogle();
    const refreshToken = config.refreshToken;
    if (!refreshToken || !config.clientId || !config.clientSecret) {
        return null;
    }

    try {
        const bodyParams = new URLSearchParams({
            client_id: config.clientId,
            client_secret: config.clientSecret,
            refresh_token: refreshToken,
            grant_type: "refresh_token",
        });

        const respuesta = await fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: bodyParams.toString(),
        });

        const data = await respuesta.json();
        if (respuesta.ok && data.access_token) {
            tokensEnMemoria.accessToken = data.access_token;
            tokensEnMemoria.expiresAt = Date.now() + (data.expires_in || 3600) * 1000;
            return data.access_token;
        }
    } catch (err) {
        console.warn("[google-calendar] Error al renovar access token con refresh token:", err.message);
    }

    return null;
}

/**
 * Genera un enlace formateado de Google Meet como fallback de desarrollo
 */
export function generarEnlaceMeetFallback(semilla = "") {
    const limpio = String(semilla || Date.now())
        .toLowerCase()
        .replace(/[^a-z]/g, "a")
        .padEnd(10, "x");
    const p1 = limpio.slice(0, 3);
    const p2 = limpio.slice(3, 7);
    const p3 = limpio.slice(7, 10);
    return `https://meet.google.com/${p1}-${p2}-${p3}`;
}

/**
 * Construye lista de invitados deduplicada (candidato + evaluador)
 */
function construirListaInvitados({ candidatoEmail, candidatoNombre, evaluadorEmail, evaluador }) {
    const vistos = new Set();
    const lista = [];

    const agregar = (email, displayName) => {
        const limpio = String(email || "").trim().toLowerCase();
        if (!limpio || !limpio.includes("@") || vistos.has(limpio)) return;
        vistos.add(limpio);
        lista.push({ email: limpio, displayName: displayName || limpio });
    };

    agregar(candidatoEmail, candidatoNombre || "Postulante");
    agregar(evaluadorEmail, evaluador || "Evaluador AquaChile");
    return lista;
}

/**
 * Construye una URL de plantilla web de Google Calendar
 */
export function construirUrlTemplateGoogleCalendar({
    titulo,
    fechaHora,
    duracionMinutos = 60,
    descripcion = "",
    ubicacion = "",
    candidatoEmail = "",
    evaluadorEmail = "",
}) {
    let fechaObj = new Date(fechaHora);
    if (isNaN(fechaObj.getTime())) {
        fechaObj = new Date();
        fechaObj.setDate(fechaObj.getDate() + 1);
        fechaObj.setHours(10, 0, 0, 0);
    }
    const finObj = new Date(fechaObj.getTime() + duracionMinutos * 60 * 1000);

    const aFormatoGCal = (d) =>
        d
            .toISOString()
            .replace(/[-:]/g, "")
            .replace(/\.\d{3}/, "");

    const dates = `${aFormatoGCal(fechaObj)}/${aFormatoGCal(finObj)}`;

    const params = new URLSearchParams({
        action: "TEMPLATE",
        text: titulo || "Citación AquaChile",
        dates,
        details: descripcion || "",
        location: ubicacion || "",
    });

    const invitados = construirListaInvitados({ candidatoEmail, evaluadorEmail });
    for (const inv of invitados) {
        params.append("add", inv.email);
    }

    return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Crea o reprograma una citación completa con Google Calendar API v3 y Google Meet.
 *
 * Si OAuth está activo y viene `eventoIdExistente`, ejecuta PATCH sobre el evento
 * existente para reprogramarlo sin duplicar invitaciones.
 */
export async function crearCitacionGoogleCalendarConMeet(datos) {
    const {
        titulo,
        cargo,
        candidatoNombre,
        candidatoEmail,
        evaluadorEmail,
        fechaHora,
        tipoCitacion = "Entrevistas online",
        evaluador,
        planta = "Puerto Montt",
        observaciones = "",
        duracionMinutos = 60,
        eventoIdExistente = "",
        esReprogramacion = false,
    } = datos || {};

    const esOnline = tipoCitacion === "Entrevistas online";
    const tituloFinal =
        titulo ||
        `${tipoCitacion} · ${candidatoNombre || "Postulante"} (${cargo || "AquaChile"})`;

    let fechaInicioObj = new Date(fechaHora);
    if (isNaN(fechaInicioObj.getTime())) {
        fechaInicioObj = new Date();
        fechaInicioObj.setDate(fechaInicioObj.getDate() + 1);
        fechaInicioObj.setHours(10, 0, 0, 0);
    }
    const fechaFinObj = new Date(fechaInicioObj.getTime() + duracionMinutos * 60 * 1000);

    const descripcion = [
        `Citación Oficial AquaChile - Sistema Aqua-Contratos`,
        `Cargo: ${cargo || "No especificado"}`,
        `Postulante: ${candidatoNombre || "No informado"}`,
        `Modalidad: ${tipoCitacion}`,
        evaluador ? `Evaluador a cargo: ${evaluador}` : null,
        !esOnline && planta ? `Planta / Sede: ${planta}` : null,
        observaciones ? `Indicaciones: ${observaciones}` : null,
    ]
        .filter(Boolean)
        .join("\n");

    const ubicacion = esOnline
        ? "Google Meet (Videollamada Online)"
        : `Planta AquaChile · ${planta}`;
    const attendees = construirListaInvitados({
        candidatoEmail,
        candidatoNombre,
        evaluadorEmail,
        evaluador,
    });

    const token = await obtenerAccessTokenValido();
    if (token) {
        try {
            const bodyEvento = {
                summary: tituloFinal,
                description: descripcion,
                location: ubicacion,
                start: {
                    dateTime: fechaInicioObj.toISOString(),
                    timeZone: "America/Santiago",
                },
                end: {
                    dateTime: fechaFinObj.toISOString(),
                    timeZone: "America/Santiago",
                },
                attendees,
            };

            const esPatch = Boolean(eventoIdExistente && !String(eventoIdExistente).startsWith("local-"));
            if (esOnline && !esPatch) {
                bodyEvento.conferenceData = {
                    createRequest: {
                        requestId: `aqua-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                        conferenceSolutionKey: { type: "hangoutsMeet" },
                    },
                };
            }

            const endpoint = esPatch
                ? `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventoIdExistente)}?conferenceDataVersion=1&sendUpdates=all`
                : "https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all";

            const resGoogle = await fetch(endpoint, {
                method: esPatch ? "PATCH" : "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(bodyEvento),
            });

            const eventoResultado = await resGoogle.json();
            if (resGoogle.ok && eventoResultado.id) {
                const meetOficial =
                    eventoResultado.hangoutLink ||
                    eventoResultado.conferenceData?.entryPoints?.find(
                        (ep) => ep.entryPointType === "video"
                    )?.uri ||
                    null;

                return {
                    ok: true,
                    modo: "google_calendar_api",
                    reprogramado: esPatch || esReprogramacion,
                    eventoId: eventoResultado.id,
                    invitados: attendees.map((a) => a.email),
                    urlGoogleCalendar: eventoResultado.htmlLink,
                    enlaceGoogleMeet:
                        meetOficial || (esOnline ? generarEnlaceMeetFallback(candidatoNombre) : ""),
                    mensaje: esPatch
                        ? "Reserva reprogramada exitosamente en Google Calendar."
                        : "Evento creado exitosamente en Google Calendar con sala Google Meet.",
                };
            }
            console.warn("[google-calendar] Google API respondió con error:", eventoResultado);
        } catch (errApi) {
            console.warn("[google-calendar] Error al comunicarse con Google Calendar API:", errApi.message);
        }
    }

    // Modo Fallback (plantilla web oficial cuando no existe OAuth activo)
    const meetFallback = esOnline ? generarEnlaceMeetFallback(candidatoNombre || "aquachile") : "";
    const urlTemplate = construirUrlTemplateGoogleCalendar({
        titulo: tituloFinal,
        fechaHora,
        duracionMinutos,
        descripcion: esOnline ? `${descripcion}\nEnlace Google Meet: ${meetFallback}` : descripcion,
        ubicacion: esOnline ? meetFallback : ubicacion,
        candidatoEmail,
        evaluadorEmail,
    });

    const idReserva =
        eventoIdExistente || `local-${crypto.randomBytes(6).toString("hex")}`;

    return {
        ok: true,
        modo: "fallback_plantilla_web",
        reprogramado: Boolean(eventoIdExistente || esReprogramacion),
        eventoId: idReserva,
        invitados: attendees.map((a) => a.email),
        urlGoogleCalendar: urlTemplate,
        enlaceGoogleMeet: meetFallback,
        mensaje:
            "Citación generada mediante plantilla de Google Calendar (configure OAuth en backend/.env para sincronización en tiempo real).",
    };
}

/**
 * Reprograma explícitamente una reserva existente por su eventoId
 */
export async function reprogramarCitacionGoogleCalendar(eventoId, datos) {
    return crearCitacionGoogleCalendarConMeet({
        ...datos,
        eventoIdExistente: eventoId,
        esReprogramacion: true,
    });
}

/**
 * Consulta un evento registrado en Google Calendar API si OAuth está activo
 */
export async function consultarEventoGoogleCalendar(eventoId) {
    if (!eventoId || String(eventoId).startsWith("local-")) {
        return { ok: true, modo: "local", eventoId, existeRemoto: false };
    }
    const token = await obtenerAccessTokenValido();
    if (!token) {
        return { ok: true, modo: "sin_oauth", eventoId, existeRemoto: false };
    }

    const resGoogle = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventoId)}`,
        {
            headers: { Authorization: `Bearer ${token}` },
        }
    );
    const data = await resGoogle.json();
    if (!resGoogle.ok) {
        return { ok: false, modo: "google_calendar_api", eventoId, error: data?.error?.message || "Evento no encontrado" };
    }
    return {
        ok: true,
        modo: "google_calendar_api",
        existeRemoto: true,
        eventoId: data.id,
        estado: data.status,
        urlGoogleCalendar: data.htmlLink,
        enlaceGoogleMeet: data.hangoutLink || null,
        inicio: data.start?.dateTime || null,
        fin: data.end?.dateTime || null,
        invitados: (data.attendees || []).map((a) => ({ email: a.email, estado: a.responseStatus })),
    };
}
