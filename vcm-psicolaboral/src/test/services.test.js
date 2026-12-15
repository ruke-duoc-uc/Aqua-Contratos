import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { api } from "../services/api";
import {
    esCorreoCorporativoAquaChile,
    obtenerSesionEmpleado,
    guardarSesionEmpleado,
    cerrarSesionEmpleado,
    iniciarSesionEmpleado,
    iniciarSesionEntraId,
} from "../services/empleadosStorage";
import {
    normalizarCandidato,
    cargarCandidatosGlobales,
    guardarCandidatosGlobales,
    registrarPostulanteGlobal,
    actualizarDatosPersonalesCandidato,
    obtenerSesionPostulante,
    guardarSesionPostulante,
    cerrarSesionPostulante,
    iniciarSesionPostulante,
} from "../services/candidatosStorage";
import {
    cargarPuestosGlobales,
    registrarPuestoGlobal,
    actualizarPuestoGlobal,
    actualizarEstadoPuestoGlobal,
    eliminarPuestoGlobal,
    sincronizarPuestosConRemotos,
    cargarEtiquetasGlobales,
    guardarEtiquetasGlobales,
} from "../services/puestosStorage";
import {
    normalizarPostulacion,
    cargarPostulacionesGlobales,
    guardarPostulacionesGlobales,
    crearPostulacionGlobal,
    actualizarFasePostulacion,
    actualizarPostulacionGlobal,
} from "../services/postulacionesStorage";
import {
    cargarInformesIniciales,
    guardarInformesLocal,
} from "../services/informesStorage";
import { abrirCvDocumento, abrirDocumentoPdf } from "../utils/visorCv";
import {
    construirUrlGoogleCalendar,
    generarEnlaceGoogleMeet,
    cargarFechasEspecialesCalendario,
    registrarFechaEspecialCalendario,
    eliminarFechaEspecialCalendario,
} from "../utils/googleCalendar";
import {
    obtenerNombreAreaPorId,
    obtenerAreaIdPorFamilia,
    normalizarDictamen,
    obtenerConfigDictamen,
} from "../utils/constantes";
import { validarRutCompleto, calcularEdad } from "../utils/calcularRut";

describe("Servicios Frontend: api.js, storages y utilidades (EFT-E12)", () => {
    beforeEach(() => {
        localStorage.clear();
        window.history.pushState({}, "", "/analista");
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it("debe ejecutar todos los métodos HTTP de api.js inyectando JWT según ruta y manejando descargas/errores", async () => {
        localStorage.setItem(
            "aqua_sesion_empleado",
            JSON.stringify({ token: "jwt-empleado-test", usuario: { rol: "analista" } })
        );
        localStorage.setItem(
            "aqua_contratos_sesion_postulante_v1",
            JSON.stringify({ token: "jwt-postulante-test", usuario: { rol: "candidato" } })
        );

        const fetchMock = vi.fn(async (url) => {
            if (String(url).includes("/cv") || String(url).includes("/documentos/") || String(url).includes("/transcripcion")) {
                return new Response(new Blob(["%PDF-1.4"], { type: "application/pdf" }), { status: 200 });
            }
            return new Response(JSON.stringify({ ok: true, datos: { id: 1 }, resumen: { total: 1 } }), {
                status: 200,
                headers: { "Content-Type": "application/json" },
            });
        });
        vi.stubGlobal("fetch", fetchMock);
        vi.stubGlobal("URL", {
            createObjectURL: vi.fn(() => "blob:mock-url"),
            revokeObjectURL: vi.fn(),
        });

        await api.checkHealth();
        await api.getUsuarios();
        await api.login({ identificador: "analista@aquachile.cl", password: "password123" });
        await api.registroCandidato({ nombre: "Test", rut: "11.111.111-1", email: "t@example.com", password: "password123" });
        await api.getEstadoEntraId();
        await api.loginEntraId("analista@aquachile.cl");
        await api.getPuestos({ busqueda: "tec", planta: "Puerto Montt", familiaCargo: "Mantenimiento", estado: "Abierto" });
        await api.getPuestoPorId(1);
        await api.crearPuesto({ titulo: "T1" });
        await api.actualizarPuesto(1, { vacantes: 2 });
        await api.cambiarEstadoPuesto(1, "Cerrado");
        await api.eliminarPuesto(1);
        await api.getEtiquetas();
        await api.crearEtiqueta("Liderazgo");
        await api.getPostulaciones({ candidatoId: 1, puestoTrabajoId: 2, estado: "En proceso", evaluador: "Carolina" });
        await api.getPostulacionPorId(1);
        await api.crearPostulacion({ puestoTrabajoId: 1 });
        await api.cambiarEstadoPostulacion(1, "En proceso");
        await api.agendarEntrevistaPostulacion(1, { fechaEntrevista: "2026-12-20T10:00", evaluadorEmail: "evaluador@aquachile.cl" });
        await api.responderCandidatoPostulacion(1, { respuesta: "Aceptada" });
        await api.guardarEvaluacionPostulacion(1, { dictamenPsicologico: "Recomendable" });
        await api.decidirContratacionPostulacion(1, "Contratado");
        await api.getCarpetaPostulacion(1);
        await api.guardarTranscripcionPostulacion(1, { contenido: "Notas", autorizacionTranscripcion: true });
        await api.getCandidatos({ busqueda: "luis", planta: "Puerto Montt" });
        await api.getCandidatoPorId(1);
        await api.crearCandidato({ nombre: "A" });
        await api.actualizarCandidato(1, { telefono: "123" });
        await api.eliminarCandidato(1);
        await api.getSolicitudes({ busqueda: "a", estado: "Pendiente", planta: "Castro", evaluador: "Carolina" });
        await api.getSolicitudPorId(1);
        await api.crearSolicitud({ cargo: "Op" });
        await api.cambiarEstadoSolicitud(1, "En proceso");
        await api.guardarEvaluacionSolicitud(1, { resultadoPsicologico: "Recomendable" });
        await api.getKPIs();
        await api.getNotificacionesCorreo({ postulacionId: 1, candidatoId: 1, limite: 10 });
        await api.getCatalogos();
        await api.resetDemo();
        await api.getSolicitudesInforme({ busqueda: "a", estado: "Abierta", candidatoId: 1, puestoTrabajoId: 1, urgencia: "Alta", tipo: "candidato" });
        await api.getSolicitudInformePorId(1);
        await api.crearSolicitudInforme({ candidatoId: 1 });
        await api.agregarPreguntaInforme(1, { texto: "¿Disponible?", creadaPor: "Jefe" });
        await api.agregarRespuestaInforme(1, 10, { autor: "Analista", rol: "analista", texto: "Sí" });
        await api.cambiarEstadoSolicitudInforme(1, "Cerrada");
        await api.actualizarDictamenInforme(1, { dictamen: "Recomendable" });
        await api.getAreas({ busqueda: "Mant" });
        await api.getAreaPorId(1);
        await api.getEstadoCalendar();
        await api.getUrlAuthCalendar();
        await api.crearCitacionCalendar({ fechaHora: "2026-12-20T10:00" });
        await api.reprogramarCitacionCalendar("ev-1", { fechaHora: "2026-12-21T10:00" });
        await api.consultarCitacionCalendar("ev-1");
        await api.analizarCandidatoConIa({ candidatoId: 1 });
        await api.descargarCvCandidato(1, "cv.pdf");
        await api.descargarDocumentoCandidato(1, "lic.pdf");
        await api.descargarTranscripcionPostulacion(1);

        expect(fetchMock).toHaveBeenCalled();

        // Aislamiento de token en ruta /candidato
        window.history.pushState({}, "", "/candidato");
        await api.getPostulaciones();
        const ultimaLlamada = fetchMock.mock.calls.at(-1);
        expect(ultimaLlamada[1].headers.Authorization).toBe("Bearer jwt-postulante-test");

        // Error HTTP en request y en fetchArchivoAutenticado
        fetchMock.mockResolvedValueOnce(
            new Response(JSON.stringify({ mensaje: "Sin permisos" }), { status: 403 })
        );
        await expect(api.getKPIs()).rejects.toThrow("Sin permisos");

        fetchMock.mockResolvedValueOnce(
            new Response(JSON.stringify({ mensaje: "Archivo no encontrado" }), { status: 404 })
        );
        await expect(api.fetchArchivoAutenticado("/api/candidatos/99/cv")).rejects.toThrow("Archivo no encontrado");
    });

    it("debe operar empleadosStorage con backend, fallback local y Microsoft Entra ID", async () => {
        expect(esCorreoCorporativoAquaChile("analista@aquachile.cl")).toBe(true);
        expect(esCorreoCorporativoAquaChile("usuario@gmail.com")).toBe(false);

        vi.stubGlobal(
            "fetch",
            vi.fn(async () => new Response(JSON.stringify({ mensaje: "Servidor caído" }), { status: 502 }))
        );

        await expect(iniciarSesionEmpleado({ email: "otro@gmail.com", password: "password123" })).rejects.toThrow();

        const sesionLocal = await iniciarSesionEmpleado({
            email: "analista@aquachile.cl",
            password: "password123",
        });
        expect(sesionLocal.usuario.rol).toBe("analista");
        expect(obtenerSesionEmpleado().usuario.email).toBe("analista@aquachile.cl");

        const sesionEntra = await iniciarSesionEntraId({ email: "jefe.mantenimiento@aquachile.cl" });
        expect(sesionEntra.usuario.rol).toBe("jefatura");

        guardarSesionEmpleado(sesionEntra);
        cerrarSesionEmpleado();
        expect(obtenerSesionEmpleado()).toBeNull();
    });

    it("debe operar candidatosStorage, puestosStorage, postulacionesStorage e informesStorage", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => new Response(JSON.stringify({ mensaje: "Offline" }), { status: 503 }))
        );

        const cands = cargarCandidatosGlobales();
        expect(cands.length).toBeGreaterThan(0);
        const norm = normalizarCandidato({ id: 900, nombres: "Ana", apellidos: "Rojas", rut: "11.111.111-1" });
        expect(norm.nombre).toContain("Ana");

        guardarCandidatosGlobales(cands);
        const reg = await registrarPostulanteGlobal({
            nombre: "Pedro Lagos",
            rut: "11.111.111-1",
            email: "pedro.lagos@example.com",
            cargo: "Operario",
        });
        expect(reg.nombre).toBe("Pedro Lagos");

        await actualizarDatosPersonalesCandidato(cands[0].id, {
            rut: cands[0].rut,
            telefono: "+56 9 1111 2222",
        });
        const trasActualizar = cargarCandidatosGlobales().find((c) => c.id === cands[0].id);
        expect(trasActualizar?.telefono).toBe("+56 9 1111 2222");

        const sesCand = await iniciarSesionPostulante({
            identificador: "luis.mancilla@gmail.com",
            password: "password123",
        });
        expect(sesCand.usuario.rol).toBe("candidato");
        guardarSesionPostulante(sesCand);
        expect(obtenerSesionPostulante().usuario.email).toBe("luis.mancilla@gmail.com");
        cerrarSesionPostulante();
        expect(obtenerSesionPostulante()).toBeNull();

        // Puestos y etiquetas
        const puestos = cargarPuestosGlobales();
        const nuevoPuesto = registrarPuestoGlobal({
            titulo: "Electricista Turno",
            planta: "Castro",
            familiaCargo: "Mantenimiento Industrial",
            area_id: 3,
        });
        actualizarPuestoGlobal(nuevoPuesto.id, { vacantes: 4, modificadoPor: "Jefe" });
        actualizarEstadoPuestoGlobal(nuevoPuesto.id, "Pausado", "Jefe");
        sincronizarPuestosConRemotos([nuevoPuesto, ...puestos]);
        eliminarPuestoGlobal(nuevoPuesto.id);

        const etiq = cargarEtiquetasGlobales();
        guardarEtiquetasGlobales([...etiq, "Nueva Etiqueta"]);
        expect(cargarEtiquetasGlobales().length).toBeGreaterThan(0);

        // Postulaciones e informes
        const postBase = cargarPostulacionesGlobales();
        guardarPostulacionesGlobales(postBase);
        const normPost = normalizarPostulacion({ id: 50, candidatoId: 1, puestoTrabajoId: 1 });
        expect(normPost.estado).toBeTruthy();
        const creada = crearPostulacionGlobal({
            candidatoId: 1,
            puestoTrabajoId: 99,
            nombreCandidato: "Luis Mancilla",
            puestoTitulo: "Operario",
        });
        actualizarFasePostulacion(creada.id, "En proceso");
        actualizarPostulacionGlobal(creada.id, { observaciones: "OK" });

        const infs = cargarInformesIniciales();
        guardarInformesLocal(infs);
        expect(cargarInformesIniciales().length).toBeGreaterThan(0);
    });

    it("debe cubrir visorCv (DataURL, API PDF y fallback HTML anti-XSS), googleCalendar, constantes y calcularRut", async () => {
        const writeMock = vi.fn();
        const closeMock = vi.fn();
        vi.stubGlobal(
            "open",
            vi.fn(() => ({ document: { write: writeMock, close: closeMock } }))
        );
        vi.stubGlobal("URL", {
            createObjectURL: vi.fn(() => "blob:cv-url"),
            revokeObjectURL: vi.fn(),
        });

        // 1. DataURL PDF
        await abrirCvDocumento({
            nombre: "Camila <script>alert(1)</script>",
            cvDataUrl: "data:application/pdf;base64,JVBERi0xLjQ=",
        });
        expect(writeMock).toHaveBeenCalled();
        expect(writeMock.mock.calls[0][0]).not.toContain("<script>");

        // 2. Fallback HTML sanitizado sin token
        writeMock.mockClear();
        await abrirCvDocumento({
            nombre: "<b>Juan</b>",
            rut: "11.111.111-1",
            antecedentes: "<img src=x onerror=alert(1)>",
        });
        expect(writeMock).toHaveBeenCalled();
        expect(writeMock.mock.calls[0][0]).not.toContain("<img");

        // 3. Descarga autenticada desde backend
        localStorage.setItem("aqua_sesion_empleado", JSON.stringify({ token: "jwt-123" }));
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => new Response(new Blob(["%PDF-1.4"]), { status: 200 }))
        );
        await abrirCvDocumento({ id: 1, nombre: "Luis" });
        await abrirDocumentoPdf({ archivo: "licencia.pdf", nombre: "Licencia" }, { id: 1 });
        await abrirDocumentoPdf({ dataUrl: "data:application/pdf;base64,JVBERi0xLjQ=", nombre: "Doc" });

        // googleCalendar + constantes + calcularRut
        const url = construirUrlGoogleCalendar({
            tipoCitacion: "Entrevistas online",
            fechaHora: "2026-12-20T10:00",
            candidatoNombre: "Camila",
            candidatoEmail: "camila@example.com",
            enlaceMeet: generarEnlaceGoogleMeet("camila"),
        });
        expect(url).toContain("calendar.google.com");

        const fechasAntes = cargarFechasEspecialesCalendario();
        const fNueva = registrarFechaEspecialCalendario({
            titulo: "Mantenimiento Planta",
            tipoEvento: "Mantenimientos y sanitizaciones",
            fecha: "2026-12-25T09:00",
        });
        expect(cargarFechasEspecialesCalendario().length).toBeGreaterThanOrEqual(fechasAntes.length);
        eliminarFechaEspecialCalendario(fNueva.id);

        expect(obtenerNombreAreaPorId(1)).toBeTruthy();
        expect(obtenerNombreAreaPorId(999)).toBe("");
        expect(obtenerAreaIdPorFamilia("Mantenimiento Industrial")).toBeTruthy();
        expect(normalizarDictamen("Recomendado")).toBe("Recomendable");
        expect(obtenerConfigDictamen("Con reservas").label).toContain("reservas");
        expect(validarRutCompleto("11.111.111-1")).toBe(true);
        expect(validarRutCompleto("invalido")).toBe(false);
        expect(calcularEdad("1995-05-10")).toBeGreaterThan(20);
        expect(calcularEdad("")).toBeNull();
    });
});
