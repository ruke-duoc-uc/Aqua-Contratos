/**
 * Tablero Kanban de Gestión Interna (EFT-E10 / Req. 7)
 * Flujo: Pendiente -> En proceso -> Finalizada
 * Con filtros, trazabilidad de fechas/responsables, alerta de retrasos
 * y control de permisos (solo lectura para Jefatura).
 */
import { useState, useMemo } from "react";
import Icono from "./Icono.jsx";

const COLUMNAS_KANBAN = [
    {
        id: "Pendiente",
        titulo: "Pendiente",
        descripcion: "Postulaciones recibidas o en revisión inicial",
        colorBorde: "#f59e0b",
        bgHeader: "#fffbeb",
        colorTexto: "#92400e",
        estadoDestino: "Pendiente",
    },
    {
        id: "En proceso",
        titulo: "En proceso",
        descripcion: "Entrevista agendada o evaluación psicolaboral en curso",
        colorBorde: "#0284c7",
        bgHeader: "#f0f9ff",
        colorTexto: "#075985",
        estadoDestino: "En proceso",
    },
    {
        id: "Finalizada",
        titulo: "Finalizada",
        descripcion: "Evaluación psicolaboral emitida y cerrada",
        colorBorde: "#16a34a",
        bgHeader: "#f0fdf4",
        colorTexto: "#166534",
        estadoDestino: "Finalizado",
    },
];

function clasificarColumna(estado = "") {
    const est = String(estado || "").toLowerCase();
    if (est.includes("finaliz")) return "Finalizada";
    if (est.includes("proceso") || est.includes("entrevista")) return "En proceso";
    return "Pendiente";
}

function calcularDiasTranscurridos(fechaStr) {
    if (!fechaStr) return 0;
    const t = new Date(fechaStr).getTime();
    if (Number.isNaN(t)) return 0;
    return Math.max(0, Math.floor((Date.now() - t) / 86400000));
}

export default function TableroKanbanView({
    items = [],
    soloLectura = false,
    onCambiarEstado,
    onVerDetalle,
}) {
    const [busqueda, setBusqueda] = useState("");
    const [filtroEvaluador, setFiltroEvaluador] = useState("todos");
    const [filtroPlanta, setFiltroPlanta] = useState("todas");

    const evaluadores = useMemo(() => {
        const set = new Set();
        for (const it of items) {
            const ev = it.evaluador || it.evaluadorAsignado;
            if (ev) set.add(ev);
        }
        return Array.from(set).sort();
    }, [items]);

    const plantas = useMemo(() => {
        const set = new Set();
        for (const it of items) {
            const pl = it.planta || it.comuna;
            if (pl) set.add(pl);
        }
        return Array.from(set).sort();
    }, [items]);

    const filtrados = useMemo(() => {
        const q = busqueda.trim().toLowerCase();
        return items.filter((it) => {
            const okTexto =
                !q ||
                (it.nombre || "").toLowerCase().includes(q) ||
                (it.rut || "").toLowerCase().includes(q) ||
                (it.cargo || it.especialidad || "").toLowerCase().includes(q);
            const ev = it.evaluador || it.evaluadorAsignado || "";
            const okEval = filtroEvaluador === "todos" || ev === filtroEvaluador;
            const pl = it.planta || it.comuna || "";
            const okPlanta = filtroPlanta === "todas" || pl === filtroPlanta;
            return okTexto && okEval && okPlanta;
        });
    }, [items, busqueda, filtroEvaluador, filtroPlanta]);

    const columnasConItems = useMemo(() => {
        return COLUMNAS_KANBAN.map((col) => ({
            ...col,
            tarjetas: filtrados.filter((it) => clasificarColumna(it.estado) === col.id),
        }));
    }, [filtrados]);

    return (
        <div
            style={{
                backgroundColor: "#ffffff",
                borderRadius: "10px",
                border: "1px solid #e2e8f0",
                padding: "20px",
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
                    marginBottom: "16px",
                }}
            >
                <div>
                    <h3 style={{ margin: 0, fontSize: "18px", color: "#0b3b60", display: "flex", alignItems: "center", gap: "8px" }}>
                        <Icono nombre="kanban" size={18} color="#0b3b60" />
                        Tablero Kanban de Evaluaciones
                    </h3>
                    <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#64748b" }}>
                        Flujo operativo: Pendiente → En proceso → Finalizada
                        {soloLectura ? " (Modo solo consulta para Jefatura)" : " · Cambios persistentes con trazabilidad"}
                    </p>
                </div>

                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                    <input
                        type="search"
                        className="form-control form-control-sm"
                        placeholder="Buscar candidato, RUT o cargo..."
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        style={{ minWidth: "210px" }}
                        aria-label="Buscar en tablero Kanban"
                    />
                    <select
                        className="form-select form-select-sm"
                        value={filtroEvaluador}
                        onChange={(e) => setFiltroEvaluador(e.target.value)}
                        style={{ width: "auto", minWidth: "165px", paddingRight: "2.25rem" }}
                        aria-label="Filtrar Kanban por evaluador"
                    >
                        <option value="todos">Todos los Evaluadores</option>
                        {evaluadores.map((ev) => (
                            <option key={ev} value={ev}>{ev}</option>
                        ))}
                    </select>
                    <select
                        className="form-select form-select-sm"
                        value={filtroPlanta}
                        onChange={(e) => setFiltroPlanta(e.target.value)}
                        style={{ width: "auto", minWidth: "145px", paddingRight: "2.25rem" }}
                        aria-label="Filtrar Kanban por planta"
                    >
                        <option value="todas">Todas las Plantas</option>
                        {plantas.map((pl) => (
                            <option key={pl} value={pl}>{pl}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                    gap: "16px",
                    alignItems: "start",
                }}
            >
                {columnasConItems.map((col) => (
                    <div
                        key={col.id}
                        data-testid={`kanban-col-${col.id}`}
                        style={{
                            backgroundColor: "#f8fafc",
                            borderRadius: "8px",
                            border: "1px solid #e2e8f0",
                            borderTop: `4px solid ${col.colorBorde}`,
                            overflow: "hidden",
                        }}
                    >
                        <div
                            style={{
                                backgroundColor: col.bgHeader,
                                padding: "12px 14px",
                                borderBottom: "1px solid #e2e8f0",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                            }}
                        >
                            <div>
                                <strong style={{ fontSize: "14.5px", color: col.colorTexto }}>
                                    {col.titulo}
                                </strong>
                                <div style={{ fontSize: "11.5px", color: "#64748b" }}>{col.descripcion}</div>
                            </div>
                            <span
                                style={{
                                    backgroundColor: col.colorBorde,
                                    color: "#ffffff",
                                    fontWeight: "700",
                                    fontSize: "12px",
                                    padding: "2px 9px",
                                    borderRadius: "999px",
                                }}
                            >
                                {col.tarjetas.length}
                            </span>
                        </div>

                        <div style={{ padding: "12px", display: "flex", flexDirection: "column", gap: "10px", minHeight: "140px" }}>
                            {col.tarjetas.length === 0 ? (
                                <div style={{ textAlign: "center", padding: "24px 10px", color: "#94a3b8", fontSize: "12.5px" }}>
                                    Sin casos en {col.titulo.toLowerCase()}
                                </div>
                            ) : (
                                col.tarjetas.map((item) => {
                                    const dias = calcularDiasTranscurridos(item.fecha || item.fechaPostulacion);
                                    const esAtrasado = col.id !== "Finalizada" && dias > 7;
                                    return (
                                        <div
                                            key={item.id}
                                            style={{
                                                backgroundColor: "#ffffff",
                                                borderRadius: "8px",
                                                border: esAtrasado ? "1px solid #fca5a5" : "1px solid #e2e8f0",
                                                padding: "12px",
                                                boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
                                            }}
                                        >
                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "6px" }}>
                                                <strong style={{ fontSize: "13.5px", color: "#0f172a" }}>
                                                    {item.nombre || item.candidatoNombre || "Postulante"}
                                                </strong>
                                                {esAtrasado && (
                                                    <span
                                                        style={{
                                                            fontSize: "10.5px",
                                                            fontWeight: "700",
                                                            backgroundColor: "#fee2e2",
                                                            color: "#991b1b",
                                                            padding: "2px 6px",
                                                            borderRadius: "4px",
                                                            whiteSpace: "nowrap",
                                                        }}
                                                    >
                                                        Atrasado ({dias}d)
                                                    </span>
                                                )}
                                            </div>
                                            <div style={{ fontSize: "12px", color: "#475569", marginTop: "3px" }}>
                                                {item.cargo || item.puestoTitulo || item.especialidad || "Cargo general"}
                                            </div>
                                            <div style={{ fontSize: "11.5px", color: "#64748b", marginTop: "6px", display: "flex", flexWrap: "wrap", gap: "8px" }}>
                                                <span>RUT: <strong>{item.rut || "—"}</strong></span>
                                                <span>Planta: <strong>{item.planta || item.comuna || "—"}</strong></span>
                                            </div>
                                            <div style={{ fontSize: "11.5px", color: "#64748b", marginTop: "4px" }}>
                                                Responsable: <strong>{item.evaluador || item.evaluadorAsignado || "Sin Asignar"}</strong>
                                            </div>
                                            {item.resultadoPsicologico && item.resultadoPsicologico !== "Pendiente" && (
                                                <div style={{ marginTop: "6px" }}>
                                                    <span
                                                        style={{
                                                            fontSize: "11px",
                                                            fontWeight: "700",
                                                            backgroundColor: "#e0f2fe",
                                                            color: "#0369a1",
                                                            padding: "2px 7px",
                                                            borderRadius: "4px",
                                                        }}
                                                    >
                                                        Dictamen: {item.resultadoPsicologico}
                                                    </span>
                                                </div>
                                            )}

                                            <div
                                                style={{
                                                    marginTop: "10px",
                                                    paddingTop: "8px",
                                                    borderTop: "1px solid #f1f5f9",
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "center",
                                                    flexWrap: "wrap",
                                                    gap: "6px",
                                                }}
                                            >
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-primary"
                                                    style={{ fontSize: "11.5px", padding: "3px 8px" }}
                                                    onClick={() => onVerDetalle && onVerDetalle(item)}
                                                >
                                                    Ver ficha
                                                </button>

                                                {!soloLectura && typeof onCambiarEstado === "function" && (
                                                    <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
                                                        {col.id !== "Pendiente" && (
                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-outline-secondary"
                                                                style={{ fontSize: "11px", padding: "2px 7px" }}
                                                                onClick={() => onCambiarEstado(item.id, "Pendiente")}
                                                            >
                                                                ← Pendiente
                                                            </button>
                                                        )}
                                                        {col.id !== "En proceso" && (
                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-outline-info"
                                                                style={{ fontSize: "11px", padding: "2px 7px" }}
                                                                onClick={() => onCambiarEstado(item.id, "En proceso")}
                                                            >
                                                                En proceso
                                                            </button>
                                                        )}
                                                        {col.id !== "Finalizada" && (
                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-outline-success"
                                                                style={{ fontSize: "11px", padding: "2px 7px" }}
                                                                onClick={() => onCambiarEstado(item.id, "Finalizado")}
                                                            >
                                                                Finalizar →
                                                            </button>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
