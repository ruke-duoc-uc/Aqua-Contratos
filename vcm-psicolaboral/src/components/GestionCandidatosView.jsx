/** Vista Web: Gestión y Catálogo de Candidatos y Postulantes
 * @Autor Amaro Villalobos
 * Interfaz requerida en las bases del MVP para listar, registrar, buscar
 * y administrar información de los postulantes de AquaChile.
 *
 * Atributos del postulante:
 * - rut
 * - nombres
 * - apellidos
 * - direccion
 * - comuna
 * - fecha_nacimiento (edad)
 * - cv_pdf
 **/
import { useState, useMemo } from "react";
import { calcularEdad } from "../utils/calcularRut";
import { abrirCvDocumento, abrirDocumentoPdf } from "../utils/visorCv";
import Icono from "./Icono";

function GestionCandidatosView({
    candidatos = [],
    rolActual,
    onEditarCandidato,
    onVerDetalle,
}) {
    const [busqueda, setBusqueda] = useState("");
    const [filtroComuna, setFiltroComuna] = useState("todas");
    const [filtroEstado, setFiltroEstado] = useState("todos");

    const esAnalista = rolActual === "analista";

    // Obtener lista única de comunas disponibles a partir de los datos
    const comunas = useMemo(() => {
        const setComunas = new Set();
        candidatos.forEach((c) => {
            const com = c.comuna || c.planta;
            if (com) setComunas.add(com);
        });
        return Array.from(setComunas).sort();
    }, [candidatos]);

    // Filtrar candidatos en base a los atributos solicitados
    const candidatosFiltrados = useMemo(() => {
        return candidatos.filter((c) => {
            const termino = busqueda.toLowerCase().trim();
            const nombres = (c.nombres || (c.nombre ? c.nombre.split(" ").slice(0, -2).join(" ") || c.nombre.split(" ")[0] : "")).toLowerCase();
            const apellidos = (c.apellidos || (c.nombre ? c.nombre.split(" ").slice(-2).join(" ") : "")).toLowerCase();
            const nombreCompleto = (c.nombre || `${c.nombres || ""} ${c.apellidos || ""}`).toLowerCase();
            const rut = (c.rut || "").toLowerCase();
            const direccion = (c.direccion || "").toLowerCase();
            const comuna = (c.comuna || c.planta || "").toLowerCase();

            const coincideTexto =
                !termino ||
                nombres.includes(termino) ||
                apellidos.includes(termino) ||
                nombreCompleto.includes(termino) ||
                rut.includes(termino) ||
                direccion.includes(termino) ||
                comuna.includes(termino);

            const coincideComuna =
                filtroComuna === "todas" ||
                comuna === filtroComuna.toLowerCase();

            const estado = (c.estado || "Pendiente").toLowerCase();
            const coincideEstado =
                filtroEstado === "todos" ||
                estado === filtroEstado.toLowerCase();

            return coincideTexto && coincideComuna && coincideEstado;
        });
    }, [candidatos, busqueda, filtroComuna, filtroEstado]);

    const handleLimpiarFiltros = () => {
        setBusqueda("");
        setFiltroComuna("todas");
        setFiltroEstado("todos");
    };

    const hayFiltrosActivos = busqueda.trim() !== "" || filtroComuna !== "todas" || filtroEstado !== "todos";

    return (
        <section
            style={{
                backgroundColor: "white",
                borderRadius: "10px",
                border: "1px solid #dbe3eb",
                borderTop: "4px solid #223b4c",
                overflow: "hidden",
                boxShadow: "0 3px 10px rgba(34, 59, 76, 0.05)",
            }}
        >
            {/* Cabecera de la sección */}
            <div
                style={{
                    padding: "16px 20px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: "1px solid #eee",
                    flexWrap: "wrap",
                    gap: "12px",
                }}
            >
                <div>
                    <h2 style={{ margin: 0, fontSize: "1.25rem", display: "flex", alignItems: "center", gap: "8px" }}>
                        <Icono nombre="users" size={20} color="#0e97b3" />
                        Lista de Postulantes (Usuarios Registrados)
                    </h2>
                    <span style={{ fontSize: "13px", color: "gray" }}>
                        Todos los usuarios que se registraron en la plataforma con su RUT, nombres, apellidos, dirección, comuna, edad y CV
                    </span>
                </div>
            </div>

            {/* Barra de Filtros y Búsqueda */}
            <div className="filtros-barra-contenedor" style={{ padding: "12px 20px", display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
                <div className="buscador-input-wrapper" style={{ flex: "1 1 240px" }}>
                    <input
                        type="text"
                        className="buscador-input"
                        placeholder="Buscar por RUT, nombres, apellidos, dirección o comuna..."
                        value={busqueda}
                        onChange={(e) => setBusqueda(e.target.value)}
                        aria-label="Buscar postulantes"
                    />
                </div>

                <select
                    className="filtro-select"
                    value={filtroComuna}
                    onChange={(e) => setFiltroComuna(e.target.value)}
                    aria-label="Filtrar por comuna"
                >
                    <option value="todas">Todas las Comunas</option>
                    {comunas.map((com) => (
                        <option key={com} value={com}>
                            {com}
                        </option>
                    ))}
                </select>

                <select
                    className="filtro-select"
                    value={filtroEstado}
                    onChange={(e) => setFiltroEstado(e.target.value)}
                    aria-label="Filtrar por estado"
                >
                    <option value="todos">Todos los Estados</option>
                    <option value="Pendiente">Pendiente</option>
                    <option value="En revisión">En revisión</option>
                    <option value="En proceso">En proceso</option>
                    <option value="Finalizado">Finalizado</option>
                </select>

                {hayFiltrosActivos && (
                    <button
                        type="button"
                        className="boton-limpiar-filtros"
                        onClick={handleLimpiarFiltros}
                        title="Restablecer filtros"
                    >
                        Limpiar
                    </button>
                )}

                <span style={{ fontSize: "12px", color: "#6c757d", marginLeft: "auto" }}>
                    Mostrando <strong>{candidatosFiltrados.length}</strong> de {candidatos.length} postulantes
                </span>
            </div>

            {/* Listado en Formato Tabla Acorde a los Atributos Solicitados */}
            <div className="table-responsive shadow-sm" style={{ borderRadius: "8px" }}>
                <table className="table table-hover align-middle mb-0" style={{ fontSize: "13.5px" }}>
                    <thead>
                        <tr style={{ backgroundColor: "#223b4c", color: "white", textAlign: "left" }}>
                            <th style={{ padding: "12px 14px" }}>RUT</th>
                            <th style={{ padding: "12px 14px" }}>Nombres</th>
                            <th style={{ padding: "12px 14px" }}>Apellidos</th>
                            <th style={{ padding: "12px 14px" }}>Contacto</th>
                            <th style={{ padding: "12px 14px" }}>Dirección</th>
                            <th style={{ padding: "12px 14px" }}>Comuna</th>
                            <th style={{ padding: "12px 14px" }}>Fecha Nac. (Edad)</th>
                            <th style={{ padding: "12px 14px" }}>Estado</th>
                            <th style={{ padding: "12px 14px" }}>Documentos (PDF)</th>
                            <th style={{ padding: "12px 14px", textAlign: "center" }}>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {candidatosFiltrados.length > 0 ? (
                            candidatosFiltrados.map((c) => {
                                // Normalización de nombres y apellidos si venían unificados en 'nombre'
                                const nombresMostrar = c.nombres || (c.nombre ? c.nombre.split(" ").slice(0, -2).join(" ") || c.nombre.split(" ")[0] : "—");
                                const apellidosMostrar = c.apellidos || (c.nombre ? c.nombre.split(" ").slice(-2).join(" ") || c.nombre.split(" ").slice(1).join(" ") : "—");
                                const direccionMostrar = c.direccion || "Dirección no informada";
                                const comunaMostrar = c.comuna || c.planta || "No informada";
                                const fechaNac = c.fecha_nacimiento;
                                const edad = fechaNac ? calcularEdad(fechaNac) : null;
                                const cvArchivo = c.cv_pdf || c.cvArchivo || (c.nombre ? `cv_${c.nombre.toLowerCase().replace(/[^a-z0-9]/g, "_")}.pdf` : null);
                                const docsExtras = Array.isArray(c.documentos) ? c.documentos : [];
                                const estadoTexto = c.estado || "Pendiente";
                                const claseBadgeEstado =
                                    estadoTexto.toLowerCase() === "en proceso"
                                        ? "badge bg-primary"
                                        : estadoTexto.toLowerCase() === "finalizado" || estadoTexto.toLowerCase() === "finalizada"
                                        ? "badge bg-success"
                                        : estadoTexto.toLowerCase() === "en revisión" || estadoTexto.toLowerCase() === "en revision"
                                        ? "badge bg-secondary"
                                        : "badge bg-warning text-dark";

                                return (
                                    <tr
                                        key={c.id}
                                        style={{
                                            borderBottom: "1px solid #f0f0f0",
                                            fontWeight: "500",
                                        }}
                                    >
                                        {/* 1. RUT */}
                                        <td style={{ padding: "12px 14px", fontWeight: "bold", whiteSpace: "nowrap" }}>
                                            {c.rut}
                                        </td>

                                        {/* 2. Nombres */}
                                        <td style={{ padding: "12px 14px" }}>
                                            {nombresMostrar}
                                        </td>

                                        {/* 3. Apellidos */}
                                        <td style={{ padding: "12px 14px" }}>
                                            {apellidosMostrar}
                                        </td>

                                        {/* 4. Contacto */}
                                        <td style={{ padding: "12px 14px", fontSize: "12px", color: "#475569" }}>
                                            <div>{c.email || "Sin correo"}</div>
                                            {c.telefono && (
                                                <div style={{ color: "#64748b", whiteSpace: "nowrap" }}>{c.telefono}</div>
                                            )}
                                        </td>

                                        {/* 5. Dirección */}
                                        <td style={{ padding: "12px 14px", color: "#555" }}>
                                            {direccionMostrar}
                                        </td>

                                        {/* 6. Comuna */}
                                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                                            <span
                                                style={{
                                                    display: "inline-block",
                                                    whiteSpace: "nowrap",
                                                    backgroundColor: "#f0f4f8",
                                                    color: "#334e68",
                                                    padding: "3px 8px",
                                                    borderRadius: "4px",
                                                    fontSize: "12px",
                                                    fontWeight: "600",
                                                }}
                                            >
                                                {comunaMostrar}
                                            </span>
                                        </td>

                                        {/* 7. Fecha de Nacimiento (Edad) */}
                                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                                            {fechaNac ? (
                                                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                                    <span>{fechaNac}</span>
                                                    {edad !== null && (
                                                        <span
                                                            style={{
                                                                backgroundColor: "#e8f5e9",
                                                                color: "#2e7d32",
                                                                padding: "2px 6px",
                                                                borderRadius: "10px",
                                                                fontSize: "11px",
                                                                fontWeight: "bold",
                                                                whiteSpace: "nowrap",
                                                            }}
                                                        >
                                                            {edad} años
                                                        </span>
                                                    )}
                                                </div>
                                            ) : (
                                                <span style={{ color: "#999", fontStyle: "italic" }}>No registrada</span>
                                            )}
                                        </td>

                                        {/* 8. Estado */}
                                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                                            <span
                                                className={`${claseBadgeEstado} px-2 py-1`}
                                                style={{ whiteSpace: "nowrap", display: "inline-block" }}
                                            >
                                                {estadoTexto}
                                            </span>
                                        </td>

                                        {/* 9. Documentos (PDF) */}
                                        <td style={{ padding: "12px 14px" }}>
                                            <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "flex-start" }}>
                                                {cvArchivo ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => abrirCvDocumento(c)}
                                                        className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1 shadow-sm"
                                                        title={`Abrir ${cvArchivo} en nueva pestaña`}
                                                        style={{ fontSize: "12px", padding: "3px 8px", cursor: "pointer", whiteSpace: "nowrap" }}
                                                    >
                                                        <Icono nombre="fileText" size={13} />
                                                        <span>{cvArchivo}</span>
                                                        <Icono nombre="externalLink" size={12} />
                                                    </button>
                                                ) : (
                                                    <span style={{ color: "#999", fontSize: "12px" }}>Sin CV</span>
                                                )}
                                                {docsExtras.length > 0 && (
                                                    <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
                                                        {docsExtras.map((doc) => (
                                                            <button
                                                                key={doc.id || doc.archivo}
                                                                type="button"
                                                                onClick={() => abrirDocumentoPdf(doc, c)}
                                                                title={`Abrir ${doc.tipo || "PDF"}: ${doc.nombre || doc.archivo}`}
                                                                style={{
                                                                    fontSize: "11px",
                                                                    padding: "2px 7px",
                                                                    borderRadius: "10px",
                                                                    border: "1px solid #bae6fd",
                                                                    backgroundColor: "#f0f9ff",
                                                                    color: "#0369a1",
                                                                    fontWeight: "600",
                                                                    cursor: "pointer",
                                                                    whiteSpace: "nowrap",
                                                                }}
                                                            >
                                                                📄 {doc.tipo ? `${doc.tipo}` : doc.nombre || doc.archivo}
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </td>

                                        {/* Acciones */}
                                        <td
                                            style={{
                                                padding: "12px 14px",
                                                textAlign: "center",
                                                whiteSpace: "nowrap",
                                            }}
                                        >
                                            <div style={{ display: "inline-flex", gap: "8px" }}>
                                                <button
                                                    type="button"
                                                    onClick={() => onVerDetalle(c)}
                                                    style={{
                                                        backgroundColor: "#e3f2fd",
                                                        color: "#0d47a1",
                                                        border: "none",
                                                        padding: "6px 10px",
                                                        borderRadius: "4px",
                                                        fontSize: "12px",
                                                        fontWeight: "bold",
                                                        cursor: "pointer",
                                                    }}
                                                    title="Ver antecedentes completos del postulante"
                                                >
                                                    Ver Ficha
                                                </button>

                                                {esAnalista && (
                                                    <button
                                                        type="button"
                                                        onClick={() => onEditarCandidato(c)}
                                                        style={{
                                                            backgroundColor: "#fff3cd",
                                                            color: "#856404",
                                                            border: "none",
                                                            padding: "6px 10px",
                                                            borderRadius: "4px",
                                                            fontSize: "12px",
                                                            fontWeight: "bold",
                                                            cursor: "pointer",
                                                        }}
                                                        title="Editar datos del postulante"
                                                    >
                                                        Editar
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        ) : (
                            <tr>
                                <td colSpan="10" style={{ padding: "40px 20px", textAlign: "center", color: "gray" }}>
                                    No se encontraron postulantes que coincidan con la búsqueda.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

export default GestionCandidatosView;
