/**
 * Controlador de Solicitudes de Evaluación
 * Maneja el flujo de estados, asignación de cargos, agendamiento y dictamen psicolaboral.
 */
import { dataStore } from "../data/dataStore.js";
import { enviarCorreoEventoProceso } from "../services/emailService.js";

const ESTADOS_VALIDOS = ["Pendiente", "En revisión", "En proceso", "Finalizado", "Finalizada"];
const RESULTADOS_VALIDOS = [
    "Pendiente",
    "Sin observaciones",
    "Recomendado",
    "Recomendable",
    "Recomendado con observaciones",
    "Con reservas",
    "No recomendado",
    "No recomendable",
];

export const solicitudesController = {
    /**
     * GET /api/solicitudes
     */
    async listar(req, res) {
        try {
            const { busqueda, estado, planta, evaluador } = req.query;
            if (req.usuario?.rol === "jefatura" && req.usuario?.area_id) {
                const candidatosArea = await dataStore.obtenerCandidatos({
                    busqueda,
                    planta,
                    areaId: req.usuario.area_id,
                });
                const filtrados = candidatosArea.filter((c) => {
                    const okEstado = !estado || estado === "todos" || (c.estado || "").toLowerCase() === estado.toLowerCase();
                    const okEval = !evaluador || evaluador === "todos" || (c.evaluador || "").toLowerCase() === evaluador.toLowerCase();
                    return okEstado && okEval;
                });
                return res.status(200).json({
                    ok: true,
                    total: filtrados.length,
                    datos: filtrados,
                });
            }

            const solicitudes = await dataStore.obtenerSolicitudes({
                busqueda,
                estado,
                planta,
                evaluador,
            });

            return res.status(200).json({
                ok: true,
                total: solicitudes.length,
                datos: solicitudes,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al obtener las solicitudes de evaluación.",
                error: error.message,
            });
        }
    },

    /**
     * GET /api/solicitudes/:id
     */
    async obtenerPorId(req, res) {
        try {
            const { id } = req.params;
            const solicitud = await dataStore.obtenerSolicitudPorId(id);

            if (!solicitud) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `No se encontró la solicitud de evaluación con ID ${id}.`,
                });
            }

            return res.status(200).json({
                ok: true,
                datos: solicitud,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al consultar la solicitud.",
                error: error.message,
            });
        }
    },

    /**
     * PATCH /api/solicitudes/:id/estado
     */
    async cambiarEstado(req, res) {
        try {
            const { id } = req.params;
            const { estado } = req.body;

            if (!estado) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "Se debe especificar el campo 'estado'.",
                });
            }

            const estadoNormalizado = ESTADOS_VALIDOS.find(
                (e) => e.toLowerCase() === estado.toLowerCase()
            );

            if (!estadoNormalizado) {
                return res.status(400).json({
                    ok: false,
                    mensaje: `Estado inválido. Los estados permitidos son: ${ESTADOS_VALIDOS.join(", ")}.`,
                });
            }

            const solicitudActualizada = await dataStore.actualizarEstadoSolicitud(id, estadoNormalizado);

            if (!solicitudActualizada) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `No se encontró la solicitud con ID ${id} para actualizar su estado.`,
                });
            }

            if (solicitudActualizada.email) {
                enviarCorreoEventoProceso({
                    evento: "cambio_estado",
                    email: solicitudActualizada.email,
                    nombre: solicitudActualizada.nombre,
                    cargo: solicitudActualizada.cargo,
                    estadoNuevo: estadoNormalizado,
                    candidatoId: solicitudActualizada.id,
                }).catch(() => {});
            }

            return res.status(200).json({
                ok: true,
                mensaje: `Estado de la solicitud actualizado a '${estadoNormalizado}'.`,
                datos: solicitudActualizada,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al actualizar el estado de la solicitud.",
                error: error.message,
            });
        }
    },

    /**
     * PATCH /api/solicitudes/:id/evaluacion
     */
    async registrarEvaluacion(req, res) {
        try {
            const { id } = req.params;
            const { resultadoPsicologico, fechaEvaluacion, conclusiones, fortalezas, debilidades, historial, estado } = req.body;

            if (!resultadoPsicologico) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "El campo 'resultadoPsicologico' es obligatorio.",
                });
            }

            const dictamenNormalizado = RESULTADOS_VALIDOS.find(
                (r) => r.toLowerCase() === resultadoPsicologico.toLowerCase()
            );

            if (!dictamenNormalizado) {
                return res.status(400).json({
                    ok: false,
                    mensaje: `Dictamen inválido. Opciones válidas: ${RESULTADOS_VALIDOS.join(", ")}.`,
                });
            }

            const solicitudActualizada = await dataStore.actualizarEvaluacionSolicitud(id, {
                resultadoPsicologico: dictamenNormalizado,
                fechaEvaluacion: fechaEvaluacion || new Date().toISOString().split("T")[0],
                conclusiones: conclusiones || "",
                fortalezas,
                debilidades,
                historial,
                estado: estado || "Finalizado",
            });

            if (!solicitudActualizada) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `No se encontró la solicitud con ID ${id} para registrar la evaluación.`,
                });
            }

            if (solicitudActualizada.email) {
                enviarCorreoEventoProceso({
                    evento: "cierre_proceso",
                    email: solicitudActualizada.email,
                    nombre: solicitudActualizada.nombre,
                    cargo: solicitudActualizada.cargo,
                    estadoNuevo: estado || "Finalizado",
                    candidatoId: solicitudActualizada.id,
                }).catch(() => {});
            }

            return res.status(200).json({
                ok: true,
                mensaje: "Evaluación psicológica y dictamen guardados correctamente.",
                datos: solicitudActualizada,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al registrar la evaluación psicológica.",
                error: error.message,
            });
        }
    },
};
