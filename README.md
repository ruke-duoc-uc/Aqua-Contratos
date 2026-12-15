# Aqua-Contratos · Sistema de Gestión de Postulaciones y Evaluaciones Psicolaborales (AquaChile)

Aplicación web **Full-Stack** desarrollada para la **Evaluación Final Transversal (EFT) — DSY1104 Desarrollo Fullstack II (Duoc UC)** en vinculación con **AquaChile**. Digitaliza el flujo completo de publicación de vacantes, postulación externa (con y sin cuenta), carpeta documental privada por postulación, notificaciones por correo (**Resend**), agendamiento y reprogramación de entrevistas (**Google Calendar & Google Meet**), evaluaciones psicolaborales con trazabilidad, tablero Kanban, dashboard de gestión para jefaturas y asistencia de **IA responsable**.

---

## Tabla de Contenidos

1. [Documentación Oficial EFT (Entregables)](#documentación-oficial-eft-entregables)
2. [Arquitectura y Stack Tecnológico](#arquitectura-y-stack-tecnológico)
3. [Estructura del Repositorio](#estructura-del-repositorio)
4. [Requisitos Previos e Instalación](#requisitos-previos-e-instalación)
5. [Variables de Entorno](#variables-de-entorno)
6. [Ejecución Local y Producción](#ejecución-local-y-producción)
7. [Pruebas Automatizadas y Cobertura (>= 85%)](#pruebas-automatizadas-y-cobertura--85)
8. [Cuentas de Demostración Académica](#cuentas-de-demostración-académica)
9. [Limitaciones Conocidas y Modo Simulación](#limitaciones-conocidas-y-modo-simulación)

---

## Video de Presentación (EFT — Modalidad AVA)

- **Enlace al video de presentación (máx. 15 min):** `<!-- PEGAR AQUÍ EL ENLACE PÚBLICO DE YOUTUBE / DRIVE / ONEDRIVE ANTES DE SUBIR A AVA -->`
- **Guion y estructura de presentación:** [`docs/Guion_Video_Presentacion_EFT.md`](docs/Guion_Video_Presentacion_EFT.md)

---

## Documentación Oficial EFT (Entregables)

| Entregable | Archivo | Contenido principal |
|---|---|---|
| **Manual de Usuario AquaChile** | [`docs/Manual_Usuario_AquaChile.md`](docs/Manual_Usuario_AquaChile.md) | Guía paso a paso por rol (Postulante, Analista, Evaluador, Jefatura), tutorial guiado, flujo de postulación, entrevistas, informes y preguntas frecuentes. |
| **Informe Técnico EFT** | [`docs/Informe_Tecnico_EFT.md`](docs/Informe_Tecnico_EFT.md) | Arquitectura, modelo de datos, API REST/Swagger, JWT/roles, almacenamiento privado de CVs y transcripciones, Resend, Google Calendar/Meet, IA responsable, evolución a Microsoft Entra ID, seguridad, infraestructura, despliegue y plan de mantenimiento. |
| **Informe de Pruebas y Cobertura** | [`docs/Informe_Pruebas_Cobertura_EFT.md`](docs/Informe_Pruebas_Cobertura_EFT.md) | Estrategia de pruebas unitarias, integración y UI (React Testing Library), comandos reproducibles y resultados reales (>= 85% en backend y frontend por separado). |
| **Registro de Correcciones** | [`docs/Registro_Correcciones_EFT.md`](docs/Registro_Correcciones_EFT.md) | Trazabilidad de hallazgos, observaciones de EA2/EA3/AquaChile y correcciones aplicadas con referencia a archivos. |
| **Documentación Backend API** | [`backend/README.md`](backend/README.md) | Detalle de endpoints REST, variables de entorno del servidor, Swagger/OpenAPI 3.0 y arquitectura del backend. |

---

## Arquitectura y Stack Tecnológico

| Capa | Tecnologías |
|---|---|
| **Frontend (`vcm-psicolaboral/`)** | React 19, Vite 8, React Router 7, CSS responsivo mobile-first, Vitest + React Testing Library + `@vitest/coverage-v8`, ESLint 9 |
| **Backend (`backend/`)** | Node.js (ESM), Express 4, MongoDB + Mongoose 8 (con respaldo automático local JSON si MongoDB no está activo), `jsonwebtoken` (JWT), `bcryptjs`, `swagger-ui-express` (OpenAPI 3.0), `node:test` con cobertura nativa |
| **Integraciones Externas** | **Resend** (notificaciones transaccionales con trazabilidad en BD), **Google Calendar API & Google Meet** (OAuth 2.0 + reprogramación `PATCH`), **Google Gemini API** (`gemini-2.0-flash` con respaldo heurístico local y controles de privacidad) |
| **Despliegue** | PM2 (`ecosystem.config.cjs`), Nginx/Render/Vercel compatible, variables externalizadas en `.env` |

---

## Estructura del Repositorio

```text
Aqua-Contratos/
├── backend/                     # API REST Express + MongoDB + Swagger + Integraciones
│   ├── src/
│   │   ├── controllers/         # Lógica HTTP por dominio (auth, puestos, postulaciones, etc.)
│   │   ├── data/                # Modelos Mongoose, capa db.js, respaldo JSON y seedData.js
│   │   ├── docs/                # Especificación OpenAPI 3.0 (swaggerSpec.js)
│   │   ├── middlewares/         # JWT, control de acceso por rol/área, errorHandler
│   │   ├── routes/              # Enrutadores REST bajo /api/*
│   │   ├── services/            # cvStorageService, emailService, googleCalendarService, iaService
│   │   ├── test/                # Pruebas unitarias e integración HTTP (node:test)
│   │   └── utils/               # Validaciones (RUT Módulo 11, email, sanitización)
│   ├── .env.example             # Plantilla de variables de entorno del backend
│   └── README.md                # Documentación técnica del backend
├── vcm-psicolaboral/            # Aplicación SPA React + Vite
│   ├── src/
│   │   ├── components/          # Vistas operativas, Kanban, Dashboard Jefatura, Modales, Tutorial
│   │   ├── pages/               # CandidatoPage, AnalistaPage, EvaluadorPage, JefaturaPage
│   │   ├── services/            # Cliente HTTP api.js y persistencia local de respaldo
│   │   ├── test/                # Suites Vitest + React Testing Library
│   │   └── utils/               # RUT, visor PDF seguro, Google Calendar, filtros, indicadores
│   └── .env.example             # Plantilla de variables de entorno del frontend
├── docs/                        # Entregables documentales obligatorios EFT (EFT-E03)
├── evidencias/                  # Recursos gráficos y antecedentes de hitos previos
├── ecosystem.config.cjs         # Configuración PM2 para despliegue del backend
├── package.json                 # Scripts unificados de ejecución, build, lint y cobertura
└── .gitignore                   # Exclusión de node_modules, .env, dist, coverage y uploads
```

---

## Requisitos Previos e Instalación

- **Node.js**: v20.x o superior (recomendado v22 LTS)
- **npm**: v10.x o superior
- **MongoDB** (opcional para desarrollo local): v6/v7 local o MongoDB Atlas. Si MongoDB no está ejecutándose, el backend activa automáticamente un modo de respaldo local en JSON sin interrumpir la operación.

### Instalación de dependencias

Desde la raíz del repositorio:

```bash
npm --prefix backend install
npm --prefix vcm-psicolaboral install
```

---

## Variables de Entorno

1. **Backend**: copiar `backend/.env.example` a `backend/.env` y completar según corresponda:

```env
PORT=4000
FRONTEND_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/aqua_contratos
JWT_SECRET=reemplazar_por_clave_secreta_aleatoria_segura_min_32_caracteres
JWT_EXPIRATION=24h
ALLOW_ENTRA_ID_SIMULATION=true

# Resend (si está vacío opera en modo simulación con registro en BD)
RESEND_API_KEY=
RESEND_FROM=AquaChile Reclutamiento <onboarding@resend.dev>
CORREO_INFORME=analista.prueba@example.com

# Google Calendar / Meet OAuth 2.0 (si está vacío genera enlaces funcionales y simulación)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://localhost:4000/api/calendar/oauth2callback
GOOGLE_REFRESH_TOKEN=

# IA Responsable (si está vacío opera motor heurístico determinístico)
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.0-flash
```

2. **Frontend**: copiar `vcm-psicolaboral/.env.example` a `vcm-psicolaboral/.env`:

```env
VITE_API_URL=http://localhost:4000/api
```

> **Seguridad**: ningún archivo `.env` debe subirse al repositorio (bloqueado por `.gitignore`).

---

## Ejecución Local y Producción

### Desarrollo local (dos terminales)

```bash
# Terminal 1: Backend API (puerto 4000)
npm run dev:backend

# Terminal 2: Frontend Vite (puerto 5173)
npm run dev:frontend
```

- **Aplicación web**: `http://localhost:5173`
- **API REST Base**: `http://localhost:4000/api`
- **Documentación Swagger UI**: `http://localhost:4000/api/docs`
- **Especificación OpenAPI JSON**: `http://localhost:4000/api/docs.json`

### Compilación y calidad de código

```bash
# Linter del frontend (0 errores, 0 advertencias)
npm run lint:frontend

# Build de producción del frontend (genera vcm-psicolaboral/dist)
npm run build:frontend
```

### Producción con PM2 (Backend)

```bash
pm2 start ecosystem.config.cjs
```

---

## Pruebas Automatizadas y Cobertura (>= 85%)

El proyecto incluye pruebas automatizadas independientes para Backend y Frontend con reportes reproducibles:

```bash
# Backend: 47 pruebas (unitarias + integración HTTP) y cobertura nativa Node.js
npm run test:coverage:backend

# Frontend: 101 pruebas (Vitest + React Testing Library) y cobertura V8
npm run test:coverage:frontend
```

### Resultados vigentes verificados

| Capa | Pruebas aprobadas | Cobertura de líneas | Umbral EFT-E12 |
|---|---:|---:|---|
| **Backend** | **47 / 47** | **86,25%** | >= 85% (Cumple) |
| **Frontend** | **101 / 101** | **85,68%** | >= 85% (Cumple) |

---

## Cuentas de Demostración Académica

Todas las cuentas semilla utilizan la contraseña de laboratorio **`password123`** (almacenada con hash `bcryptjs` en el backend):

| Rol | Correo electrónico | Área / Alcance |
|---|---|---|
| **Analista de Reclutamiento** | `analista@aquachile.cl` | Gestión transversal de solicitudes, candidatos, entrevistas e informes |
| **Profesional Evaluador** | `evaluador@aquachile.cl` | Dictámenes psicolaborales, tags, transcripción autorizada, IA, entrevistas |
| **Jefatura de Área (TI)** | `jefe@aquachile.cl` | Área 1 (`Sistemas y TI`): ofertas de su área, solicitudes de informe, dashboard |
| **Jefatura de Área (Mantenimiento)** | `jefe.mantenimiento@aquachile.cl` | Área 3 (`Mantenimiento Industrial`): segregación estricta por área |
| **Postulante (Demo)** | `luis.mancilla@gmail.com` | Portal de postulantes (RUT `21.756.200-7`), perfil y postulaciones activas |

---

## Limitaciones Conocidas y Modo Simulación

1. **Servicios externos sin credenciales configuradas**: si el entorno de evaluación no cuenta con claves activas en `backend/.env`, **Resend**, **Google Calendar/Meet** y **Gemini** degradan de forma controlada a modo simulación con trazabilidad persistente en base de datos, sin bloquear ningún flujo de negocio. Al incorporar las claves en `.env`, los servicios reales se activan inmediatamente sin cambios de código.
2. **Microsoft Entra ID (SSO)**: el sistema expone un flujo de simulación controlada (`ALLOW_ENTRA_ID_SIMULATION=true`) para fines académicos; la arquitectura de migración a Entra ID corporativo real está detallada en [`docs/Informe_Tecnico_EFT.md`](docs/Informe_Tecnico_EFT.md).
3. **Almacenamiento de archivos privados**: los CVs PDF y transcripciones se resguardan en carpetas privadas del servidor (`backend/uploads/postulantes/`, fuera de rutas estáticas públicas y accesibles solo mediante JWT). Para despliegues multi-instancia en producción se recomienda migrar el adaptador `cvStorageService.js` a almacenamiento de objetos cifrado (Azure Blob Storage / AWS S3).
4. **Respaldo sin MongoDB**: cuando `MONGODB_URI` no es alcanzable, el servidor persiste en archivos JSON locales dentro de `backend/src/data/` para garantizar continuidad durante evaluaciones offline.
