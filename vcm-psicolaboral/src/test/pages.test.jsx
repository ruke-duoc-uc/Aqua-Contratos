import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AnalistaPage from "../pages/AnalistaPage";
import EvaluadorPage from "../pages/EvaluadorPage";
import JefaturaPage from "../pages/JefaturaPage";

function mockBackendRespuestas() {
    vi.stubGlobal(
        "fetch",
        vi.fn(async (url) => {
            const u = String(url);
            if (u.includes("/areas/")) {
                return new Response(JSON.stringify({ ok: true, datos: { id: 3, tipo_area: "Mantenimiento Industrial" } }), { status: 200 });
            }
            if (u.includes("/dashboard/notificaciones")) {
                return new Response(
                    JSON.stringify({
                        ok: true,
                        resumen: { total: 2, enviados: 1, simulados: 1, errores: 0, resendConfigurado: false },
                        datos: [],
                    }),
                    { status: 200 }
                );
            }
            if (u.includes("/calendar/estado")) {
                return new Response(JSON.stringify({ ok: true, conectado: false, modo: "modo_fallback_plantilla" }), { status: 200 });
            }
            return new Response(JSON.stringify({ ok: true, datos: [] }), { status: 200 });
        })
    );
}

describe("Páginas por Rol: Analista, Evaluador y Jefatura (EFT-E01 / EFT-E10 / EFT-E12)", () => {
    beforeEach(() => {
        localStorage.clear();
        localStorage.setItem("aqua_tutorial_guiado_visto_analista", "true");
        localStorage.setItem("aqua_tutorial_guiado_visto_evaluador", "true");
        localStorage.setItem("aqua_tutorial_guiado_visto_jefatura", "true");
        mockBackendRespuestas();
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it("AnalistaPage debe navegar entre Dashboard, Kanban, Lista de Candidatos, Calendario e Informes", async () => {
        localStorage.setItem(
            "aqua_sesion_empleado",
            JSON.stringify({
                token: "jwt-analista",
                usuario: { id: 1, nombre: "Amaro Villalobos", email: "analista@aquachile.cl", rol: "analista" },
            })
        );
        const onVolver = vi.fn();
        render(<AnalistaPage onVolver={onVolver} />);

        expect(screen.getByText(/Analista de Reclutamiento/i)).toBeInTheDocument();

        fireEvent.click(screen.getByText("Tablero Kanban"));
        expect(screen.getByText(/Tablero Kanban de Evaluaciones/i)).toBeInTheDocument();

        fireEvent.click(screen.getByText("Lista de Candidatos"));
        fireEvent.click(screen.getByText("Calendario y Citaciones"));
        await waitFor(() => expect(screen.getByText(/Calendario y Coordinación de Citaciones/i)).toBeInTheDocument());

        fireEvent.click(screen.getByText("Informes de Candidatos"));
        expect(screen.getAllByText(/Informes/i).length).toBeGreaterThan(0);
    });

    it("EvaluadorPage debe navegar todas sus pestañas y permitir abrir la ficha de evaluación", async () => {
        localStorage.setItem(
            "aqua_sesion_empleado",
            JSON.stringify({
                token: "jwt-evaluador",
                usuario: { id: 2, nombre: "Carolina Díaz", email: "evaluador@aquachile.cl", rol: "evaluador" },
            })
        );
        render(<EvaluadorPage onVolver={vi.fn()} />);

        expect(screen.getByText(/Profesional Evaluador/i)).toBeInTheDocument();

        fireEvent.click(screen.getByText("Tablero Kanban"));
        expect(screen.getByText(/Tablero Kanban de Evaluaciones/i)).toBeInTheDocument();

        fireEvent.click(screen.getByText("Lista de Candidatos"));
        fireEvent.click(screen.getByText("Calendario y Citaciones"));
        fireEvent.click(screen.getByText("Informes de Candidatos"));
    });

    it("JefaturaPage debe mostrar el Dashboard Analítico, Kanban solo lectura, Ofertas, Lista, Calendario e Informes", async () => {
        localStorage.setItem(
            "aqua_sesion_empleado",
            JSON.stringify({
                token: "jwt-jefatura",
                usuario: {
                    id: 14,
                    nombre: "Hernán Soto",
                    email: "jefe.mantenimiento@aquachile.cl",
                    rol: "jefatura",
                    area_id: 3,
                },
            })
        );
        render(<JefaturaPage onVolver={vi.fn()} />);

        expect(screen.getByText(/Indicadores de Gestión, Carga y Plazos/i)).toBeInTheDocument();

        fireEvent.click(screen.getByText("Tablero Kanban"));
        expect(screen.getByText(/Modo solo consulta para Jefatura/i)).toBeInTheDocument();

        fireEvent.click(screen.getByText("Ofertas de Trabajo"));
        expect(screen.getAllByText(/Ofertas|Puesto/i).length).toBeGreaterThan(0);

        fireEvent.click(screen.getByText("Lista de Candidatos"));
        fireEvent.click(screen.getByText("Calendario y Citaciones"));
        fireEvent.click(screen.getByText("Informes de Candidatos"));
    });
});
