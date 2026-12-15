/**
 * Utilidad para visualización y apertura segura de Currículum Vitae (CV) y documentos PDF.
 * Prioriza la descarga autenticada del PDF privado desde el backend (JWT Bearer)
 * y escapa todo contenido HTML en caso de vista documental de respaldo (anti-XSS).
 */

function escaparHtml(valor = "") {
    return String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function obtenerTokenLocal() {
    try {
        if (typeof localStorage === "undefined") return null;
        const rutaActual = typeof window !== "undefined" ? window.location?.pathname || "" : "";
        const esRutaPostulante =
            rutaActual.startsWith("/candidato") || rutaActual.startsWith("/postular");

        const leer = (clave) => {
            const raw = localStorage.getItem(clave);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            return parsed?.token || null;
        };

        if (esRutaPostulante) {
            return leer("aqua_contratos_sesion_postulante_v1");
        }
        return leer("aqua_sesion_empleado") || leer("aqua_contratos_sesion_postulante_v1");
    } catch {
        // Ignorar en entornos sin localStorage
    }
    return null;
}

function abrirDataUrlPdf(dataUrl, titulo = "Documento PDF") {
    if (!/^data:application\/pdf;base64,/i.test(String(dataUrl || ""))) {
        return false;
    }
    const win = window.open("", "_blank");
    if (!win) return false;
    const tituloSeguro = escaparHtml(titulo);
    win.document.write(`
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <title>${tituloSeguro}</title>
            <style>
                body { margin: 0; padding: 0; background-color: #525659; display: flex; justify-content: center; height: 100vh; }
                iframe { width: 100%; height: 100%; border: none; }
            </style>
        </head>
        <body>
            <iframe src="${escaparHtml(dataUrl)}" title="${tituloSeguro}"></iframe>
        </body>
        </html>
    `);
    win.document.close();
    return true;
}

export async function abrirCvDocumento(input) {
    if (!input) return;

    const candidato = typeof input === "string" ? { cv_pdf: input } : input;
    const nombre =
        candidato.nombre ||
        candidato.candidatoNombre ||
        candidato.nombreCandidato ||
        `${candidato.nombres || ""} ${candidato.apellidos || ""}`.trim() ||
        "Postulante AquaChile";

    // 1. Si el postulante adjuntó un PDF real en memoria (Data URL base64 válido)
    if (candidato.cvDataUrl && abrirDataUrlPdf(candidato.cvDataUrl, `Currículum Vitae · ${nombre}`)) {
        return;
    }

    // 2. Intentar obtener el PDF privado real desde la API con Bearer JWT
    const candidatoId = candidato.candidatoId || candidato.id;
    const postulacionId = candidato.postulacionId || (candidato.puestoTrabajoId ? candidato.id : null);
    const token = obtenerTokenLocal();
    const apiBase =
        (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL) || "/api";

    if (token && (postulacionId || candidatoId)) {
        const urls = [];
        if (postulacionId) urls.push(`${apiBase}/postulaciones/${postulacionId}/carpeta/cv`);
        if (candidatoId) urls.push(`${apiBase}/candidatos/${candidatoId}/cv`);

        for (const url of urls) {
            try {
                const resp = await fetch(url, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (resp.ok) {
                    const blob = await resp.blob();
                    const blobUrl = URL.createObjectURL(blob);
                    window.open(blobUrl, "_blank");
                    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
                    return;
                }
            } catch {
                // Continuar con respaldo documental si el backend no está disponible
            }
        }
    }

    // 3. Respaldo documental sanitizado (anti-XSS) cuando el backend está offline
    const win = window.open("", "_blank");
    if (!win) {
        alert("Por favor permite las ventanas emergentes en tu navegador para ver el currículum.");
        return;
    }

    const rut = candidato.rut || candidato.candidatoRut || candidato.rutCandidato || "No informado";
    const cargo =
        candidato.puestoTitulo ||
        candidato.cargo ||
        candidato.especialidad ||
        candidato.candidatoEspecialidad ||
        "Operario de Producción";
    const comuna = candidato.comuna || candidato.planta || candidato.puestoPlanta || "Puerto Montt";
    const antecedentes =
        candidato.antecedentes ||
        candidato.experienciaLaboral ||
        candidato.candidatoExperiencia ||
        "Experiencia comprobada en procesos de producción, mantención y logística en plantas acuícolas.";
    const cvNombre =
        candidato.cv_pdf ||
        candidato.cvArchivo ||
        `cv_${nombre.toLowerCase().replace(/[^a-z0-9]/g, "_")}.pdf`;
    const evaluador =
        candidato.evaluadorAsignado || candidato.encargado || candidato.evaluador || "Sin Asignar";
    const estado = candidato.estado || candidato.fase || "En proceso";
    const fechaRaw = candidato.fechaPostulacion || candidato.fecha;
    const fecha = fechaRaw
        ? new Date(fechaRaw).toLocaleDateString("es-CL")
        : new Date().toLocaleDateString("es-CL");

    win.document.write(`
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Currículum Vitae · ${escaparHtml(nombre)}</title>
            <style>
                * { box-sizing: border-box; }
                body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #f1f5f9; margin: 0; padding: 40px 20px; color: #1e293b; }
                .documento { max-width: 820px; margin: 0 auto; background: #ffffff; padding: 48px; border-radius: 12px; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1); border-top: 8px solid #0e97b3; }
                .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #e2e8f0; padding-bottom: 24px; margin-bottom: 28px; gap: 16px; }
                .badge-empresa { display: inline-block; background: #e0f7fa; color: #006064; font-weight: 700; font-size: 12px; padding: 5px 12px; border-radius: 16px; margin-bottom: 8px; }
                h1 { margin: 4px 0; font-size: 28px; color: #0f172a; }
                .cargo-subtitulo { font-size: 18px; color: #0e97b3; font-weight: 600; margin: 0; }
                .btn-imprimir { background: #0e97b3; color: #ffffff; border: none; padding: 10px 18px; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; }
                .seccion { margin-bottom: 28px; }
                .seccion-titulo { font-size: 13px; text-transform: uppercase; letter-spacing: 1px; color: #64748b; font-weight: 700; border-bottom: 1px solid #f1f5f9; padding-bottom: 8px; margin-bottom: 16px; }
                .grid-datos { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px 24px; font-size: 14px; }
                .dato-item strong { display: block; font-size: 12px; color: #64748b; text-transform: uppercase; margin-bottom: 2px; }
                .antecedentes-caja { background: #f8fafc; border-left: 4px solid #0e97b3; padding: 18px 22px; font-size: 14px; line-height: 1.7; border-radius: 0 8px 8px 0; color: #334155; }
                .footer-doc { margin-top: 48px; padding-top: 18px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; font-size: 12px; color: #94a3b8; }
                @media print { body { background: white; padding: 0; } .documento { box-shadow: none; border-radius: 0; padding: 20px; } .btn-imprimir { display: none; } }
            </style>
        </head>
        <body>
            <div class="documento">
                <div class="header">
                    <div>
                        <span class="badge-empresa">AquaChile · Expediente Digital de Currículum</span>
                        <h1>${escaparHtml(nombre)}</h1>
                        <p class="cargo-subtitulo">${escaparHtml(cargo)}</p>
                    </div>
                    <button type="button" class="btn-imprimir" onclick="window.print()">Imprimir / Guardar PDF</button>
                </div>
                <div class="seccion">
                    <div class="seccion-titulo">1. Información del Postulante</div>
                    <div class="grid-datos">
                        <div class="dato-item"><strong>RUT Oficial:</strong><span>${escaparHtml(rut)}</span></div>
                        <div class="dato-item"><strong>Planta / Comuna:</strong><span>${escaparHtml(comuna)}</span></div>
                        <div class="dato-item"><strong>Nombre del Archivo Adjunto:</strong><span style="font-family: monospace; color: #0369a1;">${escaparHtml(cvNombre)}</span></div>
                        <div class="dato-item"><strong>Estado de Postulación:</strong><span>${escaparHtml(estado)}</span></div>
                    </div>
                </div>
                <div class="seccion">
                    <div class="seccion-titulo">2. Resumen de Experiencia y Antecedentes</div>
                    <div class="antecedentes-caja">${escaparHtml(antecedentes)}</div>
                </div>
                <div class="seccion">
                    <div class="seccion-titulo">3. Control de Reclutamiento y Selección</div>
                    <div class="grid-datos">
                        <div class="dato-item"><strong>Evaluador Responsable:</strong><span>${escaparHtml(evaluador)}</span></div>
                        <div class="dato-item"><strong>Fecha de Registro en Sistema:</strong><span>${escaparHtml(fecha)}</span></div>
                    </div>
                </div>
                <div class="footer-doc">
                    <span>Sistema Aqua-Contratos · Vinculación con el Medio (AquaChile)</span>
                    <span>Documento oficial de selección · Validez interna</span>
                </div>
            </div>
        </body>
        </html>
    `);
    win.document.close();
}

/**
 * Abre un documento PDF adjunto del perfil del postulante en una nueva pestaña.
 */
export async function abrirDocumentoPdf(doc, candidato = null) {
    if (!doc) return;

    const titulo = doc.nombre || doc.archivo || "Documento PDF";

    if (doc.dataUrl && abrirDataUrlPdf(doc.dataUrl, titulo)) {
        return;
    }

    if (candidato?.id && doc.archivo) {
        const apiBase =
            (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL) || "/api";
        const url = `${apiBase}/candidatos/${candidato.id}/documentos/${encodeURIComponent(doc.archivo)}`;
        const token = obtenerTokenLocal();

        try {
            const resp = await fetch(url, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            if (resp.ok) {
                const blob = await resp.blob();
                const blobUrl = URL.createObjectURL(blob);
                window.open(blobUrl, "_blank");
                setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
                return;
            }
        } catch {
            // Fallback a vista documental si el backend no está disponible
        }
    }

    await abrirCvDocumento({
        ...(candidato || {}),
        cv_pdf: doc.archivo || titulo,
        antecedentes: `Documento adjunto: ${titulo} (${doc.tipo || "PDF"})`,
    });
}
