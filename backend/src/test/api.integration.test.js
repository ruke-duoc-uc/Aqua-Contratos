/**
 * Suite de Pruebas de Integración HTTP End-to-End · Backend Aqua-Contratos (EFT-E12)
 * Levanta la aplicación Express real en un puerto efímero local y verifica:
 * autenticación JWT, RBAC, segregación por área, CRUD completo, carpetas privadas,
 * validación PDF/RUT/email, Resend con bitácora, Google Calendar/Meet, IA y manejo de errores.
 */
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { Duplex } from "node:stream";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import app from "../app.js";
import { dataStore } from "../data/dataStore.js";
import {
    generarEstadoOAuth,
    crearCitacionGoogleCalendarConMeet,
    consultarEventoGoogleCalendar,
} from "../services/googleCalendarService.js";
import { iaService } from "../services/iaService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.resolve(__dirname, "../../uploads/postulantes");

const PDF_VALIDO_DATAURL =
    "data:application/pdf;base64," + Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF").toString("base64");

let tokenAnalista;
let tokenEvaluador;
let tokenJefatura;
let tokenCandidato;
let candidatoSesionId;
let puestoCreadoId;
let postulacionPublicaId;
let postulacionAuthId;
let candidatoTestId;
let informeCreadoId;

/**
 * Ejecuta una petición HTTP completa en memoria contra la app Express (sin abrir puertos TCP).
 */
function dispatchExpress(ruta, { method = "GET", token = "", body } = {}) {
    return new Promise((resolve, reject) => {
        const payload = body !== undefined ? Buffer.from(JSON.stringify(body), "utf-8") : null;
        const headers = {};
        if (payload) {
            headers["content-type"] = "application/json";
            headers["content-length"] = String(payload.length);
        }
        if (token) headers.authorization = `Bearer ${token}`;

        const reqSocket = new Duplex({
            read() {},
            write(_chunk, _enc, cb) {
                cb();
            },
        });
        reqSocket.remoteAddress = "127.0.0.1";

        const req = new http.IncomingMessage(reqSocket);
        req.method = method;
        req.url = ruta;
        req.headers = headers;

        const outChunks = [];
        const resSocket = new Duplex({
            read() {},
            write(chunk, _enc, cb) {
                outChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
                cb();
            },
        });
        resSocket.cork = () => {};
        resSocket.uncork = () => {};

        const res = new http.ServerResponse(req);
        res.assignSocket(resSocket);

        res.on("finish", () => {
            const raw = Buffer.concat(outChunks);
            const sep = raw.indexOf("\r\n\r\n");
            const bodyBuf = sep !== -1 ? raw.subarray(sep + 4) : raw;
            const rawText = bodyBuf.toString("utf-8");
            const respHeaders = new Headers();
            for (const [k, v] of Object.entries(res.getHeaders())) {
                if (v !== undefined) respHeaders.set(k, Array.isArray(v) ? v.join(", ") : String(v));
            }
            let data = rawText;
            try {
                data = JSON.parse(rawText);
            } catch {
                // Mantener texto plano/HTML/binario
            }
            resolve({
                status: res.statusCode,
                headers: respHeaders,
                data,
                text: rawText,
                buffer: bodyBuf,
            });
        });
        res.on("error", reject);

        app(req, res);

        if (payload) req.push(payload);
        req.push(null);
    });
}

async function reqJson(ruta, opts = {}) {
    return dispatchExpress(ruta, opts);
}

before(async () => {
    process.env.NODE_ENV = "test";
    await dataStore.restablecerDatosDemo();
});

after(async () => {
    await dataStore.restablecerDatosDemo();
    if (fs.existsSync(UPLOADS_DIR)) {
        for (const entry of fs.readdirSync(UPLOADS_DIR)) {
            if (
                entry.includes("daniela_mendez") ||
                entry.includes("ricardo_tapia") ||
                entry.includes("candidato_999_") ||
                entry.startsWith("postulacion_AQUA-P")
            ) {
                fs.rmSync(path.join(UPLOADS_DIR, entry), { recursive: true, force: true });
            }
        }
    }
    setTimeout(() => process.exit(0), 50).unref();
});

describe("EFT-E04: Endpoints base, OpenAPI, 404 y 410 Gone", () => {
    it("GET /api y GET /api/docs.json deben responder 200 con metadatos y OpenAPI 3.0", async () => {
        const home = await reqJson("/api");
        assert.equal(home.status, 200);
        assert.equal(home.data.ok, true);
        assert.equal(home.headers.get("x-content-type-options"), "nosniff");

        const spec = await reqJson("/api/docs.json");
        assert.equal(spec.status, 200);
        assert.equal(spec.data.openapi, "3.0.0");
    });

    it("debe responder 404 en rutas inexistentes y 410 Gone en rutas legacy bloqueadas", async () => {
        const r404 = await reqJson("/api/no-existe-esta-ruta");
        assert.equal(r404.status, 404);

        const r410Cand = await reqJson("/api/candidatos", { method: "POST", body: {} });
        assert.equal(r410Cand.status, 410);

        const r410Sol = await reqJson("/api/solicitudes", { method: "POST", body: {} });
        assert.equal(r410Sol.status, 410);
    });
});

describe("EFT-E05: Autenticación JWT, Roles, Registro y Simulación Microsoft Entra ID", () => {
    it("debe validar credenciales en POST /api/auth/login y emitir tokens por rol", async () => {
        const rVacio = await reqJson("/api/auth/login", { method: "POST", body: {} });
        assert.equal(rVacio.status, 400);

        const rBad = await reqJson("/api/auth/login", {
            method: "POST",
            body: { identificador: "analista@aquachile.cl", password: "incorrecta" },
        });
        assert.equal(rBad.status, 401);

        const rAnalista = await reqJson("/api/auth/login", {
            method: "POST",
            body: { identificador: "analista@aquachile.cl", password: "password123" },
        });
        assert.equal(rAnalista.status, 200);
        tokenAnalista = rAnalista.data.datos.token;

        const rEval = await reqJson("/api/auth/login", {
            method: "POST",
            body: { identificador: "evaluador@aquachile.cl", password: "password123" },
        });
        assert.equal(rEval.status, 200);
        tokenEvaluador = rEval.data.datos.token;

        const rJefe = await reqJson("/api/auth/login", {
            method: "POST",
            body: { identificador: "jefe.mantenimiento@aquachile.cl", password: "password123" },
        });
        assert.equal(rJefe.status, 200);
        tokenJefatura = rJefe.data.datos.token;
    });

    it("debe exponer estado y flujo de simulación de Microsoft Entra ID y respetar bloqueo por env", async () => {
        const estado = await reqJson("/api/auth/entra-id/estado");
        assert.equal(estado.status, 200);
        assert.equal(estado.data.datos.proveedor, "Microsoft Entra ID");

        const sinEmail = await reqJson("/api/auth/entra-id/login", { method: "POST", body: {} });
        assert.equal(sinEmail.status, 400);

        const okEntra = await reqJson("/api/auth/entra-id/login", {
            method: "POST",
            body: { email: "analista@aquachile.cl" },
        });
        assert.equal(okEntra.status, 200);
        assert.ok(okEntra.data.datos.token);

        process.env.ALLOW_ENTRA_ID_SIMULATION = "false";
        const bloqueado = await reqJson("/api/auth/entra-id/login", {
            method: "POST",
            body: { email: "analista@aquachile.cl" },
        });
        delete process.env.ALLOW_ENTRA_ID_SIMULATION;
        assert.equal(bloqueado.status, 403);
    });

    it("debe validar RUT, correo y PDF al registrar candidato y permitir consultar /auth/me y /auth/usuarios", async () => {
        const badRut = await reqJson("/api/auth/registro-candidato", {
            method: "POST",
            body: {
                nombre: "Daniela Méndez",
                rut: "11.111.111-9",
                email: "daniela.mendez@example.com",
                password: "password123",
            },
        });
        assert.equal(badRut.status, 400);

        const badPdf = await reqJson("/api/auth/registro-candidato", {
            method: "POST",
            body: {
                nombre: "Daniela Méndez",
                rut: "11.111.111-1",
                email: "daniela.mendez@example.com",
                password: "password123",
                cv_pdf: "malware.exe",
                cvDataUrl: "data:application/octet-stream;base64,TVqQAAM=",
            },
        });
        assert.equal(badPdf.status, 400);

        const reg = await reqJson("/api/auth/registro-candidato", {
            method: "POST",
            body: {
                nombres: "Daniela",
                apellidos: "Méndez Paredes",
                rut: "11.111.111-1",
                email: "daniela.mendez@example.com",
                password: "password123",
                comuna: "Puerto Montt",
                especialidad: "Técnico de Mantenimiento",
                cv_pdf: "cv_daniela_mendez.pdf",
                cvDataUrl: PDF_VALIDO_DATAURL,
                consentimientoPrivacidad: true,
            },
        });
        assert.equal(reg.status, 201);
        tokenCandidato = reg.data.datos.token;
        candidatoSesionId = reg.data.datos.candidato.id;
        candidatoTestId = candidatoSesionId;
        assert.equal(reg.data.datos.candidato.consentimientoPrivacidad, true);

        const duplicado = await reqJson("/api/auth/registro-candidato", {
            method: "POST",
            body: {
                nombre: "Daniela Méndez",
                rut: "11.111.111-1",
                email: "daniela.mendez@example.com",
                password: "password123",
            },
        });
        assert.equal(duplicado.status, 409);

        const meBad = await reqJson("/api/auth/me", { token: "token-falso" });
        assert.equal(meBad.status, 401);

        const meOk = await reqJson("/api/auth/me", { token: tokenCandidato });
        assert.equal(meOk.status, 200);
        assert.equal(meOk.data.datos.usuario.rol, "candidato");

        const usersForbidden = await reqJson("/api/auth/usuarios", { token: tokenCandidato });
        assert.equal(usersForbidden.status, 403);

        const usersOk = await reqJson("/api/auth/usuarios", { token: tokenAnalista });
        assert.equal(usersOk.status, 200);
        assert.ok(usersOk.data.total > 0);
    });
});

describe("EFT-E06: Áreas, Etiquetas y Ciclo de Vida de Puestos de Trabajo", () => {
    it("debe listar áreas, etiquetas y gestionar ofertas (Borrador -> Abierto -> Pausado -> Cerrado)", async () => {
        const areas = await reqJson("/api/areas?busqueda=Mant");
        assert.equal(areas.status, 200);
        assert.ok(areas.data.total >= 1);

        const areaDetalle = await reqJson("/api/areas/1");
        assert.equal(areaDetalle.status, 200);
        const area404 = await reqJson("/api/areas/9999");
        assert.equal(area404.status, 404);

        const etiqList = await reqJson("/api/etiquetas");
        assert.equal(etiqList.status, 200);
        const etiqNew = await reqJson("/api/etiquetas", {
            method: "POST",
            token: tokenJefatura,
            body: { nombre: "Seguridad Industrial EFT" },
        });
        assert.equal(etiqNew.status, 201);

        const pBad = await reqJson("/api/puestos", {
            method: "POST",
            token: tokenJefatura,
            body: { titulo: "" },
        });
        assert.equal(pBad.status, 400);

        const pBorrador = await reqJson("/api/puestos", {
            method: "POST",
            token: tokenJefatura,
            body: {
                titulo: "Técnico Electromecánico EFT",
                planta: "Puerto Montt",
                familiaCargo: "Mantenimiento Industrial",
                modalidad: "Presencial",
                remuneracion: "$1.250.000 bruto",
                funciones: "Mantenimiento preventivo de bombas y tableros.",
                requisitos: "Título técnico nivel superior.",
                beneficios: "Seguro complementario y colación.",
                vacantes: 2,
                estado: "Borrador",
            },
        });
        assert.equal(pBorrador.status, 201);
        puestoCreadoId = pBorrador.data.datos.id;

        // Público NO puede ver ofertas en Borrador
        const pubBorrador = await reqJson(`/api/puestos/${puestoCreadoId}`);
        assert.equal(pubBorrador.status, 404);

        // Jefatura edita y publica la oferta
        const editado = await reqJson(`/api/puestos/${puestoCreadoId}`, {
            method: "PUT",
            token: tokenJefatura,
            body: { vacantes: 3, descripcion: "Actualizada con vacantes" },
        });
        assert.equal(editado.status, 200);

        const publicado = await reqJson(`/api/puestos/${puestoCreadoId}/estado`, {
            method: "PATCH",
            token: tokenJefatura,
            body: { estado: "Abierto" },
        });
        assert.equal(publicado.status, 200);

        const pubListado = await reqJson("/api/puestos?planta=Puerto%20Montt");
        assert.equal(pubListado.status, 200);
        assert.ok(pubListado.data.datos.some((p) => p.id === puestoCreadoId));

        const pubDetalle = await reqJson(`/api/puestos/${puestoCreadoId}`);
        assert.equal(pubDetalle.status, 200);
    });
});

describe("EFT-E07 / EFT-E08 / EFT-E09: Postulación Pública, Carpeta Privada, Resend y Calendar", () => {
    it("debe permitir postular sin login, crear carpeta privada única, validar transcripción y notificar vía Resend", async () => {
        const rutInvalido = await reqJson("/api/postulaciones", {
            method: "POST",
            body: {
                puestoTrabajoId: puestoCreadoId,
                nombre: "Ricardo Tapia",
                rut: "12.345.678-0",
                email: "ricardo.tapia@example.com",
            },
        });
        assert.equal(rutInvalido.status, 400);

        const postPub = await reqJson("/api/postulaciones", {
            method: "POST",
            body: {
                puestoTrabajoId: puestoCreadoId,
                nombre: "Ricardo Tapia Vargas",
                rut: "12.345.678-5",
                email: "ricardo.tapia@example.com",
                comuna: "Puerto Varas",
                cv_pdf: "cv_ricardo_tapia.pdf",
                cvDataUrl: PDF_VALIDO_DATAURL,
            },
        });
        assert.equal(postPub.status, 201);
        postulacionPublicaId = postPub.data.datos.id;
        assert.match(postPub.data.datos.codigoCarpeta, /^AQUA-P/);

        // Postulación con candidato autenticado
        const postAuth = await reqJson("/api/postulaciones", {
            method: "POST",
            token: tokenCandidato,
            body: {
                puestoTrabajoId: puestoCreadoId,
                candidatoId: candidatoSesionId,
                cv_pdf: "cv_daniela_mendez.pdf",
                cvDataUrl: PDF_VALIDO_DATAURL,
            },
        });
        assert.equal(postAuth.status, 201);
        postulacionAuthId = postAuth.data.datos.id;

        // Consulta de carpeta privada y descarga de CV
        const carpetaEmp = await reqJson(`/api/postulaciones/${postulacionAuthId}/carpeta`, {
            token: tokenEvaluador,
        });
        assert.equal(carpetaEmp.status, 200);
        assert.equal(carpetaEmp.data.datos.existe, true);

        const cvDescarga = await dispatchExpress(
            `/api/postulaciones/${postulacionAuthId}/carpeta/cv`,
            { token: tokenEvaluador }
        );
        assert.equal(cvDescarga.status, 200);

        // Transcripción sin autorización debe fallar (400), con autorización debe persistirse (200) y descargarse
        const txSinAut = await reqJson(`/api/postulaciones/${postulacionAuthId}/carpeta/transcripcion`, {
            method: "POST",
            token: tokenEvaluador,
            body: { contenido: "Notas preliminares", autorizacionTranscripcion: false },
        });
        assert.equal(txSinAut.status, 400);

        const txOk = await reqJson(`/api/postulaciones/${postulacionAuthId}/carpeta/transcripcion`, {
            method: "POST",
            token: tokenEvaluador,
            body: {
                contenido: "Candidata demuestra dominio técnico en tableros eléctricos.",
                autorizacionTranscripcion: true,
            },
        });
        assert.equal(txOk.status, 200);

        const txDescarga = await dispatchExpress(
            `/api/postulaciones/${postulacionAuthId}/carpeta/transcripcion`,
            { token: tokenEvaluador }
        );
        assert.equal(txDescarga.status, 200);
        assert.match(txDescarga.text, /Autorización explícita: SI/);
    });

    it("debe agendar, reprogramar, validar respuesta de candidato (anti-IDOR), evaluar y decidir contratación", async () => {
        // Cambio de estado Kanban
        const est = await reqJson(`/api/postulaciones/${postulacionAuthId}/estado`, {
            method: "PATCH",
            token: tokenAnalista,
            body: { estado: "En proceso", evaluadorAsignado: "Carolina Díaz Núñez" },
        });
        assert.equal(est.status, 200);

        // Agendar entrevista inicial
        const ag1 = await reqJson(`/api/postulaciones/${postulacionAuthId}/agendar`, {
            method: "PATCH",
            token: tokenEvaluador,
            body: {
                fechaEntrevista: "2026-12-20T10:00",
                tipoCitacion: "Entrevistas online",
                evaluadorAsignado: "Carolina Díaz Núñez",
                observaciones: "Traer certificados.",
            },
        });
        assert.equal(ag1.status, 200);
        const eventoId1 = ag1.data.calendar.eventoId;
        assert.ok(eventoId1);
        assert.equal(ag1.data.calendar.reprogramado, false);

        // Reprogramar manteniendo mismo eventoId
        const ag2 = await reqJson(`/api/postulaciones/${postulacionAuthId}/agendar`, {
            method: "PATCH",
            token: tokenEvaluador,
            body: {
                fechaEntrevista: "2026-12-21T15:30",
                tipoCitacion: "Entrevistas online",
                evaluadorAsignado: "Carolina Díaz Núñez",
            },
        });
        assert.equal(ag2.status, 200);
        assert.equal(ag2.data.calendar.reprogramado, true);
        assert.equal(ag2.data.calendar.eventoId, eventoId1);

        // Anti-IDOR: candidato autenticado NO puede responder la postulación pública de Ricardo
        const idorResp = await reqJson(`/api/postulaciones/${postulacionPublicaId}/respuesta-candidato`, {
            method: "PATCH",
            token: tokenCandidato,
            body: { respuesta: "Aceptada" },
        });
        assert.equal(idorResp.status, 403);

        // Candidato confirma su propia entrevista
        const respPropia = await reqJson(`/api/postulaciones/${postulacionAuthId}/respuesta-candidato`, {
            method: "PATCH",
            token: tokenCandidato,
            body: { respuesta: "Aceptada" },
        });
        assert.equal(respPropia.status, 200);

        // Evaluación por evaluador (sincroniza informe y candidato)
        const evalOk = await reqJson(`/api/postulaciones/${postulacionAuthId}/evaluacion`, {
            method: "PATCH",
            token: tokenEvaluador,
            body: {
                dictamenPsicologico: "Recomendable",
                conclusiones: "Excelente desempeño técnico y conductual.",
                fortalezas: ["Trabajo en equipo"],
            },
        });
        assert.equal(evalOk.status, 200);

        // Decisión final
        const decOk = await reqJson(`/api/postulaciones/${postulacionAuthId}/decision-final`, {
            method: "PATCH",
            token: tokenJefatura,
            body: { decisionFinal: "Contratado" },
        });
        assert.equal(decOk.status, 200);

        // Verificar bitácora persistente de Resend
        const notif = await reqJson("/api/dashboard/notificaciones", { token: tokenAnalista });
        assert.equal(notif.status, 200);
        assert.ok(notif.data.resumen.total >= 3);
    });
});

describe("EFT-E04 / EFT-E10: Candidatos, Informes, Solicitudes, Dashboard, Calendar y IA", () => {
    it("debe operar CRUD de candidatos, documentos PDF, informes psicolaborales y solicitudes", async () => {
        const listCand = await reqJson("/api/candidatos", { token: tokenAnalista });
        assert.equal(listCand.status, 200);

        const detCand = await reqJson(`/api/candidatos/${candidatoTestId}`, { token: tokenCandidato });
        assert.equal(detCand.status, 200);

        const updCand = await reqJson(`/api/candidatos/${candidatoTestId}`, {
            method: "PUT",
            token: tokenCandidato,
            body: {
                telefono: "+56 9 7777 8888",
                estado: "Finalizado", // Debe ignorarse por seguridad para candidatos
                documentos: [
                    {
                        nombre: "Certificado SEC",
                        archivo: "certificado_sec.pdf",
                        dataUrl: PDF_VALIDO_DATAURL,
                    },
                ],
            },
        });
        assert.equal(updCand.status, 200);
        assert.equal(updCand.data.datos.telefono, "+56 9 7777 8888");

        const docPdf = await dispatchExpress(
            `/api/candidatos/${candidatoTestId}/documentos/certificado_sec.pdf`,
            { token: tokenCandidato }
        );
        assert.equal(docPdf.status, 200);

        // Informes psicolaborales: crear, preguntar, responder, dictaminar, cerrar y rechazar respuesta en cerrado
        const infCrear = await reqJson("/api/informes-psicolaborales", {
            method: "POST",
            token: tokenJefatura,
            body: {
                candidatoId: candidatoTestId,
                candidatoNombre: "Daniela Méndez Paredes",
                puestoTrabajoId: puestoCreadoId,
                postulacionId: postulacionAuthId,
                urgencia: "Alta",
                preguntas: ["¿Cuenta con disponibilidad para turnos rotativos?"],
            },
        });
        assert.equal(infCrear.status, 201);
        informeCreadoId = infCrear.data.datos.id;

        const infDet = await reqJson(`/api/informes-psicolaborales/${informeCreadoId}`, {
            token: tokenJefatura,
        });
        assert.equal(infDet.status, 200);

        const infPreg = await reqJson(`/api/informes-psicolaborales/${informeCreadoId}/preguntas`, {
            method: "POST",
            token: tokenJefatura,
            body: { texto: "¿Posee certificación vigente?" },
        });
        assert.equal(infPreg.status, 200);
        const preguntaId = infPreg.data.datos.preguntas[0].id;

        const resp404 = await reqJson(
            `/api/informes-psicolaborales/${informeCreadoId}/preguntas/999999/respuestas`,
            { method: "POST", token: tokenAnalista, body: { texto: "No existe" } }
        );
        assert.equal(resp404.status, 404);

        const respOk = await reqJson(
            `/api/informes-psicolaborales/${informeCreadoId}/preguntas/${preguntaId}/respuestas`,
            { method: "POST", token: tokenAnalista, body: { texto: "Sí, validado en entrevista." } }
        );
        assert.equal(respOk.status, 200);

        const dictOk = await reqJson(`/api/informes-psicolaborales/${informeCreadoId}/dictamen`, {
            method: "PATCH",
            token: tokenEvaluador,
            body: { dictamen: "Recomendable", conclusiones: "Adecuada al perfil." },
        });
        assert.equal(dictOk.status, 200);

        const cerrarInf = await reqJson(`/api/informes-psicolaborales/${informeCreadoId}/estado`, {
            method: "PATCH",
            token: tokenJefatura,
            body: { estado: "Cerrado" },
        });
        assert.equal(cerrarInf.status, 200);

        const respCerrado = await reqJson(
            `/api/informes-psicolaborales/${informeCreadoId}/preguntas/${preguntaId}/respuestas`,
            { method: "POST", token: tokenEvaluador, body: { texto: "Intento tardío" } }
        );
        assert.equal(respCerrado.status, 409);

        // Solicitudes y KPIs Dashboard
        const solJefe = await reqJson("/api/solicitudes", { token: tokenJefatura });
        assert.equal(solJefe.status, 200);

        const solEst = await reqJson(`/api/solicitudes/${candidatoTestId}/estado`, {
            method: "PATCH",
            token: tokenAnalista,
            body: { estado: "En proceso" },
        });
        assert.equal(solEst.status, 200);

        const solEval = await reqJson(`/api/solicitudes/${candidatoTestId}/evaluacion`, {
            method: "PATCH",
            token: tokenEvaluador,
            body: { resultadoPsicologico: "Recomendable", conclusiones: "Evaluación completa." },
        });
        assert.equal(solEval.status, 200);

        const kpis = await reqJson("/api/dashboard/kpis", { token: tokenJefatura });
        assert.equal(kpis.status, 200);
        assert.ok(Array.isArray(kpis.data.datos.cargaPorEvaluador));

        const catalogos = await reqJson("/api/dashboard/catalogos");
        assert.equal(catalogos.status, 200);

        // Limpieza: eliminar puesto y candidato de prueba
        const delPuesto = await reqJson(`/api/puestos/${puestoCreadoId}`, {
            method: "DELETE",
            token: tokenJefatura,
        });
        assert.equal(delPuesto.status, 200);

        const delCand = await reqJson(`/api/candidatos/${candidatoTestId}`, {
            method: "DELETE",
            token: tokenAnalista,
        });
        assert.equal(delCand.status, 200);
    });

    it("debe operar endpoints de Calendar (incluyendo OAuth callback seguro) y de IA con transparencia", async () => {
        const calEst = await reqJson("/api/calendar/estado", { token: tokenAnalista });
        assert.equal(calEst.status, 200);

        const calCit = await reqJson("/api/calendar/citacion", {
            method: "POST",
            token: tokenAnalista,
            body: {
                cargo: "Técnico Eléctrico",
                candidatoNombre: "Daniela Méndez",
                candidatoEmail: "daniela.mendez@example.com",
                fechaHora: "2026-12-22T11:00",
                tipoCitacion: "Entrevistas online",
            },
        });
        assert.equal(calCit.status, 200);
        const evId = calCit.data.eventoId;

        const calReprog = await reqJson(`/api/calendar/citacion/${evId}`, {
            method: "PATCH",
            token: tokenAnalista,
            body: { fechaHora: "2026-12-23T14:00", tipoCitacion: "Entrevistas online" },
        });
        assert.equal(calReprog.status, 200);
        assert.equal(calReprog.data.reprogramado, true);

        const calGet = await reqJson(`/api/calendar/citacion/${evId}`, { token: tokenAnalista });
        assert.equal(calGet.status, 200);

        // Callback OAuth: XSS escapado en error y rechazo de state inválido
        const cbErr = await reqJson("/api/calendar/oauth2callback?error=%3Cscript%3Ealert(1)%3C/script%3E");
        assert.equal(cbErr.status, 400);
        assert.ok(!String(cbErr.data).includes("<script>"));

        const cbBadState = await reqJson("/api/calendar/oauth2callback?code=abc&state=invalido");
        assert.equal(cbBadState.status, 400);

        // Simular intercambio OAuth exitoso y consulta Calendar API v3 con mock de fetch
        const originalFetch = global.fetch;
        const prevCid = process.env.GOOGLE_CLIENT_ID;
        const prevSec = process.env.GOOGLE_CLIENT_SECRET;
        const prevGem = process.env.GEMINI_API_KEY;
        process.env.GOOGLE_CLIENT_ID = "mock-client-id";
        process.env.GOOGLE_CLIENT_SECRET = "mock-client-secret";
        process.env.GEMINI_API_KEY = "mock-gemini-key";

        const stateValido = generarEstadoOAuth();
        global.fetch = async (url, opts) => {
            const u = String(url);
            if (u.includes("oauth2.googleapis.com/token")) {
                return new Response(
                    JSON.stringify({ access_token: "ya29.mock", refresh_token: "1//mock_refresh", expires_in: 3600 }),
                    { status: 200, headers: { "Content-Type": "application/json" } }
                );
            }
            if (u.includes("googleapis.com/calendar/v3/calendars/primary/events")) {
                if (opts?.method === "POST" || opts?.method === "PATCH") {
                    return new Response(
                        JSON.stringify({
                            id: "gcal_real_123",
                            htmlLink: "https://calendar.google.com/event?eid=123",
                            hangoutLink: "https://meet.google.com/abc-defg-hij",
                        }),
                        { status: 200, headers: { "Content-Type": "application/json" } }
                    );
                }
                return new Response(
                    JSON.stringify({
                        id: "gcal_real_123",
                        status: "confirmed",
                        htmlLink: "https://calendar.google.com/event?eid=123",
                        hangoutLink: "https://meet.google.com/abc-defg-hij",
                        attendees: [{ email: "daniela.mendez@example.com", responseStatus: "accepted" }],
                    }),
                    { status: 200, headers: { "Content-Type": "application/json" } }
                );
            }
            if (u.includes("generativelanguage.googleapis.com")) {
                return new Response(
                    JSON.stringify({
                        candidates: [
                            {
                                content: {
                                    parts: [
                                        {
                                            text: JSON.stringify({
                                                afinidadPorcentaje: 88,
                                                nivelAfinidad: "Alto",
                                                resumenPerfil: "Perfil técnico sólido.",
                                                fortalezasDetectadas: ["Experiencia en planta"],
                                                puntosAIndagar: ["Disponibilidad de turnos"],
                                                preguntasEntrevistaSugeridas: ["P1", "P2", "P3", "P4"],
                                            }),
                                        },
                                    ],
                                },
                            },
                        ],
                    }),
                    { status: 200, headers: { "Content-Type": "application/json" } }
                );
            }
            return originalFetch(url, opts);
        };

        try {
            const cbOk = await reqJson(`/api/calendar/oauth2callback?code=mock_code&state=${stateValido}`);
            assert.equal(cbOk.status, 200);
            assert.ok(!String(cbOk.data).includes("1//mock_refresh"), "No debe exponer refreshToken en HTML");

            const liveCal = await crearCitacionGoogleCalendarConMeet({
                cargo: "Técnico",
                candidatoNombre: "Daniela Méndez",
                candidatoEmail: "daniela.mendez@example.com",
                evaluadorEmail: "evaluador@aquachile.cl",
                fechaHora: "2026-12-24T10:00",
                tipoCitacion: "Entrevistas online",
            });
            assert.equal(liveCal.modo, "google_calendar_api");
            assert.equal(liveCal.eventoId, "gcal_real_123");

            const livePatch = await crearCitacionGoogleCalendarConMeet({
                cargo: "Técnico",
                candidatoNombre: "Daniela Méndez",
                candidatoEmail: "daniela.mendez@example.com",
                fechaHora: "2026-12-25T10:00",
                tipoCitacion: "Entrevistas online",
                eventoIdExistente: "gcal_real_123",
            });
            assert.equal(livePatch.reprogramado, true);

            const liveConsulta = await consultarEventoGoogleCalendar("gcal_real_123");
            assert.equal(liveConsulta.existeRemoto, true);

            const liveIa = await iaService.analizarCandidato({
                candidatoId: 1,
                nombre: "Daniela Méndez",
                especialidad: "Técnico Eléctrico",
                cargoPostulado: "Técnico de Mantenimiento",
            });
            assert.equal(liveIa.motor, "gemini_api_en_vivo");
            assert.equal(liveIa.transparencia.revisionHumanaObligatoria, true);
        } finally {
            global.fetch = originalFetch;
            if (prevCid === undefined) delete process.env.GOOGLE_CLIENT_ID;
            else process.env.GOOGLE_CLIENT_ID = prevCid;
            if (prevSec === undefined) delete process.env.GOOGLE_CLIENT_SECRET;
            else process.env.GOOGLE_CLIENT_SECRET = prevSec;
            if (prevGem === undefined) delete process.env.GEMINI_API_KEY;
            else process.env.GEMINI_API_KEY = prevGem;
        }

        const iaEst = await reqJson("/api/ia/estado");
        assert.equal(iaEst.status, 200);

        const iaPost = await reqJson("/api/ia/analizar-candidato", {
            method: "POST",
            token: tokenAnalista,
            body: {
                nombre: "Postulante Demo",
                especialidad: "General",
                experienciaLaboral: "",
                cargoPostulado: "Operario",
            },
        });
        assert.equal(iaPost.status, 200);
        assert.equal(iaPost.data.nivelAfinidad, "Con reservas");
        assert.equal(iaPost.data.transparencia.descarteAutomaticoPermitido, false);
    });

    it("debe validar casos borde de errores 400/403/404 y segregación inter-áreas entre jefaturas", async () => {
        // Login de Jefatura Área 1 (Sistemas y TI) para validar bloqueo sobre Área 3 (Mantenimiento)
        const rJefeTi = await reqJson("/api/auth/login", {
            method: "POST",
            body: { identificador: "jefe@aquachile.cl", password: "password123" },
        });
        assert.equal(rJefeTi.status, 200);
        const tokenJefeTi = rJefeTi.data.datos.token;

        // Crear oferta en Área 3 y verificar que Jefe Área 1 recibe 403 al consultar/editar/cambiar estado/eliminar
        const pArea3 = await reqJson("/api/puestos", {
            method: "POST",
            token: tokenJefatura,
            body: {
                titulo: "Soldador Industrial EFT",
                planta: "Castro",
                familiaCargo: "Mantenimiento Industrial",
                estado: "Abierto",
            },
        });
        assert.equal(pArea3.status, 201);
        const idArea3 = pArea3.data.datos.id;

        assert.equal((await reqJson(`/api/puestos/${idArea3}`, { token: tokenJefeTi })).status, 403);
        assert.equal((await reqJson(`/api/puestos/${idArea3}`, { method: "PUT", token: tokenJefeTi, body: { vacantes: 5 } })).status, 403);
        assert.equal((await reqJson(`/api/puestos/${idArea3}/estado`, { method: "PATCH", token: tokenJefeTi, body: { estado: "Cerrado" } })).status, 403);
        assert.equal((await reqJson(`/api/puestos/${idArea3}`, { method: "DELETE", token: tokenJefeTi })).status, 403);

        // Validaciones 400 y 404 en puestos, solicitudes, candidatos, informes, etiquetas y postulaciones
        assert.equal((await reqJson("/api/puestos/99999", { token: tokenJefatura })).status, 404);
        assert.equal((await reqJson("/api/puestos/99999", { method: "PUT", token: tokenJefatura, body: {} })).status, 404);
        assert.equal((await reqJson(`/api/puestos/${idArea3}/estado`, { method: "PATCH", token: tokenJefatura, body: { estado: "Invalido" } })).status, 400);
        assert.equal((await reqJson("/api/puestos", { method: "POST", token: tokenJefatura, body: { titulo: "X" } })).status, 400);
        assert.equal((await reqJson("/api/puestos", { method: "POST", token: tokenJefatura, body: { titulo: "X", planta: "Y" } })).status, 400);
        assert.equal((await reqJson("/api/puestos", { method: "POST", token: tokenJefatura, body: { titulo: "X", planta: "Y", familiaCargo: "Z", estado: "Malo" } })).status, 400);
        assert.equal((await reqJson(`/api/puestos/${idArea3}`, { method: "DELETE", token: tokenJefatura })).status, 200);

        assert.equal((await reqJson("/api/solicitudes", { token: tokenAnalista })).status, 200);
        assert.equal((await reqJson("/api/solicitudes/1", { token: tokenAnalista })).status, 200);
        assert.equal((await reqJson("/api/solicitudes/99999", { token: tokenAnalista })).status, 404);
        assert.equal((await reqJson("/api/solicitudes/1/estado", { method: "PATCH", token: tokenAnalista, body: {} })).status, 400);
        assert.equal((await reqJson("/api/solicitudes/1/estado", { method: "PATCH", token: tokenAnalista, body: { estado: "Invalido" } })).status, 400);
        assert.equal((await reqJson("/api/solicitudes/1/evaluacion", { method: "PATCH", token: tokenEvaluador, body: {} })).status, 400);
        assert.equal((await reqJson("/api/solicitudes/1/evaluacion", { method: "PATCH", token: tokenEvaluador, body: { resultadoPsicologico: "Invalido" } })).status, 400);

        assert.equal((await reqJson("/api/candidatos/99999", { token: tokenAnalista })).status, 404);
        assert.equal((await reqJson("/api/candidatos/99999", { method: "PUT", token: tokenAnalista, body: { telefono: "123" } })).status, 404);
        assert.equal((await reqJson("/api/candidatos/1", { method: "PUT", token: tokenAnalista, body: { rut: "11.111.111-9" } })).status, 400);
        assert.equal((await reqJson("/api/candidatos/1", { method: "PUT", token: tokenAnalista, body: { email: "mal-email" } })).status, 400);
        assert.equal((await reqJson("/api/candidatos/1/cv", { token: tokenAnalista })).status, 200);
        assert.equal((await reqJson("/api/candidatos/1/documentos/no_existe.pdf", { token: tokenAnalista })).status, 404);
        assert.equal((await reqJson("/api/candidatos/99999", { method: "DELETE", token: tokenAnalista })).status, 404);

        assert.equal((await reqJson("/api/informes-psicolaborales", { token: tokenAnalista })).status, 200);
        assert.equal((await reqJson("/api/informes-psicolaborales/99999", { token: tokenAnalista })).status, 404);
        assert.equal((await reqJson("/api/informes-psicolaborales/1/dictamen", { method: "PATCH", token: tokenEvaluador, body: { dictamen: "Invalido" } })).status, 400);
        assert.equal((await reqJson("/api/informes-psicolaborales/1/preguntas", { method: "POST", token: tokenJefatura, body: { texto: "" } })).status, 400);
        assert.equal((await reqJson("/api/informes-psicolaborales/1/estado", { method: "PATCH", token: tokenJefatura, body: { estado: "Invalido" } })).status, 400);

        assert.equal((await reqJson("/api/postulaciones", { token: tokenAnalista })).status, 200);
        assert.equal((await reqJson("/api/postulaciones/99999", { token: tokenAnalista })).status, 404);
        assert.equal((await reqJson("/api/postulaciones/1/estado", { method: "PATCH", token: tokenAnalista, body: {} })).status, 400);
        assert.equal((await reqJson("/api/postulaciones/1/estado", { method: "PATCH", token: tokenAnalista, body: { estado: "NoValido" } })).status, 400);
        assert.equal((await reqJson("/api/postulaciones/1/agendar", { method: "PATCH", token: tokenAnalista, body: {} })).status, 400);
        assert.equal((await reqJson("/api/postulaciones/1/evaluacion", { method: "PATCH", token: tokenEvaluador, body: {} })).status, 400);
        assert.equal((await reqJson("/api/postulaciones/1/decision-final", { method: "PATCH", token: tokenAnalista, body: { decisionFinal: "Otro" } })).status, 400);
        assert.equal((await reqJson("/api/postulaciones/99999/carpeta", { token: tokenAnalista })).status, 404);

        assert.equal((await reqJson("/api/etiquetas", { method: "POST", token: tokenAnalista, body: { nombre: "" } })).status, 400);
        assert.equal((await reqJson("/api/calendar/citacion", { method: "POST", token: tokenAnalista, body: {} })).status, 400);
        assert.equal((await reqJson("/api/calendar/citacion/local-1", { method: "PATCH", token: tokenAnalista, body: {} })).status, 400);
        assert.equal((await reqJson("/api/dashboard/reset-demo", { method: "POST", token: tokenAnalista })).status, 200);
    });
});
