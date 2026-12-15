# Aqua-Contratos · Backend API REST (Express + MongoDB)

Servidor API REST de **Aqua-Contratos** desarrollado en **Node.js (ESM)** y **Express 4**, con persistencia híbrida **MongoDB (Mongoose)** + respaldo local JSON, autenticación **JWT + bcryptjs**, almacenamiento privado de documentos PDF y transcripciones autorizadas, notificaciones con **Resend**, agendamiento **Google Calendar/Meet (OAuth 2.0)**, asistencia **IA responsable** y documentación **Swagger / OpenAPI 3.0**.

---

## Instalación y Arranque

```bash
npm install
cp .env.example .env
npm run dev
```

- **Base URL**: `http://localhost:4000/api`
- **Swagger UI**: `http://localhost:4000/api/docs`
- **OpenAPI JSON**: `http://localhost:4000/api/docs.json`

---

## Scripts Disponibles

| Script | Descripción |
|---|---|
| `npm run dev` | Inicia el servidor con recarga automática (`node --watch src/index.js`). |
| `npm start` | Inicia el servidor en modo producción (`node src/index.js`). |
| `npm test` | Ejecuta todas las pruebas unitarias e integración (`node --test src/test/*.js`). |
| `npm run test:coverage` | Ejecuta las pruebas generando el reporte oficial de cobertura de líneas y funciones (`node --test --experimental-test-coverage src/test/*.js`). |

---

## Mapa de Endpoints REST (`/api`)

| Módulo | Rutas principales | Seguridad |
|---|---|---|
| **Salud y Docs** | `GET /api`, `GET /api/docs`, `GET /api/docs.json` | Público |
| **Autenticación** | `POST /api/auth/login`, `POST /api/auth/registro-candidato`, `GET /api/auth/me`, `GET /api/auth/usuarios`, `GET /api/auth/entra-id/estado`, `POST /api/auth/entra-id/login` | Público / JWT según ruta |
| **Puestos de Trabajo** | `GET /api/puestos`, `GET /api/puestos/:id`, `POST /api/puestos`, `PUT /api/puestos/:id`, `PATCH /api/puestos/:id/estado`, `DELETE /api/puestos/:id` | Lectura pública; escritura JWT (`jefatura` segregada por `area_id`, `analista`) |
| **Áreas y Etiquetas** | `GET /api/areas`, `GET /api/areas/:id`, `GET /api/etiquetas`, `POST /api/etiquetas` | Lectura pública; creación JWT |
| **Postulaciones y Carpeta Privada** | `POST /api/postulaciones` (pública o autenticada), `GET /api/postulaciones`, `GET /api/postulaciones/:id`, `PATCH /api/postulaciones/:id/estado`, `PATCH /api/postulaciones/:id/agendar`, `PATCH /api/postulaciones/:id/respuesta-candidato`, `PATCH /api/postulaciones/:id/evaluacion`, `PATCH /api/postulaciones/:id/decision-final`, `GET /api/postulaciones/:id/carpeta`, `POST /api/postulaciones/:id/carpeta/transcripcion`, `GET /api/postulaciones/:id/carpeta/transcripcion` | Público (creación) / JWT + control de propietario y rol |
| **Candidatos y Documentos** | `GET /api/candidatos`, `GET /api/candidatos/:id`, `PUT /api/candidatos/:id`, `DELETE /api/candidatos/:id`, `GET /api/candidatos/:id/cv`, `GET /api/candidatos/:id/documentos/:archivo` | JWT + verificación de propietario/rol |
| **Informes Psicolaborales** | `GET /api/informes-psicolaborales`, `GET /api/solicitudes-informe`, `POST /api/solicitudes-informe`, `POST /api/solicitudes-informe/:id/preguntas`, `POST /api/solicitudes-informe/:id/preguntas/:preguntaId/respuestas`, `PATCH /api/solicitudes-informe/:id/estado`, `PATCH /api/informes-psicolaborales/:id/dictamen` | JWT (`analista`, `evaluador`, `jefatura`) |
| **Google Calendar & Meet** | `GET /api/calendar/estado`, `GET /api/calendar/auth-url`, `GET /api/calendar/oauth2callback`, `POST /api/calendar/citacion`, `PATCH /api/calendar/citacion/:eventoId`, `GET /api/calendar/citacion/:eventoId` | JWT (excepto callback OAuth protegido con `state` anti-CSRF) |
| **IA Responsable** | `POST /api/ia/analizar-candidato` | JWT (`evaluador`, `analista`, `jefatura`) |
| **Dashboard y Auditoría** | `GET /api/dashboard/kpis`, `GET /api/dashboard/catalogos`, `GET /api/dashboard/notificaciones`, `POST /api/dashboard/reset-demo` | JWT |

---

## Seguridad y Buenas Prácticas Implementadas

- **Contraseñas**: hasheadas con `bcryptjs` (nunca se exponen en respuestas JSON ni en logs).
- **Control de acceso**: middleware `verificarToken`, `permitirRoles` y `puedeAccederArea` (las jefaturas solo gestionan puestos/postulaciones de su propia `area_id`).
- **Validaciones estrictas**: RUT chileno Módulo 11 (`src/utils/validaciones.js`), correos válidos, archivos estrictamente PDF (`%PDF-`) con límite de 10 MB, bloqueo de path traversal en descarga de archivos y rechazo explícito (`410 Gone`) en rutas legacy inseguras.
- **Anti-XSS / Anti-CSRF**: escapado HTML en plantillas de correo Resend y en callback OAuth; validación criptográfica de `state` OAuth.
- **IA Responsable**: exclusión estricta de datos médicos/sensibles (`infoMedica`) del contexto enviado a IA, retorno obligatorio de aviso de apoyo no vinculante y transparencia de fuente (`gemini` o `heuristica_local`).
