/**
 * Rutas REST para Solicitudes de Evaluación (/api/solicitudes)
 */
import { Router } from "express";
import { solicitudesController } from "../controllers/solicitudesController.js";
import { verificarToken, verificarRol, ROLES_EMPLEADO } from "../middlewares/authMiddleware.js";

const router = Router();

// GET /api/solicitudes (soporta ?busqueda= &estado= &planta= &evaluador=)
router.get("/", verificarToken, verificarRol(ROLES_EMPLEADO), solicitudesController.listar);

// GET /api/solicitudes/:id
router.get("/:id", verificarToken, verificarRol(ROLES_EMPLEADO), solicitudesController.obtenerPorId);

// POST /api/solicitudes (Desactivado: Endpoint legacy. Las postulaciones se gestionan mediante POST /api/postulaciones)
router.post("/", (req, res) => {
    return res.status(410).json({
        ok: false,
        mensaje: "El endpoint POST /api/solicitudes ha sido desactivado. Las postulaciones directas a puestos de trabajo se gestionan a través de POST /api/postulaciones.",
    });
});

// PATCH /api/solicitudes/:id/estado (cambia estado del flujo: solo analista o evaluador)
router.patch("/:id/estado", verificarToken, verificarRol(["analista", "evaluador"]), solicitudesController.cambiarEstado);

// PATCH /api/solicitudes/:id/evaluacion (guarda dictamen y conclusiones psicolaborales: exclusivo evaluador)
router.patch("/:id/evaluacion", verificarToken, verificarRol(["evaluador"]), solicitudesController.registrarEvaluacion);

export default router;
