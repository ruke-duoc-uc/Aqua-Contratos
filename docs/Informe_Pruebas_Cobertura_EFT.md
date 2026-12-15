# Informe de Pruebas y Cobertura — Aqua-Contratos (EFT-E12)

**Asignatura:** DSY1104 — Desarrollo Fullstack II (Evaluación Final Transversal)  
**Criterio evaluado:** `EFT-E12` — Pruebas automatizadas y cobertura mínima de **85% de líneas en Backend y Frontend por separado**, respaldadas por reportes reproducibles.  
**Fecha de verificación:** Diciembre 2026

---

## 1. Resumen Ejecutivo de Resultados

| Capa | Herramienta | Comando reproducible | Pruebas | Cobertura de líneas | Cobertura de funciones | Estado |
|---|---|---|---:|---:|---:|---|
| **Backend (`backend/`)** | `node:test` + cobertura nativa V8 | `npm --prefix backend run test:coverage` | **47 / 47 PASS** | **86,25%** | **88,79%** | **CUMPLE (>= 85%)** |
| **Frontend (`vcm-psicolaboral/`)** | Vitest 5 + React Testing Library + `@vitest/coverage-v8` | `npm --prefix vcm-psicolaboral run test:coverage` | **101 / 101 PASS** | **85,68%** | **80,49%** | **CUMPLE (>= 85%)** |
| **Análisis Estático (Frontend)** | ESLint 9 | `npm --prefix vcm-psicolaboral run lint` | 0 errores / 0 warnings | — | — | **CUMPLE** |
| **Build Producción (Frontend)** | Vite 8 | `npm --prefix vcm-psicolaboral run build` | Compilación limpia | — | — | **CUMPLE** |

---

## 2. Pruebas y Cobertura del Backend (86,25% líneas)

### 2.1 Suites ejecutadas (`backend/src/test/*.js`)

| Archivo de pruebas | Enfoque y escenarios verificados |
|---|---|
| `api.integration.test.js` | Integración HTTP de extremo a extremo sobre la aplicación Express (sin abrir puertos TCP): salud `/api`, OpenAPI `/api/docs.json`, `404`, `410 Gone` en rutas legacy, `POST /api/auth/login` + registro de candidato + `/auth/me` + simulación Entra ID, CRUD completo de puestos (`Borrador → Abierto → Pausado → Cerrado`) con segregación inter-áreas de jefaturas, postulación pública sin login con creación de carpeta privada única, carga/descarga autenticada de PDF y transcripción autorizada, notificaciones Resend registradas en BD, agendamiento y reprogramación Google Calendar/Meet, anti-IDOR en respuesta de candidato, evaluación sincronizada, decisión final, informes psicolaborales y IA responsable. |
| `seguridad.test.js` | Hash y verificación `bcryptjs`, firma/verificación JWT, bloqueo `401`/`403` en middlewares `verificarToken` y `permitirRoles`. |
| `citaciones.test.js` | Servicio `googleCalendarService` (creación de evento, reprogramación `PATCH`, generación de enlace Meet, validación OAuth `state` anti-CSRF y escape XSS) y `emailService` (confirmación, citación, reprogramación, eventos del proceso y registro persistente). |
| `serviciosAdicionales.test.js` | `cvStorageService` (validación PDF estricto, rechazo >10 MB, carpetas únicas por postulación, lectura segura, limpieza post-test) e `iaService` (exclusión de `infoMedica`, transparencia no vinculante, motor heurístico y manejo de fallback). |

### 2.2 Cobertura por módulo del Backend

| Módulo / Carpeta | % Líneas | % Funciones |
|---|---:|---:|
| `src/routes/*` (11 archivos de rutas) | **100,00%** | **100,00%** |
| `src/docs/swaggerSpec.js` | **100,00%** | **100,00%** |
| `src/data/seedData.js` | **100,00%** | **100,00%** |
| `src/data/models.js` | **99,22%** | — |
| `src/data/dataStore.js` | **97,79%** | **96,72%** |
| `src/services/iaService.js` | **100,00%** | **100,00%** |
| `src/services/googleCalendarService.js` | **90,68%** | **95,00%** |
| `src/services/cvStorageService.js` | **88,05%** | **96,00%** |
| `src/services/emailService.js` | **86,27%** | **94,74%** |
| `src/middlewares/authMiddleware.js` | **92,19%** | **100,00%** |
| `src/utils/validaciones.js` | **86,90%** | **80,00%** |
| `src/controllers/solicitudesController.js` | **84,62%** | **77,78%** |
| `src/controllers/postulacionesController.js` | **76,99%** | **80,00%** |
| `src/controllers/puestosController.js` | **75,14%** | **88,89%** |
| `src/data/db.js` | **76,07%** | **80,19%** |
| **TOTAL BACKEND (`all files`)** | **86,25%** | **88,79%** |

---

## 3. Pruebas y Cobertura del Frontend (85,68% líneas)

### 3.1 Suites ejecutadas (`vcm-psicolaboral/src/test/*`)

14 archivos de prueba con **101 casos aprobados**:
- **Pruebas unitarias de lógica y utilidades**: `calcularRut.test.js`, `filtros.test.js`, `indicadores.test.js`, `services.test.js`.
- **Pruebas de navegación y protección de rutas**: `router.test.jsx`.
- **Pruebas de componentes, vistas operativas y modales (React Testing Library)**: `components.test.jsx`, `views.test.jsx`, `modals.test.jsx`, `pages.test.jsx`, `workflows.test.jsx`, `coverageBoost.test.jsx`, `coverageE2E.test.jsx`, `coverageFinal.test.jsx`, `coverageExtra.test.jsx`.

### 3.2 Cobertura por capa del Frontend (Reporte V8)

| Capa / Carpeta | % Líneas | % Statements | % Funciones |
|---|---:|---:|---:|
| `src/utils/` (`calcularRut`, `constantes`, `googleCalendar`, `solicitudesUtils`, `visorCv`) | **94,52%** | **91,30%** | **94,11%** |
| `src/services/` (`api.js` 99,5%, `candidatosStorage`, `empleadosStorage`, `informesStorage`, `postulacionesStorage`, `puestosStorage`) | **93,33%** | **92,03%** | **95,41%** |
| `src/components/` (Formularios, Modales, Kanban 94%, Dashboard Jefatura 100%, Tutorial 100%, Calendario, Agenda, Bandeja, Ficha Psicolaboral) | **88,55%** | **87,10%** | **83,39%** |
| `src/pages/` (`CandidatoPage`, `AnalistaPage`, `EvaluadorPage`, `JefaturaPage`) | **72,20%** | **71,02%** | **64,87%** |
| `src/App.jsx` | **75,00%** | **72,41%** | **64,28%** |
| **TOTAL FRONTEND (`All files`)** | **85,68%** | **84,22%** | **80,49%** |

> El reporte HTML interactivo y el resumen JSON del frontend se regeneran localmente al ejecutar `npm --prefix vcm-psicolaboral run test:coverage` en `vcm-psicolaboral/coverage/index.html` y `vcm-psicolaboral/coverage/coverage-summary.json`.

---

## 4. Matriz de Cobertura Funcional frente a la Rúbrica EFT

| Requisito crítico EFT | Evidencia en pruebas automatizadas | Resultado |
|---|---|---|
| Postulación pública sin login y creación de carpeta privada única | `api.integration.test.js`, `serviciosAdicionales.test.js`, `coverageFinal.test.jsx` | Aprobado |
| Validación RUT Módulo 11 y rechazo de archivos no PDF / >10 MB | `calcularRut.test.js`, `serviciosAdicionales.test.js`, `coverageFinal.test.jsx` | Aprobado |
| Control de acceso JWT, RBAC, anti-IDOR y segregación inter-áreas | `seguridad.test.js`, `api.integration.test.js`, `coverageExtra.test.jsx` | Aprobado |
| Notificaciones Resend con persistencia de auditoría en BD | `citaciones.test.js`, `api.integration.test.js` | Aprobado |
| Google Calendar & Meet (OAuth `state` anti-CSRF + reprogramación `PATCH`) | `citaciones.test.js`, `api.integration.test.js`, `coverageFinal.test.jsx` | Aprobado |
| Transcripción autorizada (consentimiento obligatorio) e IA sin datos médicos | `api.integration.test.js`, `serviciosAdicionales.test.js`, `modals.test.jsx` | Aprobado |
| Tablero Kanban (`Pendiente → En proceso → Finalizada`) y modo lectura Jefatura | `views.test.jsx`, `coverageFinal.test.jsx` | Aprobado |
| Dashboard de Gestión Jefatura (gráficos, carga evaluadores, alertas atraso) | `views.test.jsx`, `pages.test.jsx` | Aprobado |
| Tutorial Guiado interactivo por rol | `views.test.jsx` | Aprobado |
