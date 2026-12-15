/**
 * Capa de almacenamiento y reglas de datos para el MVP Aqua-Contratos
 * Conecta los controladores con la base de datos MongoDB (Mongoose) / Fallback.
 */
import { db } from "./db.js";

export const dataStore = {
    // ==================== CANDIDATOS ====================
    async obtenerCandidatos({ busqueda, planta, areaId } = {}) {
        const todos = await db.obtenerTodos();
        let lista = todos;

        if (areaId) {
            const [puestos, postulaciones] = await Promise.all([
                db.obtenerPuestos({ areaId }),
                db.obtenerPostulaciones({ areaId }),
            ]);
            const idsCandidatosEnPostulaciones = new Set(
                postulaciones.map((p) => Number(p.candidatoId)).filter(Boolean)
            );
            const titulosPuestosArea = new Set(
                puestos.map((p) => (p.titulo || "").toLowerCase().trim()).filter(Boolean)
            );
            const familiasPuestosArea = new Set(
                puestos.map((p) => (p.familiaCargo || "").toLowerCase().trim()).filter(Boolean)
            );

            lista = lista.filter((c) => {
                if (idsCandidatosEnPostulaciones.has(Number(c.id))) return true;
                const cargoCand = (c.cargo || c.especialidad || "").toLowerCase().trim();
                if (cargoCand && titulosPuestosArea.has(cargoCand)) return true;
                const famCand = (c.familiaCargo || "").toLowerCase().trim();
                if (famCand && familiasPuestosArea.has(famCand)) return true;
                return false;
            });
        }

        return lista.filter((c) => {
            const termino = busqueda ? busqueda.toLowerCase().trim() : "";
            const coincideTexto =
                !termino ||
                c.nombre.toLowerCase().includes(termino) ||
                c.rut.toLowerCase().includes(termino) ||
                (c.email && c.email.toLowerCase().includes(termino)) ||
                (c.especialidad && c.especialidad.toLowerCase().includes(termino));

            const coincidePlanta =
                !planta ||
                planta === "todas" ||
                (c.planta && c.planta.toLowerCase() === planta.toLowerCase());

            return coincideTexto && coincidePlanta;
        });
    },

    async obtenerCandidatoPorId(id) {
        return db.obtenerPorId(id);
    },

    async buscarCandidatoPorRut(rut) {
        return db.buscarPorRut(rut);
    },

    async crearCandidato(datos) {
        return db.insertarCandidato(datos);
    },

    async actualizarCandidato(id, datosActualizados) {
        return db.actualizarCandidato(id, datosActualizados);
    },

    async eliminarCandidato(id) {
        return db.eliminarCandidato(id);
    },

    // ==================== ÁREAS DE TRABAJO ====================
    async obtenerAreas(filtros) {
        return db.obtenerAreas(filtros);
    },

    async obtenerAreaPorId(id) {
        return db.obtenerAreaPorId(id);
    },

    // ==================== PUESTOS DE TRABAJO (Ofertas Laborales) ====================
    async obtenerPuestos(filtros) {
        return db.obtenerPuestos(filtros);
    },

    async obtenerPuestoPorId(id) {
        return db.obtenerPuestoPorId(id);
    },

    async crearPuesto(datos) {
        return db.insertarPuesto(datos);
    },

    async actualizarPuesto(id, datos) {
        return db.actualizarPuesto(id, datos);
    },

    async cambiarEstadoPuesto(id, nuevoEstado, motivoCierre = null) {
        const payload = { estado: nuevoEstado };
        if (motivoCierre !== undefined && motivoCierre !== null) {
            payload.motivoCierre = motivoCierre;
        }
        return db.actualizarPuesto(id, payload);
    },

    async eliminarPuesto(id) {
        return db.eliminarPuesto(id);
    },

    // ==================== POSTULACIONES ====================
    async obtenerPostulaciones(filtros) {
        return db.obtenerPostulaciones(filtros);
    },

    async obtenerPostulacionPorId(id) {
        return db.obtenerPostulacionPorId(id);
    },

    async crearPostulacion(datos) {
        return db.insertarPostulacion(datos);
    },

    async actualizarPostulacion(id, datos) {
        return db.actualizarPostulacion(id, datos);
    },

    async actualizarEstadoPostulacion(id, nuevoEstado) {
        return db.actualizarPostulacion(id, { estado: nuevoEstado });
    },

    async agendarEntrevistaPostulacion(
        id,
        {
            fechaEntrevista,
            evaluadorAsignado,
            evaluadorEmail,
            tipoCitacion,
            eventoCalendarId,
            estadoReserva,
            historialReservas,
            enlaceGoogleMeet,
            urlGoogleCalendar,
            observaciones,
        }
    ) {
        const payload = {
            fechaEntrevista,
            estado: "Entrevista agendada",
            respuestaCandidato: "Pendiente",
        };
        if (evaluadorAsignado) payload.evaluadorAsignado = evaluadorAsignado;
        if (evaluadorEmail !== undefined) payload.evaluadorEmail = evaluadorEmail;
        if (tipoCitacion) payload.tipoCitacion = tipoCitacion;
        if (eventoCalendarId !== undefined) payload.eventoCalendarId = eventoCalendarId;
        if (estadoReserva !== undefined) payload.estadoReserva = estadoReserva;
        if (historialReservas !== undefined) payload.historialReservas = historialReservas;
        if (enlaceGoogleMeet !== undefined) payload.enlaceGoogleMeet = enlaceGoogleMeet;
        if (urlGoogleCalendar !== undefined) payload.urlGoogleCalendar = urlGoogleCalendar;
        if (observaciones !== undefined) payload.observaciones = observaciones;
        return db.actualizarPostulacion(id, payload);
    },

    async responderCandidatoPostulacion(id, { respuesta, sugerenciaFecha }) {
        const payload = {
            respuestaCandidato: respuesta, // "Aceptada" | "Sugerir cambio"
        };
        if (sugerenciaFecha) payload.sugerenciaFecha = sugerenciaFecha;
        if (respuesta === "Aceptada") {
            payload.estado = "En proceso";
        }
        return db.actualizarPostulacion(id, payload);
    },

    async evaluarPostulacion(id, { dictamenPsicologico, observaciones, conclusiones, evaluador, fortalezas, debilidades }) {
        const fechaEvaluacion = new Date().toISOString().split("T")[0];
        const actualizada = await db.actualizarPostulacion(id, {
            dictamenPsicologico,
            observaciones,
            conclusiones,
            estado: "Finalizado",
            ...(evaluador ? { evaluadorAsignado: evaluador } : {}),
        });
        if (!actualizada) return null;

        // Sincronizar Candidato y SolicitudInforme para mantener consistencia entre colecciones
        if (actualizada.candidatoId) {
            await db.actualizarCandidato(actualizada.candidatoId, {
                resultadoPsicologico: dictamenPsicologico,
                fechaEvaluacion,
                ...(conclusiones !== undefined ? { conclusiones } : {}),
                ...(Array.isArray(fortalezas) ? { fortalezas } : {}),
                ...(Array.isArray(debilidades) ? { debilidades } : {}),
                estado: "Finalizado",
            });
            await db.sincronizarInformePorCandidato(actualizada.candidatoId, {
                dictamen: dictamenPsicologico,
                fechaEvaluacion,
                ...(conclusiones !== undefined ? { conclusiones } : {}),
                ...(Array.isArray(fortalezas) ? { fortalezas } : {}),
                ...(Array.isArray(debilidades) ? { debilidades } : {}),
                ...(evaluador ? { evaluador } : {}),
                estado: "Emitido",
            });
        }
        return actualizada;
    },

    async decidirContratacionPostulacion(id, decisionFinal) {
        return db.actualizarPostulacion(id, {
            decisionFinal, // "Contratado" | "No contratado"
        });
    },

    // ==================== USUARIOS / AUTENTICACIÓN ====================
    async obtenerUsuarios() {
        return db.obtenerUsuarios();
    },

    async obtenerUsuarioPorId(id) {
        return db.obtenerUsuarioPorId(id);
    },

    async obtenerUsuarioPorEmail(email) {
        return db.obtenerUsuarioPorEmail(email);
    },

    async registrarUsuario(datos) {
        return db.insertarUsuario(datos);
    },

    async loginUsuario({ email, rut, identificador, password }) {
        return db.autenticarUsuario({ email, rut, identificador, password });
    },

    // ==================== SOLICITUDES (Compatibilidad Legacy) ====================
    async obtenerSolicitudes({ busqueda, estado, planta, evaluador } = {}) {
        const todos = await db.obtenerTodos();
        return todos.filter((c) => {
            const termino = busqueda ? busqueda.toLowerCase().trim() : "";
            const coincideTexto =
                !termino ||
                c.nombre.toLowerCase().includes(termino) ||
                c.rut.toLowerCase().includes(termino) ||
                (c.cargo && c.cargo.toLowerCase().includes(termino)) ||
                (c.especialidad && c.especialidad.toLowerCase().includes(termino)) ||
                (c.evaluador && c.evaluador.toLowerCase().includes(termino));

            const coincideEstado =
                !estado ||
                estado === "todos" ||
                (c.estado && c.estado.toLowerCase() === estado.toLowerCase());

            const coincidePlanta =
                !planta ||
                planta === "todas" ||
                (c.planta && c.planta.toLowerCase() === planta.toLowerCase());

            const coincideEvaluador =
                !evaluador ||
                evaluador === "todos" ||
                (c.evaluador && c.evaluador.toLowerCase() === evaluador.toLowerCase());

            return coincideTexto && coincideEstado && coincidePlanta && coincideEvaluador;
        });
    },

    async obtenerSolicitudPorId(id) {
        return this.obtenerCandidatoPorId(id);
    },

    async actualizarEstadoSolicitud(id, nuevoEstado) {
        return db.actualizarCandidato(id, { estado: nuevoEstado });
    },

    async actualizarEvaluacionSolicitud(id, { resultadoPsicologico, fechaEvaluacion, conclusiones, fortalezas, debilidades, historial, estado }) {
        const payload = {};
        if (resultadoPsicologico !== undefined) payload.resultadoPsicologico = resultadoPsicologico;
        if (fechaEvaluacion !== undefined) payload.fechaEvaluacion = fechaEvaluacion;
        if (conclusiones !== undefined) payload.conclusiones = conclusiones;
        if (fortalezas !== undefined) payload.fortalezas = fortalezas;
        if (debilidades !== undefined) payload.debilidades = debilidades;
        if (historial !== undefined) payload.historial = historial;
        if (estado !== undefined) payload.estado = estado;

        let cand = await db.actualizarCandidato(id, payload);
        let candidatoIdReal = cand ? cand.id : Number(id);

        if (!cand) {
            const inf = await db.obtenerSolicitudInformePorId(id);
            if (inf?.candidatoId) {
                candidatoIdReal = inf.candidatoId;
                cand = await db.actualizarCandidato(candidatoIdReal, payload);
            }
        }

        const informePayload = {};
        if (resultadoPsicologico !== undefined) informePayload.dictamen = resultadoPsicologico;
        if (fechaEvaluacion !== undefined) informePayload.fechaEvaluacion = fechaEvaluacion;
        if (conclusiones !== undefined) informePayload.conclusiones = conclusiones;
        if (fortalezas !== undefined) informePayload.fortalezas = fortalezas;
        if (debilidades !== undefined) informePayload.debilidades = debilidades;
        if (estado !== undefined) informePayload.estado = estado;

        await db.sincronizarInformePorCandidato(candidatoIdReal, informePayload);

        return cand;
    },

    // ==================== DASHBOARD / KPIS ====================
    async obtenerKPIs({ areaId } = {}) {
        const [todos, puestos, postulaciones, informes] = await Promise.all([
            areaId ? this.obtenerCandidatos({ areaId }) : db.obtenerTodos(),
            db.obtenerPuestos(areaId ? { areaId } : {}),
            db.obtenerPostulaciones(areaId ? { areaId } : {}),
            db.obtenerSolicitudesInforme(areaId ? { areaId } : {}),
        ]);

        const total = todos.length;
        const pendientes = todos.filter(
            (c) => c.estado === "Pendiente" || c.estado === "En revisión"
        ).length;
        const enProceso = todos.filter((c) => c.estado === "En proceso").length;
        const finalizadas = todos.filter(
            (c) => c.estado === "Finalizado" || c.estado === "Finalizada"
        ).length;

        const entrevistasAgendadas = postulaciones.filter((p) => Boolean(p.fechaEntrevista)).length;

        // Carga de trabajo y atrasos por evaluador (EFT-E10)
        const ahora = Date.now();
        const cargaPorEvaluadorMap = {};
        for (const p of postulaciones) {
            const evalNombre = p.evaluadorAsignado || p.evaluador || "Sin Asignar";
            if (!cargaPorEvaluadorMap[evalNombre]) {
                cargaPorEvaluadorMap[evalNombre] = {
                    evaluador: evalNombre,
                    total: 0,
                    pendientes: 0,
                    enProceso: 0,
                    finalizadas: 0,
                    entrevistasAgendadas: 0,
                    atrasados: 0,
                };
            }
            const item = cargaPorEvaluadorMap[evalNombre];
            item.total += 1;
            if (p.fechaEntrevista) item.entrevistasAgendadas += 1;
            const est = (p.estado || "").toLowerCase();
            if (est.includes("finaliz")) {
                item.finalizadas += 1;
            } else if (est.includes("proceso") || est.includes("entrevista")) {
                item.enProceso += 1;
            } else {
                item.pendientes += 1;
            }
            // Considerar atrasado si lleva más de 7 días sin finalizar
            const fechaBase = p.fechaPostulacion ? new Date(p.fechaPostulacion).getTime() : NaN;
            if (!est.includes("finaliz") && !Number.isNaN(fechaBase) && ahora - fechaBase > 7 * 86400000) {
                item.atrasados += 1;
            }
        }

        const casosAtrasados = Object.values(cargaPorEvaluadorMap).reduce((acc, e) => acc + e.atrasados, 0);

        return {
            totalCandidatos: total,
            pendientes,
            enProceso,
            finalizadas,
            entrevistasAgendadas,
            totalPuestosAbiertos: puestos.filter((p) => p.estado === "Abierto").length,
            totalPostulaciones: postulaciones.length,
            postulacionesEnProceso: postulaciones.filter(
                (p) => p.estado === "En proceso" || p.estado === "Entrevista agendada"
            ).length,
            contratados: postulaciones.filter((p) => p.decisionFinal === "Contratado").length,
            informesTotales: informes.length,
            casosAtrasados,
            cargaPorEvaluador: Object.values(cargaPorEvaluadorMap),
        };
    },

    // ==================== NOTIFICACIONES DE CORREO (Resend · EFT-E08) ====================
    async registrarNotificacionCorreo(datos) {
        return db.registrarNotificacionCorreo(datos);
    },

    async obtenerNotificacionesCorreo(filtros) {
        return db.obtenerNotificacionesCorreo(filtros);
    },

    // ==================== CATÁLOGOS BASE ====================
    obtenerCatalogos() {
        return db.obtenerCatalogos();
    },

    // ==================== INFORMES PSICOLABORALES ====================
    async obtenerInformes(filtros) {
        return db.obtenerSolicitudesInforme(filtros);
    },

    async obtenerInformePorId(id) {
        return db.obtenerSolicitudInformePorId(id);
    },

    // Alias para compatibilidad interna (lo usa postulacionesController al crear)
    async obtenerSolicitudInformePorId(id) {
        return db.obtenerSolicitudInformePorId(id);
    },

    async crearInformePsicolaboral(datos) {
        return db.insertarSolicitudInforme(datos);
    },

    async actualizarDictamenInforme(id, { evaluador, fechaEvaluacion, dictamen, conclusiones, fortalezas, debilidades, historialItem }) {
        return db.actualizarDictamenInforme(id, { evaluador, fechaEvaluacion, dictamen, conclusiones, fortalezas, debilidades, historialItem });
    },

    async agregarPreguntaInforme(id, datosPregunta) {
        return db.agregarPreguntaInforme(id, datosPregunta);
    },

    async agregarRespuestaInforme(id, preguntaId, datosRespuesta) {
        return db.agregarRespuestaInforme(id, preguntaId, datosRespuesta);
    },

    async actualizarEstadoSolicitudInforme(id, estado) {
        return db.actualizarEstadoSolicitudInforme(id, estado);
    },

    // ==================== ETIQUETAS (Cualidades Reutilizables) ====================
    async obtenerEtiquetas() {
        return db.obtenerEtiquetas();
    },

    async crearEtiqueta(nombre) {
        return db.insertarEtiqueta(nombre);
    },

    // ==================== REINICIO PARA DEMOSTRACIÓN (Admin Académico) ====================
    async restablecerDatosDemo() {
        const resultado = await db.restablecerDemo();
        return {
            mensaje: "Base de datos persistente restablecida con los datos iniciales de demostración.",
            totales: resultado,
            motorBD: db.isUsingMongo() ? `MongoDB (${db.getMongoUri()})` : "Archivo JSON (Fallback)",
        };
    },
};
