# Informe Técnico — Plataforma Aqua-Contratos (AquaChile)

**Asignatura:** DSY1104 — Desarrollo Fullstack II (Evaluación Final Transversal)  
**Institución:** Duoc UC · Vinculación con el Medio (AquaChile)  
**Versión:** 1.0 · Diciembre 2026

---

## 1. Resumen Ejecutivo y Alcance

**Aqua-Contratos** es una solución web Full-Stack que digitaliza el proceso de reclutamiento, coordinación de entrevistas y evaluación psicolaboral para **AquaChile**. Resuelve problemas operativos críticos detectados en la operación manual: dispersión de currículums en correos, falta de trazabilidad de dictámenes, ausencia de segregación por áreas para jefaturas, descoordinación de citaciones y carencia de indicadores consolidados de gestión.

---

## 2. Arquitectura de la Solución

La plataforma sigue una arquitectura **desacoplada cliente-servidor en 3 capas** (SPA Frontend + API REST Backend + Persistencia e Integraciones Externas):

```mermaid
flowchart LR
    subgraph Cliente ["Frontend SPA (React 19 + Vite)"]
        UI["Portales por Rol\n(Postulante, Analista, Evaluador, Jefatura)"]
        API_CLI["Cliente HTTP api.js\n(JWT aislado por contexto)"]
        UI --> API_CLI
    end

    subgraph Backend ["API REST (Node.js ESM + Express 4)"]
        MW["Seguridad & Middlewares\n(CORS, Headers, JWT, RBAC, Área)"]
        CTRL["Controladores de Dominio\n(auth, puestos, postulaciones, informes,\ncalendar, ia, dashboard)"]
        SVC["Servicios Especializados\n(cvStorage, email, googleCalendar, ia)"]
        SWAG["Swagger / OpenAPI 3.0\n(/api/docs y /api/docs.json)"]
        MW --> CTRL --> SVC
    end

    subgraph Persistencia ["Datos y Almacenamiento Privado"]
        MONGO[("MongoDB / Mongoose\n(+ Respaldo JSON local)")]
        FS[("Carpetas Privadas por Postulación\n(CV PDF + Transcripciones)")]
    end

    subgraph Externos ["Integraciones Externas"]
        RESEND["Resend API\n(Correos transaccionales)"]
        GCAL["Google Calendar & Meet\n(OAuth 2.0)"]
        GEMINI["Google Gemini API\n(IA Responsable + Heurística)"]
        ENTRA["Microsoft Entra ID\n(Simulación EFT / Evolución SSO)"]
    end

    API_CLI -->|HTTPS / JSON + Bearer JWT| MW
    CTRL --> MONGO
    SVC --> FS
    SVC --> RESEND
    SVC --> GCAL
    SVC --> GEMINI
    CTRL -.-> ENTRA
```

### Principios de diseño adoptados
- **Separación estricta de responsabilidades**: rutas (`routes/`), controladores (`controllers/`), servicios externos (`services/`), validaciones (`utils/`) y acceso a datos (`data/`).
- **Resiliencia operativa (Degradación controlada)**: cuando MongoDB o las llaves externas (`RESEND_API_KEY`, `GOOGLE_CLIENT_ID`, `GEMINI_API_KEY`) no están disponibles en entorno académico, la aplicación conmuta a respaldo local JSON y modo simulación con auditoría persistente, sin caídas ni bloqueos.
- **Seguridad por defecto**: validación de entradas en servidor, aislamiento de archivos privados fuera de rutas estáticas, control RBAC + segregación por `area_id`.

---

## 3. Modelo de Datos y Persistencia

Definido en `backend/src/data/models.js` (esquemas Mongoose) y operado de forma transparente por `backend/src/data/db.js` (MongoDB con fallback automático en `backend/src/data/dataStore.js`):

```mermaid
erDiagram
    AREA ||--o{ USUARIO : "asigna jefatura"
    AREA ||--o{ PUESTO_TRABAJO : "pertenece a"
    PUESTO_TRABAJO ||--o{ POSTULACION : "recibe"
    CANDIDATO ||--o{ POSTULACION : "realiza"
    USUARIO ||--o| CANDIDATO : "vincula cuenta"
    POSTULACION ||--o{ SOLICITUD_INFORME : "origina"
    POSTULACION ||--o{ NOTIFICACION_CORREO : "registra envíos"
    CANDIDATO ||--o{ SOLICITUD_INFORME : "evaluado en"

    USUARIO {
        number id PK
        string email UK
        string passwordHash
        string nombre
        string rol "analista|evaluador|jefatura|candidato"
        number area_id FK
        number candidatoId FK
    }

    AREA {
        number id PK
        string tipo_area
    }

    PUESTO_TRABAJO {
        number id PK
        string titulo
        string planta
        string familiaCargo
        number area_id FK
        string estado "Borrador|Abierto|Pausado|Cerrado"
        number vacantes
        array etiquetas
        array historialModificaciones
    }

    CANDIDATO {
        number id PK
        string rut UK
        string nombre
        string email
        string comuna
        string cv_pdf
        boolean consentimientoPrivacidad
        array documentos
        string estado
        string resultadoPsicologico
    }

    POSTULACION {
        number id PK
        string codigoPostulacion UK
        number candidatoId FK
        number puestoTrabajoId FK
        string estado
        string carpetaPrivada
        string eventoCalendarId
        string estadoReserva
        string enlaceGoogleMeet
        string evaluadorAsignado
        string evaluadorEmail
        array historialReservas
        array historial
    }

    SOLICITUD_INFORME {
        number id PK
        number candidatoId FK
        number postulacionId FK
        string urgencia "Baja|Media|Alta|Urgente"
        string estado "Abierta|En proceso|Cerrada"
        string dictamen
        array fortalezas
        array debilidades
        array preguntas
        array historial
    }

    NOTIFICACION_CORREO {
        number id PK
        string tipo
        string destinatario
        string asunto
        string estado "enviado|simulado|error"
        string proveedor
        string proveedorId
        string detalleError
        number postulacionId FK
        date fecha
    }
```

### Sincronización de consistencia
Al registrar una evaluación psicolaboral (`PATCH /api/postulaciones/:id/evaluacion`) o cambiar el dictamen de un informe (`PATCH /api/informes-psicolaborales/:id/dictamen`), la capa de persistencia mantiene sincronizados los estados entre `Postulacion`, `Candidato` y `SolicitudInforme`, garantizando una única fuente de verdad.

---

## 4. Diseño de API REST y Documentación OpenAPI / Swagger

- **Especificación completa**: `backend/src/docs/swaggerSpec.js` (OpenAPI 3.0.3) cubre el 100% de los endpoints activos y esquemas de datos.
- **Consumo interactivo**: disponible en `GET /api/docs` (Swagger UI con soporte `bearerAuth`) y esquema crudo en `GET /api/docs.json`.
- **Semántica HTTP consistente**:
  - `200 OK` / `201 Created`: operaciones exitosas con envoltorio `{ ok, mensaje, datos }`.
  - `400 Bad Request`: fallos de validación (RUT Módulo 11, email, archivo no PDF o >10 MB, falta de consentimiento).
  - `401 Unauthorized`: ausencia o expiración de token JWT / credenciales inválidas.
  - `403 Forbidden`: intento de acceso a rol no autorizado, a otra área de jefatura o a datos de otro candidato (anti-IDOR).
  - `404 Not Found`: recurso inexistente.
  - `409 Conflict`: duplicidad de RUT/correo/postulación o intento de responder sobre un informe cerrado.
  - `410 Gone`: bloqueo explícito de endpoints legacy inseguros (`POST /api/candidatos`, `POST /api/solicitudes`).

---

## 5. Seguridad, Autenticación JWT y Control de Acceso

| Control | Implementación concreta | Archivo clave |
|---|---|---|
| **Hash de contraseñas** | `bcryptjs` con salt automático; el campo `password` jamás se retorna en respuestas ni tokens. | `backend/src/data/db.js`, `backend/src/controllers/authController.js` |
| **Autenticación JWT** | Tokens firmados con `JWT_SECRET` y expiración configurable (`JWT_EXPIRATION`). | `backend/src/middlewares/authMiddleware.js` |
| **Aislamiento de sesiones en Frontend** | `api.js` selecciona el token según el contexto de ruta (`/candidato` usa `aqua_sesion_postulante`; rutas corporativas usan `aqua_sesion_empleado`), eliminando colisiones de sesión en un mismo navegador. | `vcm-psicolaboral/src/services/api.js` |
| **Control RBAC + Segregación de Áreas** | `permitirRoles(...)` valida rol y `puedeAccederArea(...)` restringe a cada `jefatura` exclusivamente a puestos/postulaciones de su `area_id`. | `backend/src/middlewares/authMiddleware.js`, `puestosController.js`, `postulacionesController.js` |
| **Protección Anti-IDOR** | Un postulante autenticado solo puede leer o responder sus propias postulaciones y descargar únicamente su propio CV/documentos. | `postulacionesController.js`, `candidatosController.js` |
| **Validación de entradas y XSS** | Módulo `validaciones.js` (RUT Módulo 11, email, sanitización); `escaparHtml` en plantillas de correo, callback OAuth y visor de CV (`visorCv.js`). | `backend/src/utils/validaciones.js`, `emailService.js`, `googleCalendarService.js`, `visorCv.js` |
| **Cabeceras de seguridad** | `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-XSS-Protection: 0` y ocultamiento de `X-Powered-By`. | `backend/src/app.js` |

---

## 6. Integración Frontend React + Backend Express

- **Enrutamiento protegido (`App.jsx`)**: las rutas `/analista`, `/evaluador` y `/jefatura` validan sesión corporativa activa y coincidencia de rol, redirigiendo al login corporativo si no existe autorización.
- **Vistas y capacidades clave implementadas**:
  - **Tablero Kanban (`TableroKanbanView.jsx`)**: columnas *Pendiente → En proceso → Finalizada*, filtros y control de modo solo lectura para `jefatura`.
  - **Dashboard de Gestión (`DashboardGestionJefatura.jsx`)**: KPIs, distribución por estado y planta, carga de trabajo por evaluador, detección de atrasos (>5 días o fecha límite vencida) y auditoría de notificaciones de correo.
  - **Ficha Psicolaboral Unificada (`ModalDetallePsicolaboral.jsx`)**: datos personales, dictamen, tags psicolaborales, preguntas de jefatura, trazabilidad cronológica, carpeta privada con transcripción autorizada y asistente IA transparente.
  - **Tutorial Guiado (`TutorialGuiadoModal.jsx`)**: onboarding interactivo por rol reabrible desde `HeaderRoles.jsx`.
  - **Diseño Responsivo (`index.css`)**: adaptación a pantallas móviles y tablets (`@media (max-width: 768px)` y `@media (max-width: 480px)`).

---

## 7. Almacenamiento Privado de CVs, Documentos y Transcripciones

Implementado en `backend/src/services/cvStorageService.js`:
1. **Carpeta privada única por postulación**: cada postulación crea un directorio aislado (`backend/uploads/postulantes/postulacion_<CODIGO>_<slug>/`) que nunca se expone mediante `express.static`.
2. **Validación estricta de archivos**:
   - Solo se permiten archivos **PDF** (extensión `.pdf`, MIME `application/pdf` y verificación de firma binaria `%PDF-`).
   - Límite duro de **10 MB** por archivo.
   - Sanitización de nombres (`normalizarSlug`) y verificación de ruta resuelta (`path.resolve`) para impedir ataques de **path traversal**.
3. **Descarga autenticada**: el frontend solicita los archivos mediante `fetch` con cabecera `Authorization: Bearer <token>` (`api.fetchArchivoAutenticado`) y genera un `Blob URL` temporal revocado tras su apertura/descarga.
4. **Transcripción autorizada de entrevista**: `POST /api/postulaciones/:id/carpeta/transcripcion` exige obligatoriamente `autorizacionTranscripcion === true` y guarda un registro auditable (`transcripcion_entrevista_P<id>.txt` + `metadata.json`) dentro de la carpeta privada de la postulación.

---

## 8. Integración de Notificaciones por Correo (Resend)

Implementado en `backend/src/services/emailService.js`:
- **Eventos del flujo cubiertos automáticamente**:
  1. Confirmación de postulación al candidato + aviso al analista (`enviarCorreosPostulacion`).
  2. Citación a entrevista presencial/online con enlace Meet y Google Calendar (`enviarCorreoCitacion`).
  3. Reprogramación de entrevista con aviso diferenciado (`esReprogramacion: true`).
  4. Eventos de avance del proceso: asignación de evaluador, cambio de estado, cierre de evaluación y decisión final (`enviarCorreoEventoProceso`).
- **Trazabilidad y manejo de errores**: cada intento (exitoso vía API Resend, simulado por falta de clave o fallido por error de red/proveedor) queda persistido en la colección `notificaciones_correo` (`aqua_notificaciones.json` en respaldo local) y es consultable vía `GET /api/dashboard/notificaciones`.
- **Protección XSS**: todos los valores dinámicos inyectados en las plantillas HTML pasan por `escaparHtml()`.

---

## 9. Integración con Google Calendar y Google Meet (OAuth 2.0)

Implementado en `backend/src/services/googleCalendarService.js` y `calendarController.js`:
- **Flujo OAuth 2.0 seguro**:
  - `GET /api/calendar/auth-url` genera un token `state` aleatorio de un solo uso con expiración (anti-CSRF).
  - `GET /api/calendar/oauth2callback` verifica `state`, intercambia el `code` por `refresh_token`, lo conserva solo en memoria del servidor (sin exponerlo en HTML) y escapa cualquier parámetro en la respuesta.
- **Creación y Reprogramación de reservas**:
  - `POST /api/calendar/citacion` crea el evento en Google Calendar incluyendo como asistentes (`attendees`) al postulante y al evaluador, habilitando sala **Google Meet** (`conferenceDataVersion=1`) en entrevistas online.
  - `PATCH /api/calendar/citacion/:eventoId` reprograma un evento existente conservando su `eventoCalendarId` y registrando el cambio en `historialReservas`.
  - `GET /api/calendar/citacion/:eventoId` permite consultar el estado actualizado de la reserva.
- **Corrección de fechas en UI**: manejo de meses base-0 en `CalendarioEntrevistas.jsx` y formateo en zona horaria local en `ModalAgendarEntrevista.jsx`.

---

## 10. Módulo de Inteligencia Artificial Responsable

Implementado en `backend/src/services/iaService.js` (`POST /api/ia/analizar-candidato`):
- **Motor dual**: utiliza Google Gemini (`gemini-2.0-flash`) enviando la clave exclusivamente mediante cabecera HTTP `x-goog-api-key` (nunca en query string). Ante ausencia de `GEMINI_API_KEY` o error externo, ejecuta un motor heurístico local determinístico con la misma estructura de salida.
- **Privacidad y minimización de datos**: el backend y el frontend excluyen explícitamente el campo `infoMedica` (datos sensibles de salud) antes de construir el prompt o invocar el servicio.
- **Transparencia y criterio humano**: toda respuesta incluye el objeto `transparencia` (`fuente`, `modelo`, `esApoyoNoVinculante: true`, `camposExcluidos: ["infoMedica"]`, `advertencia`) que se renderiza en un recuadro informativo visible en la ficha del evaluador, garantizando que la IA solo asista y jamás decida la contratación.

---

## 11. Propuesta de Evolución hacia Microsoft Entra ID (Azure AD)

Actualmente el sistema provee autenticación JWT propia para cuentas locales y un flujo de simulación controlada (`ALLOW_ENTRA_ID_SIMULATION=true`) que demuestra la separación entre identidad corporativa y postulantes externos. Para la adopción productiva en **AquaChile**, se define la siguiente arquitectura de evolución:

### 11.1 Arquitectura objetivo (OIDC / OAuth 2.0)
1. **Registro de Aplicación en Microsoft Entra ID (Tenant AquaChile)**:
   - Registrar dos aplicaciones: `Aqua-Contratos-SPA` (Single-Page Application con PKCE) y `Aqua-Contratos-API` (exponiendo scope `api://aqua-contratos/access_as_user`).
   - Definir **App Roles** corporativos en el manifiesto: `AquaContratos.Analista`, `AquaContratos.Evaluador`, `AquaContratos.Jefatura`.
   - Mapear **Grupos de Seguridad de Entra ID** (ej. `SG-AquaContratos-Jefatura-TI`, `SG-AquaContratos-Jefatura-Mantenimiento`) al atributo `area_id`.
2. **Integración en Frontend (`@azure/msal-react` + `@azure/msal-browser`)**:
   - Reemplazar el botón de simulación en `PortalLoginEmpleado.jsx` por `instance.loginRedirect()` / `acquireTokenSilent()` solicitando el scope de la API.
   - Mantener intacto el portal de postulantes externos con autenticación propia (o futura federación con **Microsoft Entra External ID / B2C**).
3. **Validación en Backend (`authMiddleware.js`)**:
   - Validar el `access_token` emitido por Entra ID verificando firma criptográfica contra las llaves públicas **JWKS** (`https://login.microsoftonline.com/<TENANT_ID>/discovery/v2.0/keys`), `iss`, `aud` y `exp`.
   - Traducir claims `roles` y `groups` a `req.usuario.rol` y `req.usuario.area_id`.
   - Desactivar el modo de simulación fijando `ALLOW_ENTRA_ID_SIMULATION=false` en producción.
4. **Plan de transición en 3 fases**:
   - **Fase 1 (Piloto)**: habilitar Entra ID en paralelo con cuentas locales de contingencia para el equipo de TI y RRHH.
   - **Fase 2 (Despliegue corporativo)**: activar aprovisionamiento automático (SCIM/Just-in-Time) de perfiles empleados y desactivar contraseñas locales para `@aquachile.cl`.
   - **Fase 3 (Gobernanza)**: exigir MFA mediante políticas de **Conditional Access** de AquaChile y centralizar logs de acceso en Microsoft Sentinel / Azure Monitor.

---

## 12. Infraestructura, Despliegue y Continuidad Operativa

### 12.1 Topología recomendada para producción
- **Frontend**: compilación estática (`npm run build:frontend`) servida vía CDN / Nginx / Azure Static Web Apps con HTTPS obligatorio (TLS 1.3) y fallback SPA (`try_files $uri /index.html`).
- **Backend**: proceso Node.js administrado con **PM2** (`ecosystem.config.cjs`, modo cluster o reinicio automático) detrás de Nginx Reverse Proxy con limitación de tasa (`rate limiting`) y tamaño máximo de cuerpo (`client_max_body_size 16m`).
- **Base de datos**: **MongoDB Atlas** o instancia gestionada en red privada (VPC/VNet) con copias de seguridad automáticas diarias y retención mínima de 30 días.
- **Almacenamiento documental**: migrar `cvStorageService.js` mediante patrón adaptador hacia **Azure Blob Storage** (cifrado SSE-AES256 y contenedores privados sin acceso anónimo).

### 12.2 Seguridad en despliegue
- Secretos gestionados mediante **Azure Key Vault** o variables protegidas del orquestador (nunca en código ni `.env` versionados).
- CORS restringido estrictamente al dominio productivo de AquaChile (`FRONTEND_URL`).
- Certificado TLS con HSTS habilitado.

---

## 13. Plan de Mantenimiento y Evolución

| Tipo de mantenimiento | Periodicidad | Actividades clave |
|---|---|---|
| **Preventivo** | Mensual | Revisión de dependencias (`npm audit`), actualización de parches de seguridad en Node/Express/React/Mongoose, verificación de espacio en almacenamiento documental y vigencia de tokens OAuth. |
| **Correctivo** | Según SLA (Crítico < 4h, Alto < 24h) | Atención de incidentes respaldada por bitácoras estructuradas (`notificaciones_correo`, logs PM2) y regresión automática obligatoria antes de cada hotfix. |
| **Adaptativo** | Trimestral | Actualización de catálogos de plantas/áreas de AquaChile, mantenimiento de integraciones con Google Calendar, Resend y versiones de modelos Gemini. |
| **Control de Calidad Continuo** | En cada Pull Request | Ejecución obligatoria de `lint`, `build`, pruebas backend (`>= 85%`) y pruebas frontend (`>= 85%`) como puerta de calidad (Quality Gate CI/CD). |
| **Respaldo y Recuperación** | Diario / Prueba semestral | Snapshots diarios de MongoDB y almacenamiento privado; prueba semestral de restauración (RPO <= 24h, RTO <= 2h). |
