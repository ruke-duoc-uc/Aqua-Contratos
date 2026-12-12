/**
 * Rutas de la API para Etiquetas / Cualidades de Puestos
 */
import { Router } from "express";
import { etiquetasController } from "../controllers/etiquetasController.js";
import { verificarToken, verificarRol } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", etiquetasController.listar);
router.post("/", verificarToken, verificarRol(["analista", "jefatura"]), etiquetasController.crear);

export default router;
