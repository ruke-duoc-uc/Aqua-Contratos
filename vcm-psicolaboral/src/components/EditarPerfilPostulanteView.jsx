import { useState } from "react";
import BotonOrange from "./BotonOrange.jsx";
import Icono from "./Icono.jsx";
import { COMUNAS } from "../utils/constantes";
import { abrirDocumentoPdf } from "../utils/visorCv";
import { validarRutCompleto } from "../utils/calcularRut";

const TIPOS_DOCUMENTO_PDF = [
    "Licencia Profesional",
    "Examen de Salud",
    "Certificado / Título",
    "Antecedentes",
    "Otro documento",
];

function EditarPerfilPostulanteView({ candidato, onGuardar, onVolver }) {
    const [form, setForm] = useState({
        nombres: candidato?.nombres || candidato?.nombre?.split(" ").slice(0, -2).join(" ") || candidato?.nombre || "",
        apellidos: candidato?.apellidos || candidato?.nombre?.split(" ").slice(-2).join(" ") || "",
        rut: candidato?.rut || "",
        email: candidato?.email || "",
        telefono: candidato?.telefono || "",
        direccion: candidato?.direccion || "",
        comuna: candidato?.comuna || "",
        fecha_nacimiento: candidato?.fecha_nacimiento || "",
        cv_pdf: candidato?.cv_pdf || candidato?.cvArchivo || "",
        cvDataUrl: candidato?.cvDataUrl || "",
        documentos: Array.isArray(candidato?.documentos) ? candidato.documentos : [],
    });

    const [tipoDocNuevo, setTipoDocNuevo] = useState("Licencia Profesional");
    const [nombreDocNuevo, setNombreDocNuevo] = useState("");
    const [errores, setErrores] = useState({});
    const [guardando, setGuardando] = useState(false);
    const LIMITE_CV_BYTES = 10 * 1024 * 1024;

    const handleChange = (campo, valor) => {
        setForm((prev) => ({ ...prev, [campo]: valor }));
        if (errores[campo]) {
            setErrores((prev) => ({ ...prev, [campo]: null }));
        }
    };

    const handleArchivoCv = (e) => {
        const archivo = e.target.files?.[0];
        if (!archivo) return;
        if (archivo.size > LIMITE_CV_BYTES) {
            setErrores((prev) => ({ ...prev, cv_pdf: "El archivo CV no puede superar los 10 MB." }));
            return;
        }
        setErrores((prev) => ({ ...prev, cv_pdf: null }));
        const reader = new FileReader();
        reader.onload = (ev) => {
            setForm((prev) => ({
                ...prev,
                cv_pdf: archivo.name,
                cvDataUrl: ev.target?.result || "",
            }));
        };
        reader.readAsDataURL(archivo);
    };

    const handleAgregarDocumentosPdf = (e) => {
        const archivos = Array.from(e.target.files || []);
        if (archivos.length === 0) return;

        for (const archivo of archivos) {
            const esPdf =
                archivo.type === "application/pdf" ||
                archivo.name.toLowerCase().endsWith(".pdf");
            if (!esPdf) {
                setErrores((prev) => ({
                    ...prev,
                    documentos: `El archivo "${archivo.name}" debe estar en formato PDF.`,
                }));
                continue;
            }
            if (archivo.size > LIMITE_CV_BYTES) {
                setErrores((prev) => ({
                    ...prev,
                    documentos: `El archivo "${archivo.name}" supera el límite de 10 MB.`,
                }));
                continue;
            }

            setErrores((prev) => ({ ...prev, documentos: null }));
            const tituloPersonalizado = nombreDocNuevo.trim();
            const tipoSeleccionado = tipoDocNuevo;
            const reader = new FileReader();
            reader.onload = (ev) => {
                const nuevoDoc = {
                    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                    tipo: tipoSeleccionado,
                    nombre: tituloPersonalizado || archivo.name.replace(/\.pdf$/i, ""),
                    archivo: archivo.name,
                    dataUrl: ev.target?.result || "",
                    fechaSubida: new Date().toISOString(),
                };
                setForm((prev) => ({
                    ...prev,
                    documentos: [...(prev.documentos || []), nuevoDoc],
                }));
            };
            reader.readAsDataURL(archivo);
        }

        setNombreDocNuevo("");
        e.target.value = "";
    };

    const handleEliminarDocumentoPdf = (docId) => {
        setForm((prev) => ({
            ...prev,
            documentos: (prev.documentos || []).filter((d) => d.id !== docId),
        }));
    };

    const validar = () => {
        const errs = {};
        if (!form.nombres.trim()) errs.nombres = "El nombre es obligatorio.";
        if (!form.apellidos.trim()) errs.apellidos = "Los apellidos son obligatorios.";
        if (!form.rut.trim()) {
            errs.rut = "El RUT es obligatorio.";
        } else if (!validarRutCompleto(form.rut)) {
            errs.rut = "El RUT ingresado no es válido (verifique el dígito verificador).";
        }
        if (!form.email.trim()) {
            errs.email = "El correo electrónico es obligatorio.";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
            errs.email = "Ingrese un correo electrónico con formato válido.";
        }
        if (!form.direccion.trim()) errs.direccion = "La dirección de residencia es obligatoria para poder postular.";
        if (!form.comuna || !form.comuna.trim()) errs.comuna = "La comuna es obligatoria para poder postular.";
        if (!form.fecha_nacimiento || !form.fecha_nacimiento.trim()) {
            errs.fecha_nacimiento = "La fecha de nacimiento es obligatoria para poder postular.";
        }
        if (!form.cv_pdf || !form.cv_pdf.trim()) {
            errs.cv_pdf = "Debes adjuntar tu Currículum Vitae (CV) para completar tu perfil y postular.";
        }
        setErrores(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validar()) return;

        setGuardando(true);
        try {
            const nombreCompleto = `${form.nombres.trim()} ${form.apellidos.trim()}`.trim();
            await onGuardar({
                nombres: form.nombres.trim(),
                apellidos: form.apellidos.trim(),
                nombre: nombreCompleto,
                rut: form.rut.trim(),
                email: form.email.trim().toLowerCase(),
                telefono: form.telefono.trim(),
                direccion: form.direccion.trim(),
                comuna: form.comuna,
                fecha_nacimiento: form.fecha_nacimiento,
                cv_pdf: form.cv_pdf,
                cvArchivo: form.cv_pdf,
                cvDataUrl: form.cvDataUrl,
                documentos: form.documentos || [],
            });
        } finally {
            setGuardando(false);
        }
    };

    const estiloLabel = {
        display: "block",
        fontSize: "13px",
        fontWeight: "700",
        color: "#495057",
        marginBottom: "4px",
    };

    const estiloInput = {
        width: "100%",
        padding: "8px 12px",
        fontSize: "14px",
        border: "1px solid #ced4da",
        borderRadius: "6px",
        boxSizing: "border-box",
    };

    const estiloError = {
        fontSize: "12px",
        color: "#dc3545",
        marginTop: "2px",
        display: "block",
    };

    return (
        <div style={{ maxWidth: "800px", margin: "0 auto", padding: "10px 0" }}>
            <div
                style={{
                    backgroundColor: "white",
                    borderRadius: "12px",
                    border: "1px solid #dee2e6",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
                    overflow: "hidden",
                }}
            >
                {/* Cabecera */}
                <div
                    style={{
                        padding: "20px 24px",
                        borderBottom: "1px solid #eee",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        backgroundColor: "#fafbfc",
                    }}
                >
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <div
                            style={{
                                width: "44px",
                                height: "44px",
                                borderRadius: "50%",
                                backgroundColor: "#fff4e6",
                                color: "#e8590c",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "1.5rem",
                                border: "1px solid #fed7aa",
                            }}
                        >
                            <Icono nombre="user" size={22} />
                        </div>
                        <div>
                            <h2 style={{ margin: 0, fontSize: "1.25rem", color: "#111827" }}>
                                Editar Perfil · Datos Personales
                            </h2>
                            <span style={{ fontSize: "13px", color: "#6b7280" }}>
                                Actualiza únicamente tu información de identificación y contacto
                            </span>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onVolver}
                        style={{
                            padding: "6px 14px",
                            fontSize: "13px",
                            borderRadius: "6px",
                            border: "1px solid #ced4da",
                            background: "white",
                            cursor: "pointer",
                            fontWeight: "600",
                            color: "#495057",
                        }}
                    >
                        ← Volver a Postulaciones
                    </button>
                </div>

                {/* Formulario de Datos Personales */}
                <form onSubmit={handleSubmit} noValidate style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "18px" }}>
                    {/* Nombres y Apellidos */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                        <div>
                            <label style={estiloLabel}>Nombres *</label>
                            <input
                                type="text"
                                value={form.nombres}
                                onChange={(e) => handleChange("nombres", e.target.value)}
                                placeholder="Ej: Luis Andrés"
                                style={{ ...estiloInput, borderColor: errores.nombres ? "#dc3545" : "#ced4da" }}
                            />
                            {errores.nombres && <span style={estiloError}>{errores.nombres}</span>}
                        </div>
                        <div>
                            <label style={estiloLabel}>Apellidos *</label>
                            <input
                                type="text"
                                value={form.apellidos}
                                onChange={(e) => handleChange("apellidos", e.target.value)}
                                placeholder="Ej: Mancilla Peralta"
                                style={{ ...estiloInput, borderColor: errores.apellidos ? "#dc3545" : "#ced4da" }}
                            />
                            {errores.apellidos && <span style={estiloError}>{errores.apellidos}</span>}
                        </div>
                    </div>

                    {/* RUT y Fecha de Nacimiento */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                        <div>
                            <label style={estiloLabel}>RUT *</label>
                            <input
                                type="text"
                                value={form.rut}
                                onChange={(e) => handleChange("rut", e.target.value)}
                                placeholder="Ej: 21.756.200-7"
                                style={{ ...estiloInput, borderColor: errores.rut ? "#dc3545" : "#ced4da" }}
                            />
                            {errores.rut && <span style={estiloError}>{errores.rut}</span>}
                        </div>
                        <div>
                            <label style={estiloLabel}>Fecha de Nacimiento *</label>
                            <input
                                type="date"
                                value={form.fecha_nacimiento}
                                onChange={(e) => handleChange("fecha_nacimiento", e.target.value)}
                                style={{ ...estiloInput, borderColor: errores.fecha_nacimiento ? "#dc3545" : "#ced4da" }}
                            />
                            {errores.fecha_nacimiento && <span style={estiloError}>{errores.fecha_nacimiento}</span>}
                        </div>
                    </div>

                    {/* Email y Teléfono */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                        <div>
                            <label style={estiloLabel}>Correo Electrónico *</label>
                            <input
                                type="email"
                                value={form.email}
                                onChange={(e) => handleChange("email", e.target.value)}
                                placeholder="Ej: postulante@gmail.com"
                                style={{ ...estiloInput, borderColor: errores.email ? "#dc3545" : "#ced4da" }}
                            />
                            {errores.email && <span style={estiloError}>{errores.email}</span>}
                        </div>
                        <div>
                            <label style={estiloLabel}>Teléfono de Contacto</label>
                            <input
                                type="tel"
                                value={form.telefono}
                                onChange={(e) => handleChange("telefono", e.target.value)}
                                placeholder="Ej: +56 9 8765 4321"
                                style={estiloInput}
                            />
                        </div>
                    </div>

                    {/* Dirección y Comuna */}
                    <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "16px" }}>
                        <div>
                            <label style={estiloLabel}>Dirección de Residencia *</label>
                            <input
                                type="text"
                                value={form.direccion}
                                onChange={(e) => handleChange("direccion", e.target.value)}
                                placeholder="Ej: Av. Angelmó 1420"
                                style={{ ...estiloInput, borderColor: errores.direccion ? "#dc3545" : "#ced4da" }}
                            />
                            {errores.direccion && <span style={estiloError}>{errores.direccion}</span>}
                        </div>
                        <div>
                            <label style={estiloLabel}>Comuna *</label>
                            <select
                                value={form.comuna}
                                onChange={(e) => handleChange("comuna", e.target.value)}
                                style={{ ...estiloInput, borderColor: errores.comuna ? "#dc3545" : "#ced4da" }}
                            >
                                <option value="">Seleccionar Comuna</option>
                                {COMUNAS.map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                            {errores.comuna && <span style={estiloError}>{errores.comuna}</span>}
                        </div>
                    </div>

                    {/* Currículum Vitae (PDF) */}
                    <div>
                        <label style={estiloLabel}>Currículum Vitae * (PDF o Word · máx. 10 MB)</label>
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "12px",
                                flexWrap: "wrap",
                                padding: "12px 14px",
                                backgroundColor: "#f8fafc",
                                border: "1px dashed #cbd5e1",
                                borderRadius: "8px",
                            }}
                        >
                            <label
                                htmlFor="perfil-cv-input"
                                style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "6px",
                                    padding: "8px 14px",
                                    borderRadius: "6px",
                                    border: "1px solid #e8590c",
                                    backgroundColor: "#fff4e6",
                                    color: "#e8590c",
                                    fontSize: "13px",
                                    fontWeight: "700",
                                    cursor: "pointer",
                                }}
                            >
                                <Icono nombre="fileText" size={14} />
                                {form.cv_pdf ? "Cambiar CV" : "Subir CV"}
                            </label>
                            <input
                                id="perfil-cv-input"
                                type="file"
                                accept=".pdf,application/pdf"
                                onChange={handleArchivoCv}
                                style={{ display: "none" }}
                            />
                            <span style={{ fontSize: "13px", color: form.cv_pdf ? "#166534" : "#6b7280", fontWeight: form.cv_pdf ? "600" : "400" }}>
                                {form.cv_pdf
                                    ? `✓ Archivo activo: ${form.cv_pdf}`
                                    : "Sin CV adjunto (se usará al postular en 1 clic a las ofertas)"}
                            </span>
                        </div>
                        {errores.cv_pdf && <span style={estiloError}>{errores.cv_pdf}</span>}
                    </div>

                    {/* Documentos Adicionales (Múltiples PDF: Licencias profesionales, Exámenes de salud, etc.) */}
                    <div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: "6px", marginBottom: "6px" }}>
                            <label style={{ ...estiloLabel, marginBottom: 0 }}>
                                Documentos Complementarios (PDF · Licencias profesionales, Exámenes de salud, Certificados)
                            </label>
                            <span style={{ fontSize: "12px", color: "#64748b" }}>
                                {(form.documentos || []).length} documento{(form.documentos || []).length === 1 ? "" : "s"} adjunto{(form.documentos || []).length === 1 ? "" : "s"}
                            </span>
                        </div>

                        <div
                            style={{
                                padding: "14px",
                                backgroundColor: "#f8fafc",
                                border: "1px dashed #cbd5e1",
                                borderRadius: "8px",
                                display: "flex",
                                flexDirection: "column",
                                gap: "12px",
                            }}
                        >
                            <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr auto", gap: "10px", alignItems: "end" }}>
                                <div>
                                    <label htmlFor="doc-tipo-select" style={{ fontSize: "12px", fontWeight: "600", color: "#475569", display: "block", marginBottom: "3px" }}>
                                        Tipo de Documento
                                    </label>
                                    <select
                                        id="doc-tipo-select"
                                        value={tipoDocNuevo}
                                        onChange={(e) => setTipoDocNuevo(e.target.value)}
                                        style={estiloInput}
                                    >
                                        {TIPOS_DOCUMENTO_PDF.map((t) => (
                                            <option key={t} value={t}>{t}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="doc-nombre-input" style={{ fontSize: "12px", fontWeight: "600", color: "#475569", display: "block", marginBottom: "3px" }}>
                                        Descripción / Título (opcional)
                                    </label>
                                    <input
                                        id="doc-nombre-input"
                                        type="text"
                                        value={nombreDocNuevo}
                                        onChange={(e) => setNombreDocNuevo(e.target.value)}
                                        placeholder="Ej: Licencia A4, Examen altura física..."
                                        style={estiloInput}
                                    />
                                </div>
                                <div>
                                    <label
                                        htmlFor="perfil-documentos-pdf-input"
                                        style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            gap: "6px",
                                            padding: "8px 14px",
                                            borderRadius: "6px",
                                            border: "1px solid #223b4c",
                                            backgroundColor: "#ffffff",
                                            color: "#223b4c",
                                            fontSize: "13px",
                                            fontWeight: "700",
                                            cursor: "pointer",
                                            whiteSpace: "nowrap",
                                        }}
                                    >
                                        <Icono nombre="fileText" size={14} />
                                        + Agregar PDF(s)
                                    </label>
                                    <input
                                        id="perfil-documentos-pdf-input"
                                        type="file"
                                        accept=".pdf,application/pdf"
                                        multiple
                                        onChange={handleAgregarDocumentosPdf}
                                        style={{ display: "none" }}
                                    />
                                </div>
                            </div>

                            {errores.documentos && <span style={estiloError}>{errores.documentos}</span>}

                            {(form.documentos || []).length > 0 ? (
                                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                                    {form.documentos.map((doc) => (
                                        <div
                                            key={doc.id}
                                            style={{
                                                display: "flex",
                                                justifyContent: "space-between",
                                                alignItems: "center",
                                                gap: "10px",
                                                flexWrap: "wrap",
                                                backgroundColor: "white",
                                                padding: "8px 12px",
                                                borderRadius: "6px",
                                                border: "1px solid #e2e8f0",
                                            }}
                                        >
                                            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                                                <span
                                                    style={{
                                                        backgroundColor: "#e0f2fe",
                                                        color: "#0369a1",
                                                        padding: "2px 8px",
                                                        borderRadius: "12px",
                                                        fontSize: "11px",
                                                        fontWeight: "700",
                                                        whiteSpace: "nowrap",
                                                    }}
                                                >
                                                    {doc.tipo || "PDF"}
                                                </span>
                                                <strong style={{ fontSize: "13px", color: "#1e293b" }}>
                                                    {doc.nombre || doc.archivo}
                                                </strong>
                                                <span style={{ fontSize: "12px", color: "#64748b" }}>
                                                    ({doc.archivo})
                                                </span>
                                            </div>
                                            <div style={{ display: "flex", gap: "8px" }}>
                                                <button
                                                    type="button"
                                                    onClick={() => abrirDocumentoPdf(doc, candidato)}
                                                    style={{
                                                        padding: "4px 10px",
                                                        fontSize: "12px",
                                                        fontWeight: "600",
                                                        borderRadius: "5px",
                                                        border: "1px solid #b6d4fe",
                                                        backgroundColor: "#e7f1ff",
                                                        color: "#0c63e4",
                                                        cursor: "pointer",
                                                    }}
                                                >
                                                    Ver PDF
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleEliminarDocumentoPdf(doc.id)}
                                                    style={{
                                                        padding: "4px 10px",
                                                        fontSize: "12px",
                                                        fontWeight: "600",
                                                        borderRadius: "5px",
                                                        border: "1px solid #f5c2c7",
                                                        backgroundColor: "#fff5f5",
                                                        color: "#c92a2a",
                                                        cursor: "pointer",
                                                    }}
                                                >
                                                    Eliminar
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <span style={{ fontSize: "12.5px", color: "#64748b" }}>
                                    Puedes adjuntar múltiples archivos PDF (licencias profesionales, exámenes preocupacionales/salud, certificaciones, etc.).
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Botones de Acción */}
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "flex-end",
                            gap: "12px",
                            paddingTop: "16px",
                            borderTop: "1px solid #eee",
                            marginTop: "8px",
                        }}
                    >
                        <button
                            type="button"
                            onClick={onVolver}
                            style={{
                                padding: "9px 20px",
                                fontSize: "14px",
                                border: "1px solid #ced4da",
                                borderRadius: "6px",
                                background: "white",
                                cursor: "pointer",
                                fontWeight: "600",
                                color: "#495057",
                            }}
                        >
                            Cancelar
                        </button>
                        <BotonOrange
                            texto={guardando ? "Guardando..." : "Guardar Cambios"}
                            type="submit"
                            disabled={guardando}
                        />
                    </div>
                </form>
            </div>
        </div>
    );
}

export default EditarPerfilPostulanteView;
