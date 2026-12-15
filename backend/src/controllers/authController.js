/**
 * Controlador de Autenticación y Cuentas de Usuario (A2, B1, B2)
 * Permite identificación por credenciales (email o RUT + contraseña), listado de perfiles
 * y auto-registro de postulantes con su ficha completa de Datos Postulantes.
 */
import { dataStore } from "../data/dataStore.js";
import { cvStorageService } from "../services/cvStorageService.js";
import jwt from "jsonwebtoken";
import {
    obtenerJwtSecret,
    esCorreoCorporativo,
    ROLES_EMPLEADO,
    DOMINIO_CORPORATIVO_AQUACHILE,
} from "../middlewares/authMiddleware.js";
import { validarRutChileno, validarEmail } from "../utils/validaciones.js";

function generarToken(usuario, extraClaims = {}) {
    return jwt.sign(
        {
            id: usuario.id,
            email: usuario.email,
            nombre: usuario.nombre,
            rol: usuario.rol,
            candidatoId: usuario.candidatoId || null,
            area_id: usuario.area_id !== undefined ? usuario.area_id : null,
            authProvider: extraClaims.authProvider || "local-jwt",
            ...extraClaims,
        },
        obtenerJwtSecret(),
        { expiresIn: process.env.JWT_EXPIRATION || "24h" }
    );
}

export const authController = {
    /**
     * GET /api/auth/usuarios
     * Retorna los perfiles base simulados para demo.
     */
    async listarUsuarios(req, res) {
        try {
            const usuarios = await dataStore.obtenerUsuarios();
            return res.status(200).json({
                ok: true,
                total: usuarios.length,
                datos: usuarios,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al listar usuarios.",
                error: error.message,
            });
        }
    },

    /**
     * POST /api/auth/login (B2: Inicio de sesión Postulantes / Empleados)
     */
    async login(req, res) {
        try {
            const { email, rut, identificador, password } = req.body;
            const idCuenta = (identificador || email || rut || "").trim();

            if (!idCuenta || !password) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "Debe ingresar su correo electrónico (o RUT) y contraseña.",
                });
            }

            const usuario = await dataStore.loginUsuario({
                identificador: idCuenta,
                email,
                rut,
                password,
            });

            if (!usuario) {
                return res.status(401).json({
                    ok: false,
                    mensaje: "Credenciales inválidas. Compruebe su correo/RUT y contraseña.",
                });
            }

            if (ROLES_EMPLEADO.includes(usuario.rol) && !esCorreoCorporativo(usuario.email)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: `Acceso denegado: Las cuentas internas deben pertenecer al dominio corporativo ${DOMINIO_CORPORATIVO_AQUACHILE}.`,
                });
            }

            // Si es postulante/candidato, adjuntamos su ficha de perfil (A2)
            let perfilCandidato = null;
            if (usuario.candidatoId) {
                perfilCandidato = await dataStore.obtenerCandidatoPorId(usuario.candidatoId);
            }
            if (!perfilCandidato && usuario.rol === "candidato" && usuario.email) {
                const candidatos = await dataStore.obtenerCandidatos({ busqueda: usuario.email });
                perfilCandidato = candidatos[0] || null;
            }

            const token = generarToken(usuario);

            return res.status(200).json({
                ok: true,
                mensaje: `Bienvenido(a) a Aqua-Contratos, ${usuario.nombre}.`,
                datos: {
                    token,
                    usuario,
                    perfilCandidato,
                },
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno en el inicio de sesión.",
                error: error.message,
            });
        }
    },

    /**
     * POST /api/auth/registro-candidato (B1: Crear Usuario Postulantes + A2: Datos Postulantes)
     * Auto-registro de un nuevo postulante con su cuenta de acceso y datos personales.
     */
    async registroCandidato(req, res) {
        try {
            const {
                nombre,
                nombres,
                apellidos,
                rut,
                email,
                password,
                telefono,
                direccion,
                comuna,
                fecha_nacimiento,
                cv_pdf,
                cvDataUrl,
                especialidad,
                infoMedica,
                experienciaLaboral,
                consentimientoPrivacidad,
            } = req.body;

            const nombresLimpio = (nombres || "").trim();
            const apellidosLimpio = (apellidos || "").trim();
            const nombreCompleto = (nombre || `${nombresLimpio} ${apellidosLimpio}`).trim();

            if (!nombreCompleto) {
                return res.status(400).json({ ok: false, mensaje: "El nombre y apellido son obligatorios." });
            }
            if (!rut || !rut.trim()) {
                return res.status(400).json({ ok: false, mensaje: "El RUT es obligatorio." });
            }
            if (!validarRutChileno(rut)) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "El RUT ingresado no es válido (verifique el dígito verificador).",
                });
            }
            if (!email || !email.trim() || !validarEmail(email)) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "Debe ingresar un correo electrónico válido.",
                });
            }
            if (!password || String(password).length < 6) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "La contraseña es obligatoria y debe tener al menos 6 caracteres.",
                });
            }
            if (cvDataUrl) {
                const validacionPdf = cvStorageService.validarArchivoPdf({
                    cvDataUrl,
                    nombreArchivo: cv_pdf,
                });
                if (!validacionPdf.valido) {
                    return res.status(400).json({ ok: false, mensaje: validacionPdf.mensaje });
                }
            }

            // Verificar si el correo ya existe antes de insertar el candidato
            const emailNormalizado = email.trim().toLowerCase();
            const usuarioExistente = await dataStore.obtenerUsuarioPorEmail(emailNormalizado);
            if (usuarioExistente) {
                return res.status(409).json({
                    ok: false,
                    mensaje: `El correo electrónico ${emailNormalizado} ya se encuentra registrado.`,
                });
            }

            // Verificar si el RUT ya existe
            const rutExistente = await dataStore.buscarCandidatoPorRut(rut);
            if (rutExistente) {
                return res.status(409).json({
                    ok: false,
                    mensaje: `Ya existe un postulante registrado con el RUT ${rut}.`,
                });
            }

            // 1. Crear el perfil del postulante (A2: Datos Postulantes)
            const nuevoCandidato = await dataStore.crearCandidato({
                nombre: nombreCompleto,
                nombres: nombresLimpio || nombreCompleto.split(" ")[0],
                apellidos: apellidosLimpio || nombreCompleto.split(" ").slice(1).join(" "),
                rut: rut.trim(),
                email: emailNormalizado,
                telefono: telefono?.trim() || "",
                direccion: direccion?.trim() || "",
                comuna: comuna?.trim() || "",
                fecha_nacimiento: fecha_nacimiento || "",
                cv_pdf: cv_pdf?.trim() || "",
                cvDataUrl: cvDataUrl || "",
                planta: req.body.planta?.trim() || comuna?.trim() || null,
                documentos: Array.isArray(req.body.documentos) ? req.body.documentos : [],
                especialidad: especialidad?.trim() || "Postulante Registrado",
                cargo: especialidad?.trim() || "Postulante Registrado",
                infoMedica: infoMedica?.trim() || "",
                experienciaLaboral: experienciaLaboral?.trim() || "",
                consentimientoPrivacidad: Boolean(consentimientoPrivacidad),
                estado: "Pendiente",
            });

            // Guardar CV en carpeta privada del postulante (Requisito clave de TI)
            try {
                cvStorageService.guardarCvEnCarpetaPrivada({
                    candidatoId: nuevoCandidato.id,
                    nombre: nombreCompleto,
                    rut: rut.trim(),
                    cargo: especialidad?.trim() || "Postulante Registrado",
                    cvDataUrl: cvDataUrl || "",
                    nombreArchivo: cv_pdf || `CV_${nuevoCandidato.id}.pdf`,
                });
            } catch (errCv) {
                console.warn("[authController] Error al almacenar CV en carpeta privada:", errCv.message);
            }

            // 2. Crear la cuenta de usuario vinculada (B1: Crear Usuario Postulantes)
            const nuevoUsuario = await dataStore.registrarUsuario({
                email: emailNormalizado,
                password: String(password),
                nombre: nombreCompleto,
                rol: "candidato",
                candidatoId: nuevoCandidato.id,
            });

            const token = generarToken(nuevoUsuario);

            return res.status(201).json({
                ok: true,
                mensaje: "Cuenta de postulante creada exitosamente.",
                datos: {
                    token,
                    usuario: nuevoUsuario,
                    candidato: nuevoCandidato,
                },
            });
        } catch (error) {
            if (error.codigo === "EMAIL_DUPLICADO") {
                return res.status(409).json({
                    ok: false,
                    mensaje: error.message,
                });
            }
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al registrar postulante.",
                error: error.message,
            });
        }
    },

    /**
     * GET /api/auth/entra-id/estado
     * Expone el estado de la simulación académica de Microsoft Entra ID y la ruta de evolución corporativa.
     */
    estadoEntraId(req, res) {
        return res.status(200).json({
            ok: true,
            datos: {
                proveedor: "Microsoft Entra ID",
                modo: "simulacion-academica-eft",
                habilitado: true,
                dominioCorporativo: DOMINIO_CORPORATIVO_AQUACHILE,
                tenantSimulado: "aquachile.onmicrosoft.com",
                rolesCorporativos: ROLES_EMPLEADO,
                flujoProductivo: "En producción se integra vía OpenID Connect / OAuth 2.0 (@azure/msal-node y @azure/msal-react) validando id_token contra el tenant corporativo de AquaChile.",
            },
        });
    },

    /**
     * POST /api/auth/entra-id/login
     * Simulación funcional del flujo SSO corporativo con Microsoft Entra ID para cuentas @aquachile.cl.
     */
    async loginEntraId(req, res) {
        try {
            if (process.env.ALLOW_ENTRA_ID_SIMULATION === "false") {
                return res.status(403).json({
                    ok: false,
                    mensaje:
                        "La simulación académica de Microsoft Entra ID está deshabilitada en este entorno.",
                });
            }

            const { email } = req.body || {};
            const emailNormalizado = (email || "").trim().toLowerCase();

            if (!emailNormalizado) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "Debe ingresar su correo corporativo @aquachile.cl para autenticarse con Microsoft Entra ID.",
                });
            }

            if (!esCorreoCorporativo(emailNormalizado)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: `Acceso corporativo rechazado: Microsoft Entra ID solo permite cuentas del dominio ${DOMINIO_CORPORATIVO_AQUACHILE}.`,
                });
            }

            const usuario = await dataStore.obtenerUsuarioPorEmail(emailNormalizado);
            if (!usuario || !ROLES_EMPLEADO.includes(usuario.rol)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "La cuenta corporativa no se encuentra habilitada como funcionario interno en el directorio.",
                });
            }

            const usuarioSeguro = { ...usuario };
            delete usuarioSeguro.password;

            const token = generarToken(usuarioSeguro, {
                authProvider: "microsoft-entra-id-simulado",
                tenant: "aquachile.onmicrosoft.com",
            });

            return res.status(200).json({
                ok: true,
                mensaje: `Sesión corporativa iniciada vía Microsoft Entra ID (Simulado) para ${usuarioSeguro.nombre}.`,
                datos: {
                    token,
                    usuario: usuarioSeguro,
                    perfilCandidato: null,
                    metodoAutenticacion: "Microsoft Entra ID (Simulado)",
                },
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al simular autenticación corporativa con Microsoft Entra ID.",
                error: error.message,
            });
        }
    },

    /**
     * GET /api/auth/me
     * Retorna los datos del usuario autenticado vía JWT.
     */
    async obtenerPerfilActual(req, res) {
        try {
            if (!req.usuario) {
                return res.status(401).json({ ok: false, mensaje: "No autenticado." });
            }
            const usuario = await dataStore.obtenerUsuarioPorId(req.usuario.id);
            if (!usuario) {
                return res.status(404).json({ ok: false, mensaje: "Usuario no encontrado." });
            }
            let perfilCandidato = null;
            if (usuario.candidatoId) {
                perfilCandidato = await dataStore.obtenerCandidatoPorId(usuario.candidatoId);
            }
            return res.status(200).json({
                ok: true,
                datos: { usuario, perfilCandidato },
            });
        } catch (error) {
            return res.status(500).json({ ok: false, mensaje: "Error al obtener perfil.", error: error.message });
        }
    },
};
