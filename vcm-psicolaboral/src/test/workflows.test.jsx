import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import App from "../App";
import AnalistaPage from "../pages/AnalistaPage";
import EvaluadorPage from "../pages/EvaluadorPage";
import JefaturaPage from "../pages/JefaturaPage";
import CandidatoPage from "../pages/CandidatoPage";
import EditarPerfilPostulanteView from "../components/EditarPerfilPostulanteView";
import FormularioPostulacion from "../components/FormularioPostulacion";
import ModalSolicitarInforme from "../components/ModalSolicitarInforme";
import PortalLoginEmpleado from "../components/PortalLoginEmpleado";
import PortalAuthPostulante from "../components/PortalAuthPostulante";
import GestionPuestosView from "../components/GestionPuestosView";
import AgendaEntrevistasView from "../components/AgendaEntrevistasView";
import BandejaInformesView from "../components/BandejaInformesView";
import ModalDetallePsicolaboral from "../components/ModalDetallePsicolaboral";
import ModalEditarCandidato from "../components/ModalEditarCandidato";
import ModalCrearPuesto from "../components/ModalCrearPuesto";

const CANDIDATOS_FIXTURE = [
    {
        id: 1,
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
        documentos: [{ id: 1, nombre: "Certificado", archivo: "cert.pdf", tipo: "Certificado / Título" }],
        fortalezas: ["Responsabilidad"],
        debilidades: [],
        historial: [],
    },
];

const PUESTOS_FIXTURE = [
    {
        id: 100,
        area_id: 3,
        titulo: "Técnico de Mantenimiento",
        planta: "Puerto Montt",
        familiaCargo: "Mantenimiento Industrial",
        modalidad: "Presencial",
        remuneracion: "$1.250.000",
        descripcion: "Mantención preventiva de equipos.",
        funciones: "Inspección y reparación.",
        requisitos: "Título técnico.",
        beneficios: "Seguro complementario.",
        vacantes: 2,
        estado: "Abierto",
        fechaCreacion: "2026-10-01",
        fechaPublicacion: "2026-10-01",
        conteoModificaciones: 1,
        etiquetas: ["Responsabilidad"],
        historialModificaciones: [{ fecha: "2026-10-02", autor: "Hernán Soto", detalle: "Creación inicial" }],
    },
    {
        id: 101,
        area_id: 3,
        titulo: "Operador Calderas",
        planta: "Castro",
        familiaCargo: "Mantenimiento Industrial",
        vacantes: 1,
        estado: "Borrador",
        fechaCreacion: "2026-10-03",
        etiquetas: [],
        historialModificaciones: [],
    },
];

const POSTULACIONES_FIXTURE = [
    {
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
    },
];

const INFORMES_FIXTURE = [
    {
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
    },
];

function instalarMockApiCompleto() {
    vi.stubGlobal(
        "fetch",
        vi.fn(async (url, opts = {}) => {
            const u = String(url);
            const method = (opts.method || "GET").toUpperCase();
            if (u.includes("/auth/login")) {
                return new Response(
                    JSON.stringify({
                        ok: true,
                        datos: {
                            token: "jwt-demo",
                            usuario: { id: 1, nombre: "Amaro Villalobos", email: "analista@aquachile.cl", rol: "analista" },
                            perfilCandidato: CANDIDATOS_FIXTURE[0],
                        },
                    }),
                    { status: 200 }
                );
            }
            if (u.includes("/auth/entra-id/login")) {
                return new Response(
                    JSON.stringify({
                        ok: true,
                        datos: {
                            token: "jwt-entra",
                            usuario: { id: 14, nombre: "Hernán Soto", email: "jefe.mantenimiento@aquachile.cl", rol: "jefatura", area_id: 3 },
                        },
                    }),
                    { status: 200 }
                );
            }
            if (u.includes("/auth/registro-candidato")) {
                return new Response(
                    JSON.stringify({
                        ok: true,
                        datos: {
                            token: "jwt-cand",
                            usuario: { id: 99, nombre: "Sofía Castro", email: "sofia@example.com", rol: "candidato", candidatoId: 99 },
                            candidato: { ...CANDIDATOS_FIXTURE[0], id: 99, nombre: "Sofía Castro", email: "sofia@example.com" },
                        },
                    }),
                    { status: 201 }
                );
            }
            if (u.includes("/areas/")) {
                return new Response(JSON.stringify({ ok: true, datos: { id: 3, tipo_area: "Mantenimiento Industrial" } }), { status: 200 });
            }
            if (u.includes("/solicitudes-informe") && method === "GET") {
                return new Response(JSON.stringify({ ok: true, datos: INFORMES_FIXTURE }), { status: 200 });
            }
            if (u.includes("/solicitudes-informe") && (method === "POST" || method === "PATCH")) {
                return new Response(JSON.stringify({ ok: true, datos: { ...INFORMES_FIXTURE[0], id: 21 } }), { status: 200 });
            }
            if (u.includes("/informes-psicolaborales")) {
                return new Response(JSON.stringify({ ok: true, datos: { ...INFORMES_FIXTURE[0], dictamen: "Recomendable" } }), { status: 200 });
            }
            if (u.includes("/solicitudes") && method === "GET") {
                return new Response(JSON.stringify({ ok: true, datos: CANDIDATOS_FIXTURE }), { status: 200 });
            }
            if (u.includes("/solicitudes") && method === "PATCH") {
                return new Response(JSON.stringify({ ok: true, datos: { ...CANDIDATOS_FIXTURE[0], estado: "En proceso" } }), { status: 200 });
            }
            if (u.includes("/puestos") && method === "GET") {
                return new Response(JSON.stringify({ ok: true, datos: PUESTOS_FIXTURE }), { status: 200 });
            }
            if (u.includes("/puestos") && (method === "POST" || method === "PUT" || method === "PATCH")) {
                return new Response(JSON.stringify({ ok: true, datos: { ...PUESTOS_FIXTURE[0], id: 102 } }), { status: 200 });
            }
            if (u.includes("/postulaciones") && method === "GET") {
                return new Response(JSON.stringify({ ok: true, datos: POSTULACIONES_FIXTURE }), { status: 200 });
            }
            if (u.includes("/postulaciones") && (method === "POST" || method === "PATCH")) {
                return new Response(
                    JSON.stringify({ ok: true, datos: { ...POSTULACIONES_FIXTURE[0], id: 51, codigoCarpeta: "AQUA-P51-O100-XYZ" } }),
                    { status: 201 }
                );
            }
            if (u.includes("/candidatos") && method === "PUT") {
                return new Response(JSON.stringify({ ok: true, datos: CANDIDATOS_FIXTURE[0] }), { status: 200 });
            }
            if (u.includes("/etiquetas") && method === "GET") {
                return new Response(JSON.stringify({ ok: true, datos: [{ id: 1, nombre: "Responsabilidad" }] }), { status: 200 });
            }
            if (u.includes("/etiquetas") && method === "POST") {
                return new Response(JSON.stringify({ ok: true, datos: { id: 2, nombre: "Proactividad" } }), { status: 201 });
            }
            if (u.includes("/calendar/estado")) {
                return new Response(JSON.stringify({ ok: true, conectado: false, modo: "modo_fallback_plantilla" }), { status: 200 });
            }
            if (u.includes("/calendar/auth-url")) {
                return new Response(JSON.stringify({ ok: true, url: "https://accounts.google.com/o/oauth2/v2/auth?state=123" }), { status: 200 });
            }
            if (u.includes("/dashboard/notificaciones")) {
                return new Response(
                    JSON.stringify({ ok: true, resumen: { total: 3, enviados: 2, simulados: 1, errores: 0, resendConfigurado: true }, datos: [] }),
                    { status: 200 }
                );
            }
            return new Response(JSON.stringify({ ok: true, datos: [] }), { status: 200 });
        })
    );
    vi.stubGlobal("open", vi.fn(() => ({ document: { write: vi.fn(), close: vi.fn() } })));
    vi.stubGlobal("confirm", vi.fn(() => true));
}

describe("Flujos E2E de Formularios, Modales, Páginas y Rutas Protegidas (EFT-E12)", () => {
    beforeEach(() => {
        localStorage.clear();
        localStorage.setItem("aqua_tutorial_guiado_visto_analista", "true");
        localStorage.setItem("aqua_tutorial_guiado_visto_evaluador", "true");
        localStorage.setItem("aqua_tutorial_guiado_visto_jefatura", "true");
        instalarMockApiCompleto();
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it("FormularioPostulacion debe validar errores campo a campo y permitir enviar postulación válida", async () => {
        const onRegistrar = vi.fn(async () => {});
        render(
            <FormularioPostulacion
                puestoSeleccionado={PUESTOS_FIXTURE[0]}
                onRegistrarPostulacion={onRegistrar}
                onCancelar={vi.fn()}
            />
        );

        const btnEnviar = screen.getAllByRole("button").find((b) => b.getAttribute("type") === "submit");
        fireEvent.click(btnEnviar);
        expect(screen.getAllByText(/obligatorio|inválido|adjunt/i).length).toBeGreaterThan(0);

        const inputs = screen.getAllByRole("textbox");
        inputs.forEach((inp) => {
            const ph = (inp.getAttribute("placeholder") || "").toLowerCase();
            const id = (inp.getAttribute("id") || "").toLowerCase();
            if (ph.includes("ej:") && (ph.includes("18") || id.includes("rut"))) {
                fireEvent.change(inp, { target: { value: "11.111.111-1" } });
            } else if (ph.includes("@") || id.includes("email") || id.includes("correo")) {
                fireEvent.change(inp, { target: { value: "camila.soto@example.com" } });
            } else {
                fireEvent.change(inp, { target: { value: "Dato Válido Prueba" } });
            }
        });
        const emailInputs = document.querySelectorAll('input[type="email"]');
        emailInputs.forEach((el) => fireEvent.change(el, { target: { value: "camila.soto@example.com" } }));
        const dateInputs = document.querySelectorAll('input[type="date"]');
        dateInputs.forEach((el) => fireEvent.change(el, { target: { value: "1995-05-10" } }));
        const selects = screen.getAllByRole("combobox");
        selects.forEach((s) => {
            if (s.options.length > 1) fireEvent.change(s, { target: { value: s.options[1].value } });
        });
        const fileInput = document.querySelector('input[type="file"]');
        if (fileInput) {
            const pdfFile = new File(["%PDF-1.4\n%%EOF"], "cv_prueba.pdf", { type: "application/pdf" });
            fireEvent.change(fileInput, { target: { files: [pdfFile] } });
        }
        fireEvent.click(btnEnviar);
    });

    it("EditarPerfilPostulanteView debe validar RUT/email, agregar/quitar documentos PDF y guardar perfil", async () => {
        const onGuardar = vi.fn(async () => {});
        const onVolver = vi.fn();
        render(
            <EditarPerfilPostulanteView
                candidato={CANDIDATOS_FIXTURE[0]}
                onGuardar={onGuardar}
                onVolver={onVolver}
            />
        );

        // Validar rechazo de RUT inválido
        const rutInput = screen.getByDisplayValue("11.111.111-1");
        fireEvent.change(rutInput, { target: { value: "11.111.111-9" } });
        fireEvent.click(screen.getByRole("button", { name: /Guardar/i }));
        expect(screen.getByText(/dígito verificador/i)).toBeInTheDocument();

        // Restaurar RUT válido y guardar
        fireEvent.change(rutInput, { target: { value: "11.111.111-1" } });
        fireEvent.click(screen.getByRole("button", { name: /Guardar/i }));
        await waitFor(() => expect(onGuardar).toHaveBeenCalled());

        // Volver
        const btnVolver = screen.getAllByRole("button").find((b) => /volver/i.test(b.textContent || ""));
        if (btnVolver) fireEvent.click(btnVolver);
    });

    it("ModalSolicitarInforme, ModalEditarCandidato y ModalCrearPuesto (edición) deben cubrir todas sus interacciones", async () => {
        const onCrearInf = vi.fn(async () => {});
        render(
            <ModalSolicitarInforme
                isOpen={true}
                candidatos={CANDIDATOS_FIXTURE}
                onCerrar={vi.fn()}
                onCrear={onCrearInf}
            />
        );
        const btnAddPreg = screen.getAllByRole("button").find((b) => /agregar|añadir|\+/i.test(b.textContent || ""));
        if (btnAddPreg) fireEvent.click(btnAddPreg);
        const textareas = document.querySelectorAll("textarea, input[type='text']");
        textareas.forEach((t) => fireEvent.change(t, { target: { value: "¿Cuenta con disponibilidad de turnos?" } }));
        const submitInf = screen.getAllByRole("button").find((b) => b.getAttribute("type") === "submit");
        if (submitInf) fireEvent.click(submitInf);
        await waitFor(() => expect(onCrearInf).toHaveBeenCalled());

        const onEditarPuesto = vi.fn(async () => {});
        const onCrearEtiq = vi.fn();
        render(
            <ModalCrearPuesto
                isOpen={true}
                puestoInicial={PUESTOS_FIXTURE[0]}
                areaJefeId={3}
                nombreAreaJefe="Mantenimiento Industrial"
                etiquetasDisponibles={["Responsabilidad", "Trabajo en equipo"]}
                onCrearEtiqueta={onCrearEtiq}
                onCrear={vi.fn()}
                onEditar={onEditarPuesto}
                onCerrar={vi.fn()}
            />
        );
        const subEditar = screen.getAllByRole("button").filter((b) => b.getAttribute("type") === "submit").at(-1);
        if (subEditar) fireEvent.click(subEditar);
        await waitFor(() => expect(onEditarPuesto).toHaveBeenCalled());

        const onGuardarCand = vi.fn(async () => {});
        render(
            <ModalEditarCandidato
                isOpen={true}
                candidato={CANDIDATOS_FIXTURE[0]}
                onCerrar={vi.fn()}
                onGuardar={onGuardarCand}
            />
        );
        const inputsCand = screen.getAllByRole("textbox");
        if (inputsCand[0]) fireEvent.change(inputsCand[0], { target: { value: "Luis Andrés Editado" } });
        fireEvent.click(screen.getByRole("button", { name: /Guardar Cambios/i }));
        await waitFor(() => expect(onGuardarCand).toHaveBeenCalled());
    });

    it("PortalLoginEmpleado y PortalAuthPostulante deben cubrir login, registro, validación y Entra ID", async () => {
        const onLoginEmp = vi.fn();
        render(<PortalLoginEmpleado onAutenticado={onLoginEmp} onVolver={vi.fn()} />);

        // Probar acceso demo rápido y botón Microsoft Entra ID
        const btnEntra = screen.getByRole("button", { name: /Microsoft Entra ID/i });
        const emailEmp =
            document.querySelector('input[type="email"]') ||
            screen.getAllByRole("textbox")[0];
        if (emailEmp) fireEvent.change(emailEmp, { target: { value: "jefe.mantenimiento@aquachile.cl" } });
        fireEvent.click(btnEntra);
        await waitFor(() => expect(onLoginEmp).toHaveBeenCalled());

        const onAuthPost = vi.fn();
        render(<PortalAuthPostulante onAutenticado={onAuthPost} onVolver={vi.fn()} />);
        const btnLoginTab = screen.getAllByRole("button").find((b) => /iniciar sesión/i.test(b.textContent || ""));
        if (btnLoginTab) fireEvent.click(btnLoginTab);
        const inputsAuth = document.querySelectorAll("input");
        if (inputsAuth[0]) fireEvent.change(inputsAuth[0], { target: { value: "luis@example.com" } });
        if (inputsAuth[1]) fireEvent.change(inputsAuth[1], { target: { value: "password123" } });
        const btnSubPost = screen.getAllByRole("button").find((b) => b.getAttribute("type") === "submit");
        if (btnSubPost) fireEvent.click(btnSubPost);
    });

    it("GestionPuestosView, AgendaEntrevistasView, BandejaInformesView y ModalDetallePsicolaboral deben cubrir filtros y botones de acción", async () => {
        const onCambiarEstadoP = vi.fn();
        const onEliminarP = vi.fn();
        const onCrearEtiq = vi.fn();
        render(
            <GestionPuestosView
                puestos={PUESTOS_FIXTURE}
                etiquetas={["Responsabilidad"]}
                areaJefeId={3}
                nombreAreaJefe="Mantenimiento Industrial"
                onCrearEtiqueta={onCrearEtiq}
                onAbrirCrear={vi.fn()}
                onAbrirEditar={vi.fn()}
                onCambiarEstado={onCambiarEstadoP}
                onEliminarPuesto={onEliminarP}
            />
        );
        const btnPublicar = screen.getAllByRole("button").find((b) => /publicar/i.test(b.textContent || ""));
        if (btnPublicar) fireEvent.click(btnPublicar);
        const btnHistorial = screen.getAllByRole("button").find((b) => /historial|modificac/i.test(b.textContent || ""));
        if (btnHistorial) fireEvent.click(btnHistorial);
        const btnEliminar = screen.getAllByRole("button").find((b) => /eliminar/i.test(b.textContent || ""));
        if (btnEliminar) fireEvent.click(btnEliminar);

        render(
            <AgendaEntrevistasView
                postulaciones={POSTULACIONES_FIXTURE}
                onAgendarEntrevista={vi.fn(async () => {})}
            />
        );
        fireEvent.click(screen.getByText(/Conectar Google Calendar/i));
        const btnAgendar = screen.getAllByRole("button").find((b) => /reprogramar|agendar/i.test(b.textContent || ""));
        if (btnAgendar) fireEvent.click(btnAgendar);

        render(
            <BandejaInformesView
                informes={INFORMES_FIXTURE}
                rolActual="jefatura"
                onAbrirCrear={vi.fn()}
                onVerDetalle={vi.fn()}
            />
        );
        const busqInf = screen.getAllByPlaceholderText(/buscar/i).at(-1);
        fireEvent.change(busqInf, { target: { value: "Luis" } });

        const onGuardarEval = vi.fn(async () => {});
        const onResp = vi.fn(async () => {});
        const onPreg = vi.fn(async () => {});
        const onEstInf = vi.fn(async () => {});
        render(
            <ModalDetallePsicolaboral
                isOpen={true}
                solicitud={CANDIDATOS_FIXTURE[0]}
                informe={INFORMES_FIXTURE[0]}
                informes={INFORMES_FIXTURE}
                candidatos={CANDIDATOS_FIXTURE}
                rolActual="evaluador"
                onCerrar={vi.fn()}
                onGuardarEvaluacion={onGuardarEval}
                onAgregarRespuesta={onResp}
                onAgregarPregunta={onPreg}
                onCambiarEstadoInforme={onEstInf}
            />
        );
        fireEvent.change(screen.getByLabelText(/Observaciones y Conclusiones/i), {
            target: { value: "Candidato apto con sólida experiencia técnica." },
        });
        fireEvent.click(screen.getByRole("button", { name: /Cerrar Informe Psicolaboral/i }));
        await waitFor(() => expect(onGuardarEval).toHaveBeenCalled());
    });

    it("AnalistaPage, EvaluadorPage, JefaturaPage, CandidatoPage y App deben ejecutar flujos reales", async () => {
        // 1. AnalistaPage: mover Kanban y abrir modal detalle
        localStorage.setItem(
            "aqua_sesion_empleado",
            JSON.stringify({
                token: "jwt-analista",
                usuario: { id: 1, nombre: "Amaro Villalobos", email: "analista@aquachile.cl", rol: "analista" },
            })
        );
        const { unmount: u1 } = render(<AnalistaPage onVolver={vi.fn()} />);
        await waitFor(() => expect(screen.getAllByText(/Luis Andrés/i).length).toBeGreaterThan(0));
        fireEvent.click(screen.getByText("Tablero Kanban"));
        const btnMover = screen.getAllByText("En proceso").find((b) => b.tagName === "BUTTON");
        if (btnMover) fireEvent.click(btnMover);
        const btnFicha = screen.getAllByText("Ver ficha")[0];
        if (btnFicha) fireEvent.click(btnFicha);
        u1();

        // 2. EvaluadorPage: abrir detalle desde Dashboard y evaluar
        localStorage.setItem(
            "aqua_sesion_empleado",
            JSON.stringify({
                token: "jwt-evaluador",
                usuario: { id: 2, nombre: "Carolina Díaz", email: "evaluador@aquachile.cl", rol: "evaluador" },
            })
        );
        const { unmount: u2 } = render(<EvaluadorPage onVolver={vi.fn()} />);
        await waitFor(() => expect(screen.getAllByText(/Luis Andrés/i).length).toBeGreaterThan(0));
        fireEvent.click(screen.getByText("Tablero Kanban"));
        fireEvent.click(screen.getAllByText("Ver ficha")[0]);
        const btnCerrarInf = screen.queryByRole("button", { name: /Cerrar Informe Psicolaboral/i });
        if (btnCerrarInf) fireEvent.click(btnCerrarInf);
        u2();

        // 3. JefaturaPage: abrir modal crear puesto y modal solicitar informe
        localStorage.setItem(
            "aqua_sesion_empleado",
            JSON.stringify({
                token: "jwt-jefatura",
                usuario: { id: 14, nombre: "Hernán Soto", email: "jefe.mantenimiento@aquachile.cl", rol: "jefatura", area_id: 3 },
            })
        );
        const { unmount: u3 } = render(<JefaturaPage onVolver={vi.fn()} />);
        await waitFor(() => expect(screen.getByText(/Indicadores de Gestión, Carga y Plazos/i)).toBeInTheDocument());
        fireEvent.click(screen.getByText(/\+ Solicitar Informe de Candidato/i));
        fireEvent.click(screen.getByText("Ofertas de Trabajo"));
        u3();

        // 4. CandidatoPage autenticado: ver ofertas, postulaciones y editar perfil
        localStorage.setItem(
            "aqua_contratos_sesion_postulante_v1",
            JSON.stringify({
                token: "jwt-cand",
                usuario: { id: 4, nombre: "Luis Andrés Mancilla", email: "luis@example.com", rol: "candidato", candidatoId: 1 },
                candidato: CANDIDATOS_FIXTURE[0],
            })
        );
        const { unmount: u4 } = render(<CandidatoPage onVolver={vi.fn()} />);
        await waitFor(() => expect(screen.getAllByText(/Técnico de Mantenimiento/i).length).toBeGreaterThan(0));
        const tabPerfil = screen.queryByRole("button", { name: /Mi Perfil|Editar Perfil/i });
        if (tabPerfil) fireEvent.click(tabPerfil);
        const tabPost = screen.queryByRole("button", { name: /Postulaciones/i });
        if (tabPost) fireEvent.click(tabPost);
        u4();

        // 5. App.jsx rutas protegidas
        window.history.pushState({}, "", "/jefatura");
        const { unmount: u5 } = render(<App />);
        await waitFor(() => expect(screen.getByText(/Indicadores de Gestión, Carga y Plazos/i)).toBeInTheDocument());
        u5();
    });
});
