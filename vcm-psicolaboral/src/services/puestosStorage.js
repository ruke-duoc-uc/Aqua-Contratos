/**
 * Servicio de Almacenamiento y Sincronización Global de Puestos de Trabajo
 * Garantiza que las ofertas laborales creadas o editadas por Jefatura persistan
 * en localStorage y se sincronicen en tiempo real con el Portal de Postulantes.
 */
import { ETIQUETAS_SUGERIDAS } from "../utils/constantes";

export const STORAGE_KEY_PUESTOS = "aqua_contratos_puestos_global_v1";
export const STORAGE_KEY_ETIQUETAS = "aqua_contratos_etiquetas_global_v1";
export const EVENTO_ACTUALIZACION_PUESTOS = "aqua_contratos_puestos_actualizados";

export const PUESTOS_BASE = [
    {
        id: 1,
        area_id: 1,
        titulo: "Desarrollador Full Stack",
        planta: "Puerto Montt",
        familiaCargo: "Sistemas y TI",
        modalidad: "Híbrida",
        descripcion:
            "Mantención y evolución de plataformas web corporativas y digitalización de procesos de planta.",
        funciones:
            "Desarrollar interfaces React, mantener APIs REST en Node.js y automatizar reportes operativos de planta.",
        requisitos:
            "Experiencia en React, Node.js y bases de datos relacionales. Deseable trabajo en equipo ágil.",
        beneficios:
            "Seguro complementario de salud, bono de conectividad, aguinaldos y horario flexible.",
        remuneracion: "$1.450.000 - $1.750.000 líquido",
        etiquetas: ["React", "Node.js", "Trabajo en equipo", "Resolución de problemas"],
        vacantes: 2,
        estado: "Abierto",
        creadoPor: "Carlos Mendoza (Jefe TI)",
        fechaCreacion: "2026-10-01T08:30:00.000Z",
        fechaPublicacion: "2026-10-01",
        fechaCierre: "2026-12-30",
    },
    {
        id: 2,
        area_id: 2,
        titulo: "Prevencionista de Faena",
        planta: "Osorno",
        familiaCargo: "Calidad y Prevención de Riesgos",
        modalidad: "Presencial",
        descripcion:
            "Supervisar el cumplimiento de normativas de seguridad, protocolos sanitarios y evaluación de riesgos en faena.",
        funciones:
            "Realizar inspecciones diarias en líneas húmedas, charlas de inducción ODI e investigación de incidentes.",
        requisitos:
            "Título de Ingeniero o Técnico en Prevención de Riesgos con registro SNS vigente. Experiencia en plantas de salmónidos.",
        beneficios:
            "Buses de acercamiento, casino corporativo, seguro de vida y capacitaciones certificadas.",
        remuneracion: "$1.150.000 - $1.350.000 líquido",
        etiquetas: ["Prevención de riesgos", "Liderazgo", "Comunicación efectiva", "Resolución de problemas"],
        vacantes: 1,
        estado: "Abierto",
        creadoPor: "Mariana Almonacid (Jefa Prevención)",
        fechaCreacion: "2026-10-02T09:00:00.000Z",
        fechaPublicacion: "2026-10-02",
        fechaCierre: "2026-12-20",
    },
    {
        id: 3,
        area_id: 3,
        titulo: "Técnico de Mantenimiento",
        planta: "Puerto Varas",
        familiaCargo: "Mantenimiento Industrial",
        modalidad: "Presencial · Turnos",
        descripcion:
            "Ejecución del plan de mantenimiento preventivo y correctivo en líneas de proceso y sistemas hidráulicos.",
        funciones:
            "Ejecutar mantenciones programadas en bombas, cintas transportadoras y equipos de refrigeración.",
        requisitos:
            "Técnico nivel superior en Mecánica Industrial o Electromecánica. Manejo de bombas y refrigeración.",
        beneficios:
            "Bonos de turno y producción, bus de acercamiento, ropa técnica y casino.",
        remuneracion: "$950.000 - $1.150.000 líquido",
        etiquetas: ["Mecánica industrial", "Puntualidad", "Resolución de problemas", "Trabajo en equipo"],
        vacantes: 3,
        estado: "Abierto",
        creadoPor: "Hernán Soto (Jefe Mantenimiento)",
        fechaCreacion: "2026-10-02T10:15:00.000Z",
        fechaPublicacion: "2026-10-02",
        fechaCierre: "2026-12-28",
    },
    {
        id: 4,
        area_id: 4,
        titulo: "Asistente Administrativo",
        planta: "Puerto Montt",
        familiaCargo: "Administración y Finanzas",
        modalidad: "Presencial",
        descripcion:
            "Apoyo en control de gestión, compras de insumos menores y respaldo en tareas de recursos humanos.",
        funciones:
            "Controlar documentación contractual, gestionar órdenes de compra y apoyar procesos internos de selección.",
        requisitos:
            "Formación técnica en administración o contabilidad. Manejo de planillas de Excel y archivo documental.",
        beneficios:
            "Horario administrativo lunes a viernes, colación, seguro complementario y bono anual.",
        remuneracion: "$780.000 - $900.000 líquido",
        etiquetas: ["Organización", "Comunicación efectiva", "Puntualidad", "Adaptabilidad"],
        vacantes: 1,
        estado: "Abierto",
        creadoPor: "Lorena Silva (Jefa Administración)",
        fechaCreacion: "2026-10-03T11:00:00.000Z",
        fechaPublicacion: "2026-10-03",
        fechaCierre: "2026-12-22",
    },
    {
        id: 5,
        area_id: 3,
        titulo: "Eléctrico de Turno",
        planta: "Castro",
        familiaCargo: "Mantenimiento Industrial",
        modalidad: "Presencial · Turnos rotativos",
        descripcion:
            "Operación y mantención de instalaciones eléctricas en turno, con apoyo en planta de procesos.",
        funciones:
            "Inspeccionar tableros de transferencia, motores trifásicos y ejecutar bloqueos de energía LOTO.",
        requisitos:
            "Certificación SEC vigente clase B. Experiencia comprobada en turnos de planta industrial.",
        beneficios:
            "Asignación de turno nocturno, traslado corporativo, colación y seguro complementario.",
        remuneracion: "$1.050.000 - $1.250.000 líquido",
        etiquetas: ["Mecánica industrial", "Resolución de problemas", "Trabajo en equipo", "Puntualidad"],
        vacantes: 2,
        estado: "Abierto",
        creadoPor: "Rodrigo Palma (Jefe Eléctrico)",
        fechaCreacion: "2026-10-04T09:30:00.000Z",
        fechaPublicacion: "2026-10-04",
        fechaCierre: "2026-12-29",
    },
    {
        id: 6,
        area_id: 5,
        titulo: "Coordinador de Despacho",
        planta: "Calbuco",
        familiaCargo: "Logística y Abastecimiento",
        modalidad: "Presencial",
        descripcion:
            "Coordinar despachos de producto terminado, control de cámaras de frío y trazabilidad logística marítima/terrestre.",
        funciones:
            "Programar embarques frigoríficos, validar guías de despacho y coordinar transportistas en puerto.",
        requisitos:
            "Técnico o Ingeniero en Logística. Experiencia mínima de 2 años en logística de productos perecibles.",
        beneficios:
            "Buses desde Puerto Montt y Calbuco, casino, bono de cumplimiento y seguro de salud.",
        remuneracion: "$1.100.000 - $1.300.000 líquido",
        etiquetas: ["Logística", "Liderazgo", "Organización", "Comunicación efectiva"],
        vacantes: 1,
        estado: "Abierto",
        creadoPor: "Rodrigo Morales (Jefe Logística)",
        fechaCreacion: "2026-10-04T08:00:00.000Z",
        fechaPublicacion: "2026-10-04",
        fechaCierre: "2026-12-27",
    },
];

/**
 * Elimina puestos duplicados por ID o por coincidencia exacta de
 * (título + planta + familiaCargo + descripción).
 */
function deduplicarPuestos(lista = []) {
    const vistosId = new Set();
    const vistosClave = new Set();
    const resultado = [];

    for (const item of lista) {
        if (!item) continue;
        const idNum = Number(item.id);
        const claveContenido = [
            (item.titulo || "").toLowerCase().trim(),
            (item.planta || "").toLowerCase().trim(),
            (item.familiaCargo || "").toLowerCase().trim(),
            (item.descripcion || "").toLowerCase().trim(),
        ].join("|");

        if (vistosId.has(idNum) || vistosClave.has(claveContenido)) {
            continue;
        }
        vistosId.add(idNum);
        vistosClave.add(claveContenido);
        resultado.push(item);
    }

    return resultado;
}

export function notificarCambioPuestos() {
    if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent(EVENTO_ACTUALIZACION_PUESTOS));
    }
}

export function cargarPuestosGlobales() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY_PUESTOS);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
                const limpios = deduplicarPuestos(parsed);
                if (limpios.length !== parsed.length) {
                    localStorage.setItem(STORAGE_KEY_PUESTOS, JSON.stringify(limpios));
                }
                return limpios;
            }
        }
    } catch (e) {
        console.warn("Fallo al leer puestos globales:", e);
    }
    guardarPuestosGlobales(PUESTOS_BASE);
    return [...PUESTOS_BASE];
}

export function guardarPuestosGlobales(puestos) {
    try {
        const limpios = deduplicarPuestos(puestos);
        localStorage.setItem(STORAGE_KEY_PUESTOS, JSON.stringify(limpios));
        notificarCambioPuestos();
        return limpios;
    } catch (e) {
        console.error("Error guardando puestos en localStorage:", e);
        return puestos;
    }
}

/**
 * Registra un nuevo puesto en el almacenamiento global local (fuera de updaters de React)
 * evitando duplicación por StrictMode o doble disparo de eventos.
 */
export function registrarPuestoGlobal(puestoNuevo) {
    const actuales = cargarPuestosGlobales();
    const nuevoId =
        puestoNuevo.id !== undefined && puestoNuevo.id !== null
            ? Number(puestoNuevo.id)
            : actuales.length > 0
            ? Math.max(...actuales.map((p) => Number(p.id) || 0)) + 1
            : 1;

    const normalizado = {
        ...puestoNuevo,
        id: nuevoId,
        estado: puestoNuevo.estado || "Abierto",
        creadoPor: puestoNuevo.creadoPor || "Jefe de Área",
        fechaCreacion: puestoNuevo.fechaCreacion || new Date().toISOString(),
        conteoModificaciones: Number(puestoNuevo.conteoModificaciones) || 0,
        historialModificaciones: Array.isArray(puestoNuevo.historialModificaciones)
            ? puestoNuevo.historialModificaciones
            : [],
    };

    const actualizados = deduplicarPuestos([normalizado, ...actuales]);
    guardarPuestosGlobales(actualizados);
    return actualizados;
}

/**
 * Actualiza un puesto de trabajo existente y registra automáticamente
 * el conteo y el historial de modificaciones para mantener transparencia con los postulantes.
 */
export function actualizarPuestoGlobal(id, datosActualizados = {}) {
    const actuales = cargarPuestosGlobales();
    const numId = Number(id);

    const actualizados = actuales.map((previo) => {
        if (Number(previo.id) !== numId) return previo;

        // Si ya viene con historialModificaciones calculado desde el backend, respetarlo
        if (
            Array.isArray(datosActualizados.historialModificaciones) &&
            datosActualizados.conteoModificaciones !== undefined &&
            !datosActualizados.forzarCalculoLocal
        ) {
            return {
                ...previo,
                ...datosActualizados,
                id: numId,
            };
        }

        const cambiosDetectados = [];
        if (datosActualizados.titulo !== undefined && datosActualizados.titulo !== previo.titulo) {
            cambiosDetectados.push(`Título: "${previo.titulo}" → "${datosActualizados.titulo}"`);
        }
        if (datosActualizados.planta !== undefined && datosActualizados.planta !== previo.planta) {
            cambiosDetectados.push(`Planta: ${previo.planta} → ${datosActualizados.planta}`);
        }
        if (
            datosActualizados.vacantes !== undefined &&
            Number(datosActualizados.vacantes) !== Number(previo.vacantes)
        ) {
            cambiosDetectados.push(`Vacantes: ${previo.vacantes} → ${datosActualizados.vacantes}`);
        }
        if (
            datosActualizados.descripcion !== undefined &&
            datosActualizados.descripcion !== previo.descripcion
        ) {
            cambiosDetectados.push("Descripción actualizada");
        }
        if (
            datosActualizados.requisitos !== undefined &&
            datosActualizados.requisitos !== previo.requisitos
        ) {
            cambiosDetectados.push("Requisitos actualizados");
        }
        if (datosActualizados.estado !== undefined && datosActualizados.estado !== previo.estado) {
            cambiosDetectados.push(`Estado: ${previo.estado} → ${datosActualizados.estado}`);
        }
        if (datosActualizados.modalidad !== undefined && datosActualizados.modalidad !== previo.modalidad) {
            cambiosDetectados.push(`Modalidad: ${previo.modalidad || "Presencial"} → ${datosActualizados.modalidad}`);
        }
        if (datosActualizados.remuneracion !== undefined && datosActualizados.remuneracion !== previo.remuneracion) {
            cambiosDetectados.push("Rango salarial actualizado");
        }
        if (datosActualizados.funciones !== undefined && datosActualizados.funciones !== previo.funciones) {
            cambiosDetectados.push("Funciones actualizadas");
        }
        if (datosActualizados.beneficios !== undefined && datosActualizados.beneficios !== previo.beneficios) {
            cambiosDetectados.push("Beneficios actualizados");
        }
        if (
            datosActualizados.etiquetas !== undefined &&
            JSON.stringify(datosActualizados.etiquetas) !== JSON.stringify(previo.etiquetas || [])
        ) {
            cambiosDetectados.push("Cualidades/etiquetas actualizadas");
        }

        const historialPrevio = Array.isArray(previo.historialModificaciones)
            ? previo.historialModificaciones
            : [];
        let historialModificaciones = historialPrevio;
        let conteoModificaciones = Number(previo.conteoModificaciones) || historialPrevio.length;

        if (cambiosDetectados.length > 0 || datosActualizados.detalleModificacion) {
            const nuevoItem = {
                fecha: new Date().toISOString(),
                autor: datosActualizados.modificadoPor || previo.creadoPor || "Jefe de Área",
                detalle: datosActualizados.detalleModificacion || cambiosDetectados.join(" · "),
            };
            historialModificaciones = [nuevoItem, ...historialPrevio];
            conteoModificaciones += 1;
        }

        return {
            ...previo,
            ...datosActualizados,
            id: numId,
            conteoModificaciones,
            historialModificaciones,
        };
    });

    guardarPuestosGlobales(actualizados);
    return actualizados;
}

export function actualizarEstadoPuestoGlobal(id, nuevoEstado, modificadoPor) {
    return actualizarPuestoGlobal(id, {
        estado: nuevoEstado,
        modificadoPor,
        forzarCalculoLocal: true,
    });
}

export function eliminarPuestoGlobal(id) {
    const actuales = cargarPuestosGlobales();
    const filtrados = actuales.filter((p) => Number(p.id) !== Number(id));
    guardarPuestosGlobales(filtrados);
    return filtrados;
}

/**
 * Fusiona los puestos remotos de la API con los puestos creados localmente
 * para que nunca se pierdan las ofertas creadas mientras el backend estuvo desconectado.
 */
export function sincronizarPuestosConRemotos(remotos = []) {
    const locales = cargarPuestosGlobales();
    if (!Array.isArray(remotos) || remotos.length === 0) {
        return locales;
    }

    const combinados = deduplicarPuestos([...remotos, ...locales]).sort(
        (a, b) => Number(b.id) - Number(a.id)
    );
    guardarPuestosGlobales(combinados);
    return combinados;
}

export function cargarEtiquetasGlobales() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY_ETIQUETAS);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return Array.from(new Set([...ETIQUETAS_SUGERIDAS, ...parsed]));
            }
        }
    } catch {
        // Ignorar
    }
    return [...ETIQUETAS_SUGERIDAS];
}

export function guardarEtiquetasGlobales(etiquetas) {
    try {
        const unicas = Array.from(new Set([...ETIQUETAS_SUGERIDAS, ...(etiquetas || [])]));
        localStorage.setItem(STORAGE_KEY_ETIQUETAS, JSON.stringify(unicas));
        notificarCambioPuestos();
        return unicas;
    } catch {
        return etiquetas;
    }
}
