import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import App from "../App";
import AnalistaPage from "../pages/AnalistaPage";
import EvaluadorPage from "../pages/EvaluadorPage";
import JefaturaPage from "../pages/JefaturaPage";
import CandidatoPage from "../pages/CandidatoPage";
import GestionPuestosView from "../components/GestionPuestosView";
import ModalDetallePsicolaboral from "../components/ModalDetallePsicolaboral";
import AgendaEntrevistasView from "../components/AgendaEntrevistasView";
import PortalAuthPostulante from "../components/PortalAuthPostulante";
import BandejaInformesView from "../components/BandejaInformesView";
import BarraFiltros from "../components/BarraFiltros";

const CAND_DEMO = {
    id: 1,
    postulacionId: 50,
    nombre: "Luis Andrés Mancilla",
    nombres: "Luis Andrés",
    apellidos: "Mancilla",
    rut: "11.111.111-1",
    email: "luis@example.com",
    telefono: "+56 9 8111 2222",
    direccion: "Av. Angelmó 1420",
    comuna: "Puerto Montt",
    planta: "Puerto Montt",
    fecha_nacimiento: "1995-05-10",
    cargo: "Técnico de Mantenimiento",
    familiaCargo: "Mantenimiento Industrial",
    especialidad: "Mecánica Industrial",
    evaluador: "Carolina Díaz",
    estado: "Pendiente",
    resultadoPsicologico: "Pendiente",
    fecha: "2026-10-10T10:00:00.000Z",
    cv_pdf: "cv_luis.pdf",
    antecedentes: "Experiencia en mantención de bombas industriales.",
    documentos: [{ id: 1, nombre: "Certificado SEC", archivo: "sec.pdf", tipo: "Certificado / Título" }],
    fortalezas: ["Responsabilidad"],
    debilidades: [],
    historial: [],
};

const PUESTO_ABIERTO = {
    id: 100,
    area_id: 3,
    titulo: "Técnico de Mantenimiento",
    planta: "Puerto Montt",
    familiaCargo: "Mantenimiento Industrial",
    modalidad: "Presencial",
    remuneracion: "$1.250.000",
    descripcion: "Mantención preventiva.",
    funciones: "Revisión de equipos.",
    requisitos: "Título técnico.",
    beneficios: "Seguro complementario.",
    vacantes: 2,
    estado: "Abierto",
    fechaCreacion: "2026-10-01",
    conteoModificaciones: 1,
    etiquetas: ["Responsabilidad"],
    historialModificaciones: [{ fecha: "2026-10-02", autor: "Hernán Soto", detalle: "Vacantes actualizadas" }],
};

const PUESTO_BORRADOR = {
    ...PUESTO_ABIERTO,
    id: 101,
    titulo: "Operador Calderas",
    planta: "Castro",
    estado: "Borrador",
};

const POST_DEMO = {
    id: 50,
    candidatoId: 1,
    puestoTrabajoId: 100,
    candidatoNombre: "Luis Andrés Mancilla",
    candidatoRut: "11.111.111-1",
    candidatoEmail: "luis@example.com",
    puestoTitulo: "Técnico de Mantenimiento",
    puestoPlanta: "Puerto Montt",
    area_id: 3,
    estado: "Entrevista agendada",
    evaluadorAsignado: "Carolina Díaz",
    fechaPostulacion: "2026-10-10T10:00:00.000Z",
    fechaEntrevista: "2026-10-22T15:00:00",
    tipoCitacion: "Entrevistas online",
    enlaceGoogleMeet: "https://meet.google.com/abc-defg-hij",
    urlGoogleCalendar: "https://calendar.google.com/calendar/render?action=TEMPLATE",
};

const INF_DEMO = {
    id: 20,
    postulacionId: 50,
    candidatoId: 1,
    candidatoNombre: "Luis Andrés Mancilla",
    puestoTrabajoId: 100,
    urgencia: "Alta",
    estado: "Abierta",
    solicitante: "Hernán Soto",
    fechaLimite: "2026-12-30",
    destinatarios: ["analista", "evaluador"],
    preguntas: [{ id: 101, texto: "¿Disponibilidad inmediata?", creadaPor: "Hernán Soto", respuestas: [] }],
    preguntasJefatura: [{ id: 101, texto: "¿Disponibilidad inmediata?", creadaPor: "Hernán Soto", respuestas: [] }],
    historial: [],
};

class MockFileReader {
    readAsDataURL() {
        this.result = "data:application/pdf;base64,JVBERi0xLjQKJSUlRU9G";
        if (typeof this.onload === "function") {
            this.onload({ target: { result: this.result } });
        }
    }
}

function crearMockFetch({ modoOffline = false } = {}) {
    return vi.fn(async (url, opts = {}) => {
        const u = String(url);
        const method = (opts.method || "GET").toUpperCase();
        if (modoOffline) {
            return new Response(JSON.stringify({ mensaje: "Sin conexión" }), { status: 503 });
        }
        if (u.includes("/cv") || u.includes("/documentos/") || u.includes("/transcripcion")) {
            if (method === "GET") {
                return new Response(new Blob(["%PDF-1.4"], { type: "application/pdf" }), { status: 200 });
            }
            return new Response(JSON.stringify({ ok: true, datos: { archivoTranscripcion: "tx.txt" } }), { status: 200 });
        }
        if (u.includes("/areas/")) {
            return new Response(JSON.stringify({ ok: true, datos: { id: 3, tipo_area: "Mantenimiento Industrial" } }), { status: 200 });
        }
        if (u.includes("/solicitudes-informe") && method === "GET") {
            return new Response(JSON.stringify({ ok: true, datos: [INF_DEMO] }), { status: 200 });
        }
        if (u.includes("/solicitudes-informe") || u.includes("/informes-psicolaborales")) {
            return new Response(JSON.stringify({ ok: true, datos: { ...INF_DEMO, estado: "Cerrada" } }), { status: 200 });
        }
        if (u.includes("/solicitudes") && method === "GET") {
            return new Response(JSON.stringify({ ok: true, datos: [CAND_DEMO] }), { status: 200 });
        }
        if (u.includes("/solicitudes")) {
            return new Response(JSON.stringify({ ok: true, datos: { ...CAND_DEMO, estado: "En proceso" } }), { status: 200 });
        }
        if (u.includes("/puestos") && method === "GET") {
            return new Response(JSON.stringify({ ok: true, datos: [PUESTO_ABIERTO, PUESTO_BORRADOR] }), { status: 200 });
        }
        if (u.includes("/puestos") && method === "DELETE") {
            return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }
        if (u.includes("/puestos")) {
            return new Response(JSON.stringify({ ok: true, datos: { ...PUESTO_ABIERTO, id: 109 } }), { status: 200 });
        }
        if (u.includes("/postulaciones") && method === "GET") {
            return new Response(JSON.stringify({ ok: true, datos: [POST_DEMO] }), { status: 200 });
        }
        if (u.includes("/postulaciones")) {
            return new Response(
                JSON.stringify({ ok: true, datos: { ...POST_DEMO, id: 59, codigoCarpeta: "AQUA-P59-O100-DEF" } }),
                { status: 201 }
            );
        }
        if (u.includes("/candidatos")) {
            return new Response(JSON.stringify({ ok: true, datos: CAND_DEMO }), { status: 200 });
        }
        if (u.includes("/etiquetas") && method === "GET") {
            return new Response(JSON.stringify({ ok: true, datos: [{ id: 1, nombre: "Responsabilidad" }] }), { status: 200 });
        }
        if (u.includes("/etiquetas")) {
            return new Response(JSON.stringify({ ok: true, datos: { id: 2, nombre: "Grúa Horquilla" } }), { status: 201 });
        }
        if (u.includes("/ia/analizar-candidato")) {
            return new Response(
                JSON.stringify({
                    ok: true,
                    motor: "heuristico",
                    afinidadPorcentaje: 82,
                    nivelAfinidad: "Medio",
                    resumenPerfil: "Resumen orientativo.",
                    fortalezasDetectadas: ["F1"],
                    puntosAIndagar: ["P1"],
                    preguntasEntrevistaSugeridas: ["Pregunta 1", "Pregunta 2", "Pregunta 3"],
                    transparencia: {
                        modeloUtilizado: "Motor Heurístico v2",
                        criteriosAnalisis: ["C1"],
                        sesgosConsiderados: ["S1"],
                        limitaciones: ["L1"],
                    },
                    disclaimer: "Control humano obligatorio.",
                }),
                { status: 200 }
            );
        }
        if (u.includes("/auth/login")) {
            return new Response(
                JSON.stringify({
                    ok: true,
                    datos: {
                        token: "jwt-cand",
                        usuario: { id: 4, nombre: "Luis Andrés Mancilla", email: "luis@example.com", rol: "candidato", candidatoId: 1 },
                        perfilCandidato: CAND_DEMO,
                    },
                }),
                { status: 200 }
            );
        }
        if (u.includes("/dashboard/notificaciones")) {
            return new Response(
                JSON.stringify({ ok: true, resumen: { total: 2, enviados: 1, simulados: 1, errores: 0, resendConfigurado: false }, datos: [] }),
                { status: 200 }
            );
        }
        return new Response(JSON.stringify({ ok: true, datos: [] }), { status: 200 });
    });
}

describe("Cobertura Completa de Handlers, Vistas y Ramas Offline/Online (EFT-E12)", () => {
    beforeEach(() => {
        localStorage.clear();
        localStorage.setItem("aqua_tutorial_guiado_visto_analista", "true");
        localStorage.setItem("aqua_tutorial_guiado_visto_evaluador", "true");
        localStorage.setItem("aqua_tutorial_guiado_visto_jefatura", "true");
        vi.stubGlobal("fetch", crearMockFetch());
        vi.stubGlobal("FileReader", MockFileReader);
        vi.stubGlobal("open", vi.fn(() => ({ document: { write: vi.fn(), close: vi.fn() } })));
        vi.stubGlobal("confirm", vi.fn(() => true));
        vi.stubGlobal("alert", vi.fn());
        vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock");
        vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
        Object.defineProperty(navigator, "clipboard", {
            value: { writeText: vi.fn(async () => {}) },
            configurable: true,
        });
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it("GestionPuestosView debe abrir Banco de Etiquetas, crear etiqueta, filtrar y ejecutar acciones de estado/edición/eliminación", () => {
        const onCrearEtiq = vi.fn();
        const onAbrirEditar = vi.fn();
        const onCambiarEstado = vi.fn();
        const onEliminar = vi.fn();

        render(
            <GestionPuestosView
                puestos={[PUESTO_ABIERTO, PUESTO_BORRADOR]}
                etiquetas={["Responsabilidad"]}
                areaJefeId={3}
                nombreAreaJefe="Mantenimiento Industrial"
                onCrearEtiqueta={onCrearEtiq}
                onAbrirCrear={vi.fn()}
                onAbrirEditar={onAbrirEditar}
                onCambiarEstado={onCambiarEstado}
                onEliminarPuesto={onEliminar}
            />
        );

        // Filtros
        fireEvent.change(screen.getByPlaceholderText(/Buscar por título/i), { target: { value: "Técnico" } });
        fireEvent.change(screen.getByPlaceholderText(/Buscar por título/i), { target: { value: "" } });
        document.querySelectorAll("select").forEach((s) => {
            if (s.options.length > 1) {
                fireEvent.change(s, { target: { value: s.options[1].value } });
                fireEvent.change(s, { target: { value: s.options[0].value } });
            }
        });

        // Banco de etiquetas modal
        const btnBanco = screen.getAllByRole("button").find((b) => /banco de etiquetas/i.test(b.textContent || ""));
        if (btnBanco) {
            fireEvent.click(btnBanco);
            const inpEtiq = screen.getByPlaceholderText(/Nueva etiqueta/i);
            fireEvent.change(inpEtiq, { target: { value: "Manejo de grúa" } });
            const btnAgregar = screen.getAllByRole("button").find((b) => /agregar|guardar|\+/i.test(b.textContent || ""));
            if (btnAgregar) fireEvent.click(btnAgregar);
            const btnCerrarModal = screen.getAllByRole("button").find((b) => /cerrar|listo/i.test(b.textContent || ""));
            if (btnCerrarModal) fireEvent.click(btnCerrarModal);
        }

        // Acciones sobre tarjetas (Editar, Publicar, Pausar, Cerrar, Despublicar, Eliminar)
        ["Editar", "Publicar", "Borrador", "Pausar", "Cerrar", "Eliminar"].forEach((txt) => {
            const btn = screen.getAllByRole("button").find((b) => new RegExp(txt, "i").test(b.textContent || ""));
            if (btn) fireEvent.click(btn);
        });
        expect(onAbrirEditar).toHaveBeenCalled();
        expect(onCambiarEstado).toHaveBeenCalled();
        expect(onEliminar).toHaveBeenCalled();
    });

    it("ModalDetallePsicolaboral debe cubrir descargas CV/doc, preguntas/respuestas, toggle estado informe y copiar preguntas IA", async () => {
        const onPreg = vi.fn(async () => {});
        const onResp = vi.fn(async () => {});
        const onToggle = vi.fn(async () => {});

        const { unmount } = render(
            <ModalDetallePsicolaboral
                isOpen={true}
                solicitud={CAND_DEMO}
                informe={INF_DEMO}
                informes={[INF_DEMO]}
                candidatos={[CAND_DEMO]}
                rolActual="jefatura"
                onCerrar={vi.fn()}
                onAgregarPregunta={onPreg}
                onCambiarEstadoInforme={onToggle}
                tabInicial="informe"
            />
        );

        // Botones de CV y documentos en panel izquierdo
        const btnVerCv = screen.getAllByRole("button").find((b) => /cv_luis\.pdf|ver cv/i.test(b.textContent || ""));
        if (btnVerCv) fireEvent.click(btnVerCv);
        const btnDescCv = screen.getAllByRole("button").find((b) => /descargar/i.test(b.textContent || ""));
        if (btnDescCv) fireEvent.click(btnDescCv);

        // Cambiar a la pestaña de Consultas / Informes de Jefatura
        const tabConsultas = screen.getAllByRole("button", { name: /Consultas|Preguntas|Informes/i })[0];
        if (tabConsultas) fireEvent.click(tabConsultas);

        // Pregunta nueva de jefatura + toggle estado informe
        const inputPreg = screen.getByPlaceholderText(/disponibilidad inmediata/i);
        fireEvent.change(inputPreg, { target: { value: "¿Tiene licencia vigente?" } });
        fireEvent.submit(inputPreg.closest("form"));
        await waitFor(() => expect(onPreg).toHaveBeenCalled());

        const btnCerrarInf = screen.getAllByRole("button").find((b) => /cerrar informe|finalizar informe/i.test(b.textContent || ""));
        if (btnCerrarInf) {
            fireEvent.click(btnCerrarInf);
            await waitFor(() => expect(onToggle).toHaveBeenCalled());
        }

        // Pestaña IA -> generar y copiar preguntas
        fireEvent.click(screen.getByText(/Asistente de Evaluación/i));
        fireEvent.click(screen.getAllByText(/Generar análisis/i)[0]);
        await waitFor(() => expect(screen.getByText(/Copiar preguntas/i)).toBeInTheDocument());
        fireEvent.click(screen.getByText(/Copiar preguntas/i));
        unmount();

        // Como Analista: responder pregunta del informe
        render(
            <ModalDetallePsicolaboral
                isOpen={true}
                solicitud={CAND_DEMO}
                informe={INF_DEMO}
                informes={[INF_DEMO]}
                candidatos={[CAND_DEMO]}
                rolActual="analista"
                onCerrar={vi.fn()}
                onAgregarRespuesta={onResp}
                tabInicial="consultas"
            />
        );
        const tabConsultasAna = screen.getAllByRole("button", { name: /Consultas|Preguntas|Informes/i })[0];
        if (tabConsultasAna) fireEvent.click(tabConsultasAna);
        const inpResp = screen.getByPlaceholderText(/Responder como Analista/i);
        fireEvent.change(inpResp, { target: { value: "Confirmado telefónicamente." } });
        const btnEnviarResp = screen.getAllByRole("button").find((b) => /^responder$/i.test((b.textContent || "").trim()));
        if (btnEnviarResp) {
            fireEvent.click(btnEnviarResp);
            await waitFor(() => expect(onResp).toHaveBeenCalled());
        }
    });

    it("JefaturaPage debe ejercitar todos los handlers (puestos, etiquetas, informes, preguntas, agenda) en modo online y offline", async () => {
        localStorage.setItem(
            "aqua_sesion_empleado",
            JSON.stringify({
                token: "jwt-jefe",
                usuario: { id: 14, nombre: "Hernán Soto", email: "jefe.mantenimiento@aquachile.cl", rol: "jefatura", area_id: 3 },
            })
        );

        for (const modoOffline of [false, true]) {
            vi.stubGlobal("fetch", crearMockFetch({ modoOffline }));
            const { unmount } = render(<JefaturaPage onVolver={vi.fn()} />);
            await waitFor(() => expect(screen.getByText("Ofertas de Trabajo")).toBeInTheDocument());

            // 1. Ofertas: crear, editar, pausar, eliminar, banco de etiquetas
            fireEvent.click(screen.getByText("Ofertas de Trabajo"));
            const btnCrear = screen.queryByText("+ Crear Puesto de Trabajo");
            if (btnCrear) {
                fireEvent.click(btnCrear);
                const inpTit = screen.queryByPlaceholderText(/Técnico de Mantenimiento/i);
                if (inpTit) fireEvent.change(inpTit, { target: { value: "Electromecánico Turno" } });
                const sels = document.querySelectorAll("form select");
                if (sels[0]) fireEvent.change(sels[0], { target: { value: "Puerto Montt" } });
                if (sels[1]) fireEvent.change(sels[1], { target: { value: "Mantenimiento Industrial" } });
                const btnSub = document.querySelector("form button[type='submit']");
                if (btnSub) fireEvent.click(btnSub);
            }

            const btnEd = screen.getAllByRole("button").find((b) => /^editar$/i.test((b.textContent || "").trim()));
            if (btnEd) {
                fireEvent.click(btnEd);
                const btnSubEd = document.querySelector("form button[type='submit']");
                if (btnSubEd) fireEvent.click(btnSubEd);
            }
            const btnPausar = screen.getAllByRole("button").find((b) => /pausar/i.test(b.textContent || ""));
            if (btnPausar) fireEvent.click(btnPausar);
            const btnElim = screen.getAllByRole("button").find((b) => /eliminar/i.test(b.textContent || ""));
            if (btnElim) fireEvent.click(btnElim);

            // 2. Informes: abrir detalle, agregar pregunta y cambiar estado
            fireEvent.click(screen.getByText("Informes de Candidatos"));
            const btnVerInf = screen.getAllByRole("button").find((b) => /ver detalle|abrir|gestionar/i.test(b.textContent || ""));
            if (btnVerInf) {
                fireEvent.click(btnVerInf);
                const inpPreg = screen.queryByPlaceholderText(/disponibilidad inmediata/i);
                if (inpPreg) {
                    fireEvent.change(inpPreg, { target: { value: "¿Experiencia en bombas?" } });
                    fireEvent.submit(inpPreg.closest("form"));
                }
                const btnC = screen.getAllByRole("button").find((b) => /cerrar informe/i.test(b.textContent || ""));
                if (btnC) fireEvent.click(btnC);
            }

            // 3. Calendario: agendar entrevista
            fireEvent.click(screen.getByText("Calendario y Citaciones"));
            const btnAg = screen.getAllByRole("button").find((b) => /reprogramar|agendar/i.test(b.textContent || ""));
            if (btnAg) {
                fireEvent.click(btnAg);
                const subAg = document.querySelector("form button[type='submit']");
                if (subAg) fireEvent.click(subAg);
            }

            window.dispatchEvent(new Event("storage"));
            unmount();
        }
    });

    it("AnalistaPage y EvaluadorPage deben cubrir respuestas a informes, agenda, evaluación y edición (online y offline)", async () => {
        for (const modoOffline of [false, true]) {
            vi.stubGlobal("fetch", crearMockFetch({ modoOffline }));

            // AnalistaPage
            localStorage.setItem(
                "aqua_sesion_empleado",
                JSON.stringify({
                    token: "jwt-ana",
                    usuario: { id: 1, nombre: "Amaro Villalobos", email: "analista@aquachile.cl", rol: "analista" },
                })
            );
            const { unmount: uAna } = render(<AnalistaPage onVolver={vi.fn()} />);
            await waitFor(() => expect(screen.getByText("Informes de Candidatos")).toBeInTheDocument());
            fireEvent.click(screen.getByText("Calendario y Citaciones"));
            const btnAgA = screen.getAllByRole("button").find((b) => /reprogramar|agendar/i.test(b.textContent || ""));
            if (btnAgA) {
                fireEvent.click(btnAgA);
                const sub = document.querySelector("form button[type='submit']");
                if (sub) fireEvent.click(sub);
            }
            fireEvent.click(screen.getByText("Informes de Candidatos"));
            const btnInfA = screen.getAllByRole("button").find((b) => /ver detalle|responder|gestionar/i.test(b.textContent || ""));
            if (btnInfA) {
                fireEvent.click(btnInfA);
                const inpR = screen.queryByPlaceholderText(/Responder como Analista/i);
                if (inpR) {
                    fireEvent.change(inpR, { target: { value: "Validado." } });
                    const bR = screen.getAllByRole("button").find((b) => /^responder$/i.test((b.textContent || "").trim()));
                    if (bR) fireEvent.click(bR);
                }
            }
            window.dispatchEvent(new Event("storage"));
            uAna();

            // EvaluadorPage
            localStorage.setItem(
                "aqua_sesion_empleado",
                JSON.stringify({
                    token: "jwt-eval",
                    usuario: { id: 2, nombre: "Carolina Díaz", email: "evaluador@aquachile.cl", rol: "evaluador" },
                })
            );
            const { unmount: uEval } = render(<EvaluadorPage onVolver={vi.fn()} />);
            await waitFor(() => expect(screen.getByText("Informes de Candidatos")).toBeInTheDocument());
            fireEvent.click(screen.getByText("Calendario y Citaciones"));
            const btnAgE = screen.getAllByRole("button").find((b) => /reprogramar|agendar/i.test(b.textContent || ""));
            if (btnAgE) {
                fireEvent.click(btnAgE);
                const sub = document.querySelector("form button[type='submit']");
                if (sub) fireEvent.click(sub);
            }
            fireEvent.click(screen.getByText("Informes de Candidatos"));
            const btnInfE = screen.getAllByRole("button").find((b) => /ver detalle|responder|gestionar/i.test(b.textContent || ""));
            if (btnInfE) {
                fireEvent.click(btnInfE);
                const inpR = screen.queryByPlaceholderText(/Responder como Evaluador/i);
                if (inpR) {
                    fireEvent.change(inpR, { target: { value: "Evaluado." } });
                    const bR = screen.getAllByRole("button").find((b) => /^responder$/i.test((b.textContent || "").trim()));
                    if (bR) fireEvent.click(bR);
                }
            }
            window.dispatchEvent(new Event("storage"));
            uEval();
        }
    });

    it("CandidatoPage (público + autenticado), AgendaEntrevistasView, BandejaInformesView, BarraFiltros, PortalAuthPostulante y App", async () => {
        // 1. CandidatoPage sin login: filtrar ofertas, abrir formulario público, completar y enviar
        const { unmount: uPub } = render(<CandidatoPage onVolver={vi.fn()} />);
        await waitFor(() => expect(screen.getByPlaceholderText(/Buscar por cargo/i)).toBeInTheDocument());
        fireEvent.change(screen.getByPlaceholderText(/Buscar por cargo/i), { target: { value: "Mantenimiento" } });
        const btnLimpiar = screen.queryByText(/Limpiar filtros/i);
        if (btnLimpiar) fireEvent.click(btnLimpiar);

        const btnPostularPub = screen.getAllByRole("button").find((b) => /postular/i.test(b.textContent || ""));
        if (btnPostularPub) {
            fireEvent.click(btnPostularPub);
            // Completar formulario público
            const rutC = document.querySelector("#postular-rut-cuerpo") || document.querySelector('input[placeholder*="18456"]');
            const rutD = document.querySelector("#postular-rut-dv") || document.querySelector('input[maxlength="1"]');
            if (rutC) fireEvent.change(rutC, { target: { value: "11111111" } });
            if (rutD) fireEvent.change(rutD, { target: { value: "1" } });
            document.querySelectorAll('form input[type="text"]').forEach((el) => {
                if (el !== rutC && el !== rutD) fireEvent.change(el, { target: { value: "Camila Soto" } });
            });
            document.querySelectorAll('form input[type="email"]').forEach((el) =>
                fireEvent.change(el, { target: { value: "camila@example.com" } })
            );
            document.querySelectorAll('form input[type="date"]').forEach((el) =>
                fireEvent.change(el, { target: { value: "1995-05-10" } })
            );
            document.querySelectorAll("form select").forEach((s) => {
                if (s.options.length > 1) fireEvent.change(s, { target: { value: s.options[1].value } });
            });
            const fInp = document.querySelector('form input[type="file"]');
            if (fInp) {
                fireEvent.change(fInp, { target: { files: [new File(["%PDF-1.4\n%%EOF"], "cv.pdf", { type: "application/pdf" })] } });
            }
            const subPub = document.querySelector("form button[type='submit']");
            if (subPub) fireEvent.click(subPub);
        }

        // Abrir pantalla de autenticación desde CandidatoPage
        const btnLogin = screen.getAllByRole("button").find((b) => /iniciar sesión|mi cuenta/i.test(b.textContent || ""));
        if (btnLogin) fireEvent.click(btnLogin);
        uPub();

        // 2. CandidatoPage autenticado: editar perfil y guardar
        localStorage.setItem(
            "aqua_contratos_sesion_postulante_v1",
            JSON.stringify({
                token: "jwt-cand",
                usuario: { id: 4, nombre: "Luis Andrés Mancilla", email: "luis@example.com", rol: "candidato", candidatoId: 1 },
                candidato: CAND_DEMO,
            })
        );
        const { unmount: uAuth } = render(<CandidatoPage onVolver={vi.fn()} />);
        await waitFor(() => expect(screen.getAllByText(/Luis/i).length).toBeGreaterThan(0));
        const btnEdPerfil = screen.getAllByRole("button").find((b) => /editar perfil|mi perfil/i.test(b.textContent || ""));
        if (btnEdPerfil) {
            fireEvent.click(btnEdPerfil);
            const btnSaveP = screen.queryByRole("button", { name: /Guardar/i });
            if (btnSaveP) fireEvent.click(btnSaveP);
        }
        uAuth();

        // 3. AgendaEntrevistasView filtros + BandejaInformesView filtros + BarraFiltros onChange + PortalAuthPostulante login
        const { unmount: uMisc } = render(
            <>
                <AgendaEntrevistasView postulaciones={[POST_DEMO]} onAgendarEntrevista={vi.fn(async () => {})} />
                <BandejaInformesView informes={[INF_DEMO]} rolActual="analista" onVerDetalle={vi.fn()} />
                <BarraFiltros
                    busqueda=""
                    onBusquedaChange={vi.fn()}
                    filtroEstado="todos"
                    onFiltroEstadoChange={vi.fn()}
                    filtroPlanta="todas"
                    onFiltroPlantaChange={vi.fn()}
                    plantasDisponibles={["Puerto Montt", "Castro"]}
                    onLimpiar={vi.fn()}
                    totalFiltrado={1}
                    totalGeneral={1}
                />
                <PortalAuthPostulante onAutenticado={vi.fn()} onVolver={vi.fn()} />
            </>
        );
        document.querySelectorAll("select").forEach((s) => {
            if (s.options.length > 1) fireEvent.change(s, { target: { value: s.options[1].value } });
        });
        const busqSol = screen.getByLabelText("Buscar solicitudes");
        fireEvent.change(busqSol, { target: { value: "Luis" } });
        uMisc();

        // 4. App.jsx rutas protegidas para analista y evaluador
        localStorage.setItem(
            "aqua_sesion_empleado",
            JSON.stringify({
                token: "jwt-ana",
                usuario: { id: 1, nombre: "Amaro", email: "analista@aquachile.cl", rol: "analista" },
            })
        );
        window.history.pushState({}, "", "/analista");
        const { unmount: uApp1 } = render(<App />);
        await waitFor(() => expect(screen.getByText(/Analista de Reclutamiento/i)).toBeInTheDocument());
        uApp1();

        // Redirección cruzada: analista intentando /evaluador debe redirigir a /analista
        window.history.pushState({}, "", "/evaluador");
        const { unmount: uApp2 } = render(<App />);
        await waitFor(() => expect(screen.getByText(/Analista de Reclutamiento/i)).toBeInTheDocument());
        uApp2();
    });
});
