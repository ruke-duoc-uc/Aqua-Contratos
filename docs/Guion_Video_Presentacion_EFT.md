# Guion de Video de Presentación — Examen Final Transversal (EFT)

**Proyecto:** Aqua-Contratos · Plataforma de Postulaciones y Evaluaciones Psicolaborales (AquaChile)  
**Equipo:** Amaro, Joaquín, Luxo y Ruke *(Smiling Friends)*  
**Asignatura:** DSY1104 — Desarrollo Fullstack II (Duoc UC)  
**Duración objetivo:** **13:30 – 14:30 minutos** *(límite estricto: máximo 15:00 minutos)*  
**Fecha límite de entrega en AVA:** Miércoles 16 de diciembre de 2026, 23:59 hrs

### Distribución de bloques por integrante

| Bloque | Tiempo | Responsable | Foco principal (respaldado por commits) |
|---|---|---|---|
| **Bloque 1** | 0:00 – 3:00 | **Joaquín** | Presentación, arquitectura Full-Stack + MongoDB/JSON, mejoras EP3 y correcciones estéticas/seguridad. |
| **Bloque 2** | 3:00 – 6:30 | **Luxo** | Demo Portal Postulantes (público + cuenta), carpeta privada PDF, correos Resend, login de empleados y eliminación de botón legacy. |
| **Bloque 3** | 6:30 – 10:30 | **Ruke** | Demo Analista y Evaluador: Ficha Psicolaboral fusionada, preguntas de Jefatura, Kanban, Google Calendar/Meet, Transcripción e IA Responsable. |
| **Bloque 4** | 10:30 – 14:00 | **Amaro** | Demo Jefatura (segregación de áreas + Dashboard), Swagger, evolución Microsoft Entra ID, cobertura >= 85% en terminal y aportes individuales. |

---

## 0. Preparación previa antes de presionar "Grabar" (2 minutos)

1. **Servidores encendidos**:
   - Terminal 1: `npm run dev:backend` → verificar `http://localhost:4000/api/docs` abierto.
   - Terminal 2: `npm run dev:frontend` → verificar `http://localhost:5173/` abierto.
2. **Pestañas listas en el navegador (en orden)**:
   - Pestaña 1: `http://localhost:5173/` (Portal de Inicio).
   - Pestaña 2: `http://localhost:4000/api/docs` (Swagger UI).
   - Pestaña 3: Repositorio GitHub público (para mostrar commits por integrante al cierre).
   - Pestaña 4 (o ventana VS Code): `docs/Informe_Tecnico_EFT.md` (diagrama de arquitectura) y una terminal lista para correr `npm run test:coverage:backend` y `npm run test:coverage:frontend`.
3. **Archivo de prueba listo en el Escritorio**: tener 1 archivo PDF liviano cualquiera (`cv_demo.pdf`) y 1 archivo `.txt` (`prueba.txt`) para demostrar validación de formato PDF.
4. **Cuentas rápidas a mano (todas con contraseña `password123`)**:
   - Postulante: `luis.mancilla@gmail.com`
   - Analista: `analista@aquachile.cl`
   - Evaluador: `evaluador@aquachile.cl`
   - Jefatura TI (Área 1): `jefe@aquachile.cl`
   - Jefatura Mantenimiento (Área 3): `jefe.mantenimiento@aquachile.cl`
5. **Recomendación de grabación**: grabar en **1080p** (OBS, Teams, Zoom o Discord), zoom del navegador al **100% o 110%** para que el código y los textos se lean nítidos, y **participación activa de los 4 integrantes** (~3 min 30 s cada uno).

---

## Bloque 1 — Introducción, Arquitectura y Mejoras desde EP3 (0:00 – 3:00)
**Responsable:** **Joaquín**

### En pantalla
1. `http://localhost:5173/` (Portal de Inicio de Aqua-Contratos).
2. Cambiar brevemente a `docs/Informe_Tecnico_EFT.md` (diagrama de arquitectura) y `docs/Registro_Correcciones_EFT.md`.

### Texto sugerido (leer con tono natural)
> **0:00 – 0:40 | Saludo y contexto**  
> *"Hola profesor, somos el equipo Smiling Friends y presentamos nuestro Examen Final Transversal de Desarrollo Fullstack II: **Aqua-Contratos**, una plataforma web full-stack desarrollada para digitalizar el proceso de reclutamiento y evaluación psicolaboral de **AquaChile**.*  
> *Hoy participamos los cuatro integrantes del equipo: **Joaquín** (quien les habla), **Luxo**, **Ruke** y **Amaro**. En los próximos minutos mostraremos la demo funcional completa, el cumplimiento de la rúbrica EFT, las mejoras concretas desde la Evaluación Parcial 3, los aspectos técnicos de seguridad y cobertura >= 85%, y el aporte individual de cada uno."*

> **0:40 – 1:45 | Arquitectura** *(mostrar diagrama en `Informe_Tecnico_EFT.md`)*  
> *"A nivel técnico, construimos una arquitectura desacoplada en tres capas: un frontend SPA en **React 19 con Vite y React Router**, un backend API REST en **Node.js y Express** documentado al 100% con **Swagger/OpenAPI 3.0**, y persistencia en **MongoDB con Mongoose**, más un modo de respaldo automático en JSON para asegurar continuidad operativa si no hay motor de base de datos local.*  
> *Integramos además **Resend** para correos transaccionales con trazabilidad en base de datos, **Google Calendar y Google Meet** con OAuth 2.0 y reprogramación, almacenamiento privado de CVs PDF y transcripciones autorizadas, y un módulo de **IA responsable** con Gemini y respaldo heurístico."*

> **1:45 – 3:00 | Mejoras concretas desde la EP3 y feedback AquaChile** *(mostrar `Registro_Correcciones_EFT.md`)*  
> *"A partir de la retroalimentación de la EP3 y del socio comunitario AquaChile implementamos mejoras clave:*  
> *1. Eliminamos los botones legacy de creación manual de candidatos en pantallas internas y bloqueamos esas rutas en el backend con **HTTP 410 Gone**.*  
> *2. Implementamos **segregación estricta por áreas** para las jefaturas, de modo que cada jefe solo gestiona ofertas, postulantes e informes de su departamento.*  
> *3. Incorporamos cuentas de postulantes con consentimiento de privacidad, edición ágil de perfil, **Tablero Kanban**, **Dashboard de Gestión de Jefatura**, **Tutorial Guiado** y diseño responsivo móvil.*  
> *4. Corregimos vulnerabilidades detectadas en auditoría: aislamiento de tokens JWT por portal, escape anti-XSS en correos/OAuth/visor de PDF, protección anti-CSRF con `state` en OAuth y exclusión de datos médicos en IA.*  
> *Ahora le doy el paso a **Luxo** para la demostración del Portal de Postulantes y notificaciones."*

---

## Bloque 2 — Demo Funcional: Postulantes, Carpeta Privada y Resend (3:00 – 6:30)
**Responsable:** **Luxo**

### Acciones en pantalla (en vivo en `http://localhost:5173/`)
1. Clic en **Portal de Postulantes** → mostrar listado de ofertas abiertas y filtros.
2. Abrir **Formulario de Postulación** (sin iniciar sesión):
   - Ingresar un RUT con DV erróneo (`11111111-9`) → mostrar validación **Módulo 11**.
   - Intentar adjuntar `prueba.txt` → mostrar rechazo de formato no PDF.
   - Corregir RUT (`11111111-1`), completar datos, adjuntar `cv_demo.pdf` y presionar **Enviar postulación**.
3. Mostrar en la terminal del backend el log de creación de carpeta privada única y envío/registro de correo **Resend**.
4. Iniciar sesión como postulante demo (`luis.mancilla@gmail.com` / `password123`):
   - Entrar a **Editar perfil** (mostrar carga de CV y documentos complementarios PDF máx. 10 MB).
   - Entrar a **Ofertas Laborales** y hacer una **postulación en 1 clic** (y mostrar que bloquea postulaciones duplicadas).
   - Mostrar pestaña **Mis Postulaciones** con estados y calendario de entrevistas.

### Texto sugerido
> *"Gracias **Joaquín**. Como ven, el **Portal de Postulantes** soporta tanto la **postulación pública directa sin login** como cuentas registradas.*  
> *Si un postulante ingresa un RUT inválido, el sistema valida en tiempo real con **Módulo 11** tanto en frontend como en backend. Al adjuntar el currículum, rechazamos cualquier archivo que no sea **PDF** o supere **10 MB**, validando incluso la firma binaria `%PDF-` en el servidor.*  
> *Al enviar la postulación, el backend genera automáticamente una **carpeta privada única** aislada por postulación (fuera de rutas estáticas públicas) y dispara notificaciones vía **Resend** al postulante y al analista, dejando registro auditable en la colección `notificaciones_correo`.*  
> *Si el candidato inicia sesión con su cuenta —que exige consentimiento de privacidad y guarda contraseñas hasheadas con `bcryptjs`— puede mantener su perfil y documentos PDF actualizados, postular en **un clic** sin duplicados y consultar sus citaciones en **Mis Postulaciones**. Además, implementamos el **Portal de Empleados** separado por correo corporativo `@aquachile.cl` y eliminamos el antiguo botón de creación manual de solicitudes. Ahora paso con **Ruke** para ver los roles de Analista y Evaluador."*

---

## Bloque 3 — Demo Funcional: Analista, Evaluador, Kanban, Calendar/Meet e IA (6:30 – 10:30)
**Responsable:** **Ruke**

### Acciones en pantalla (en vivo)
1. Volver al Portal de Inicio → **Portal de Empleados** → entrar como **Analista** (`analista@aquachile.cl` / `password123`).
   - Mostrar el **Tutorial Guiado** (avanzar un paso y mostrar que se puede reabrir desde el botón **Tutorial**).
   - Mostrar **Tablero Kanban** (`Pendiente → En proceso → Finalizada`) y mover una tarjeta de estado.
   - Ir a **Calendario y Citaciones**: mostrar el botón **Conectar Google Calendar (OAuth)**, abrir **Citar / Reagendar Cita** (mostrar los 5 tipos de citación, enlace **Google Meet** en entrevistas online y correo del postulante) y mostrar **Registrar Fecha Operativa / Feriado**.
2. Salir y entrar como **Evaluador** (`evaluador@aquachile.cl` / `password123`):
   - Abrir **Detalle** sobre un candidato (Ficha Psicolaboral Unificada).
   - Recorrer las pestañas clave:
     - **Evaluación Psicolaboral**: agregar tags de fortalezas/debilidades, elegir dictamen y guardar.
     - **Trazabilidad**: mostrar la línea de tiempo cronológica de eventos.
     - **Carpeta Privada & Transcripción Autorizada**: mostrar que el sistema exige marcar el **consentimiento expreso del postulante** antes de guardar la transcripción.
     - **Asistente IA**: ejecutar análisis y señalar el **recuadro de transparencia** (motor utilizado, apoyo no vinculante y exclusión explícita de `infoMedica`).

### Texto sugerido
> *"Ahora entramos como **Analista de Reclutamiento**. Al ingresar, el sistema despliega un **Tutorial Guiado interactivo** adaptado al rol, que puede reabrirse en cualquier momento.*  
> *En el **Tablero Kanban** gestionamos el flujo completo de solicitudes desde **Pendiente** a **En proceso** y **Finalizada**.*  
> *En **Calendario y Citaciones** integramos **Google Calendar y Google Meet** con OAuth 2.0 (protegido con token `state` anti-CSRF) y soporte para reprogramación mediante `PATCH`. También incorporamos los cinco tipos de citación pedidos por AquaChile y fechas operativas como mantenciones o feriados.*  
> *Al cambiar al rol de **Profesional Evaluador**, abrimos la **Ficha Psicolaboral Unificada** —que fusiona la evaluación con las consultas de jefatura—. Aquí el evaluador registra dictamen, fortalezas/debilidades y conclusiones, revisa la **Trazabilidad** completa y gestiona la **Carpeta Privada**, donde las transcripciones solo se guardan si el postulante dio **consentimiento expreso**.*  
> *Finalmente, nuestro **Asistente IA** genera un análisis y preguntas sugeridas, pero excluyendo estrictamente información médica (`infoMedica`) y mostrando siempre un aviso de transparencia que deja claro que la decisión final es humana. Continuamos con **Amaro** para Jefatura, Swagger, cobertura de pruebas y cierre."*

---

## Bloque 4 — Demo Jefatura, Seguridad/Entra ID, Pruebas >= 85% y Aportes (10:30 – 14:00)
**Responsable:** **Amaro** *(con despedida grupal)*

### Acciones en pantalla (en vivo)
1. Entrar como **Jefatura TI** (`jefe@aquachile.cl` / `password123`):
   - Mostrar **Dashboard de Gestión** (KPIs, gráficos por estado y planta, **carga por evaluador** y **alertas de casos atrasados**).
   - Mostrar **Tablero Kanban en modo solo lectura** (Jefatura visualiza, no modifica estados operativos).
   - Mostrar **Ofertas de Trabajo** (solo ofertas de *Sistemas y TI*, Banco de Etiquetas) y **Informes de Candidatos** (solicitar informe con preguntas y urgencia).
   - *(Opcional rápido 15 seg)*: mencionar que si entra `jefe.mantenimiento@aquachile.cl` solo ve *Mantenimiento Industrial*, reforzado en el backend con `puedeAccederArea()`.
2. Cambiar a Pestaña 2 (`http://localhost:4000/api/docs`):
   - Hacer scroll rápido por los módulos de **Swagger / OpenAPI 3.0** (`Auth`, `Puestos`, `Postulaciones`, `Informes`, `Calendar`, `IA`, `Dashboard`).
3. Cambiar a la terminal de VS Code y ejecutar (o mostrar recién ejecutado):
   - `npm run test:coverage:backend` → señalar **47 / 47 PASS · 86,25% líneas**.
   - `npm run test:coverage:frontend` → señalar **101 / 101 PASS · 85,68% líneas**.
   - `npm run lint:frontend` → **0 errores, 0 advertencias**.
4. Mostrar brevemente `GitHub` (commits por integrante) y mencionar los **aportes individuales**.

### Texto sugerido
> *"En el rol de **Jefatura de Área** destacamos primero la **segregación por área**: al iniciar con `jefe@aquachile.cl`, tanto el backend como el frontend filtran estrictamente vacantes, postulantes e informes de *Sistemas y TI*. En el **Dashboard de Gestión** la jefatura visualiza gráficos de estado, carga de cada evaluador y alertas de casos atrasados, además de un Kanban en modo solo lectura.*  
> *A nivel de arquitectura corporativa, el sistema ya contempla un flujo de simulación controlada de **Microsoft Entra ID** y en nuestro **Informe Técnico** documentamos el plan completo de migración a Entra ID real usando MSAL, validación JWKS y mapeo de App Roles y grupos de AquaChile.*  
> *Aquí en `http://localhost:4000/api/docs` pueden auditar el 100% de los endpoints REST en **Swagger OpenAPI 3.0**.*  
> *Respecto a calidad y pruebas automatizadas (`EFT-E12`), ejecutamos nuestros reportes reproducibles: en **Backend** aprobamos **47 de 47 pruebas** alcanzando **86,25% de cobertura de líneas**, y en **Frontend** aprobamos **101 de 101 pruebas** con Vitest y React Testing Library alcanzando **85,68% de cobertura de líneas**, superando el mínimo exigido de 85% en ambas capas y con **0 errores de ESLint**."*

> **13:00 – 14:00 | Aportes individuales y cierre**  
> *"Para cerrar, resumimos los aportes individuales reflejados en los commits de nuestro repositorio público en GitHub:*  
> - ***Joaquín** (`AjoloteHacker` / `Ajolote`): modelado completo en MongoDB y respaldo JSON, integración de Google Calendar y Meet, filtro de postulantes por puesto, postulaciones automáticas, pantallas dedicadas por cargo, correcciones estéticas y preparación final EFT.*  
> - ***Luxo** (`Luxo.rar` / `Luxorar`): notificaciones por correo al analista (Resend), portal de login de empleados corporativos, eliminación del botón legacy de creación manual de solicitudes, corrección del calendario y manejo de datos de postulantes.*  
> - ***Ruke** (`ruke-duoc-uc`): fusión de informes psicolaborales con preguntas dependientes de Jefatura, gestión y creación de puestos de trabajo y citas, tarjetas de ofertas, segregación de áreas de trabajo y planificación técnica.*  
> - ***Amaro** (`amaro` / `Amaro Villalobos`): enrutamiento protegido con React Router, visor seguro de CV PDF, edición de candidatos, documentación Swagger, suites de pruebas automatizadas (>= 85% en backend y frontend) y documentación final EFT.*  
> *Toda la documentación —Manual de Usuario, Informe Técnico, Informe de Pruebas y Registro de Correcciones— se encuentra actualizada en la carpeta `docs/` del repositorio público. Muchas gracias profesor por su tiempo."*

---

## Checklist Final antes de Subir a AVA (Miércoles 16/12/2026 · 23:59)

- [ ] El video dura **<= 15:00 minutos** y participan **todos** los integrantes.
- [ ] El enlace del video abre correctamente en una **ventana de incógnito** (sin solicitar acceso).
- [ ] El enlace del video está pegado en la entrega de **AVA** y en `README.md`.
- [ ] Todos los cambios están subidos a **GitHub** con el repositorio en modo **Público** y commits visibles por integrante.
- [ ] El archivo ZIP de respaldo (si aplica) **NO incluye** `node_modules/`, `dist/`, `coverage/` ni `.env`.
