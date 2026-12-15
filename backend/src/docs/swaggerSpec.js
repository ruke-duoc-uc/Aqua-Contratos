/**
 * Especificación OpenAPI 3.0 completa para Aqua-Contratos API REST (EFT-E04)
 * Documenta todos los endpoints activos, esquemas reutilizables, seguridad JWT/RBAC
 * y respuestas HTTP coherentes.
 */
export const swaggerSpec = {
    openapi: "3.0.0",
    info: {
        title: "Aqua-Contratos API REST",
        version: "2.1.0",
        description:
            "Documentación oficial e interactiva (OpenAPI 3.0) de la API REST monolítica del MVP de Reclutamiento y Evaluación Psicolaboral para AquaChile (DSY1104 · EFT 2026). Incluye autenticación JWT, RBAC con segregación por área, simulación Microsoft Entra ID, ofertas laborales, carpetas privadas de CV con transcripción autorizada, Resend con trazabilidad, Google Calendar/Meet con reprogramación, dashboard de gestión e IA responsable.",
        contact: {
            name: "Equipo Aqua-Contratos · Duoc UC (VcM AquaChile)",
            email: "soporte.demo@aquachile.cl",
        },
    },
    servers: [
        {
            url: "/api",
            description: "Servidor API actual (Local / Despliegue Unificado)",
        },
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: "http",
                scheme: "bearer",
                bearerFormat: "JWT",
                description:
                    "Ingrese el token JWT obtenido en POST /api/auth/login, POST /api/auth/registro-candidato o POST /api/auth/entra-id/login",
            },
        },
        schemas: {
            ErrorResponse: {
                type: "object",
                properties: {
                    ok: { type: "boolean", example: false },
                    mensaje: { type: "string", example: "Descripción clara del error de validación o permisos." },
                },
            },
            PuestoTrabajoInput: {
                type: "object",
                required: ["titulo", "planta", "familiaCargo"],
                properties: {
                    titulo: { type: "string", example: "Técnico de Mantención Industrial" },
                    planta: { type: "string", example: "Puerto Montt" },
                    familiaCargo: { type: "string", example: "Mantenimiento Industrial" },
                    area_id: { type: "integer", example: 1 },
                    modalidad: { type: "string", enum: ["Presencial", "Híbrido", "Remoto"], example: "Presencial" },
                    descripcion: { type: "string" },
                    funciones: { type: "string" },
                    requisitos: { type: "string" },
                    beneficios: { type: "string" },
                    remuneracion: { type: "string", example: "$1.150.000 - $1.350.000 bruto" },
                    vacantes: { type: "integer", example: 2 },
                    estado: { type: "string", enum: ["Borrador", "Abierto", "Pausado", "Cerrado"], example: "Abierto" },
                    fechaPublicacion: { type: "string", example: "2026-11-10" },
                    fechaCierre: { type: "string", example: "2026-12-20" },
                    etiquetas: { type: "array", items: { type: "string" } },
                },
            },
            PostulacionInput: {
                type: "object",
                required: ["puestoTrabajoId"],
                properties: {
                    puestoTrabajoId: { type: "integer", example: 1 },
                    candidatoId: { type: "integer", description: "Opcional si postula autenticado o si se envían datos inline." },
                    nombre: { type: "string", example: "Camila Soto Reyes" },
                    rut: { type: "string", example: "20.345.118-3" },
                    email: { type: "string", format: "email", example: "camila.soto.demo@example.com" },
                    telefono: { type: "string", example: "+56 9 8765 4321" },
                    comuna: { type: "string", example: "Puerto Montt" },
                    cv_pdf: { type: "string", example: "cv_camila_soto.pdf" },
                    cvDataUrl: { type: "string", description: "DataURL Base64 de archivo PDF (<= 10 MB, firma %PDF-)." },
                },
            },
            CitacionInput: {
                type: "object",
                required: ["fechaEntrevista"],
                properties: {
                    fechaEntrevista: { type: "string", example: "2026-12-18T10:30:00" },
                    tipoCitacion: {
                        type: "string",
                        enum: [
                            "Entrevistas online",
                            "Entrevistas físicas",
                            "Inscripciones a la escuela de buceo",
                            "Firma de papeles",
                            "Entrega de papeles",
                        ],
                        example: "Entrevistas online",
                    },
                    evaluadorAsignado: { type: "string", example: "Carolina Díaz Núñez" },
                    evaluadorEmail: { type: "string", format: "email", example: "evaluador@aquachile.cl" },
                    candidatoEmail: { type: "string", format: "email", example: "candidato.demo@example.com" },
                    observaciones: { type: "string", example: "Conectarse 5 minutos antes con cédula vigente." },
                },
            },
            DictamenInput: {
                type: "object",
                required: ["dictamen"],
                properties: {
                    dictamen: {
                        type: "string",
                        enum: ["Pendiente", "Sin observaciones", "Recomendable", "Con reservas", "No recomendable"],
                        example: "Recomendable",
                    },
                    conclusiones: { type: "string", example: "Perfil alineado a competencias operacionales y seguridad." },
                    fortalezas: { type: "array", items: { type: "string" } },
                    debilidades: { type: "array", items: { type: "string" } },
                    fechaEvaluacion: { type: "string", example: "2026-12-15" },
                },
            },
        },
    },
    security: [{ bearerAuth: [] }],
    tags: [
        { name: "Autenticación", description: "Login JWT, registro de postulantes, perfil y simulación Microsoft Entra ID" },
        { name: "Áreas y Etiquetas", description: "Catálogos organizacionales de áreas de trabajo y competencias" },
        { name: "Puestos de Trabajo", description: "CRUD y ciclo de vida de ofertas laborales (Borrador/Abierto/Pausado/Cerrado)" },
        { name: "Postulaciones y Carpetas", description: "Postulación pública/autenticada, carpeta privada única, CV, transcripción y estados" },
        { name: "Candidatos", description: "Consulta, edición y descarga autorizada de CVs y PDFs adicionales" },
        { name: "Informes y Dictamen", description: "Evaluación psicolaboral unificada y consultas de jefatura" },
        { name: "Solicitudes (Compatibilidad)", description: "Endpoints de seguimiento operativo de solicitudes de evaluación" },
        { name: "Google Calendar & Meet", description: "OAuth 2.0, creación, consulta y reprogramación de reservas Calendar/Meet" },
        { name: "Dashboard y Notificaciones", description: "KPIs por área/evaluador, catálogos y bitácora persistente de envíos Resend" },
        { name: "Inteligencia Artificial", description: "Asistencia orientativa con criterios, sesgos y revisión humana obligatoria" },
    ],
    paths: {
        // ==================== AUTENTICACIÓN ====================
        "/auth/login": {
            post: {
                tags: ["Autenticación"],
                summary: "Iniciar sesión por correo o RUT y contraseña",
                security: [],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["identificador", "password"],
                                properties: {
                                    identificador: { type: "string", example: "analista@aquachile.cl" },
                                    password: { type: "string", format: "password", example: "********" },
                                },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "Autenticación exitosa con Token JWT y perfil" },
                    400: { description: "Faltan credenciales" },
                    401: { description: "Credenciales inválidas" },
                    403: { description: "Cuenta interna fuera del dominio @aquachile.cl" },
                },
            },
        },
        "/auth/registro-candidato": {
            post: {
                tags: ["Autenticación"],
                summary: "Auto-registro público de postulante con validación RUT/email/PDF y carpeta privada",
                security: [],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["nombre", "rut", "email", "password"],
                                properties: {
                                    nombre: { type: "string", example: "Camila Soto Reyes" },
                                    rut: { type: "string", example: "20.345.118-3" },
                                    email: { type: "string", format: "email", example: "camila.soto.demo@example.com" },
                                    password: { type: "string", format: "password", minLength: 6 },
                                    especialidad: { type: "string", example: "Técnico Acuícola" },
                                    cv_pdf: { type: "string", example: "cv_camila_soto.pdf" },
                                    cvDataUrl: { type: "string" },
                                    consentimientoPrivacidad: { type: "boolean", example: true },
                                },
                            },
                        },
                    },
                },
                responses: {
                    201: { description: "Postulante registrado, carpeta privada creada y JWT emitido" },
                    400: { description: "Datos, RUT, correo o PDF inválido" },
                    409: { description: "Correo o RUT ya registrado" },
                },
            },
        },
        "/auth/me": {
            get: {
                tags: ["Autenticación"],
                summary: "Obtener perfil del usuario autenticado vía JWT",
                responses: {
                    200: { description: "Perfil del usuario actual y ficha de candidato (si aplica)" },
                    401: { description: "Token ausente o inválido" },
                },
            },
        },
        "/auth/usuarios": {
            get: {
                tags: ["Autenticación"],
                summary: "Listar usuarios del sistema sin contraseñas (solo empleados internos)",
                responses: {
                    200: { description: "Listado de cuentas registradas" },
                    403: { description: "Acceso restringido a empleados internos" },
                },
            },
        },
        "/auth/entra-id/estado": {
            get: {
                tags: ["Autenticación"],
                summary: "Consultar estado de simulación académica Microsoft Entra ID y arquitectura productiva",
                security: [],
                responses: { 200: { description: "Metadatos del proveedor corporativo Entra ID" } },
            },
        },
        "/auth/entra-id/login": {
            post: {
                tags: ["Autenticación"],
                summary: "Simulación académica de SSO Microsoft Entra ID para cuentas @aquachile.cl",
                security: [],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["email"],
                                properties: { email: { type: "string", example: "jefe.mantenimiento@aquachile.cl" } },
                            },
                        },
                    },
                },
                responses: {
                    200: { description: "JWT corporativo emitido en modo simulación EFT" },
                    403: { description: "Dominio no autorizado o simulación deshabilitada" },
                },
            },
        },

        // ==================== ÁREAS Y ETIQUETAS ====================
        "/areas": {
            get: {
                tags: ["Áreas y Etiquetas"],
                summary: "Listar áreas operativas de AquaChile",
                security: [],
                parameters: [{ in: "query", name: "busqueda", schema: { type: "string" } }],
                responses: { 200: { description: "Listado de áreas" } },
            },
        },
        "/areas/{id}": {
            get: {
                tags: ["Áreas y Etiquetas"],
                summary: "Detalle de área con sus ofertas (solo ofertas abiertas para público)",
                security: [],
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                responses: { 200: { description: "Área y puestos asociados" }, 404: { description: "Área no encontrada" } },
            },
        },
        "/etiquetas": {
            get: {
                tags: ["Áreas y Etiquetas"],
                summary: "Listar banco de etiquetas / competencias reutilizables",
                security: [],
                responses: { 200: { description: "Listado de etiquetas" } },
            },
            post: {
                tags: ["Áreas y Etiquetas"],
                summary: "Crear nueva etiqueta (Analista o Jefatura)",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { type: "object", required: ["nombre"], properties: { nombre: { type: "string", example: "Trabajo en equipo" } } },
                        },
                    },
                },
                responses: { 201: { description: "Etiqueta creada" }, 403: { description: "Rol sin permiso" } },
            },
        },

        // ==================== PUESTOS DE TRABAJO ====================
        "/puestos": {
            get: {
                tags: ["Puestos de Trabajo"],
                summary: "Listar ofertas laborales (público: solo Abierto; jefatura: filtrado por área)",
                security: [],
                parameters: [
                    { in: "query", name: "busqueda", schema: { type: "string" } },
                    { in: "query", name: "planta", schema: { type: "string" } },
                    { in: "query", name: "familiaCargo", schema: { type: "string" } },
                    { in: "query", name: "estado", schema: { type: "string" } },
                ],
                responses: { 200: { description: "Catálogo de ofertas laborales" } },
            },
            post: {
                tags: ["Puestos de Trabajo"],
                summary: "Crear oferta laboral (Solo Jefatura, asignada automáticamente a su área)",
                requestBody: {
                    required: true,
                    content: { "application/json": { schema: { $ref: "#/components/schemas/PuestoTrabajoInput" } } },
                },
                responses: {
                    201: { description: "Oferta creada exitosamente" },
                    400: { description: "Faltan campos obligatorios o estado inválido" },
                    403: { description: "Requiere rol jefatura" },
                },
            },
        },
        "/puestos/{id}": {
            get: {
                tags: ["Puestos de Trabajo"],
                summary: "Obtener detalle completo de una oferta laboral",
                security: [],
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                responses: { 200: { description: "Detalle de la oferta" }, 403: { description: "Oferta de otra área" }, 404: { description: "No encontrada" } },
            },
            put: {
                tags: ["Puestos de Trabajo"],
                summary: "Editar oferta laboral y registrar historial de modificaciones (Solo Jefatura de su área)",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                requestBody: {
                    required: true,
                    content: { "application/json": { schema: { $ref: "#/components/schemas/PuestoTrabajoInput" } } },
                },
                responses: { 200: { description: "Oferta actualizada" }, 403: { description: "Sin permisos sobre esta área" }, 404: { description: "No encontrada" } },
            },
            delete: {
                tags: ["Puestos de Trabajo"],
                summary: "Eliminar oferta laboral (Solo Jefatura de su área)",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                responses: { 200: { description: "Oferta eliminada" }, 403: { description: "Sin permisos" }, 404: { description: "No encontrada" } },
            },
        },
        "/puestos/{id}/estado": {
            patch: {
                tags: ["Puestos de Trabajo"],
                summary: "Publicar, pasar a borrador, pausar o cerrar una oferta laboral (Solo Jefatura)",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["estado"],
                                properties: {
                                    estado: { type: "string", enum: ["Borrador", "Abierto", "Pausado", "Cerrado"] },
                                    motivoCierre: { type: "string", example: "Cupos cubiertos" },
                                },
                            },
                        },
                    },
                },
                responses: { 200: { description: "Estado actualizado" }, 400: { description: "Estado inválido" }, 403: { description: "Sin permisos" } },
            },
        },

        // ==================== POSTULACIONES Y CARPETAS PRIVADAS ====================
        "/postulaciones": {
            get: {
                tags: ["Postulaciones y Carpetas"],
                summary: "Listar postulaciones (candidato: solo propias; jefatura: solo su área)",
                parameters: [
                    { in: "query", name: "puestoTrabajoId", schema: { type: "integer" } },
                    { in: "query", name: "estado", schema: { type: "string" } },
                    { in: "query", name: "evaluador", schema: { type: "string" } },
                ],
                responses: { 200: { description: "Listado de postulaciones" }, 401: { description: "No autenticado" } },
            },
            post: {
                tags: ["Postulaciones y Carpetas"],
                summary: "Registrar postulación (pública sin login o autenticada), crear carpeta privada única y notificar vía Resend",
                security: [],
                requestBody: {
                    required: true,
                    content: { "application/json": { schema: { $ref: "#/components/schemas/PostulacionInput" } } },
                },
                responses: {
                    201: { description: "Postulación registrada, carpeta privada creada y notificaciones despachadas" },
                    400: { description: "Validación fallida (RUT, email, PDF o puesto cerrado)" },
                    409: { description: "Postulación duplicada activa" },
                },
            },
        },
        "/postulaciones/{id}": {
            get: {
                tags: ["Postulaciones y Carpetas"],
                summary: "Consultar detalle de una postulación con control de propietario y área",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                responses: { 200: { description: "Detalle de la postulación" }, 403: { description: "Acceso denegado" }, 404: { description: "No encontrada" } },
            },
        },
        "/postulaciones/{id}/estado": {
            patch: {
                tags: ["Postulaciones y Carpetas"],
                summary: "Actualizar estado de postulación (Kanban / flujo interno) y notificar vía Resend",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["estado"],
                                properties: {
                                    estado: { type: "string", enum: ["Postulado", "Pendiente", "En revisión", "Entrevista agendada", "En proceso", "Finalizado", "Finalizada"] },
                                    evaluadorAsignado: { type: "string" },
                                },
                            },
                        },
                    },
                },
                responses: { 200: { description: "Estado actualizado" }, 400: { description: "Estado inválido" } },
            },
        },
        "/postulaciones/{id}/agendar": {
            patch: {
                tags: ["Postulaciones y Carpetas"],
                summary: "Agendar o reprogramar entrevista en Google Calendar + Meet, persistir eventoId y enviar correo Resend",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                requestBody: {
                    required: true,
                    content: { "application/json": { schema: { $ref: "#/components/schemas/CitacionInput" } } },
                },
                responses: { 200: { description: "Reserva agendada o reprogramada" }, 403: { description: "Sin permisos sobre el área" } },
            },
        },
        "/postulaciones/{id}/respuesta-candidato": {
            patch: {
                tags: ["Postulaciones y Carpetas"],
                summary: "Confirmar o sugerir reprogramación de entrevista (Solo el candidato dueño)",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["respuesta"],
                                properties: {
                                    respuesta: { type: "string", enum: ["Aceptada", "Sugerir cambio"] },
                                    sugerenciaFecha: { type: "string" },
                                },
                            },
                        },
                    },
                },
                responses: { 200: { description: "Respuesta registrada" }, 403: { description: "No pertenece al candidato" } },
            },
        },
        "/postulaciones/{id}/evaluacion": {
            patch: {
                tags: ["Postulaciones y Carpetas"],
                summary: "Registrar dictamen psicolaboral (Solo Evaluador), sincronizar informe/candidato y notificar cierre",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["dictamenPsicologico"],
                                properties: {
                                    dictamenPsicologico: { type: "string", example: "Recomendable" },
                                    observaciones: { type: "string" },
                                    conclusiones: { type: "string" },
                                    fortalezas: { type: "array", items: { type: "string" } },
                                    debilidades: { type: "array", items: { type: "string" } },
                                },
                            },
                        },
                    },
                },
                responses: { 200: { description: "Evaluación registrada y sincronizada" }, 403: { description: "Solo evaluador" } },
            },
        },
        "/postulaciones/{id}/decision-final": {
            patch: {
                tags: ["Postulaciones y Carpetas"],
                summary: "Registrar decisión final de contratación (Analista/Jefatura) con notificación respetuosa Resend",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["decisionFinal"],
                                properties: { decisionFinal: { type: "string", enum: ["Contratado", "No contratado"] } },
                            },
                        },
                    },
                },
                responses: { 200: { description: "Decisión registrada y comunicada" }, 403: { description: "Sin permisos" } },
            },
        },
        "/postulaciones/{id}/carpeta": {
            get: {
                tags: ["Postulaciones y Carpetas"],
                summary: "Consultar metadatos y archivos de la carpeta privada única de la postulación",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                responses: { 200: { description: "Contenido autorizado de la carpeta privada" }, 403: { description: "Acceso denegado" } },
            },
        },
        "/postulaciones/{id}/carpeta/cv": {
            get: {
                tags: ["Postulaciones y Carpetas"],
                summary: "Descargar CV PDF desde la carpeta privada de la postulación (acceso autorizado)",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                responses: { 200: { description: "Archivo PDF del CV" }, 403: { description: "Acceso denegado" }, 404: { description: "CV no encontrado" } },
            },
        },
        "/postulaciones/{id}/carpeta/transcripcion": {
            post: {
                tags: ["Postulaciones y Carpetas"],
                summary: "Guardar anotaciones o transcripción en tiempo real de entrevista previa autorización explícita",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["contenido", "autorizacionTranscripcion"],
                                properties: {
                                    contenido: { type: "string", example: "El postulante describe experiencia sólida en mantención preventiva." },
                                    autorizacionTranscripcion: { type: "boolean", example: true },
                                },
                            },
                        },
                    },
                },
                responses: { 200: { description: "Transcripción guardada en carpeta privada" }, 400: { description: "Falta autorización explícita o texto" } },
            },
            get: {
                tags: ["Postulaciones y Carpetas"],
                summary: "Descargar archivo de anotaciones/transcripción (Solo empleados autorizados)",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                responses: { 200: { description: "Archivo .txt de transcripción" }, 404: { description: "No existe transcripción" } },
            },
        },

        // ==================== CANDIDATOS ====================
        "/candidatos": {
            get: {
                tags: ["Candidatos"],
                summary: "Listar catálogo de candidatos (segregado por área para jefatura)",
                parameters: [
                    { in: "query", name: "busqueda", schema: { type: "string" } },
                    { in: "query", name: "planta", schema: { type: "string" } },
                ],
                responses: { 200: { description: "Listado de candidatos" } },
            },
        },
        "/candidatos/{id}": {
            get: {
                tags: ["Candidatos"],
                summary: "Obtener ficha de un candidato y sus postulaciones (control de propiedad)",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                responses: { 200: { description: "Ficha del candidato" }, 403: { description: "Acceso denegado" }, 404: { description: "No encontrado" } },
            },
            put: {
                tags: ["Candidatos"],
                summary: "Actualizar datos personales y documentos PDF del candidato (Analista o el propio candidato)",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                responses: { 200: { description: "Perfil actualizado" }, 400: { description: "RUT, email o PDF inválido" }, 403: { description: "Acceso denegado" } },
            },
            delete: {
                tags: ["Candidatos"],
                summary: "Eliminar candidato (Analista o Jefatura)",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                responses: { 200: { description: "Candidato eliminado" }, 404: { description: "No encontrado" } },
            },
        },
        "/candidatos/{id}/cv": {
            get: {
                tags: ["Candidatos"],
                summary: "Descargar CV PDF desde carpeta privada del candidato (acceso autorizado)",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                responses: { 200: { description: "Archivo PDF" }, 403: { description: "Acceso denegado" }, 404: { description: "CV no encontrado" } },
            },
        },
        "/candidatos/{id}/documentos/{archivo}": {
            get: {
                tags: ["Candidatos"],
                summary: "Descargar documento PDF complementario desde la carpeta privada del candidato",
                parameters: [
                    { in: "path", name: "id", required: true, schema: { type: "integer" } },
                    { in: "path", name: "archivo", required: true, schema: { type: "string" } },
                ],
                responses: { 200: { description: "Archivo PDF solicitado" }, 403: { description: "Acceso denegado" }, 404: { description: "Documento no encontrado" } },
            },
        },

        // ==================== INFORMES Y DICTAMEN ====================
        "/informes-psicolaborales": {
            get: {
                tags: ["Informes y Dictamen"],
                summary: "Listar informes psicolaborales y consultas de jefatura (alias /solicitudes-informe)",
                responses: { 200: { description: "Listado de informes" } },
            },
            post: {
                tags: ["Informes y Dictamen"],
                summary: "Crear solicitud de informe / consulta de jefatura (Jefatura o Analista)",
                responses: { 201: { description: "Informe creado" } },
            },
        },
        "/informes-psicolaborales/{id}": {
            get: {
                tags: ["Informes y Dictamen"],
                summary: "Consultar informe completo (evaluación + preguntas/respuestas)",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                responses: { 200: { description: "Informe detallado" }, 403: { description: "Otra área" }, 404: { description: "No encontrado" } },
            },
        },
        "/informes-psicolaborales/{id}/dictamen": {
            patch: {
                tags: ["Informes y Dictamen"],
                summary: "Registrar dictamen psicolaboral oficial (Solo Evaluador), respaldar en carpeta y notificar",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                requestBody: {
                    required: true,
                    content: { "application/json": { schema: { $ref: "#/components/schemas/DictamenInput" } } },
                },
                responses: { 200: { description: "Dictamen actualizado" }, 400: { description: "Dictamen inválido" }, 403: { description: "Solo evaluador" } },
            },
        },
        "/informes-psicolaborales/{id}/preguntas": {
            post: {
                tags: ["Informes y Dictamen"],
                summary: "Agregar pregunta de seguimiento a un informe abierto (Solo Jefatura)",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                requestBody: {
                    required: true,
                    content: { "application/json": { schema: { type: "object", required: ["texto"], properties: { texto: { type: "string" } } } } },
                },
                responses: { 200: { description: "Pregunta agregada" }, 409: { description: "Informe cerrado" } },
            },
        },
        "/informes-psicolaborales/{id}/preguntas/{preguntaId}/respuestas": {
            post: {
                tags: ["Informes y Dictamen"],
                summary: "Responder una pregunta del informe (Analista o Evaluador)",
                parameters: [
                    { in: "path", name: "id", required: true, schema: { type: "integer" } },
                    { in: "path", name: "preguntaId", required: true, schema: { type: "integer" } },
                ],
                requestBody: {
                    required: true,
                    content: { "application/json": { schema: { type: "object", required: ["texto"], properties: { texto: { type: "string" } } } } },
                },
                responses: { 200: { description: "Respuesta registrada" }, 404: { description: "Informe o pregunta no encontrados" }, 409: { description: "Informe cerrado" } },
            },
        },
        "/informes-psicolaborales/{id}/estado": {
            patch: {
                tags: ["Informes y Dictamen"],
                summary: "Cambiar estado del informe psicolaboral (Jefatura o Evaluador)",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                requestBody: {
                    required: true,
                    content: { "application/json": { schema: { type: "object", required: ["estado"], properties: { estado: { type: "string" } } } } },
                },
                responses: { 200: { description: "Estado actualizado" }, 400: { description: "Estado inválido" } },
            },
        },

        // ==================== SOLICITUDES ====================
        "/solicitudes": {
            get: {
                tags: ["Solicitudes (Compatibilidad)"],
                summary: "Listar solicitudes de evaluación (segregado por área para jefatura)",
                responses: { 200: { description: "Listado de solicitudes" } },
            },
        },
        "/solicitudes/{id}/estado": {
            patch: {
                tags: ["Solicitudes (Compatibilidad)"],
                summary: "Cambiar estado de evaluación (Pendiente -> En proceso -> Finalizado) y notificar vía Resend",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                responses: { 200: { description: "Estado actualizado" } },
            },
        },
        "/solicitudes/{id}/evaluacion": {
            patch: {
                tags: ["Solicitudes (Compatibilidad)"],
                summary: "Guardar evaluación psicolaboral completa y sincronizar informes",
                parameters: [{ in: "path", name: "id", required: true, schema: { type: "integer" } }],
                responses: { 200: { description: "Evaluación guardada" } },
            },
        },

        // ==================== GOOGLE CALENDAR & MEET ====================
        "/calendar/estado": {
            get: {
                tags: ["Google Calendar & Meet"],
                summary: "Consultar estado de conexión OAuth 2.0 con Google Calendar (Empleados autorizados)",
                responses: { 200: { description: "Estado de integración y modo activo" }, 401: { description: "No autenticado" } },
            },
        },
        "/calendar/auth-url": {
            get: {
                tags: ["Google Calendar & Meet"],
                summary: "Generar URL oficial OAuth 2.0 con token CSRF state para conectar Google Calendar",
                responses: { 200: { description: "URL de autorización generada" }, 400: { description: "GOOGLE_CLIENT_ID no configurado" } },
            },
        },
        "/calendar/oauth2callback": {
            get: {
                tags: ["Google Calendar & Meet"],
                summary: "Callback OAuth 2.0 de Google (valida state anti-CSRF y almacena token en servidor)",
                security: [],
                responses: { 200: { description: "Conexión exitosa" }, 400: { description: "State o código inválido" } },
            },
        },
        "/calendar/citacion": {
            post: {
                tags: ["Google Calendar & Meet"],
                summary: "Crear evento verificable en Google Calendar con enlace Meet e invitaciones a candidato y evaluador",
                requestBody: {
                    required: true,
                    content: { "application/json": { schema: { $ref: "#/components/schemas/CitacionInput" } } },
                },
                responses: { 200: { description: "Evento y sala Meet creados" } },
            },
        },
        "/calendar/citacion/{eventoId}": {
            get: {
                tags: ["Google Calendar & Meet"],
                summary: "Consultar estado y participantes de una reserva en Google Calendar",
                parameters: [{ in: "path", name: "eventoId", required: true, schema: { type: "string" } }],
                responses: { 200: { description: "Detalle de la reserva" }, 404: { description: "Evento no encontrado" } },
            },
            patch: {
                tags: ["Google Calendar & Meet"],
                summary: "Reprogramar evento existente en Google Calendar manteniendo consistencia sin duplicar",
                parameters: [{ in: "path", name: "eventoId", required: true, schema: { type: "string" } }],
                requestBody: {
                    required: true,
                    content: { "application/json": { schema: { $ref: "#/components/schemas/CitacionInput" } } },
                },
                responses: { 200: { description: "Evento reprogramado" } },
            },
        },

        // ==================== DASHBOARD Y NOTIFICACIONES ====================
        "/dashboard/kpis": {
            get: {
                tags: ["Dashboard y Notificaciones"],
                summary: "Indicadores reales de gestión, entrevistas agendadas, carga por evaluador y casos atrasados",
                responses: { 200: { description: "KPIs agregados (filtrados por área para jefatura)" } },
            },
        },
        "/dashboard/notificaciones": {
            get: {
                tags: ["Dashboard y Notificaciones"],
                summary: "Bitácora persistente de correos Resend (resultados, IDs de envío y errores)",
                parameters: [
                    { in: "query", name: "postulacionId", schema: { type: "integer" } },
                    { in: "query", name: "candidatoId", schema: { type: "integer" } },
                    { in: "query", name: "limite", schema: { type: "integer" } },
                ],
                responses: { 200: { description: "Resumen y listado de notificaciones" } },
            },
        },
        "/dashboard/catalogos": {
            get: {
                tags: ["Dashboard y Notificaciones"],
                summary: "Catálogos base de plantas, familias de cargo y evaluadores",
                security: [],
                responses: { 200: { description: "Catálogos del sistema" } },
            },
        },
        "/dashboard/reset-demo": {
            post: {
                tags: ["Dashboard y Notificaciones"],
                summary: "Restablecer datos semilla para demostración (Analista o Jefatura)",
                responses: { 200: { description: "Base de datos restablecida" } },
            },
        },

        // ==================== INTELIGENCIA ARTIFICIAL ====================
        "/ia/estado": {
            get: {
                tags: ["Inteligencia Artificial"],
                summary: "Consultar estado del motor IA activo (Gemini o heurístico local)",
                security: [],
                responses: { 200: { description: "Estado del servicio IA" } },
            },
        },
        "/ia/analizar-candidato": {
            post: {
                tags: ["Inteligencia Artificial"],
                summary: "Generar análisis orientativo de perfil con transparencia de modelo, criterios, sesgos y revisión humana",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                properties: {
                                    candidatoId: { type: "integer", example: 1 },
                                    cargoPostulado: { type: "string", example: "Técnico de Mantenimiento" },
                                    planta: { type: "string", example: "Puerto Montt" },
                                    especialidad: { type: "string" },
                                    experienciaLaboral: { type: "string" },
                                },
                            },
                        },
                    },
                },
                responses: { 200: { description: "Análisis orientativo con transparencia y disclaimer humano obligatorio" } },
            },
        },
    },
};
