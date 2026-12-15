/**
 * Servicio de Almacenamiento Privado de CVs y Carpetas por Postulación (EFT-E07)
 *
 * Crea automáticamente una carpeta privada única por cada postulación
 * (`uploads/postulantes/postulacion_<codigoUnico>_<nombre>/`) asociada a la
 * oferta y a la postulación, validando formato PDF y tamaño máximo, y
 * almacenando CV, informe psicolaboral y transcripción/anotaciones autorizadas.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_UPLOADS_DIR = path.resolve(__dirname, "../../uploads/postulantes");
export const MAX_CV_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * Asegura la existencia del directorio base
 */
function asegurarDirectorioBase() {
    if (!fs.existsSync(BASE_UPLOADS_DIR)) {
        fs.mkdirSync(BASE_UPLOADS_DIR, { recursive: true });
    }
}

/**
 * Sanitiza una cadena para uso seguro en nombres de carpetas y archivos
 */
function sanitizarNombre(texto = "") {
    return String(texto)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9_-]/g, "_")
        .replace(/_+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 50);
}

/**
 * Normaliza el nombre de archivo PDF evitando path traversal.
 */
function sanitizarNombrePdf(nombreArchivo, fallback = "documento.pdf") {
    const base = path.basename(String(nombreArchivo || fallback));
    const sinExt = base.replace(/\.pdf$/i, "");
    const limpio = sanitizarNombre(sinExt) || "documento";
    return `${limpio}.pdf`;
}

function escaparTextoPdf(texto = "") {
    return String(texto)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\\/g, "\\\\")
        .replace(/\(/g, "\\(")
        .replace(/\)/g, "\\)")
        .replace(/[^\x20-\x7E]/g, " ");
}

/**
 * Genera un PDF mínimo válido en bytes si el postulante no adjuntó un archivo real en demo rápida
 */
function generarPdfMinimo(nombre = "Postulante", rut = "", cargo = "") {
    const streamBody = [
        "BT",
        "/F1 18 Tf",
        "50 720 Td",
        "(Curriculum Vitae - AquaChile) Tj",
        "/F1 12 Tf",
        "0 -30 Td",
        `(Postulante: ${escaparTextoPdf(nombre)}) Tj`,
        "0 -20 Td",
        `(RUT: ${escaparTextoPdf(rut || "No informado")}) Tj`,
        "0 -20 Td",
        `(Cargo Postulado: ${escaparTextoPdf(cargo || "General")}) Tj`,
        "0 -30 Td",
        "(Documento generado por el sistema de postulacion Aqua-Contratos.) Tj",
        "ET",
    ].join("\n");

    const objetos = [
        "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
        "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
        "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
        `4 0 obj << /Length ${Buffer.byteLength(streamBody, "utf-8")} >> stream\n${streamBody}\nendstream\nendobj\n`,
        "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
    ];

    let pdf = "%PDF-1.4\n";
    const offsets = [0];
    for (const obj of objetos) {
        offsets.push(Buffer.byteLength(pdf, "utf-8"));
        pdf += obj;
    }
    const startXref = Buffer.byteLength(pdf, "utf-8");
    pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i < offsets.length; i++) {
        pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
    }
    pdf += `trailer << /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${startXref}\n%%EOF`;
    return Buffer.from(pdf, "utf-8");
}

function leerMetadata(rutaCarpeta) {
    const rutaMeta = path.join(rutaCarpeta, "metadata.json");
    if (!fs.existsSync(rutaMeta)) return null;
    try {
        return JSON.parse(fs.readFileSync(rutaMeta, "utf-8"));
    } catch {
        return null;
    }
}

function escribirMetadata(rutaCarpeta, metadata) {
    const rutaMeta = path.join(rutaCarpeta, "metadata.json");
    fs.writeFileSync(rutaMeta, JSON.stringify(metadata, null, 2), "utf-8");
}

function localizarCarpetaPostulacion({ codigoCarpeta, postulacionId } = {}) {
    asegurarDirectorioBase();
    const carpetas = fs.readdirSync(BASE_UPLOADS_DIR);
    if (codigoCarpeta) {
        const prefijoCodigo = `postulacion_${sanitizarNombre(codigoCarpeta)}_`;
        const exacta = carpetas.find(
            (c) =>
                c.toLowerCase().startsWith(`postulacion_${String(codigoCarpeta).toLowerCase()}_`) ||
                c.toLowerCase().startsWith(prefijoCodigo)
        );
        if (exacta) return path.join(BASE_UPLOADS_DIR, exacta);
    }
    if (postulacionId) {
        const patron = new RegExp(`^postulacion_aqua-p${Number(postulacionId)}-`, "i");
        const porId = carpetas.find((c) => patron.test(c));
        if (porId) return path.join(BASE_UPLOADS_DIR, porId);
    }
    return null;
}

export const cvStorageService = {
    /**
     * Valida que el archivo adjunto (DataURL o Buffer) tenga formato PDF válido y no supere 10 MB.
     */
    validarArchivoPdf({ cvDataUrl, cvBuffer, nombreArchivo } = {}) {
        if (nombreArchivo) {
            const ext = path.extname(path.basename(String(nombreArchivo))).toLowerCase();
            if (ext && ext !== ".pdf") {
                return {
                    valido: false,
                    mensaje: "Formato de archivo no permitido. Solo se aceptan currículums en formato PDF (.pdf).",
                };
            }
        }

        let buffer = null;
        if (Buffer.isBuffer(cvBuffer)) {
            buffer = cvBuffer;
        } else if (typeof cvDataUrl === "string" && cvDataUrl.trim()) {
            if (!cvDataUrl.startsWith("data:")) {
                return {
                    valido: false,
                    mensaje: "El archivo adjunto no corresponde a un contenido DataURL válido.",
                };
            }
            const [cabecera, base64] = cvDataUrl.split(",");
            if (!base64 || !/application\/pdf|application\/octet-stream/i.test(cabecera)) {
                return {
                    valido: false,
                    mensaje: "Tipo MIME inválido. Debe adjuntar un archivo PDF (application/pdf).",
                };
            }
            buffer = Buffer.from(base64, "base64");
        }

        if (!buffer) {
            return { valido: true, buffer: null };
        }

        if (buffer.length === 0) {
            return { valido: false, mensaje: "El archivo PDF adjunto está vacío." };
        }

        if (buffer.length > MAX_CV_BYTES) {
            return {
                valido: false,
                mensaje: `El archivo PDF supera el tamaño máximo permitido de ${MAX_CV_BYTES / (1024 * 1024)} MB.`,
            };
        }

        const firma = buffer.subarray(0, 5).toString("utf-8");
        if (!firma.startsWith("%PDF-")) {
            return {
                valido: false,
                mensaje: "El contenido del archivo no corresponde a un documento PDF válido (%PDF-).",
            };
        }

        return { valido: true, buffer };
    },

    /**
     * Crea automáticamente la carpeta privada única asociada a una postulación y oferta.
     */
    crearCarpetaPostulacion({
        postulacionId,
        puestoTrabajoId,
        puestoTitulo = "",
        candidatoId,
        nombre,
        rut,
        cvDataUrl,
        cvBuffer,
        nombreArchivo,
    }) {
        asegurarDirectorioBase();

        const validacion = this.validarArchivoPdf({ cvDataUrl, cvBuffer, nombreArchivo });
        if (!validacion.valido) {
            const err = new Error(validacion.mensaje);
            err.codigo = "ARCHIVO_INVALIDO";
            throw err;
        }

        const sufijo = crypto.randomBytes(3).toString("hex").toUpperCase();
        const codigoCarpeta = `AQUA-P${postulacionId}-O${puestoTrabajoId}-${sufijo}`;
        const nombreLimpio = sanitizarNombre(nombre || `postulante_${candidatoId || postulacionId}`);
        const nombreCarpeta = `postulacion_${codigoCarpeta}_${nombreLimpio}`;
        const rutaCarpeta = path.join(BASE_UPLOADS_DIR, nombreCarpeta);

        if (!fs.existsSync(rutaCarpeta)) {
            fs.mkdirSync(rutaCarpeta, { recursive: true });
        }

        const archivoCv = sanitizarNombrePdf(nombreArchivo, `CV_${codigoCarpeta}_${nombreLimpio}.pdf`);
        const rutaCv = path.join(rutaCarpeta, archivoCv);
        const bufferGuardar = validacion.buffer || generarPdfMinimo(nombre, rut, puestoTitulo);

        fs.writeFileSync(rutaCv, bufferGuardar);

        const rutaRelativaCarpeta = path.join("uploads", "postulantes", nombreCarpeta).replace(/\\/g, "/");
        const rutaRelativaCv = path.join(rutaRelativaCarpeta, archivoCv).replace(/\\/g, "/");

        const metadata = {
            codigoCarpeta,
            postulacionId: Number(postulacionId),
            ofertaId: Number(puestoTrabajoId),
            puestoTitulo: puestoTitulo || "Oferta AquaChile",
            candidatoId: Number(candidatoId),
            candidatoNombre: nombre || "Postulante",
            fechaCreacion: new Date().toISOString(),
            archivoCv,
            archivoInforme: null,
            transcripcionAutorizada: false,
            archivoTranscripcion: null,
            archivos: [archivoCv],
        };
        escribirMetadata(rutaCarpeta, metadata);

        // Mantener también respaldo en carpeta histórica del candidato si tiene candidatoId
        if (candidatoId) {
            this.guardarCvEnCarpetaPrivada({
                candidatoId,
                nombre,
                rut,
                cargo: puestoTitulo,
                cvBuffer: bufferGuardar,
                nombreArchivo: archivoCv,
            });
        }

        return {
            ok: true,
            codigoCarpeta,
            nombreCarpeta,
            rutaCarpeta,
            rutaRelativaCarpeta,
            rutaCv,
            rutaRelativaCv,
            archivoCv,
            bytes: bufferGuardar.length,
        };
    },

    /**
     * Almacena el informe psicolaboral en la carpeta privada de la postulación.
     */
    guardarInformeEnCarpetaPostulacion({ codigoCarpeta, postulacionId, informe }) {
        const rutaCarpeta = localizarCarpetaPostulacion({ codigoCarpeta, postulacionId });
        if (!rutaCarpeta) return { ok: false, motivo: "Carpeta de postulación no localizada." };

        const archivoInforme = `informe_psicolaboral_P${postulacionId}.json`;
        const rutaInforme = path.join(rutaCarpeta, archivoInforme);
        fs.writeFileSync(rutaInforme, JSON.stringify(informe, null, 2), "utf-8");

        const meta = leerMetadata(rutaCarpeta) || {};
        const archivos = Array.from(new Set([...(meta.archivos || []), archivoInforme]));
        escribirMetadata(rutaCarpeta, {
            ...meta,
            archivoInforme,
            ultimaActualizacionInforme: new Date().toISOString(),
            archivos,
        });

        return { ok: true, archivoInforme, rutaInforme };
    },

    /**
     * Almacena anotaciones o transcripción en tiempo real de la entrevista previa autorización explícita.
     */
    guardarTranscripcionEnCarpetaPostulacion({ codigoCarpeta, postulacionId, contenido, autor, autorizada }) {
        if (autorizada !== true) {
            return {
                ok: false,
                codigo: "AUTORIZACION_REQUERIDA",
                mensaje: "El uso y almacenamiento de la transcripción o anotaciones requiere autorización explícita.",
            };
        }

        const textoLimpio = String(contenido || "").trim();
        if (!textoLimpio) {
            return {
                ok: false,
                codigo: "CONTENIDO_VACIO",
                mensaje: "Debe proporcionar el texto de anotaciones o transcripción de la entrevista.",
            };
        }

        const rutaCarpeta = localizarCarpetaPostulacion({ codigoCarpeta, postulacionId });
        if (!rutaCarpeta) {
            return {
                ok: false,
                codigo: "CARPETA_NO_ENCONTRADA",
                mensaje: "No existe una carpeta privada asociada a esta postulación.",
            };
        }

        const archivoTranscripcion = `transcripcion_entrevista_P${postulacionId}.txt`;
        const rutaTranscripcion = path.join(rutaCarpeta, archivoTranscripcion);
        const cabecera = [
            `AquaChile · Registro de Anotaciones / Transcripción de Entrevista`,
            `Postulación ID: ${postulacionId}`,
            `Autor: ${autor || "Evaluador autorizado"}`,
            `Autorización explícita: SI`,
            `Fecha registro: ${new Date().toISOString()}`,
            `------------------------------------------------------------`,
            textoLimpio,
        ].join("\n");

        fs.writeFileSync(rutaTranscripcion, cabecera, "utf-8");

        const meta = leerMetadata(rutaCarpeta) || {};
        const archivos = Array.from(new Set([...(meta.archivos || []), archivoTranscripcion]));
        escribirMetadata(rutaCarpeta, {
            ...meta,
            transcripcionAutorizada: true,
            archivoTranscripcion,
            fechaTranscripcion: new Date().toISOString(),
            archivos,
        });

        return { ok: true, archivoTranscripcion, rutaTranscripcion };
    },

    /**
     * Consulta los metadatos y archivos contenidos en la carpeta privada de la postulación.
     */
    obtenerContenidoCarpetaPostulacion({ codigoCarpeta, postulacionId } = {}) {
        const rutaCarpeta = localizarCarpetaPostulacion({ codigoCarpeta, postulacionId });
        if (!rutaCarpeta) return { existe: false, metadata: null, archivos: [] };

        const metadata = leerMetadata(rutaCarpeta);
        const archivos = fs.readdirSync(rutaCarpeta).filter((f) => f !== "metadata.json");
        return {
            existe: true,
            rutaCarpeta,
            metadata,
            archivos,
        };
    },

    /**
     * Localiza un archivo puntual dentro de la carpeta privada de la postulación (sin path traversal).
     */
    obtenerArchivoCarpetaPostulacion({ codigoCarpeta, postulacionId, nombreArchivo } = {}) {
        const rutaCarpeta = localizarCarpetaPostulacion({ codigoCarpeta, postulacionId });
        if (!rutaCarpeta) return { existe: false, rutaArchivo: null };

        const archivoLimpio = path.basename(String(nombreArchivo || ""));
        if (!archivoLimpio) return { existe: false, rutaArchivo: null };

        const rutaArchivo = path.join(rutaCarpeta, archivoLimpio);
        if (!fs.existsSync(rutaArchivo)) return { existe: false, rutaArchivo: null };

        return { existe: true, rutaArchivo, nombreArchivo: archivoLimpio };
    },

    /**
     * Guarda el CV en la carpeta privada del postulante (compatibilidad por candidatoId).
     */
    guardarCvEnCarpetaPrivada({ candidatoId, nombre, rut, cargo, cvDataUrl, cvBuffer, nombreArchivo }) {
        asegurarDirectorioBase();

        const validacion = this.validarArchivoPdf({ cvDataUrl, cvBuffer, nombreArchivo });
        if (!validacion.valido) {
            throw new Error(validacion.mensaje);
        }

        const nombreLimpio = sanitizarNombre(nombre || `postulante_${candidatoId}`);
        const nombreCarpeta = `candidato_${candidatoId}_${nombreLimpio}`;
        const rutaCarpeta = path.join(BASE_UPLOADS_DIR, nombreCarpeta);

        if (!fs.existsSync(rutaCarpeta)) {
            fs.mkdirSync(rutaCarpeta, { recursive: true });
        }

        const archivoFinal = sanitizarNombrePdf(nombreArchivo, `CV_${nombreLimpio}_${candidatoId}.pdf`);
        const rutaArchivo = path.join(rutaCarpeta, archivoFinal);
        const bufferGuardar = validacion.buffer || generarPdfMinimo(nombre, rut, cargo);

        fs.writeFileSync(rutaArchivo, bufferGuardar);

        const rutaRelativa = path.join("uploads", "postulantes", nombreCarpeta, archivoFinal).replace(/\\/g, "/");

        return {
            ok: true,
            rutaCarpeta,
            rutaArchivo,
            rutaRelativa,
            nombreCarpeta,
            archivoFinal,
            bytes: bufferGuardar.length,
        };
    },

    /**
     * Obtiene la ruta física del CV de un candidato
     */
    obtenerRutaCv(candidatoId, candidatoDatos = null) {
        asegurarDirectorioBase();

        const carpetas = fs
            .readdirSync(BASE_UPLOADS_DIR)
            .filter((c) => c.startsWith(`candidato_${candidatoId}_`));

        for (const carpetaCandidato of carpetas) {
            const rutaCarpeta = path.join(BASE_UPLOADS_DIR, carpetaCandidato);
            if (!fs.statSync(rutaCarpeta).isDirectory()) continue;
            const archivos = fs.readdirSync(rutaCarpeta).filter((f) => f.toLowerCase().endsWith(".pdf"));
            if (archivos.length > 0) {
                const archivoCv =
                    archivos.find((f) => /^cv[_-]/i.test(f)) || archivos[0];
                return {
                    existe: true,
                    rutaArchivo: path.join(rutaCarpeta, archivoCv),
                    nombreArchivo: archivoCv,
                };
            }
        }

        if (candidatoDatos) {
            const guardado = this.guardarCvEnCarpetaPrivada({
                candidatoId,
                nombre: candidatoDatos.nombre,
                rut: candidatoDatos.rut,
                cargo: candidatoDatos.cargo || candidatoDatos.especialidad,
                cvDataUrl: candidatoDatos.cvDataUrl,
            });
            return {
                existe: true,
                rutaArchivo: guardado.rutaArchivo,
                nombreArchivo: guardado.archivoFinal,
            };
        }

        return { existe: false, rutaArchivo: null, nombreArchivo: null };
    },

    /**
     * Guarda un documento PDF adicional en la carpeta privada del postulante.
     */
    guardarDocumentoEnCarpetaPrivada({ candidatoId, nombre, archivo, dataUrl }) {
        if (!candidatoId || !dataUrl || typeof dataUrl !== "string" || !dataUrl.startsWith("data:")) {
            return { ok: false };
        }
        const validacion = this.validarArchivoPdf({ cvDataUrl: dataUrl, nombreArchivo: archivo });
        if (!validacion.valido || !validacion.buffer) {
            return { ok: false, mensaje: validacion.mensaje };
        }

        asegurarDirectorioBase();

        const nombreLimpio = sanitizarNombre(nombre || `postulante_${candidatoId}`);
        const nombreCarpeta = `candidato_${candidatoId}_${nombreLimpio}`;
        const rutaCarpeta = path.join(BASE_UPLOADS_DIR, nombreCarpeta);

        if (!fs.existsSync(rutaCarpeta)) {
            fs.mkdirSync(rutaCarpeta, { recursive: true });
        }

        const archivoSeguro = sanitizarNombrePdf(archivo, "documento.pdf");
        const rutaArchivo = path.join(rutaCarpeta, archivoSeguro);

        fs.writeFileSync(rutaArchivo, validacion.buffer);
        return {
            ok: true,
            rutaArchivo,
            archivoSeguro,
            bytes: validacion.buffer.length,
        };
    },

    /**
     * Obtiene la ruta física de un documento PDF específico en la carpeta del candidato.
     */
    obtenerRutaDocumento(candidatoId, nombreArchivo) {
        asegurarDirectorioBase();
        const carpetas = fs
            .readdirSync(BASE_UPLOADS_DIR)
            .filter((c) => c.startsWith(`candidato_${candidatoId}_`));
        if (carpetas.length === 0) return { existe: false, rutaArchivo: null };

        const archivoLimpio = path.basename(nombreArchivo || "");
        const archivoSanitizado = sanitizarNombrePdf(archivoLimpio, "documento.pdf");

        for (const carpetaCandidato of carpetas) {
            const rutaCarpeta = path.join(BASE_UPLOADS_DIR, carpetaCandidato);
            if (!fs.statSync(rutaCarpeta).isDirectory()) continue;

            const rutaDirecta = path.join(rutaCarpeta, archivoLimpio);
            if (archivoLimpio && fs.existsSync(rutaDirecta)) {
                return { existe: true, rutaArchivo: rutaDirecta, nombreArchivo: archivoLimpio };
            }

            const rutaSanitizada = path.join(rutaCarpeta, archivoSanitizado);
            if (fs.existsSync(rutaSanitizada)) {
                return { existe: true, rutaArchivo: rutaSanitizada, nombreArchivo: archivoSanitizado };
            }
        }

        return { existe: false, rutaArchivo: null };
    },
};
