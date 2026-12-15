/**
 * Controlador de Puestos de Trabajo (Ofertas Laborales creadas por Jefatura)
 */
import { dataStore } from "../data/dataStore.js";
import { esEmpleadoAutorizado, puedeAccederArea } from "../middlewares/authMiddleware.js";

export const ESTADOS_PUESTO_VALIDOS = ["Borrador", "Abierto", "Pausado", "Cerrado"];

export const puestosController = {
    /**
     * GET /api/puestos
     */
    async listar(req, res) {
        try {
            const { busqueda, planta, familiaCargo, estado, areaId, area_id } = req.query;
            const esEmpleado = esEmpleadoAutorizado(req.usuario);
            const areaFiltro = req.usuario?.rol === "jefatura" && req.usuario?.area_id
                ? req.usuario.area_id
                : areaId || area_id;

            // El portal público o postulantes solo visualizan ofertas publicadas ("Abierto")
            const estadoFiltro = esEmpleado ? estado : "Abierto";

            const puestos = await dataStore.obtenerPuestos({
                busqueda,
                planta,
                familiaCargo,
                estado: estadoFiltro,
                areaId: areaFiltro,
            });

            return res.status(200).json({
                ok: true,
                total: puestos.length,
                datos: puestos,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al listar los puestos de trabajo.",
                error: error.message,
            });
        }
    },

    /**
     * GET /api/puestos/:id
     */
    async obtenerPorId(req, res) {
        try {
            const { id } = req.params;
            const puesto = await dataStore.obtenerPuestoPorId(id);

            if (!puesto) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `Puesto de trabajo con ID ${id} no encontrado.`,
                });
            }

            const esEmpleado = esEmpleadoAutorizado(req.usuario);
            if (!esEmpleado && puesto.estado !== "Abierto") {
                return res.status(404).json({
                    ok: false,
                    mensaje: "La oferta laboral solicitada no se encuentra publicada actualmente.",
                });
            }

            if (!esEmpleado) {
                return res.status(200).json({
                    ok: true,
                    datos: puesto,
                });
            }

            if (!puedeAccederArea(req.usuario, puesto.area_id)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: Esta oferta laboral pertenece a otra área operativa.",
                });
            }

            const postulaciones = await dataStore.obtenerPostulaciones({ puestoTrabajoId: Number(id) });
            const detalle = {
                ...puesto,
                totalPostulantes: postulaciones.length,
                postulaciones,
            };

            return res.status(200).json({
                ok: true,
                datos: detalle,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al obtener el puesto de trabajo.",
                error: error.message,
            });
        }
    },

    /**
     * POST /api/puestos
     */
    async crear(req, res) {
        try {
            const {
                area_id,
                titulo,
                planta,
                familiaCargo,
                modalidad,
                descripcion,
                funciones,
                requisitos,
                beneficios,
                remuneracion,
                etiquetas,
                vacantes,
                estado,
                fechaPublicacion,
                fechaCierre,
                creadoPor,
            } = req.body;

            if (!titulo || !titulo.trim()) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "El título o cargo del puesto de trabajo es obligatorio.",
                });
            }

            if (!planta || !planta.trim()) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "La planta de AquaChile asignada al puesto es obligatoria.",
                });
            }

            if (!familiaCargo || !familiaCargo.trim()) {
                return res.status(400).json({
                    ok: false,
                    mensaje: "La familia de cargo es obligatoria.",
                });
            }

            const estadoFinal = estado
                ? ESTADOS_PUESTO_VALIDOS.find((e) => e.toLowerCase() === String(estado).trim().toLowerCase())
                : "Abierto";

            if (!estadoFinal) {
                return res.status(400).json({
                    ok: false,
                    mensaje: `Estado inválido. Valores permitidos: ${ESTADOS_PUESTO_VALIDOS.join(", ")}.`,
                });
            }

            const areaFinal =
                req.usuario?.rol === "jefatura" && req.usuario?.area_id
                    ? Number(req.usuario.area_id)
                    : area_id;

            const nuevo = await dataStore.crearPuesto({
                area_id: areaFinal,
                titulo,
                planta,
                familiaCargo,
                modalidad,
                descripcion,
                funciones,
                requisitos,
                beneficios,
                remuneracion,
                etiquetas,
                vacantes: Number(vacantes) || 1,
                estado: estadoFinal,
                fechaPublicacion,
                fechaCierre,
                creadoPor: creadoPor || req.usuario?.nombre || "Jefe de Área",
            });

            return res.status(201).json({
                ok: true,
                mensaje: "Puesto de trabajo creado exitosamente.",
                datos: nuevo,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al crear el puesto de trabajo.",
                error: error.message,
            });
        }
    },

    /**
     * PUT /api/puestos/:id
     */
    async actualizar(req, res) {
        try {
            const { id } = req.params;
            const existente = await dataStore.obtenerPuestoPorId(id);
            if (!existente) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `Puesto de trabajo con ID ${id} no encontrado.`,
                });
            }
            if (!puedeAccederArea(req.usuario, existente.area_id)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: No puedes editar ofertas de otra área operativa.",
                });
            }

            if (req.body?.estado !== undefined) {
                const estadoValido = ESTADOS_PUESTO_VALIDOS.find(
                    (e) => e.toLowerCase() === String(req.body.estado).trim().toLowerCase()
                );
                if (!estadoValido) {
                    return res.status(400).json({
                        ok: false,
                        mensaje: `Estado inválido. Valores permitidos: ${ESTADOS_PUESTO_VALIDOS.join(", ")}.`,
                    });
                }
                req.body.estado = estadoValido;
            }

            const payload = { ...req.body };
            if (req.usuario?.rol === "jefatura" && req.usuario?.area_id) {
                payload.area_id = Number(req.usuario.area_id);
            }

            const actualizado = await dataStore.actualizarPuesto(id, payload);

            if (!actualizado) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `Puesto de trabajo con ID ${id} no encontrado.`,
                });
            }

            return res.status(200).json({
                ok: true,
                mensaje: "Puesto de trabajo actualizado exitosamente.",
                datos: actualizado,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al actualizar el puesto de trabajo.",
                error: error.message,
            });
        }
    },

    /**
     * PATCH /api/puestos/:id/estado
     */
    async cambiarEstado(req, res) {
        try {
            const { id } = req.params;
            const { estado, motivoCierre } = req.body;

            const existente = await dataStore.obtenerPuestoPorId(id);
            if (!existente) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `Puesto de trabajo con ID ${id} no encontrado.`,
                });
            }
            if (!puedeAccederArea(req.usuario, existente.area_id)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: No puedes cambiar el estado de ofertas de otra área.",
                });
            }

            if (!estado) {
                return res.status(400).json({
                    ok: false,
                    mensaje: `Debe especificar el nuevo estado del puesto (${ESTADOS_PUESTO_VALIDOS.join(", ")}).`,
                });
            }

            const estadoValido = ESTADOS_PUESTO_VALIDOS.find(
                (e) => e.toLowerCase() === String(estado).trim().toLowerCase()
            );

            if (!estadoValido) {
                return res.status(400).json({
                    ok: false,
                    mensaje: `Estado inválido '${estado}'. Estados permitidos: ${ESTADOS_PUESTO_VALIDOS.join(", ")}.`,
                });
            }

            const actualizado = await dataStore.cambiarEstadoPuesto(id, estadoValido, motivoCierre);

            if (!actualizado) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `Puesto de trabajo con ID ${id} no encontrado.`,
                });
            }

            return res.status(200).json({
                ok: true,
                mensaje: `Estado del puesto actualizado a ${estadoValido}.`,
                datos: actualizado,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al cambiar estado del puesto.",
                error: error.message,
            });
        }
    },

    /**
     * DELETE /api/puestos/:id
     */
    async eliminar(req, res) {
        try {
            const { id } = req.params;
            const existente = await dataStore.obtenerPuestoPorId(id);
            if (!existente) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `Puesto de trabajo con ID ${id} no encontrado.`,
                });
            }
            if (!puedeAccederArea(req.usuario, existente.area_id)) {
                return res.status(403).json({
                    ok: false,
                    mensaje: "Acceso denegado: No puedes eliminar ofertas de otra área operativa.",
                });
            }

            const eliminado = await dataStore.eliminarPuesto(id);

            if (!eliminado) {
                return res.status(404).json({
                    ok: false,
                    mensaje: `Puesto de trabajo con ID ${id} no encontrado.`,
                });
            }

            return res.status(200).json({
                ok: true,
                mensaje: `Puesto de trabajo con ID ${id} eliminado correctamente.`,
            });
        } catch (error) {
            return res.status(500).json({
                ok: false,
                mensaje: "Error interno al eliminar puesto de trabajo.",
                error: error.message,
            });
        }
    },
};
