import express from "express";
import { calendarController } from "../controllers/calendarController.js";
import { verificarToken, verificarRol, ROLES_EMPLEADO } from "../middlewares/authMiddleware.js";

const router = express.Router();

// GET /api/calendar/estado (solo funcionarios internos autenticados)
router.get("/estado", verificarToken, verificarRol(ROLES_EMPLEADO), calendarController.obtenerEstado);

// GET /api/calendar/auth-url (solo funcionarios internos autenticados)
router.get("/auth-url", verificarToken, verificarRol(ROLES_EMPLEADO), calendarController.obtenerUrlAuth);

// GET /api/calendar/oauth2callback (Callback oficial de Google OAuth con verificación state CSRF)
router.get("/oauth2callback", calendarController.oauth2Callback);

// POST /api/calendar/citacion (Crear evento y sala Meet: solo funcionarios internos autenticados)
router.post(
    "/citacion",
    verificarToken,
    verificarRol(ROLES_EMPLEADO),
    calendarController.crearCitacion
);

// GET /api/calendar/citacion/:eventoId (Consultar reserva en Google Calendar)
router.get(
    "/citacion/:eventoId",
    verificarToken,
    verificarRol(ROLES_EMPLEADO),
    calendarController.consultarCitacion
);

// PATCH /api/calendar/citacion/:eventoId (Reprogramar reserva existente sin duplicar evento)
router.patch(
    "/citacion/:eventoId",
    verificarToken,
    verificarRol(ROLES_EMPLEADO),
    calendarController.reprogramarCitacion
);

export default router;
