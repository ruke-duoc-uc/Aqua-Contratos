import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import TableroKanbanView from "../components/TableroKanbanView";
import DashboardGestionJefatura from "../components/DashboardGestionJefatura";
import TutorialGuiadoModal from "../components/TutorialGuiadoModal";
import HeaderRoles from "../components/HeaderRoles";
import AgendaEntrevistasView from "../components/AgendaEntrevistasView";
import CalendarioEntrevistas from "../components/CalendarioEntrevistas";
import GestionCandidatosView from "../components/GestionCandidatosView";
import PostulantesPorPuestoView from "../components/PostulantesPorPuestoView";
import GestionPuestosView from "../components/GestionPuestosView";
import BandejaInformesView from "../components/BandejaInformesView";
import MisPostulacionesView from "../components/MisPostulacionesView";
import EncabezadoDashboard from "../components/EncabezadoDashboard";
import EstadoVacio from "../components/EstadoVacio";
import BotonOrange from "../components/BotonOrange";
import AlertaAviso from "../components/AlertaAviso";
import BarraFiltros from "../components/BarraFiltros";

const CANDIDATOS_MOCK = [
    {
        id: 1,
        nombre: "Luis Andrés Mancilla",
        nombres: "Luis Andrés",
        apellidos: "Mancilla",
        rut: "11.111.111-1",
        email: "luis@example.com",
        comuna: "Puerto Montt",
        planta: "Puerto Montt",
        direccion: "Av. Costanera 100",
        fecha_nacimiento: "1996-05-10",
        cargo: "Técnico de Mantenimiento",
        especialidad: "Mecánica Industrial",
        evaluador: "Carolina Díaz",
        estado: "Pendiente",
        resultadoPsicologico: "Pendiente",
        fecha: "2026-01-10T10:00:00.000Z", // >7 días atrasado
        cv_pdf: "cv_luis.pdf",
    },
    {
        id: 2,
        nombre: "Camila Soto Reyes",
        nombres: "Camila",
        apellidos: "Soto Reyes",
        rut: "12.345.678-5",
        email: "camila@example.com",
        comuna: "Castro",
        planta: "Castro",
        cargo: "Eléctrico de Turno",
        especialidad: "Electricidad",
        evaluador: "Carolina Díaz",
        estado: "En proceso",
        resultadoPsicologico: "Recomendable",
        fecha: new Date().toISOString(),
        cv_pdf: "cv_camila.pdf",
    },
    {
        id: 3,
        nombre: "Rodrigo Fuentes",
        rut: "15.123.456-7",
        email: "rodrigo@example.com",
        planta: "Puerto Varas",
        cargo: "Operario de Planta",
        evaluador: "Amaro Villalobos",
        estado: "Finalizado",
        resultadoPsicologico: "Recomendable",
        fecha: new Date().toISOString(),
        cv_pdf: "cv_rodrigo.pdf",
    },
];

const POSTULACIONES_MOCK = [
    {
        id: 10,
        candidatoId: 1,
        puestoTrabajoId: 100,
        candidatoNombre: "Luis Andrés Mancilla",
        candidatoRut: "11.111.111-1",
        candidatoEmail: "luis@example.com",
        puestoTitulo: "Técnico de Mantenimiento",
        puestoPlanta: "Puerto Montt",
        estado: "Entrevista agendada",
        fase: "en entrevista",
        evaluadorAsignado: "Carolina Díaz",
        fechaPostulacion: "2026-10-10T10:00:00.000Z",
        fechaEntrevista: "2026-10-22T15:00:00",
        tipoCitacion: "Entrevistas online",
        enlaceGoogleMeet: "https://meet.google.com/abc-defg-hij",
        urlGoogleCalendar: "https://calendar.google.com/calendar/render?action=TEMPLATE",
    },
    {
        id: 11,
        candidatoId: 2,
        puestoTrabajoId: 100,
        candidatoNombre: "Camila Soto Reyes",
        candidatoRut: "12.345.678-5",
        candidatoEmail: "camila@example.com",
        puestoTitulo: "Técnico de Mantenimiento",
        puestoPlanta: "Puerto Montt",
        estado: "Postulado",
        evaluadorAsignado: "Sin Asignar",
        fechaPostulacion: "2026-10-11T10:00:00.000Z",
    },
];

const PUESTOS_MOCK = [
    {
        id: 100,
        area_id: 3,
        titulo: "Técnico de Mantenimiento",
        planta: "Puerto Montt",
        familiaCargo: "Mantenimiento Industrial",
        modalidad: "Presencial",
        remuneracion: "$1.200.000",
        vacantes: 2,
        estado: "Abierto",
        fechaCreacion: "2026-10-01",
        conteoModificaciones: 1,
        etiquetas: ["Responsabilidad"],
        historialModificaciones: [{ fecha: "2026-10-02", autor: "Jefe", detalle: "Vacantes actualizadas" }],
    },
    {
        id: 101,
        area_id: 3,
        titulo: "Supervisor de Planta",
        planta: "Castro",
        familiaCargo: "Mantenimiento Industrial",
        vacantes: 1,
        estado: "Borrador",
        fechaCreacion: "2026-10-05",
    },
];

const INFORMES_MOCK = [
    {
        id: 20,
        candidatoId: 1,
        candidatoNombre: "Luis Andrés Mancilla",
        urgencia: "Alta",
        estado: "Abierta",
        solicitante: "Hernán Soto",
        fechaLimite: "2026-12-30",
        destinatarios: ["analista", "evaluador"],
        preguntas: [{ id: 1, texto: "¿Tiene licencia clase B?", respuestas: [] }],
        preguntasJefatura: [{ id: 1, texto: "¿Tiene licencia clase B?", respuestas: [] }],
    },
];

describe("Vistas Operativas, Kanban, Dashboard Jefatura y Tutorial (EFT-E01 / EFT-E10)", () => {
    beforeEach(() => {
        localStorage.clear();
        vi.stubGlobal(
            "fetch",
            vi.fn(async () =>
                new Response(
                    JSON.stringify({
                        ok: true,
                        conectado: false,
                        resumen: { total: 4, enviados: 2, simulados: 2, errores: 0, resendConfigurado: false },
                        datos: { tipo_area: "Mantenimiento Industrial" },
                    }),
                    { status: 200, headers: { "Content-Type": "application/json" } }
                )
            )
        );
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it("TableroKanbanView debe agrupar en 3 columnas, filtrar, mover tarjetas y respetar soloLectura para Jefatura", () => {
        const onCambiarEstado = vi.fn();
        const onVerDetalle = vi.fn();

        const { rerender } = render(
            <TableroKanbanView
                items={CANDIDATOS_MOCK}
                soloLectura={false}
                onCambiarEstado={onCambiarEstado}
                onVerDetalle={onVerDetalle}
            />
        );

        expect(screen.getByTestId("kanban-col-Pendiente")).toHaveTextContent("Luis Andrés Mancilla");
        expect(screen.getByTestId("kanban-col-En proceso")).toHaveTextContent("Camila Soto Reyes");
        expect(screen.getByTestId("kanban-col-Finalizada")).toHaveTextContent("Rodrigo Fuentes");

        fireEvent.click(screen.getAllByText("En proceso")[0]);
        expect(onCambiarEstado).toHaveBeenCalledWith(1, "En proceso");

        fireEvent.click(screen.getAllByText("Ver ficha")[0]);
        expect(onVerDetalle).toHaveBeenCalled();

        fireEvent.change(screen.getByLabelText("Buscar en tablero Kanban"), { target: { value: "Camila" } });
        expect(screen.getByTestId("kanban-col-En proceso")).toHaveTextContent("Camila Soto Reyes");

        // En modo solo lectura (Jefatura) no deben mostrarse botones de transición
        rerender(
            <TableroKanbanView
                items={CANDIDATOS_MOCK}
                soloLectura={true}
                onCambiarEstado={onCambiarEstado}
                onVerDetalle={onVerDetalle}
            />
        );
        expect(screen.queryByText("Finalizar →")).not.toBeInTheDocument();
    });

    it("DashboardGestionJefatura debe mostrar gráficos de estado, carga por evaluador y casos atrasados", async () => {
        const onVer = vi.fn();
        render(
            <DashboardGestionJefatura
                candidatos={CANDIDATOS_MOCK}
                postulaciones={POSTULACIONES_MOCK}
                areaNombre="Mantenimiento Industrial"
                onVerCandidato={onVer}
            />
        );

        expect(screen.getByText(/Indicadores de Gestión, Carga y Plazos/i)).toBeInTheDocument();
        expect(screen.getByText(/Carga de Trabajo por Evaluador/i)).toBeInTheDocument();
        expect(screen.getAllByText(/1 atrasado/i).length).toBeGreaterThan(0);

        fireEvent.change(screen.getByLabelText("Evaluador:"), { target: { value: "Carolina Díaz" } });
        fireEvent.click(screen.getByText("Consultar"));
        expect(onVer).toHaveBeenCalled();
    });

    it("TutorialGuiadoModal y HeaderRoles deben permitir recorrer los pasos y reabrir el tutorial", () => {
        const onCerrar = vi.fn();
        const { unmount } = render(<TutorialGuiadoModal isOpen={true} rol="jefatura" onCerrar={onCerrar} />);

        expect(screen.getByText(/Paso 1 de 3/i)).toBeInTheDocument();
        fireEvent.click(screen.getByText("Siguiente →"));
        expect(screen.getByText(/Paso 2 de 3/i)).toBeInTheDocument();
        fireEvent.click(screen.getByText("Anterior"));
        expect(screen.getByText(/Paso 1 de 3/i)).toBeInTheDocument();
        fireEvent.click(screen.getByText("Siguiente →"));
        fireEvent.click(screen.getByText("Siguiente →"));
        fireEvent.click(screen.getByText("Entendido, comenzar"));
        expect(onCerrar).toHaveBeenCalled();
        unmount();

        localStorage.setItem("aqua_tutorial_guiado_visto_analista", "true");
        const onTab = vi.fn();
        const onVolver = vi.fn();
        render(
            <HeaderRoles
                rolActual="analista"
                tabActiva="dashboard"
                onCambiarTab={onTab}
                onVolver={onVolver}
            />
        );
        fireEvent.click(screen.getByText("Tablero Kanban"));
        expect(onTab).toHaveBeenCalledWith("kanban");
        fireEvent.click(screen.getByText("Tutorial"));
        expect(screen.getByRole("dialog")).toBeInTheDocument();
        fireEvent.click(screen.getByText("← Salir al Portal"));
        expect(onVolver).toHaveBeenCalled();
    });

    it("CalendarioEntrevistas y AgendaEntrevistasView deben abrir en el mes correcto (Octubre) y gestionar citas/fechas", () => {
        const onSeleccionarDia = vi.fn();
        render(
            <CalendarioEntrevistas
                entrevistas={POSTULACIONES_MOCK}
                diaSeleccionado="2026-10-22"
                onSeleccionarDia={onSeleccionarDia}
            />
        );
        // Verifica la corrección del bug m vs m - 1: 2026-10-22 debe abrir en Octubre 2026
        expect(screen.getByText(/Octubre 2026/i)).toBeInTheDocument();

        const onAgendar = vi.fn(async () => {});
        render(
            <AgendaEntrevistasView
                postulaciones={POSTULACIONES_MOCK}
                onAgendarEntrevista={onAgendar}
            />
        );
        expect(screen.getByText(/Conectar Google Calendar/i)).toBeInTheDocument();
        fireEvent.click(screen.getByText(/Registrar Fecha Operativa/i));
        expect(screen.getAllByText(/Fecha Operativa|Feriado/i).length).toBeGreaterThan(0);
    });

    it("debe renderizar y filtrar GestionCandidatosView, PostulantesPorPuestoView, GestionPuestosView, BandejaInformesView, MisPostulacionesView y componentes base", () => {
        const onVer = vi.fn();
        const onEditar = vi.fn();

        render(
            <>
                <EncabezadoDashboard subtitulo="Subtítulo Demo" />
                <EstadoVacio mensaje="Sin resultados" />
                <BotonOrange texto="Acción" onClick={onVer} />
                <AlertaAviso titulo="Aviso" mensaje="Mensaje importante" />
                <BarraFiltros
                    busqueda=""
                    onBusquedaChange={vi.fn()}
                    estado="todos"
                    onEstadoChange={vi.fn()}
                    planta="todas"
                    onPlantaChange={vi.fn()}
                    evaluador="todos"
                    onEvaluadorChange={vi.fn()}
                    onLimpiar={vi.fn()}
                    totalFiltrados={3}
                    totalGeneral={3}
                />
                <GestionCandidatosView
                    candidatos={CANDIDATOS_MOCK}
                    rolActual="analista"
                    onVerDetalle={onVer}
                    onEditarCandidato={onEditar}
                />
                <PostulantesPorPuestoView
                    postulaciones={POSTULACIONES_MOCK}
                    candidatos={CANDIDATOS_MOCK}
                    puestos={PUESTOS_MOCK}
                    onVerDetalle={onVer}
                />
                <GestionPuestosView
                    puestos={PUESTOS_MOCK}
                    etiquetas={["Responsabilidad"]}
                    areaJefeId={3}
                    nombreAreaJefe="Mantenimiento Industrial"
                    onCrearEtiqueta={vi.fn()}
                    onAbrirCrear={vi.fn()}
                    onAbrirEditar={vi.fn()}
                    onCambiarEstado={vi.fn()}
                    onEliminarPuesto={vi.fn()}
                />
                <BandejaInformesView
                    informes={INFORMES_MOCK}
                    rolActual="jefatura"
                    onAbrirCrear={vi.fn()}
                    onVerDetalle={onVer}
                />
                <MisPostulacionesView
                    postulaciones={POSTULACIONES_MOCK}
                    onIrAOfertas={vi.fn()}
                />
            </>
        );

        expect(screen.getByText("Subtítulo Demo")).toBeInTheDocument();
        expect(screen.getByText("Sin resultados")).toBeInTheDocument();
        expect(screen.getAllByText(/Luis Andrés Mancilla/i).length).toBeGreaterThan(0);
        expect(screen.getAllByText(/Técnico de Mantenimiento/i).length).toBeGreaterThan(0);
        expect(screen.getAllByText(/Solicitudes de Informes/i).length).toBeGreaterThan(0);
        expect(screen.getAllByText(/Google Meet|Google Calendar/i).length).toBeGreaterThan(0);
    });
});
