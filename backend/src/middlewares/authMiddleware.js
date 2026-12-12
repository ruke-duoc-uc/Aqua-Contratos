/**
 * Middleware de Autenticación y Autorización por Rol (JWT)
 * Valida la existencia y firma del JSON Web Token, e intercepta accesos
 * no autorizados según la matriz de roles del sistema Aqua-Contratos.
 */
import jwt from "jsonwebtoken";

export const DOMINIO_CORPORATIVO_AQUACHILE = "@aquachile.cl";
export const ROLES_EMPLEADO = ["analista", "evaluador", "jefatura"];

/**
 * Obtiene la clave secreta JWT en tiempo de ejecución para respetar variables cargadas por dotenv.
 */
export function obtenerJwtSecret() {
    return process.env.JWT_SECRET || "aqua_contratos_secret_key_jwt_2026_super_seguro";
}

/**
 * Verifica que un correo pertenezca al dominio corporativo @aquachile.cl.
 */
export function esCorreoCorporativo(email) {
    if (typeof email !== "string") return false;
    const limpio = email.trim().toLowerCase();
    return /^[^@\s]+@aquachile\.cl$/i.test(limpio);
}

/**
 * Indica si el usuario autenticado corresponde a un funcionario interno autorizado.
 */
export function esEmpleadoAutorizado(usuario) {
    return Boolean(usuario && ROLES_EMPLEADO.includes(usuario.rol));
}

/**
 * Verifica que un usuario pueda acceder a la ficha o archivos privados de un candidato:
 * los empleados internos tienen acceso según su rol, mientras un candidato solo a su propio ID.
 */
export function puedeAccederCandidato(usuario, candidatoIdObjetivo) {
    if (!usuario) return false;
    if (esEmpleadoAutorizado(usuario)) return true;
    if (usuario.rol === "candidato" && usuario.candidatoId != null) {
        return Number(usuario.candidatoId) === Number(candidatoIdObjetivo);
    }
    return false;
}

/**
 * Middleware obligatorio: valida que la petición contenga un Bearer token JWT válido.
 */
export function verificarToken(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            ok: false,
            mensaje: "Acceso no autorizado: Debe proporcionar un token de autenticación válido en la cabecera Authorization.",
        });
    }

    const token = authHeader.split(" ")[1];
    try {
        const decoded = jwt.verify(token, obtenerJwtSecret());
        req.usuario = decoded;
        next();
    } catch (error) {
        return res.status(401).json({
            ok: false,
            mensaje: "Token de autenticación inválido o expirado. Inicie sesión nuevamente.",
            error: error.message,
        });
    }
}

/**
 * Middleware opcional: si se envía un token válido, lo decodifica en req.usuario.
 * Si no viene token, permite que la petición continúe (útil para ofertas públicas o filtros contextuales).
 */
export function opcionalToken(req, res, next) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
        const token = authHeader.split(" ")[1];
        try {
            const decoded = jwt.verify(token, obtenerJwtSecret());
            req.usuario = decoded;
        } catch {
            // Ignorar en rutas con acceso público opcional
        }
    }
    next();
}

/**
 * Middleware de control de acceso basado en roles (RBAC).
 * @param {string[]} rolesPermitidos - Lista de roles con permiso (ej: ["jefatura", "analista"])
 */
export function verificarRol(rolesPermitidos = []) {
    return (req, res, next) => {
        if (!req.usuario) {
            return res.status(401).json({
                ok: false,
                mensaje: "Acceso no autorizado: Identidad no verificada.",
            });
        }

        if (!rolesPermitidos.includes(req.usuario.rol)) {
            return res.status(403).json({
                ok: false,
                mensaje: `Acceso denegado: El rol '${req.usuario.rol}' no tiene permisos suficientes para realizar esta acción. Roles autorizados: ${rolesPermitidos.join(", ")}.`,
            });
        }

        next();
    };
}
