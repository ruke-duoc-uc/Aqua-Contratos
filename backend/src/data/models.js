/**
 * Esquemas y Modelos de Mongoose para Aqua-Contratos (MongoDB)
 * Cada colección mantiene un campo numérico 'id' indexado además de '_id'
 * para compatibilidad total con los controladores REST y el frontend.
 */
import mongoose from "mongoose";

const toCleanObject = {
    virtuals: false,
    versionKey: false,
    transform: (_doc, ret) => {
        delete ret._id;
        return ret;
    },
};

// 1. Esquema de Candidatos / Postulantes (A2: Datos Postulantes)
const candidatoSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true, index: true },
        nombre: { type: String, required: true, trim: true },
        nombres: { type: String, default: "", trim: true },
        apellidos: { type: String, default: "", trim: true },
        rut: { type: String, required: true, unique: true, trim: true },
        email: { type: String, default: "", trim: true, lowercase: true },
        telefono: { type: String, default: "", trim: true },
        direccion: { type: String, default: "", trim: true },
        comuna: { type: String, default: "", trim: true },
        fecha_nacimiento: { type: String, default: "" },
        cv_pdf: { type: String, default: "" },
        cvDataUrl: { type: String, default: "" },
        documentos: { type: Array, default: [] },
        especialidad: { type: String, default: "Postulante General", trim: true },
        planta: { type: String, default: null },
        cargo: { type: String, default: "Postulante General", trim: true },
        familiaCargo: { type: String, default: "Operaciones Productivas", trim: true },
        fecha: { type: String, required: true },
        evaluador: { type: String, default: "Sin Asignar" },
        estado: { type: String, default: "Pendiente" },
        antecedentes: { type: String, default: "" },
        infoMedica: { type: String, default: "" },
        experienciaLaboral: { type: String, default: "" },
        resultadoPsicologico: { type: String, default: "Pendiente" },
        fechaEvaluacion: { type: String, default: null },
        conclusiones: { type: String, default: null },
        fortalezas: { type: [String], default: [] },
        debilidades: { type: [String], default: [] },
        historial: { type: Array, default: [] },
        consentimientoPrivacidad: { type: Boolean, default: false },
    },
    {
        collection: "candidatos",
        toJSON: toCleanObject,
        toObject: toCleanObject,
    }
);

// 2. Esquema de Puestos de Trabajo (Ofertas Laborales)
const puestoTrabajoSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true, index: true },
        area_id: { type: Number, default: null, index: true }, // FK → areas_trabajo.id
        titulo: { type: String, required: true, trim: true },
        planta: { type: String, required: true, trim: true },
        familiaCargo: { type: String, required: true, trim: true },
        descripcion: { type: String, default: "" },
        funciones: { type: String, default: "" },
        requisitos: { type: String, default: "" },
        beneficios: { type: String, default: "" },
        remuneracion: { type: String, default: "" },
        modalidad: { type: String, default: "Presencial" },
        etiquetas: { type: [String], default: [] },
        vacantes: { type: Number, default: 1 },
        estado: { type: String, default: "Abierto" },
        motivoCierre: { type: String, default: null },
        creadoPor: { type: String, default: "Jefe de Área" },
        fechaCreacion: { type: String, required: true },
        fechaPublicacion: { type: String, default: "" },
        fechaCierre: { type: String, default: null },
        conteoModificaciones: { type: Number, default: 0 },
        historialModificaciones: { type: Array, default: [] },
    },
    {
        collection: "puestos_trabajo",
        toJSON: toCleanObject,
        toObject: toCleanObject,
    }
);

// 3. Esquema de Postulaciones (Vínculo Candidato + Puesto)
const postulacionSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true, index: true },
        candidatoId: { type: Number, required: true, index: true },
        puestoTrabajoId: { type: Number, required: true, index: true },
        estado: { type: String, default: "Postulado" },
        fechaPostulacion: { type: String, required: true },
        evaluadorAsignado: { type: String, default: "Sin Asignar" },
        fechaEntrevista: { type: String, default: null },
        tipoCitacion: { type: String, default: "Entrevistas físicas" },
        eventoCalendarId: { type: String, default: "" },
        estadoReserva: { type: String, default: "Sin reserva" },
        evaluadorEmail: { type: String, default: "" },
        historialReservas: { type: Array, default: [] },
        enlaceGoogleMeet: { type: String, default: "" },
        urlGoogleCalendar: { type: String, default: "" },
        respuestaCandidato: { type: String, default: "Pendiente" },
        sugerenciaFecha: { type: String, default: null },
        dictamenPsicologico: { type: String, default: "Pendiente" },
        observaciones: { type: String, default: "" },
        conclusiones: { type: String, default: "" },
        decisionFinal: { type: String, default: "Pendiente" },
        codigoCarpeta: { type: String, default: "" },
        rutaCarpetaPrivada: { type: String, default: "" },
        rutaCvPrivado: { type: String, default: "" },
        archivoInforme: { type: String, default: "" },
        transcripcionAutorizada: { type: Boolean, default: false },
        archivoTranscripcion: { type: String, default: "" },
    },
    {
        collection: "postulaciones",
        toJSON: toCleanObject,
        toObject: toCleanObject,
    }
);

// 4. Esquema de Informes Psicolaborales
// El informe se crea automáticamente al registrar una postulación (estado "Pendiente").
// Contiene la evaluación técnica del profesional evaluador y las preguntas/repreguntas de jefatura.
const solicitudInformeSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true, index: true },
        postulacionId: { type: Number, default: null, index: true }, // FK → postulaciones.id
        candidatoId: { type: Number, default: null, index: true },
        candidatoNombre: { type: String, default: null },
        puestoTrabajoId: { type: Number, default: null, index: true },
        // Datos de solicitud/consulta de jefatura
        tipo: { type: String, default: "candidato" },
        solicitante: { type: String, default: "Jefe de Área" },
        urgencia: { type: String, default: "Media" },
        fechaLimite: { type: String, default: null },
        // Evaluación técnica (la completa el evaluador)
        evaluador: { type: String, default: null },
        fechaEvaluacion: { type: String, default: null },
        dictamen: { type: String, default: "Pendiente" }, // "Pendiente" | "Recomendable" | "Recomendado" | "Con reservas" | "Recomendado con observaciones" | "No recomendable" | "No recomendado"
        conclusiones: { type: String, default: null },
        fortalezas: { type: [String], default: [] },
        debilidades: { type: [String], default: [] },
        historial: { type: Array, default: [] },
        // Metadatos del informe
        estado: { type: String, required: true, default: "Abierta" }, // "Abierta" | "Cerrada" | "Pendiente" | "En evaluación" | "Emitido" | "Cerrado"
        fechaCreacion: { type: String, required: true },
        destinatarios: { type: [String], default: ["analista", "evaluador"] },
        // Preguntas de jefatura (embebidas y sincronizadas en ambos campos por compatibilidad)
        preguntas: { type: Array, default: [] },
        preguntasJefatura: { type: Array, default: [] },
    },
    {
        collection: "solicitudes_informe",
        toJSON: toCleanObject,
        toObject: toCleanObject,
    }
);

// 5. Esquema de Usuarios y Autenticación (B1 / B2)
// El rol es un enum cerrado: un valor fuera de la lista es rechazado por Mongoose.
export const ROLES_USUARIO = ["candidato", "evaluador", "analista", "jefatura"];

const usuarioSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true, index: true },
        email: { type: String, required: true, unique: true, trim: true, lowercase: true },
        password: { type: String, required: true },
        nombre: { type: String, required: true, trim: true },
        rol: {
            type: String,
            required: true,
            enum: ROLES_USUARIO,
            default: "candidato",
        },
        candidatoId: { type: Number, default: null },           // FK → candidatos.id (solo rol candidato)
        area_id: { type: Number, default: null, index: true },  // FK → areas_trabajo.id (solo rol jefatura)
    },
    {
        collection: "usuarios",
        toJSON: toCleanObject,
        toObject: toCleanObject,
    }
);

// 6. Esquema de Áreas de Trabajo (catálogo organizacional)
const areasSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true, index: true },
        tipo_area: { type: String, required: true, trim: true },
    },
    {
        collection: "areas_trabajo",
        toJSON: toCleanObject,
        toObject: toCleanObject,
    }
);

// 7. Esquema de Etiquetas / Cualidades Reutilizables
const etiquetaSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true, index: true },
        nombre: { type: String, required: true, unique: true, trim: true },
    },
    {
        collection: "etiquetas",
        toJSON: toCleanObject,
        toObject: toCleanObject,
    }
);

// 8. Esquema de Registro de Notificaciones por Correo (Resend · EFT-E08)
const notificacionCorreoSchema = new mongoose.Schema(
    {
        id: { type: Number, required: true, unique: true, index: true },
        tipo: { type: String, required: true, trim: true },
        evento: { type: String, required: true, trim: true },
        destinatario: { type: String, default: "", trim: true },
        asunto: { type: String, default: "", trim: true },
        estado: { type: String, required: true, default: "enviado" }, // "enviado" | "simulacion" | "error" | "omitido"
        modo: { type: String, default: "simulacion" },
        resendId: { type: String, default: null },
        error: { type: String, default: null },
        postulacionId: { type: Number, default: null, index: true },
        candidatoId: { type: Number, default: null, index: true },
        fecha: { type: String, required: true },
    },
    {
        collection: "notificaciones_correo",
        toJSON: toCleanObject,
        toObject: toCleanObject,
    }
);

export const CandidatoModel =
    mongoose.models.Candidato || mongoose.model("Candidato", candidatoSchema);
export const PuestoTrabajoModel =
    mongoose.models.PuestoTrabajo || mongoose.model("PuestoTrabajo", puestoTrabajoSchema);
export const PostulacionModel =
    mongoose.models.Postulacion || mongoose.model("Postulacion", postulacionSchema);
export const SolicitudInformeModel =
    mongoose.models.SolicitudInforme || mongoose.model("SolicitudInforme", solicitudInformeSchema);
export const UsuarioModel =
    mongoose.models.Usuario || mongoose.model("Usuario", usuarioSchema);
export const AreaTrabajoModel =
    mongoose.models.AreaTrabajo || mongoose.model("AreaTrabajo", areasSchema);
export const EtiquetaModel =
    mongoose.models.Etiqueta || mongoose.model("Etiqueta", etiquetaSchema);
export const NotificacionCorreoModel =
    mongoose.models.NotificacionCorreo || mongoose.model("NotificacionCorreo", notificacionCorreoSchema);
