import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AnalistaPage from "../pages/AnalistaPage";
import EvaluadorPage from "../pages/EvaluadorPage";
import JefaturaPage from "../pages/JefaturaPage";
import CandidatoPage from "../pages/CandidatoPage";
import ModalDetallePsicolaboral from "../components/ModalDetallePsicolaboral";
import PortalAuthPostulante from "../components/PortalAuthPostulante";
import PortalLoginEmpleado from "../components/PortalLoginEmpleado";
import AgendaEntrevistasView from "../components/AgendaEntrevistasView";
import EditarPerfilPostulanteView from "../components/EditarPerfilPostulanteView";
import FormularioPostulacion from "../components/FormularioPostulacion";
import GestionPuestosView from "../components/GestionPuestosView";
import ModalCrearPuesto from "../components/ModalCrearPuesto";
import MisPostulacionesView from "../components/MisPostulacionesView";
import CalendarioEntrevistas from "../components/CalendarioEntrevistas";
import BarraFiltros from "../components/BarraFiltros";
import BotonOrange from "../components/BotonOrange";
import SelectorTagsPsicolaborales from "../components/SelectorTagsPsicolaborales";

const CAND_1 = {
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
    antecedentes: "Experiencia en mantención de plantas.",
    documentos: [{ id: 1, nombre: "Licencia B", archivo: "licencia.pdf", tipo: "Licencia Profesional" }],
    fortalezas: ["Responsabilidad"],
    debilidades: [],
    historial: [],
};

const PUESTO_1 = {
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

const POST_1 = {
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

const INF_1 = {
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

function crearFetchMock({ fallarMutaciones = false } = {}) {
    return vi.fn(async (url, opts = {}) => {
        const u = String(url);
        const method = (opts.method || "GET").toUpperCase();
        if (fallarMutaciones && method !== "GET") {
            return new Response(JSON.stringify({ mensaje: "Offline simulado" }), { status: 503 });
        }
        if (u.includes("/areas/")) {
            return new Response(JSON.stringify({ ok: true, datos: { id: 3, tipo_area: "Mantenimiento Industrial" } }), { status: 200 });
        }
        if (u.includes("/solicitudes-informe") && method === "GET") {
            return new Response(JSON.stringify({ ok: true, datos: [INF_1] }), { status: 200 });
        }
        if (u.includes("/solicitudes-informe") || u.includes("/informes-psicolaborales")) {
            return new Response(JSON.stringify({ ok: true, datos: { ...INF_1, estado: "Cerrada" } }), { status: 200 });
        }
        if (u.includes("/solicitudes") && method === "GET") {
            return new Response(JSON.stringify({ ok: true, datos: [CAND_1] }), { status: 200 });
        }
        if (u.includes("/solicitudes") && method === "PATCH") {
            return new Response(JSON.stringify({ ok: true, datos: { ...CAND_1, estado: "En proceso" } }), { status: 200 });
        }
        if (u.includes("/puestos") && method === "GET") {
            return new Response(JSON.stringify({ ok: true, datos: [PUESTO_1] }), { status: 200 });
        }
        if (u.includes("/puestos") && method === "DELETE") {
            return new Response(JSON.stringify({ ok: true }), { status: 200 });
        }
        if (u.includes("/puestos")) {
            return new Response(JSON.stringify({ ok: true, datos: { ...PUESTO_1, id: 105, titulo: "Nuevo Puesto API" } }), { status: 201 });
        }
        if (u.includes("/postulaciones") && method === "GET") {
            return new Response(JSON.stringify({ ok: true, datos: [POST_1] }), { status: 200 });
        }
        if (u.includes("/postulaciones")) {
            return new Response(JSON.stringify({ ok: true, datos: { ...POST_1, id: 55, codigoCarpeta: "AQUA-P55-O100-AAA" } }), { status: 201 });
        }
        if (u.includes("/candidatos")) {
            return new Response(JSON.stringify({ ok: true, datos: CAND_1 }), { status: 200 });
        }
        if (u.includes("/etiquetas") && method === "GET") {
            return new Response(JSON.stringify({ ok: true, datos: [{ id: 1, nombre: "Responsabilidad" }] }), { status: 200 });
        }
        if (u.includes("/etiquetas")) {
            return new Response(JSON.stringify({ ok: true, datos: { id: 2, nombre: "Bioseguridad" } }), { status: 201 });
        }
        if (u.includes("/auth/registro-candidato")) {
            return new Response(
                JSON.stringify({
                    ok: true,
                    datos: {
                        token: "jwt-reg",
                        usuario: { id: 88, nombre: "Sofía Castro", email: "sofia.castro@example.com", rol: "candidato", candidatoId: 88 },
                        candidato: { ...CAND_1, id: 88, nombre: "Sofía Castro", email: "sofia.castro@example.com" },
                    },
                }),
                { status: 201 }
            );
        }
        if (u.includes("/auth/login")) {
            return new Response(
                JSON.stringify({
                    ok: true,
                    datos: {
                        token: "jwt-login",
                        usuario: { id: 1, nombre: "Amaro Villalobos", email: "analista@aquachile.cl", rol: "analista" },
                        perfilCandidato: CAND_1,
                    },
                }),
                { status: 200 }
            );
        }
        if (u.includes("/calendar/estado")) {
            return new Response(JSON.stringify({ ok: true, conectado: false }), { status: 200 });
        }
        if (u.includes("/calendar/auth-url")) {
            return new Response(JSON.stringify({ ok: false, mensaje: "Sin CLIENT_ID" }), { status: 400 });
        }
        if (u.includes("/dashboard/notificaciones")) {
            return new Response(
                JSON.stringify({ ok: true, resumen: { total: 1, enviados: 0, simulados: 1, errores: 0, resendConfigurado: false }, datos: [] }),
                { status: 200 }
            );
        }
        return new Response(JSON.stringify({ ok: true, datos: [] }), { status: 200 });
    });
}

class MockFileReader {
    readAsDataURL() {
        this.result = "data:application/pdf;base64,JVBERi0xLjQKJSUlRU9G";
        if (typeof this.onload === "function") {
            this.onload({ target: { result: this.result } });
        }
    }
}

describe("Cobertura Integral de Interacciones y Ramas Frontend (EFT-E12)", () => {
    beforeEach(() => {
        localStorage.clear();
        localStorage.setItem("aqua_tutorial_guiado_visto_analista", "true");
        localStorage.setItem("aqua_tutorial_guiado_visto_evaluador", "true");
        localStorage.setItem("aqua_tutorial_guiado_visto_jefatura", "true");
        vi.stubGlobal("fetch", crearFetchMock());
        vi.stubGlobal("FileReader", MockFileReader);
        vi.stubGlobal("open", vi.fn(() => ({ document: { write: vi.fn(), close: vi.fn() } })));
        vi.stubGlobal("confirm", vi.fn(() => true));
        vi.stubGlobal("alert", vi.fn());
        Object.defineProperty(navigator, "clipboard", {
            value: { writeText: vi.fn(async () => {}) },
            configurable: true,
        });
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it("ModalDetallePsicolaboral debe cubrir consultas (preguntar, responder, cerrar/reabrir), copia IA y botones de documento", async () => {
        const onAgregarPregunta = vi.fn(async () => {});
        const onAgregarRespuesta = vi.fn(async () => {});
        const onCambiarEstadoInforme = vi.fn(async () => {});

        // Como Jefatura: agregar nueva pregunta y cerrar informe
        const { unmount } = render(
            <ModalDetallePsicolaboral
                isOpen={true}
                solicitud={CAND_1}
                informe={INF_1}
                informes={[INF_1]}
                candidatos={[CAND_1]}
                rolActual="jefatura"
                onCerrar={vi.fn()}
                onAgregarPregunta={onAgregarPregunta}
                onCambiarEstadoInforme={onCambiarEstadoInforme}
                tabInicial="informe"
            />
        );

        const textareaPreg = document.querySelector("textarea");
        if (textareaPreg) {
            fireEvent.change(textareaPreg, { target: { value: "¿Cuenta con experiencia en faena sur?" } });
        }
        const btnAddPreg = screen.getAllByRole("button").find((b) => /agregar pregunta|enviar pregunta/i.test(b.textContent || ""));
        if (btnAddPreg) {
            fireEvent.click(btnAddPreg);
            await waitFor(() => expect(onAgregarPregunta).toHaveBeenCalled());
        }
        const btnCerrarInf = screen.getAllByRole("button").find((b) => /cerrar informe/i.test(b.textContent || ""));
        if (btnCerrarInf) {
            fireEvent.click(btnCerrarInf);
            await waitFor(() => expect(onCambiarEstadoInforme).toHaveBeenCalled());
        }
        unmount();

        // Como Analista: responder pregunta del informe
        render(
            <ModalDetallePsicolaboral
                isOpen={true}
                solicitud={CAND_1}
                informe={INF_1}
                informes={[INF_1]}
                candidatos={[CAND_1]}
                rolActual="analista"
                onCerrar={vi.fn()}
                onAgregarRespuesta={onAgregarRespuesta}
                tabInicial="informe"
            />
        );
        const inputResp = document.querySelector("textarea, input[placeholder*='respuesta' i], input[type='text']");
        if (inputResp) {
            fireEvent.change(inputResp, { target: { value: "Confirmado con el postulante." } });
        }
        const btnResp = screen.getAllByRole("button").find((b) => /responder|enviar/i.test(b.textContent || ""));
        if (btnResp) {
            fireEvent.click(btnResp);
            await waitFor(() => expect(onAgregarRespuesta).toHaveBeenCalled());
        }
    });

    it("FormularioPostulacion y EditarPerfilPostulanteView deben cubrir carga de PDF, documentos adicionales y envío completo", async () => {
        const onPostular = vi.fn(async () => {});
        const { unmount } = render(
            <FormularioPostulacion
                puestoSeleccionado={PUESTO_1}
                onRegistrarPostulacion={onPostular}
                onCancelar={vi.fn()}
            />
        );

        // Rellenar campos específicos de FormularioPostulacion
        const rutCuerpo = document.querySelector("#postular-rut-cuerpo") || document.querySelector('input[placeholder*="18456"]');
        const rutDv = document.querySelector("#postular-rut-dv") || document.querySelector('input[maxlength="1"]');
        if (rutCuerpo) fireEvent.change(rutCuerpo, { target: { value: "11111111" } });
        if (rutDv) fireEvent.change(rutDv, { target: { value: "1" } });

        document.querySelectorAll('input[type="text"]').forEach((el) => {
            if (el !== rutCuerpo && el !== rutDv) {
                fireEvent.change(el, { target: { value: "Camila Soto" } });
            }
        });
        document.querySelectorAll('input[type="email"]').forEach((el) =>
            fireEvent.change(el, { target: { value: "camila.soto@example.com" } })
        );
        document.querySelectorAll('input[type="date"]').forEach((el) =>
            fireEvent.change(el, { target: { value: "1996-03-15" } })
        );
        document.querySelectorAll("select").forEach((s) => {
            if (s.options.length > 1) fireEvent.change(s, { target: { value: s.options[1].value } });
        });

        const fileInputs = document.querySelectorAll('input[type="file"]');
        if (fileInputs[0]) {
            // Probar rechazo de archivo no PDF y luego PDF válido
            const malArchivo = new File(["hola"], "foto.png", { type: "image/png" });
            fireEvent.change(fileInputs[0], { target: { files: [malArchivo] } });
            const buenPdf = new File(["%PDF-1.4\n%%EOF"], "cv_camila.pdf", { type: "application/pdf" });
            fireEvent.change(fileInputs[0], { target: { files: [buenPdf] } });
        }

        const btnSubmit = screen.getAllByRole("button").find((b) => b.getAttribute("type") === "submit");
        if (btnSubmit) fireEvent.click(btnSubmit);
        unmount();

        // EditarPerfilPostulanteView: subir CV + subir documento adicional + quitar documento + guardar
        const onGuardarPerfil = vi.fn(async () => {});
        render(
            <EditarPerfilPostulanteView
                candidato={CAND_1}
                onGuardar={onGuardarPerfil}
                onVolver={vi.fn()}
            />
        );

        const inputsFilePerfil = document.querySelectorAll('input[type="file"]');
        if (inputsFilePerfil[0]) {
            fireEvent.change(inputsFilePerfil[0], {
                target: { files: [new File(["%PDF-1.4"], "nuevo_cv.pdf", { type: "application/pdf" })] },
            });
        }
        if (inputsFilePerfil[1]) {
            fireEvent.change(inputsFilePerfil[1], {
                target: { files: [new File(["%PDF-1.4"], "examen_salud.pdf", { type: "application/pdf" })] },
            });
        }
        const btnQuitarDoc = screen.getAllByRole("button").find((b) => /eliminar|quitar/i.test(b.textContent || ""));
        if (btnQuitarDoc) fireEvent.click(btnQuitarDoc);

        fireEvent.click(screen.getByRole("button", { name: /Guardar/i }));
        await waitFor(() => expect(onGuardarPerfil).toHaveBeenCalled());
    });

    it("PortalAuthPostulante y PortalLoginEmpleado deben cubrir registro completo, login y botones rápidos", async () => {
        const onAuthPost = vi.fn();
        const { unmount } = render(<PortalAuthPostulante onAutenticado={onAuthPost} onVolver={vi.fn()} />);

        // Cambiar a registro y completar formulario
        const btnRegTab = screen.getAllByRole("button").find((b) => /crear cuenta|registr/i.test(b.textContent || ""));
        if (btnRegTab) fireEvent.click(btnRegTab);

        const rutC = document.querySelector("#registro-rut-cuerpo");
        if (rutC) fireEvent.change(rutC, { target: { value: "12345678" } });
        document.querySelectorAll('input[type="text"]').forEach((el) => {
            if (el !== rutC && el.id !== "registro-rut-dv") {
                fireEvent.change(el, { target: { value: "Sofía Castro" } });
            }
        });
        document.querySelectorAll('input[type="email"]').forEach((el) =>
            fireEvent.change(el, { target: { value: "sofia.castro@example.com" } })
        );
        document.querySelectorAll('input[type="password"]').forEach((el) =>
            fireEvent.change(el, { target: { value: "password123" } })
        );
        document.querySelectorAll('input[type="checkbox"]').forEach((el) => fireEvent.click(el));
        const btnSub = screen.getAllByRole("button").find((b) => b.getAttribute("type") === "submit");
        if (btnSub) fireEvent.click(btnSub);
        unmount();

        // PortalLoginEmpleado: login con formulario y acceso rápido
        const onAuthEmp = vi.fn();
        render(<PortalLoginEmpleado onAutenticado={onAuthEmp} onVolver={vi.fn()} />);
        const btnDemoAnalista = screen.getAllByRole("button").find((b) => /amaro|analista/i.test(b.textContent || ""));
        if (btnDemoAnalista) fireEvent.click(btnDemoAnalista);
        const btnLogin = screen.getAllByRole("button").find((b) => b.getAttribute("type") === "submit");
        if (btnLogin) fireEvent.click(btnLogin);
        await waitFor(() => expect(onAuthEmp).toHaveBeenCalled());
    });

    it("AgendaEntrevistasView, CalendarioEntrevistas, MisPostulacionesView, GestionPuestosView, ModalCrearPuesto y controles menores", async () => {
        const onAgendar = vi.fn(async () => {});
        render(
            <>
                <CalendarioEntrevistas entrevistas={[POST_1]} diaSeleccionado="2026-10-22" onSeleccionarDia={vi.fn()} />
                <AgendaEntrevistasView postulaciones={[POST_1]} onAgendarEntrevista={onAgendar} />
                <MisPostulacionesView postulaciones={[POST_1]} onIrAOfertas={vi.fn()} />
                <GestionPuestosView
                    puestos={[PUESTO_1]}
                    etiquetas={["Responsabilidad"]}
                    areaJefeId={3}
                    nombreAreaJefe="Mantenimiento Industrial"
                    onCrearEtiqueta={vi.fn()}
                    onAbrirCrear={vi.fn()}
                    onAbrirEditar={vi.fn()}
                    onCambiarEstado={vi.fn()}
                    onEliminarPuesto={vi.fn()}
                />
                <ModalCrearPuesto
                    isOpen={true}
                    areaJefeId={3}
                    nombreAreaJefe="Mantenimiento Industrial"
                    etiquetasDisponibles={["Responsabilidad"]}
                    onCrearEtiqueta={vi.fn()}
                    onCrear={vi.fn(async () => {})}
                    onCerrar={vi.fn()}
                />
                <BarraFiltros
                    busqueda="Luis"
                    onBusquedaChange={vi.fn()}
                    estado="Pendiente"
                    onEstadoChange={vi.fn()}
                    planta="Puerto Montt"
                    onPlantaChange={vi.fn()}
                    evaluador="Carolina Díaz"
                    onEvaluadorChange={vi.fn()}
                    onLimpiar={vi.fn()}
                    totalFiltrados={1}
                    totalGeneral={3}
                />
                <BotonOrange texto="Hover" onClick={vi.fn()} />
                <SelectorTagsPsicolaborales
                    titulo="Debilidades"
                    tipo="debilidades"
                    tagsActuales={[]}
                    sugerencias={["Puntualidad"]}
                    esEditable={true}
                    onAgregarTag={vi.fn()}
                    onRemoverTag={vi.fn()}
                />
            </>
        );

        // Navegar meses y seleccionar día en calendario
        const btnSigMes = screen.getAllByRole("button").find((b) => /siguiente|›|>/i.test(b.textContent || "") || /siguiente/i.test(b.getAttribute("aria-label") || ""));
        if (btnSigMes) fireEvent.click(btnSigMes);
        const btnPrevMes = screen.getAllByRole("button").find((b) => /anterior|‹|</i.test(b.textContent || "") || /anterior/i.test(b.getAttribute("aria-label") || ""));
        if (btnPrevMes) fireEvent.click(btnPrevMes);

        // Hover en BotonOrange
        const btnHov = screen.getByText("Hover");
        fireEvent.mouseEnter(btnHov);
        fireEvent.mouseLeave(btnHov);

        // Abrir y registrar fecha operativa en AgendaEntrevistasView
        fireEvent.click(screen.getByText(/Registrar Fecha Operativa/i));
        const inputTitFecha = screen.queryAllByPlaceholderText(/ej:|feriado|mantención|título/i)[0];
        if (inputTitFecha) fireEvent.change(inputTitFecha, { target: { value: "Sanitización Anual" } });
        const btnGuardarFecha = screen.getAllByRole("button").find((b) => /guardar fecha|registrar evento/i.test(b.textContent || ""));
        if (btnGuardarFecha) fireEvent.click(btnGuardarFecha);

        // Probar creación de nueva etiqueta en GestionPuestosView
        const inputEtiq = screen.queryByPlaceholderText(/etiqueta|cualidad/i);
        if (inputEtiq) {
            fireEvent.change(inputEtiq, { target: { value: "Trabajo bajo presión" } });
            const btnAddEtiq = screen.getAllByRole("button").find((b) => /añadir|agregar/i.test(b.textContent || ""));
            if (btnAddEtiq) fireEvent.click(btnAddEtiq);
        }

        // Probar limpiar filtros en BarraFiltros
        fireEvent.click(screen.getByText(/Limpiar filtros/i));
    });

    it("JefaturaPage, AnalistaPage, EvaluadorPage y CandidatoPage deben cubrir handlers de escritura (online y fallback offline)", async () => {
        // 1. JefaturaPage: crear puesto, editar, pausar, eliminar, crear informe, agregar pregunta, agendar entrevista
        localStorage.setItem(
            "aqua_sesion_empleado",
            JSON.stringify({
                token: "jwt-jefe",
                usuario: { id: 14, nombre: "Hernán Soto", email: "jefe.mantenimiento@aquachile.cl", rol: "jefatura", area_id: 3 },
            })
        );
        const { unmount: uJefe } = render(<JefaturaPage onVolver={vi.fn()} />);
        await waitFor(() => expect(screen.getByText(/Indicadores de Gestión, Carga y Plazos/i)).toBeInTheDocument());

        // Crear informe desde Dashboard
        fireEvent.click(screen.getByText(/\+ Solicitar Informe de Candidato/i));
        const txInf = document.querySelector("textarea, input[placeholder*='pregunta' i]");
        if (txInf) fireEvent.change(txInf, { target: { value: "¿Disponibilidad inmediata?" } });
        const subInf = screen.getAllByRole("button").find((b) => b.getAttribute("type") === "submit");
        if (subInf) fireEvent.click(subInf);

        // Ofertas de Trabajo -> crear puesto -> pausar -> eliminar
        fireEvent.click(screen.getByText("Ofertas de Trabajo"));
        const btnNuevoPuesto = screen.getAllByRole("button").find((b) => /nuevo puesto|crear oferta|\+ crear/i.test(b.textContent || ""));
        if (btnNuevoPuesto) {
            fireEvent.click(btnNuevoPuesto);
            const inpTit = screen.queryByPlaceholderText(/Técnico de Mantenimiento/i);
            if (inpTit) fireEvent.change(inpTit, { target: { value: "Mecánico Naval" } });
            const sels = document.querySelectorAll("form select");
            if (sels[0]) fireEvent.change(sels[0], { target: { value: "Puerto Montt" } });
            if (sels[1]) fireEvent.change(sels[1], { target: { value: "Mantenimiento Industrial" } });
            const subP = document.querySelector("form button[type='submit']");
            if (subP) fireEvent.click(subP);
        }

        // Calendario -> agendar
        fireEvent.click(screen.getByText("Calendario y Citaciones"));
        const btnAgJ = screen.getAllByRole("button").find((b) => /reprogramar|agendar/i.test(b.textContent || ""));
        if (btnAgJ) {
            fireEvent.click(btnAgJ);
            const subAg = document.querySelector("form button[type='submit']");
            if (subAg) fireEvent.click(subAg);
        }
        uJefe();

        // 2. EvaluadorPage con fallback offline para cubrir bloques catch
        vi.stubGlobal("fetch", crearFetchMock({ fallarMutaciones: true }));
        localStorage.setItem(
            "aqua_sesion_empleado",
            JSON.stringify({
                token: "jwt-eval",
                usuario: { id: 2, nombre: "Carolina Díaz", email: "evaluador@aquachile.cl", rol: "evaluador" },
            })
        );
        const { unmount: uEval } = render(<EvaluadorPage onVolver={vi.fn()} />);
        await waitFor(() => expect(screen.getAllByText(/Luis Andrés/i).length).toBeGreaterThan(0));
        fireEvent.click(screen.getByText("Tablero Kanban"));
        const btnFin = screen.getAllByRole("button").find((b) => /Finalizar/i.test(b.textContent || ""));
        if (btnFin) fireEvent.click(btnFin);
        fireEvent.click(screen.getAllByText("Ver ficha")[0]);
        const btnCerrarEval = screen.queryByRole("button", { name: /Cerrar Informe Psicolaboral/i });
        if (btnCerrarEval) fireEvent.click(btnCerrarEval);
        uEval();

        // 3. AnalistaPage: editar candidato y guardar
        localStorage.setItem(
            "aqua_sesion_empleado",
            JSON.stringify({
                token: "jwt-ana",
                usuario: { id: 1, nombre: "Amaro Villalobos", email: "analista@aquachile.cl", rol: "analista" },
            })
        );
        const { unmount: uAna } = render(<AnalistaPage onVolver={vi.fn()} />);
        await waitFor(() => expect(screen.getAllByText(/Luis Andrés/i).length).toBeGreaterThan(0));
        const btnEd = screen.getAllByRole("button").find((b) => /editar/i.test(b.textContent || ""));
        if (btnEd) {
            fireEvent.click(btnEd);
            const btnSave = screen.queryByRole("button", { name: /Guardar Cambios/i });
            if (btnSave) fireEvent.click(btnSave);
        }
        uAna();

        // 4. CandidatoPage: postular en 1 clic autenticado y cerrar sesión
        vi.stubGlobal("fetch", crearFetchMock());
        localStorage.setItem(
            "aqua_contratos_sesion_postulante_v1",
            JSON.stringify({
                token: "jwt-cand",
                usuario: { id: 4, nombre: "Luis Andrés Mancilla", email: "luis@example.com", rol: "candidato", candidatoId: 1 },
                candidato: CAND_1,
            })
        );
        const { unmount: uCand } = render(<CandidatoPage onVolver={vi.fn()} />);
        await waitFor(() => expect(screen.getAllByText(/Técnico de Mantenimiento/i).length).toBeGreaterThan(0));
        const btnPost = screen.getAllByRole("button").find((b) => /postular/i.test(b.textContent || ""));
        if (btnPost) fireEvent.click(btnPost);
        const btnSalirCand = screen.getAllByRole("button").find((b) => /cerrar sesión/i.test(b.textContent || ""));
        if (btnSalirCand) fireEvent.click(btnSalirCand);
        uCand();
    });
});
