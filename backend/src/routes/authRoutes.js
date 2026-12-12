/**
 * Rutas REST para Autenticación (/api/auth)
 */
import { Router } from "express";
import { authController } from "../controllers/authController.js";
import { verificarToken, verificarRol, ROLES_EMPLEADO } from "../middlewares/authMiddleware.js";

const router = Router();

// GET /api/auth/me (perfil del usuario autenticado vía JWT)
router.get("/me", verificarToken, authController.obtenerPerfilActual);

// GET /api/auth/usuarios (solo personal interno autenticado)
router.get("/usuarios", verificarToken, verificarRol(ROLES_EMPLEADO), authController.listarUsuarios);

// POST /api/auth/login (login con email y contraseña)
router.post("/login", authController.login);

// GET /api/auth/entra-id/estado (estado de la simulación de acceso corporativo Microsoft Entra ID)
router.get("/entra-id/estado", authController.estadoEntraId);

// POST /api/auth/entra-id/login (simulación funcional de SSO corporativo @aquachile.cl)
router.post("/entra-id/login", authController.loginEntraId);

// POST /api/auth/registro-candidato (auto-registro de candidatos)
router.post("/registro-candidato", authController.registroCandidato);

export default router;
