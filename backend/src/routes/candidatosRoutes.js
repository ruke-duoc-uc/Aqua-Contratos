/**
 * Rutas REST para Candidatos (/api/candidatos)
 */
import { Router } from "express";
import { candidatosController } from "../controllers/candidatosController.js";
import { verificarToken, verificarRol, ROLES_EMPLEADO } from "../middlewares/authMiddleware.js";

const router = Router();
const ROLES_LECTURA_CANDIDATO = [...ROLES_EMPLEADO, "candidato"];

// GET /api/candidatos (Solo empleados autorizados pueden consultar catálogo de candidatos)
router.get("/", verificarToken, verificarRol(ROLES_EMPLEADO), candidatosController.listar);

// GET /api/candidatos/:id/cv (Descarga protegida de CV desde carpeta privada en servidor)
router.get("/:id/cv", verificarToken, verificarRol(ROLES_LECTURA_CANDIDATO), candidatosController.descargarCv);

// GET /api/candidatos/:id/documentos/:archivo (Descarga protegida de PDF adicional del postulante)
router.get("/:id/documentos/:archivo", verificarToken, verificarRol(ROLES_LECTURA_CANDIDATO), candidatosController.descargarDocumento);

// GET /api/candidatos/:id (Empleados autorizados o el propio candidato)
router.get("/:id", verificarToken, verificarRol(ROLES_LECTURA_CANDIDATO), candidatosController.obtenerPorId);

// POST /api/candidatos (Desactivado: Endpoint legacy. El auto-registro de postulantes se realiza mediante POST /api/auth/registro-candidato)
router.post("/", (req, res) => {
    return res.status(410).json({
        ok: false,
        mensaje: "El endpoint POST /api/candidatos ha sido desactivado. Los postulantes deben registrarse con su cuenta de acceso a través de POST /api/auth/registro-candidato.",
    });
});

// PUT /api/candidatos/:id (El candidato actualiza su propio perfil o el analista)
router.put("/:id", verificarToken, verificarRol(["analista", "candidato"]), candidatosController.actualizar);

// DELETE /api/candidatos/:id (Solo analista o jefatura)
router.delete("/:id", verificarToken, verificarRol(["analista", "jefatura"]), candidatosController.eliminar);

export default router;
