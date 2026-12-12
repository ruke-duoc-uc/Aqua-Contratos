/**
 * Rutas REST para Postulaciones (/api/postulaciones)
 */
import { Router } from "express";
import { postulacionesController } from "../controllers/postulacionesController.js";
import { verificarToken, verificarRol, opcionalToken, ROLES_EMPLEADO } from "../middlewares/authMiddleware.js";

const router = Router();
const ROLES_LECTURA_POSTULACION = [...ROLES_EMPLEADO, "candidato"];

// GET /api/postulaciones (Candidatos ven sus postulaciones, empleados ven según rol y área)
router.get("/", verificarToken, verificarRol(ROLES_LECTURA_POSTULACION), postulacionesController.listar);

// GET /api/postulaciones/:id (Candidato propietario o empleados autorizados)
router.get("/:id", verificarToken, verificarRol(ROLES_LECTURA_POSTULACION), postulacionesController.obtenerPorId);

// POST /api/postulaciones (Postulante autenticado o flujo público controlado)
router.post("/", opcionalToken, postulacionesController.crear);

// PATCH /api/postulaciones/:id/estado (Cambia fase: analista o evaluador)
router.patch("/:id/estado", verificarToken, verificarRol(["analista", "evaluador"]), postulacionesController.cambiarEstado);

// PATCH /api/postulaciones/:id/agendar (Empleados internos autorizados agendan entrevista)
router.patch("/:id/agendar", verificarToken, verificarRol(ROLES_EMPLEADO), postulacionesController.agendarEntrevista);

// PATCH /api/postulaciones/:id/respuesta-candidato (Postulante acepta o sugiere cambio)
router.patch("/:id/respuesta-candidato", verificarToken, verificarRol(["candidato"]), postulacionesController.responderCandidato);

// PATCH /api/postulaciones/:id/evaluacion (Exclusivo: evaluador emite dictamen psicolaboral)
router.patch("/:id/evaluacion", verificarToken, verificarRol(["evaluador"]), postulacionesController.registrarEvaluacion);

// GET /api/postulaciones/:id/carpeta (Metadatos de la carpeta privada asociada a la postulación)
router.get("/:id/carpeta", verificarToken, verificarRol(ROLES_LECTURA_POSTULACION), postulacionesController.obtenerCarpeta);

// GET /api/postulaciones/:id/carpeta/cv (Descarga autorizada del CV desde carpeta de postulación)
router.get("/:id/carpeta/cv", verificarToken, verificarRol(ROLES_LECTURA_POSTULACION), postulacionesController.descargarCvCarpeta);

// POST /api/postulaciones/:id/carpeta/transcripcion (Anotaciones/transcripción con autorización)
router.post("/:id/carpeta/transcripcion", verificarToken, verificarRol(["analista", "evaluador"]), postulacionesController.guardarTranscripcion);

// GET /api/postulaciones/:id/carpeta/transcripcion (Descarga de transcripción solo empleados)
router.get("/:id/carpeta/transcripcion", verificarToken, verificarRol(ROLES_EMPLEADO), postulacionesController.descargarTranscripcion);

// PATCH /api/postulaciones/:id/decision-final (Exclusivo: analista o jefatura deciden contratación)
router.patch("/:id/decision-final", verificarToken, verificarRol(["analista", "jefatura"]), postulacionesController.decidirContratacion);

export default router;
