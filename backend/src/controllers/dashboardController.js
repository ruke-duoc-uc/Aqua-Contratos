/**
 * Controlador de Dashboard y Catálogos
 */
import { dataStore } from "../data/dataStore.js";

export const dashboardController = {
    /**
     * GET /api/dashboard/kpis
     */
    async kpis(req, res) {
        try {
            const areaId =
                req.usuario?.rol === "jefatura" && req.usuario?.area_id
                    ? req.usuario.area_id
                    : req.query?.areaId || req.query?.area_id || undefined;
            const kpis = await dataStore.obtenerKPIs({ areaId });
            return res.status(200).json({
                ok: true,
                datos: kpis,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al calcular los KPIs del dashboard.",
            });
        }
    },

    /**
     * GET /api/dashboard/notificaciones
     * Registro persistente de resultados y errores de envíos Resend (EFT-E08)
     */
    async notificaciones(req, res) {
        try {
            const { postulacionId, candidatoId, limite } = req.query;
            const datos = await dataStore.obtenerNotificacionesCorreo({
                postulacionId,
                candidatoId,
                limite,
            });
            const resumen = {
                total: datos.length,
                enviados: datos.filter((n) => n.estado === "enviado").length,
                simulados: datos.filter((n) => n.estado === "simulacion").length,
                errores: datos.filter((n) => n.estado === "error").length,
                omitidos: datos.filter((n) => n.estado === "omitido").length,
                resendConfigurado: Boolean((process.env.RESEND_API_KEY || "").trim()),
            };
            return res.status(200).json({
                ok: true,
                resumen,
                datos,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al consultar el registro de notificaciones.",
            });
        }
    },

    /**
     * GET /api/dashboard/catalogos
     */
    catalogos(req, res) {
        try {
            const catalogos = dataStore.obtenerCatalogos();
            return res.status(200).json({
                ok: true,
                datos: catalogos,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al obtener los catálogos base.",
                error: error.message,
            });
        }
    },

    /**
     * POST /api/dashboard/reset-demo
     */
    async resetDemo(req, res) {
        try {
            const resultado = await dataStore.restablecerDatosDemo();
            return res.status(200).json({
                ok: true,
                ...resultado,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al restablecer los datos de demostración.",
                error: error.message,
            });
        }
    },
};
