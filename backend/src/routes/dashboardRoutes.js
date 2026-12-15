/**
 * Rutas REST para Dashboard, KPIs y Catálogos (/api/dashboard)
 */
import { Router } from "express";
import { dashboardController } from "../controllers/dashboardController.js";
import { verificarToken, verificarRol, ROLES_EMPLEADO } from "../middlewares/authMiddleware.js";

const router = Router();

// GET /api/dashboard/kpis (indicadores clave del proceso para empleados autorizados)
router.get("/kpis", verificarToken, verificarRol(ROLES_EMPLEADO), dashboardController.kpis);

// GET /api/dashboard/notificaciones (bitácora de envíos y errores Resend · EFT-E08)
router.get(
    "/notificaciones",
    verificarToken,
    verificarRol(ROLES_EMPLEADO),
    dashboardController.notificaciones
);

// GET /api/dashboard/catalogos (plantas, familias de cargo y evaluadores para filtros públicos/internos)
router.get("/catalogos", dashboardController.catalogos);

// POST /api/dashboard/reset-demo (restablece datos semilla: solo analista o jefatura)
router.post("/reset-demo", verificarToken, verificarRol(["analista", "jefatura"]), dashboardController.resetDemo);

export default router;
