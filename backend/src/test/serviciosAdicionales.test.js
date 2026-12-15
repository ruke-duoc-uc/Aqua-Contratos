import { describe, it, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cvStorageService, MAX_CV_BYTES } from "../services/cvStorageService.js";
import { iaService } from "../services/iaService.js";
import { swaggerSpec } from "../docs/swaggerSpec.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.resolve(__dirname, "../../uploads/postulantes");

after(() => {
    // Limpiar carpetas temporales creadas por estas pruebas para no ensuciar el repositorio
    if (fs.existsSync(UPLOADS_DIR)) {
        for (const entrada of fs.readdirSync(UPLOADS_DIR)) {
            if (entrada.startsWith("candidato_999_") || entrada.startsWith("postulacion_AQUA-P777-")) {
                fs.rmSync(path.join(UPLOADS_DIR, entrada), { recursive: true, force: true });
            }
        }
    }
    setTimeout(() => process.exit(0), 50).unref();
});

describe("Pauta: Carpetas Privadas de CVs en Servidor (Punto 1)", () => {
    it("debe crear automáticamente la carpeta privada y almacenar el PDF del postulante", () => {
        const resultado = cvStorageService.guardarCvEnCarpetaPrivada({
            candidatoId: 999,
            nombre: "Rodrigo Fuentes",
            rut: "19.888.777-6",
            cargo: "Operario de Producción",
        });

        assert.equal(resultado.ok, true);
        assert.ok(fs.existsSync(resultado.rutaCarpeta), "La carpeta privada debe existir físicamente");
        assert.ok(fs.existsSync(resultado.rutaArchivo), "El archivo PDF debe estar guardado en la carpeta");
        assert.match(resultado.nombreCarpeta, /^candidato_999_/);
    });

    it("obtenerRutaCv debe localizar el archivo en la carpeta privada", () => {
        const info = cvStorageService.obtenerRutaCv(999);
        assert.equal(info.existe, true);
        assert.ok(info.rutaArchivo);
        assert.ok(info.nombreArchivo.endsWith(".pdf"));
    });
});

describe("Pauta: Módulo de Asistencia con Inteligencia Artificial (Punto 3)", () => {
    it("debe generar análisis orientativo de perfil con afinidad, preguntas y disclaimer humano", async () => {
        const analisis = await iaService.analizarCandidato({
            candidatoId: 1,
            nombre: "Francisca Morales",
            especialidad: "Técnico en Acuicultura",
            experienciaLaboral: "3 años en piscicultura y control de bioseguridad en plantas",
            cargoPostulado: "Técnico de Alimentación",
            planta: "Puerto Montt",
        });

        assert.equal(analisis.ok, true);
        assert.ok(analisis.afinidadPorcentaje >= 1 && analisis.afinidadPorcentaje <= 100);
        assert.ok(typeof analisis.resumenPerfil === "string" && analisis.resumenPerfil.length > 20);
        assert.ok(Array.isArray(analisis.preguntasEntrevistaSugeridas));
        assert.ok(analisis.preguntasEntrevistaSugeridas.length >= 3);
        assert.match(analisis.disclaimer, /control humano/i);
    });
});

describe("Pauta: Documentación OpenAPI / Swagger (Punto 4)", () => {
    it("debe contar con especificación OpenAPI 3.0 válida con rutas clave", () => {
        assert.equal(swaggerSpec.openapi, "3.0.0");
        assert.ok(swaggerSpec.paths["/auth/login"]);
        assert.ok(swaggerSpec.paths["/auth/registro-candidato"]);
        assert.ok(swaggerSpec.paths["/candidatos/{id}/cv"]);
        assert.ok(swaggerSpec.paths["/ia/analizar-candidato"]);
    });

    it("debe almacenar y localizar múltiples documentos PDF adicionales en la carpeta privada del postulante", () => {
        const pdfBase64 = "data:application/pdf;base64," + Buffer.from("%PDF-1.4\n%%EOF").toString("base64");
        const guardado = cvStorageService.guardarDocumentoEnCarpetaPrivada({
            candidatoId: 999,
            nombre: "Rodrigo Fuentes",
            archivo: "licencia_profesional_a4.pdf",
            dataUrl: pdfBase64,
        });

        assert.equal(guardado.ok, true);
        assert.ok(fs.existsSync(guardado.rutaArchivo));

        const localizado = cvStorageService.obtenerRutaDocumento(999, "licencia_profesional_a4.pdf");
        assert.equal(localizado.existe, true);
        assert.equal(localizado.nombreArchivo, "licencia_profesional_a4.pdf");
    });
});

describe("EFT-E07: Carpeta Privada Única por Postulación, Validación PDF y Transcripción", () => {
    it("debe validar extensión y firma %PDF- y rechazar archivos inválidos o mayores a 10 MB", () => {
        const invalidoExt = cvStorageService.validarArchivoPdf({
            nombreArchivo: "virus.exe",
            cvDataUrl: "data:application/octet-stream;base64,TVqQAAMAAAA=",
        });
        assert.equal(invalidoExt.valido, false);

        const invalidoContenido = cvStorageService.validarArchivoPdf({
            nombreArchivo: "falso.pdf",
            cvDataUrl: "data:application/pdf;base64," + Buffer.from("NO_ES_PDF").toString("base64"),
        });
        assert.equal(invalidoContenido.valido, false);

        const bufferExcesivo = Buffer.alloc(MAX_CV_BYTES + 10, 0x41);
        bufferExcesivo.write("%PDF-", 0, "utf-8");
        const invalidoTamano = cvStorageService.validarArchivoPdf({
            nombreArchivo: "grande.pdf",
            cvBuffer: bufferExcesivo,
        });
        assert.equal(invalidoTamano.valido, false);

        const pdfValido = cvStorageService.validarArchivoPdf({
            nombreArchivo: "cv_real.pdf",
            cvDataUrl: "data:application/pdf;base64," + Buffer.from("%PDF-1.4\n%%EOF").toString("base64"),
        });
        assert.equal(pdfValido.valido, true);
    });

    it("debe crear carpeta única por postulación con código único, informe y transcripción autorizada", () => {
        const pdfBase64 = "data:application/pdf;base64," + Buffer.from("%PDF-1.4\n%%EOF").toString("base64");
        const carpeta = cvStorageService.crearCarpetaPostulacion({
            postulacionId: 777,
            puestoTrabajoId: 3,
            puestoTitulo: "Técnico de Mantenimiento",
            candidatoId: 999,
            nombre: "Camila Soto",
            rut: "20.345.118-3",
            cvDataUrl: pdfBase64,
            nombreArchivo: "../../hack/cv_camila.pdf",
        });

        assert.equal(carpeta.ok, true);
        assert.match(carpeta.codigoCarpeta, /^AQUA-P777-O3-/);
        assert.equal(carpeta.archivoCv, "cv_camila.pdf");
        assert.ok(fs.existsSync(carpeta.rutaCv));

        const infGuardado = cvStorageService.guardarInformeEnCarpetaPostulacion({
            codigoCarpeta: carpeta.codigoCarpeta,
            postulacionId: 777,
            informe: { id: 1, dictamen: "Recomendable" },
        });
        assert.equal(infGuardado.ok, true);

        const sinAutorizacion = cvStorageService.guardarTranscripcionEnCarpetaPostulacion({
            codigoCarpeta: carpeta.codigoCarpeta,
            postulacionId: 777,
            contenido: "Notas de entrevista",
            autor: "Carolina Díaz",
            autorizada: false,
        });
        assert.equal(sinAutorizacion.ok, false);
        assert.equal(sinAutorizacion.codigo, "AUTORIZACION_REQUERIDA");

        const conAutorizacion = cvStorageService.guardarTranscripcionEnCarpetaPostulacion({
            codigoCarpeta: carpeta.codigoCarpeta,
            postulacionId: 777,
            contenido: "Candidata demuestra experiencia sólida en bombas hidráulicas.",
            autor: "Carolina Díaz",
            autorizada: true,
        });
        assert.equal(conAutorizacion.ok, true);

        const contenido = cvStorageService.obtenerContenidoCarpetaPostulacion({
            codigoCarpeta: carpeta.codigoCarpeta,
            postulacionId: 777,
        });
        assert.equal(contenido.existe, true);
        assert.ok(contenido.archivos.includes("cv_camila.pdf"));
        assert.ok(contenido.archivos.includes("informe_psicolaboral_P777.json"));
        assert.ok(contenido.archivos.includes("transcripcion_entrevista_P777.txt"));
    });
});
