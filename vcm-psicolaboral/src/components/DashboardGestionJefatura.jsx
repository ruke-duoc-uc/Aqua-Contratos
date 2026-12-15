/**
 * Panel Analítico y de Seguimiento para Jefatura (EFT-E10 / Req. 8)
 * Acceso de solo consulta: gráficos de estados, carga de trabajo por evaluador,
 * control de plazos, casos atrasados y trazabilidad de notificaciones Resend.
 */
import { useState, useMemo, useEffect } from "react";
import Icono from "./Icono.jsx";
import { api } from "../services/api";

function calcularDiasDesde(fechaStr) {
    if (!fechaStr) return 0;
    const ms = new Date(fechaStr).getTime();
    if (Number.isNaN(ms)) return 0;
    return Math.max(0, Math.floor((Date.now() - ms) / 86400000));
}

export default function DashboardGestionJefatura({
    candidatos = [],
    postulaciones = [],
    areaNombre = "Área Operativa",
    onVerCandidato,
}) {
    const [filtroEvaluador, setFiltroEvaluador] = useState("todos");
    const [resumenCorreos, setResumenCorreos] = useState(null);

    useEffect(() => {
        let activo = true;
        api.getNotificacionesCorreo({ limite: 20 })
            .then((res) => {
                if (activo && res?.resumen) setResumenCorreos(res.resumen);
            })
            .catch(() => {});
        return () => {
            activo = false;
        };
    }, []);

    // Evaluadores presentes en los registros del área
    const evaluadores = useMemo(() => {
        const set = new Set();
        candidatos.forEach((c) => {
            if (c.evaluador) set.add(c.evaluador);
        });
        postulaciones.forEach((p) => {
            if (p.evaluadorAsignado) set.add(p.evaluadorAsignado);
        });
        return Array.from(set).sort();
    }, [candidatos, postulaciones]);

    const candidatosFiltrados = useMemo(() => {
        if (filtroEvaluador === "todos") return candidatos;
        return candidatos.filter(
            (c) => (c.evaluador || "Sin Asignar") === filtroEvaluador
        );
    }, [candidatos, filtroEvaluador]);

    const postulacionesFiltradas = useMemo(() => {
        if (filtroEvaluador === "todos") return postulaciones;
        return postulaciones.filter(
            (p) => (p.evaluadorAsignado || p.evaluador || "Sin Asignar") === filtroEvaluador
        );
    }, [postulaciones, filtroEvaluador]);

    // Estadísticas para el gráfico de barras de estados
    const metricasEstados = useMemo(() => {
        const total = Math.max(1, candidatosFiltrados.length);
        const pendientes = candidatosFiltrados.filter(
            (c) => c.estado === "Pendiente" || c.estado === "En revisión"
        ).length;
        const enProceso = candidatosFiltrados.filter((c) => c.estado === "En proceso").length;
        const finalizadas = candidatosFiltrados.filter(
            (c) => c.estado === "Finalizado" || c.estado === "Finalizada"
        ).length;
        const entrevistas = postulacionesFiltradas.filter((p) => Boolean(p.fechaEntrevista)).length;

        return [
            { label: "Pendientes", valor: pendientes, pct: Math.round((pendientes / total) * 100), color: "#f59e0b" },
            { label: "En proceso", valor: enProceso, pct: Math.round((enProceso / total) * 100), color: "#0284c7" },
            { label: "Finalizadas", valor: finalizadas, pct: Math.round((finalizadas / total) * 100), color: "#16a34a" },
            {
                label: "Entrevistas agendadas",
                valor: entrevistas,
                pct: Math.min(100, Math.round((entrevistas / Math.max(1, postulacionesFiltradas.length)) * 100)),
                color: "#7c3aed",
            },
        ];
    }, [candidatosFiltrados, postulacionesFiltradas]);

    // Carga de trabajo y atrasos por evaluador
    const cargaEvaluadores = useMemo(() => {
        const mapa = {};
        for (const c of candidatos) {
            const ev = c.evaluador || "Sin Asignar";
            if (!mapa[ev]) {
                mapa[ev] = { evaluador: ev, total: 0, pendientes: 0, enProceso: 0, finalizadas: 0, atrasados: 0 };
            }
            const item = mapa[ev];
            item.total += 1;
            const est = (c.estado || "").toLowerCase();
            if (est.includes("finaliz")) item.finalizadas += 1;
            else if (est.includes("proceso")) item.enProceso += 1;
            else item.pendientes += 1;

            if (!est.includes("finaliz") && calcularDiasDesde(c.fecha) > 7) {
                item.atrasados += 1;
            }
        }
        return Object.values(mapa).sort((a, b) => b.total - a.total);
    }, [candidatos]);

    const maxCarga = useMemo(
        () => Math.max(1, ...cargaEvaluadores.map((e) => e.total)),
        [cargaEvaluadores]
    );

    const casosAtrasados = useMemo(() => {
        return candidatosFiltrados
            .filter((c) => !(c.estado || "").toLowerCase().includes("finaliz") && calcularDiasDesde(c.fecha) > 7)
            .map((c) => ({ ...c, diasAtraso: calcularDiasDesde(c.fecha) }))
            .sort((a, b) => b.diasAtraso - a.diasAtraso);
    }, [candidatosFiltrados]);

    return (
        <div
            style={{
                backgroundColor: "#ffffff",
                borderRadius: "10px",
                border: "1px solid #e2e8f0",
                padding: "20px",
                marginBottom: "20px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            }}
        >
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px",
                    marginBottom: "18px",
                    paddingBottom: "12px",
                    borderBottom: "1px solid #f1f5f9",
                }}
            >
                <div>
                    <h3 style={{ margin: 0, fontSize: "17px", color: "#0b3b60", display: "flex", alignItems: "center", gap: "8px" }}>
                        <Icono nombre="barChart" size={18} color="#0b3b60" />
                        Indicadores de Gestión, Carga y Plazos · {areaNombre}
                    </h3>
                    <span style={{ fontSize: "12.5px", color: "#64748b" }}>
                        Vista ejecutiva de solo consulta (sin modificación de evaluaciones) · Datos persistentes
                    </span>
                </div>

                <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                    <label htmlFor="jefatura-filtro-evaluador" style={{ fontSize: "12.5px", fontWeight: "700", color: "#475569", margin: 0 }}>
                        Evaluador:
                    </label>
                    <select
                        id="jefatura-filtro-evaluador"
                        className="form-select form-select-sm"
                        value={filtroEvaluador}
                        onChange={(e) => setFiltroEvaluador(e.target.value)}
                        style={{ width: "auto", minWidth: "180px", paddingRight: "2.25rem" }}
                    >
                        <option value="todos">Todos los responsables</option>
                        {evaluadores.map((ev) => (
                            <option key={ev} value={ev}>{ev}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
                    gap: "18px",
                }}
            >
                {/* Gráfico 1: Distribución de Estados */}
                <div style={{ backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "14px" }}>
                    <h4 style={{ margin: "0 0 12px", fontSize: "14px", color: "#1e293b", fontWeight: "700" }}>
                        Distribución de Procesos y Entrevistas
                    </h4>
                    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                        {metricasEstados.map((m) => (
                            <div key={m.label}>
                                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px", marginBottom: "4px" }}>
                                    <span style={{ color: "#334155", fontWeight: "600" }}>{m.label}</span>
                                    <strong style={{ color: "#0f172a" }}>{m.valor} ({m.pct}%)</strong>
                                </div>
                                <div style={{ width: "100%", height: "10px", backgroundColor: "#e2e8f0", borderRadius: "999px", overflow: "hidden" }}>
                                    <div
                                        style={{
                                            width: `${Math.max(m.valor > 0 ? 6 : 0, m.pct)}%`,
                                            height: "100%",
                                            backgroundColor: m.color,
                                            borderRadius: "999px",
                                            transition: "width 0.3s ease",
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>

                    {resumenCorreos && (
                        <div style={{ marginTop: "14px", paddingTop: "10px", borderTop: "1px solid #e2e8f0", fontSize: "12px", color: "#475569", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "6px" }}>
                            <span>
                                <strong>Notificaciones Resend:</strong> {resumenCorreos.enviados} reales · {resumenCorreos.simulados} dev · {resumenCorreos.errores} errores
                            </span>
                            <span style={{ color: resumenCorreos.resendConfigurado ? "#166534" : "#92400e", fontWeight: "700" }}>
                                {resumenCorreos.resendConfigurado ? "API Activa" : "Modo Demo"}
                            </span>
                        </div>
                    )}
                </div>

                {/* Gráfico 2: Carga de Trabajo por Evaluador */}
                <div style={{ backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "14px" }}>
                    <h4 style={{ margin: "0 0 12px", fontSize: "14px", color: "#1e293b", fontWeight: "700" }}>
                        Carga de Trabajo por Evaluador / Responsable
                    </h4>
                    {cargaEvaluadores.length === 0 ? (
                        <p style={{ fontSize: "12.5px", color: "#64748b", margin: 0 }}>Sin asignaciones registradas en el área.</p>
                    ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                            {cargaEvaluadores.map((ev) => (
                                <div key={ev.evaluador}>
                                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12.5px", marginBottom: "4px", gap: "6px" }}>
                                        <span style={{ color: "#1e293b", fontWeight: "600" }}>{ev.evaluador}</span>
                                        <span style={{ fontSize: "11.5px", color: "#475569" }}>
                                            <strong>{ev.total}</strong> casos ({ev.pendientes} pend. · {ev.enProceso} proc. · {ev.finalizadas} fin.)
                                            {ev.atrasados > 0 && (
                                                <span style={{ marginLeft: "6px", color: "#b91c1c", fontWeight: "700" }}>
                                                    · {ev.atrasados} atrasado{ev.atrasados > 1 ? "s" : ""}
                                                </span>
                                            )}
                                        </span>
                                    </div>
                                    <div style={{ width: "100%", height: "9px", backgroundColor: "#e2e8f0", borderRadius: "999px", overflow: "hidden" }}>
                                        <div
                                            style={{
                                                width: `${Math.round((ev.total / maxCarga) * 100)}%`,
                                                height: "100%",
                                                backgroundColor: ev.atrasados > 0 ? "#dc2626" : "#0b3b60",
                                                borderRadius: "999px",
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Panel 3: Control de Plazos y Casos Atrasados (> 7 días) */}
                <div style={{ backgroundColor: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                        <h4 style={{ margin: 0, fontSize: "14px", color: "#1e293b", fontWeight: "700" }}>
                            Alertas de Plazo (&gt; 7 días sin cierre)
                        </h4>
                        <span
                            style={{
                                fontSize: "11.5px",
                                fontWeight: "700",
                                padding: "2px 8px",
                                borderRadius: "999px",
                                backgroundColor: casosAtrasados.length > 0 ? "#fee2e2" : "#dcfce7",
                                color: casosAtrasados.length > 0 ? "#991b1b" : "#166534",
                            }}
                        >
                            {casosAtrasados.length} atrasado{casosAtrasados.length === 1 ? "" : "s"}
                        </span>
                    </div>

                    {casosAtrasados.length === 0 ? (
                        <div style={{ padding: "14px", backgroundColor: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "6px", fontSize: "12.5px", color: "#166534" }}>
                            Todos los procesos del área se encuentran dentro del plazo esperado (≤ 7 días).
                        </div>
                    ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "190px", overflowY: "auto" }}>
                            {casosAtrasados.slice(0, 6).map((c) => (
                                <div
                                    key={c.id}
                                    style={{
                                        backgroundColor: "#ffffff",
                                        border: "1px solid #fecaca",
                                        borderRadius: "6px",
                                        padding: "8px 10px",
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        gap: "8px",
                                        fontSize: "12px",
                                    }}
                                >
                                    <div>
                                        <strong style={{ color: "#0f172a", display: "block" }}>{c.nombre}</strong>
                                        <span style={{ color: "#64748b" }}>
                                            {c.cargo || c.especialidad} · {c.evaluador || "Sin Asignar"} ({c.diasAtraso} días)
                                        </span>
                                    </div>
                                    {typeof onVerCandidato === "function" && (
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-outline-danger"
                                            style={{ fontSize: "11px", padding: "2px 8px" }}
                                            onClick={() => onVerCandidato(c)}
                                        >
                                            Consultar
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
