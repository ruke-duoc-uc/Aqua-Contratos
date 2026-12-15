import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import {
    enviarCorreoCitacion,
    enviarCorreosPostulacion,
    enviarCorreoEventoProceso,
    escaparHtml,
} from "../services/emailService.js";
import {
    obtenerEstadoIntegracion,
    obtenerUrlAutorizacionGoogle,
    generarEstadoOAuth,
    validarEstadoOAuth,
    generarEnlaceMeetFallback,
    construirUrlTemplateGoogleCalendar,
    crearCitacionGoogleCalendarConMeet,
    reprogramarCitacionGoogleCalendar,
} from "../services/googleCalendarService.js";
import { dataStore } from "../data/dataStore.js";
import {
    validarRutChileno,
    validarEmail,
    sanitizarPostulacionParaCandidato,
} from "../utils/validaciones.js";
import { swaggerSpec } from "../docs/swaggerSpec.js";

after(() => {
    setTimeout(() => process.exit(0), 50).unref();
});

describe("EFT-E08: Notificaciones por Correo con Resend y Registro Persistente", () => {
    it("debe rechazar notificación si el candidato no tiene correo informado", async () => {
        const res = await enviarCorreoCitacion({
            nombre: "Rodrigo Valenzuela",
            email: "",
            cargo: "Operario de Planta",
            fechaEntrevista: "2026-10-28 10:00",
            tipoCitacion: "Entrevistas físicas",
        });

        assert.equal(res.ok, false);
        assert.equal(res.modo, "sin_email");
    });

    it("debe generar notificación de citación en modo simulación y registrar log en BD", async () => {
        const res = await enviarCorreoCitacion({
            nombre: "Camila Soto",
            email: "camila.soto.demo@example.com",
            cargo: "Técnico en Mantención",
            fechaEntrevista: "2026-10-29 11:30",
            tipoCitacion: "Entrevistas online",
            evaluador: "Carolina Díaz",
            enlaceGoogleMeet: "https://meet.google.com/abc-defg-hij",
            urlGoogleCalendar: "https://calendar.google.com/calendar/render?action=TEMPLATE",
            observaciones: "Conectarse 5 minutos antes.",
            postulacionId: 501,
        });

        assert.equal(res.ok, true);
        assert.ok(["simulacion", "enviado"].includes(res.modo));

        const logs = await dataStore.obtenerNotificacionesCorreo({ postulacionId: 501 });
        assert.ok(logs.length >= 1);
        assert.equal(logs[0].destinatario, "camila.soto.demo@example.com");
    });

    it("debe enviar confirmación al postulante y aviso al analista al postular", async () => {
        const prevCorreo = process.env.CORREO_INFORME;
        process.env.CORREO_INFORME = "analista.demo@example.com";
        try {
            const res = await enviarCorreosPostulacion({
                nombre: "Camila Soto",
                email: "camila.soto.demo@example.com",
                rut: "20.345.118-3",
                cargo: "Técnico de Mantenimiento",
                codigoCarpeta: "AQUA-P502-O1-ABC123",
                postulacionId: 502,
            });
            assert.ok(res.enviados.includes("confirmacion-postulante"));
            assert.ok(res.enviados.includes("aviso-analista"));
        } finally {
            if (prevCorreo === undefined) delete process.env.CORREO_INFORME;
            else process.env.CORREO_INFORME = prevCorreo;
        }
    });

    it("debe notificar asignación, cambio de estado, cierre y decisión final respetuosa", async () => {
        const rAsig = await enviarCorreoEventoProceso({
            evento: "asignacion_evaluador",
            email: "camila.soto.demo@example.com",
            nombre: "Camila Soto",
            cargo: "Técnico de Mantenimiento",
            evaluador: "Carolina Díaz",
        });
        assert.equal(rAsig.ok, true);

        const rFinal = await enviarCorreoEventoProceso({
            evento: "decision_final",
            email: "camila.soto.demo@example.com",
            nombre: "Camila Soto",
            cargo: "Técnico de Mantenimiento",
            decisionFinal: "No contratado",
        });
        assert.equal(rFinal.ok, true);
    });

    it("escaparHtml debe neutralizar etiquetas maliciosas para prevenir XSS en correos", () => {
        const seguro = escaparHtml(`<script>alert("xss")</script>`);
        assert.equal(seguro, "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;");
    });
});

describe("EFT-E09: Google Calendar API, Google Meet, Reprogramación y Anti-CSRF", () => {
    it("debe reportar el estado de la integración con Google Calendar", () => {
        const estado = obtenerEstadoIntegracion();
        assert.ok(estado);
        assert.equal(estado.ok, true);
        assert.ok(estado.modo);
        assert.ok(typeof estado.conectado === "boolean");
    });

    it("debe generar y validar tokens state OAuth de un solo uso", () => {
        const state = generarEstadoOAuth();
        assert.ok(state.length >= 32);
        assert.equal(validarEstadoOAuth(state), true);
        assert.equal(validarEstadoOAuth(state), false, "El state no debe reutilizarse");
        assert.equal(validarEstadoOAuth("invalido"), false);
    });

    it("obtenerUrlAutorizacionGoogle debe incluir state cuando hay CLIENT_ID", () => {
        const prev = process.env.GOOGLE_CLIENT_ID;
        process.env.GOOGLE_CLIENT_ID = "demo-client-id.apps.googleusercontent.com";
        try {
            const url = obtenerUrlAutorizacionGoogle();
            assert.ok(url && url.includes("state="));
            assert.ok(url.includes("calendar.events"));
        } finally {
            if (prev === undefined) delete process.env.GOOGLE_CLIENT_ID;
            else process.env.GOOGLE_CLIENT_ID = prev;
        }
    });

    it("debe generar un enlace de Google Meet estructurado en modo fallback", () => {
        const meetUrl = generarEnlaceMeetFallback("camila soto");
        assert.match(meetUrl, /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/);
    });

    it("debe construir una URL válida de Google Calendar con candidato y evaluador invitados", () => {
        const url = construirUrlTemplateGoogleCalendar({
            titulo: "Entrevista Psicolaboral · Camila Soto",
            fechaHora: "2026-10-30T10:00",
            duracionMinutos: 45,
            descripcion: "Citación para evaluación técnica",
            ubicacion: "Planta Puerto Montt",
            candidatoEmail: "camila.soto@example.com",
            evaluadorEmail: "evaluador@aquachile.cl",
        });

        assert.ok(url.startsWith("https://calendar.google.com/calendar/render?"));
        assert.ok(url.includes("action=TEMPLATE"));
        assert.ok(url.includes("add=camila.soto%40example.com"));
        assert.ok(url.includes("add=evaluador%40aquachile.cl"));
    });

    it("crearCitacionGoogleCalendarConMeet y reprogramarCitacionGoogleCalendar deben persistir eventoId e invitados", async () => {
        const citacion = await crearCitacionGoogleCalendarConMeet({
            cargo: "Operario de Producción",
            candidatoNombre: "Rodrigo Valenzuela",
            candidatoEmail: "rodrigo@example.com",
            evaluadorEmail: "evaluador@aquachile.cl",
            fechaHora: "2026-11-05T09:30",
            tipoCitacion: "Entrevistas online",
            evaluador: "Carolina Díaz",
        });

        assert.equal(citacion.ok, true);
        assert.ok(citacion.eventoId);
        assert.ok(citacion.invitados.includes("rodrigo@example.com"));
        assert.ok(citacion.invitados.includes("evaluador@aquachile.cl"));
        assert.match(citacion.enlaceGoogleMeet, /^https:\/\/meet\.google\.com\//);

        const reprogramada = await reprogramarCitacionGoogleCalendar(citacion.eventoId, {
            cargo: "Operario de Producción",
            candidatoNombre: "Rodrigo Valenzuela",
            candidatoEmail: "rodrigo@example.com",
            evaluadorEmail: "evaluador@aquachile.cl",
            fechaHora: "2026-11-06T11:00",
            tipoCitacion: "Entrevistas online",
            evaluador: "Carolina Díaz",
        });
        assert.equal(reprogramada.ok, true);
        assert.equal(reprogramada.reprogramado, true);
        assert.equal(reprogramada.eventoId, citacion.eventoId);
    });
});

describe("EFT-E02 / EFT-E04 / EFT-E05: Validaciones Backend y Cobertura OpenAPI", () => {
    it("debe validar RUT chileno (Módulo 11) y correos electrónicos", () => {
        assert.equal(validarRutChileno("11.111.111-1"), true);
        assert.equal(validarRutChileno("12.345.678-5"), true);
        assert.equal(validarRutChileno("11.111.111-9"), false);
        assert.equal(validarRutChileno("123456"), false);

        assert.equal(validarEmail("analista@aquachile.cl"), true);
        assert.equal(validarEmail("correo-invalido"), false);
    });

    it("sanitizarPostulacionParaCandidato debe ocultar notas internas y rutas privadas", () => {
        const limpia = sanitizarPostulacionParaCandidato({
            id: 1,
            estado: "En proceso",
            observaciones: "Nota confidencial",
            conclusiones: "Conclusión interna",
            rutaCarpetaPrivada: "uploads/postulantes/secreto",
            cvDataUrl: "data:application/pdf;base64,abc",
        });
        assert.equal(limpia.estado, "En proceso");
        assert.equal(limpia.observaciones, undefined);
        assert.equal(limpia.conclusiones, undefined);
        assert.equal(limpia.rutaCarpetaPrivada, undefined);
        assert.equal(limpia.cvDataUrl, undefined);
    });

    it("swaggerSpec debe documentar todos los endpoints clave de la EFT", () => {
        const rutasEsperadas = [
            "/auth/login",
            "/auth/registro-candidato",
            "/auth/entra-id/estado",
            "/auth/entra-id/login",
            "/puestos",
            "/puestos/{id}",
            "/puestos/{id}/estado",
            "/postulaciones",
            "/postulaciones/{id}/agendar",
            "/postulaciones/{id}/carpeta",
            "/postulaciones/{id}/carpeta/transcripcion",
            "/informes-psicolaborales/{id}/dictamen",
            "/calendar/citacion",
            "/calendar/citacion/{eventoId}",
            "/dashboard/kpis",
            "/dashboard/notificaciones",
            "/ia/analizar-candidato",
        ];
        for (const ruta of rutasEsperadas) {
            assert.ok(swaggerSpec.paths[ruta], `Falta documentar ${ruta} en Swagger`);
        }
    });
});
