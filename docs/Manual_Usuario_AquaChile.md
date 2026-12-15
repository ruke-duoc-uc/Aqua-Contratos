# Manual de Usuario — Plataforma Aqua-Contratos (AquaChile)

**Versión:** 1.0 (Evaluación Final Transversal — DSY1104)  
**Organización objetivo:** AquaChile (Gestión de Personas, Reclutamiento, Evaluación Psicolaboral y Jefaturas de Área)  
**Última actualización:** Diciembre 2026

---

## 1. Introducción

**Aqua-Contratos** es la plataforma web corporativa diseñada para centralizar y digitalizar el ciclo completo de reclutamiento y evaluación psicolaboral de **AquaChile**: desde la publicación de vacantes por área hasta la postulación externa, el resguardo privado del currículum vitae (CV), la coordinación de entrevistas en Google Calendar y Google Meet, el seguimiento en tablero Kanban, la emisión de dictámenes psicolaborales y la toma de decisión de jefatura.

### Perfiles de usuario soportados

| Perfil | Portal de acceso | Funciones principales |
|---|---|---|
| **Postulante (Externo)** | Portal de Postulantes (`/candidato`) | Ver ofertas abiertas, postular con o sin cuenta, gestionar perfil y documentos PDF, revisar estado de postulaciones y citas agendadas. |
| **Analista de Reclutamiento** | Portal de Empleados (`/analista`) | Gestionar solicitudes y postulantes, editar datos de candidatos, operar tablero Kanban, agendar entrevistas y responder consultas de jefatura. |
| **Profesional Evaluador** | Portal de Empleados (`/evaluador`) | Realizar evaluaciones psicolaborales, gestionar fortalezas/debilidades, cargar transcripciones autorizadas, consultar asistente IA no vinculante, agendar entrevistas y responder consultas. |
| **Jefatura de Área** | Portal de Empleados (`/jefatura`) | Publicar y administrar ofertas de su área, consultar Dashboard de Gestión, crear solicitudes de informe, revisar tablero Kanban (solo lectura) y revisar dictámenes. |

---

## 2. Acceso a la Plataforma y Recorrido Guiado

### 2.1 Pantalla de Inicio
Al ingresar a la URL de la aplicación (`http://localhost:5173` en entorno local), verá dos tarjetas principales:
- **Portal de Postulantes**: dirigido a candidatos externos que desean revisar vacantes y postular.
- **Portal de Empleados AquaChile**: acceso exclusivo para personal con correo corporativo `@aquachile.cl` (Analistas, Evaluadores y Jefaturas).

### 2.2 Inicio de Sesión de Empleados
1. Seleccione **Portal de Empleados AquaChile**.
2. Ingrese su correo corporativo (`@aquachile.cl`) y contraseña, o utilice el acceso rápido de demostración académica (o simulación de **Microsoft Entra ID** cuando esté habilitada en entorno de prueba).
3. El sistema redirigirá automáticamente a la pantalla correspondiente a su rol (`/analista`, `/evaluador` o `/jefatura`).

### 2.3 Tutorial Guiado Interactivo
Al ingresar por primera vez a cualquiera de los roles internos (Analista, Evaluador o Jefatura), se despliega automáticamente el **Tutorial Guiado** con un recorrido paso a paso adaptado a las funciones del cargo.
- Puede avanzar con **Siguiente**, retroceder con **Anterior** o cerrar con **Omitir / Finalizar**.
- En cualquier momento puede reabrirlo presionando el botón **Tutorial** ubicado en la barra superior derecha.

---

## 3. Guía del Postulante

### 3.1 Postular sin crear cuenta (Postulación Pública Directa)
1. Ingrese al **Portal de Postulantes**.
2. Explore las vacantes activas utilizando los filtros por texto, planta o área/familia de cargo.
3. Presione **Postular** en la oferta de su interés y complete el **Formulario de Postulación**:
   - **RUT** (validado automáticamente con algoritmo chileno Módulo 11).
   - **Nombre y Apellido**, **Dirección**, **E-mail**, **Comuna**, **Cargo** y **Fecha de nacimiento**.
   - **Adjuntar CV**: exclusivamente en formato **PDF** (`.pdf`) con tamaño máximo de **10 MB**.
4. Presione **Enviar postulación**. El sistema creará una carpeta documental privada única para su postulación y enviará un correo de confirmación con el folio asignado.

### 3.2 Crear cuenta de Postulante y postular en 1 clic
1. Desde el portal de acceso de postulantes, seleccione la pestaña **Crear Usuario Postulante**.
2. Complete RUT, nombres, apellidos, correo, contraseña (mínimo 6 caracteres) y marque la casilla obligatoria de **Autorización de Tratamiento de Datos Personales y CV**.
3. Al ingresar, acceda a **Editar perfil** para completar dirección, comuna, fecha de nacimiento, CV principal en PDF y documentos complementarios (licencias, certificados o exámenes, todos en PDF máx. 10 MB).
4. Con el perfil completo, podrá postular a cualquier oferta abierta en **un solo clic** desde la pestaña **Ofertas Laborales**. El sistema evita postulaciones duplicadas a la misma vacante.

### 3.3 Seguimiento en "Mis Postulaciones"
En la pestaña **Mis Postulaciones**:
- Visualice el estado de cada proceso (`En Revisión`, `En Entrevista`, `Aceptado`, `No seleccionado`).
- Consulte el calendario mensual con sus entrevistas citadas, haciendo clic en cada fecha para ver planta, horario, evaluador asignado, enlace a **Google Meet** (si es online) y botón para añadir el evento a **Google Calendar**.

---

## 4. Guía del Analista de Reclutamiento

El Analista opera sobre cinco pestañas principales:

1. **Dashboard Operativo**:
   - Indicadores en tiempo real (Total de candidatos, Pendientes, En proceso, Finalizados).
   - Listado completo de candidatos con filtros por estado, planta y búsqueda por nombre/RUT/cargo.
   - Acciones directas: **Ver Detalle** (abre la ficha integral del candidato) y **Editar** (permite actualizar RUT, contacto, comuna, antecedentes y nombre de CV).
2. **Tablero Kanban**:
   - Organiza las solicitudes en tres columnas operativas: **Pendiente → En proceso → Finalizada**.
   - Permite filtrar por planta o texto y mover tarjetas entre estados mediante los controles de transición.
3. **Lista de Candidatos / Postulantes por Puesto**:
   - Filtra postulantes inscritos por cada oferta laboral publicada, con acceso directo a la visualización segura del CV y a la ficha de detalle.
4. **Calendario y Citaciones**:
   - Calendario mensual interactivo con entrevistas agendadas y fechas operativas (cierres de local, mantenciones, sanitizaciones, feriados).
   - Botón **Conectar Google Calendar (OAuth)** para vincular una cuenta real de Google Calendar/Meet.
   - Botón **Citar / Reagendar Cita**: permite seleccionar tipo de citación (*Entrevista física*, *Entrevista online*, *Escuela de buceo*, *Firma de papeles*, *Entrega de papeles*), correo del postulante, fecha/hora, evaluador responsable, enlace Google Meet y observaciones. Al confirmar, se notifica al postulante por correo y se sincroniza el evento.
   - Botón **Registrar Fecha Operativa / Feriado**: permite marcar bloqueos operativos visibles para todo el equipo.
5. **Informes de Candidatos**:
   - Muestra las solicitudes de información enviadas por Jefatura donde el Analista figura como destinatario, permitiendo responder preguntas puntuales dentro del hilo de comunicación.

---

## 5. Guía del Profesional Evaluador

Además de las vistas de **Dashboard Operativo**, **Tablero Kanban**, **Lista de Candidatos**, **Calendario y Citaciones** e **Informes de Candidatos**, el Evaluador tiene control exclusivo sobre la **Evaluación Psicolaboral** dentro de la Ficha de Detalle:

### 5.1 Ficha Psicolaboral Unificada
Al presionar **Detalle** sobre un candidato o informe, se despliegan las siguientes pestañas:
- **Resumen / Datos del Postulante**: antecedentes personales, cargo, planta, descarga segura del CV PDF y documentos complementarios.
- **Evaluación Psicolaboral**:
  - Selección de **Fecha de Evaluación** y **Dictamen Oficial** (*Recomendado*, *Recomendado con observaciones*, *No recomendado*, *Sin observaciones*).
  - **Fortalezas y Debilidades**: selector interactivo con banco de etiquetas psicolaborales sugeridas y creación rápida de nuevas etiquetas (pulsando `Enter` o `+ Añadir`).
  - **Conclusiones técnicas**: campo de síntesis profesional.
  - Al presionar **Guardar Evaluación / Cerrar Informe**, el dictamen queda registrado, el estado pasa a **En proceso** y se registra un evento en la trazabilidad.
- **Consultas de Jefatura**: permite leer las preguntas emitidas por el Jefe de Área y registrar respuestas formales identificadas con autor, rol y marca temporal.
- **Trazabilidad**: línea de tiempo cronológica e inmutable con cada cambio de estado, citación, pregunta, respuesta y dictamen.
- **Carpeta Privada & Transcripción Autorizada**:
  - Muestra la carpeta documental aislada de la postulación y los archivos resguardados.
  - Permite guardar y descargar la **transcripción de entrevista** únicamente cuando se marca la casilla obligatoria de **Consentimiento expreso del postulante para transcripción**.
- **Asistente IA (Apoyo No Vinculante)**:
  - Genera un resumen estructurado, competencias detectadas, brechas y preguntas sugeridas para la entrevista a partir del perfil laboral (excluyendo estrictamente información médica o sensible).
  - Incluye un recuadro visible de **transparencia** indicando el motor utilizado (*Gemini* o *Heurística local*) y recordando que **la decisión psicolaboral final recae siempre en el profesional humano**.

---

## 6. Guía de la Jefatura de Área

La Jefatura accede únicamente a los puestos, postulantes e informes pertenecientes a su **área asignada** (segregación por `area_id`, por ejemplo *Sistemas y TI* o *Mantenimiento Industrial*):

1. **Dashboard Operativo y Dashboard de Gestión**:
   - Indicadores de su área, distribución gráfica por estado y planta, **carga de trabajo por evaluador** y panel de **alertas de casos atrasados** (solicitudes o informes con fecha límite vencida o pendientes por más de 5 días).
   - Registro auditable de notificaciones de correo enviadas por el sistema.
2. **Tablero Kanban (Solo Lectura)**:
   - Permite monitorear el avance de candidatos del área entre **Pendiente**, **En proceso** y **Finalizada** sin alterar el flujo operativo propio de Reclutamiento/Evaluación.
3. **Ofertas de Trabajo**:
   - **Crear Puesto**: define título, planta, modalidad, vacantes, descripción, funciones, requisitos, beneficios, remuneración, fecha de cierre y etiquetas de competencias. El área se asigna automáticamente a la jefatura conectada.
   - **Editar / Pausar / Cerrar / Eliminar**: cada edición conserva historial transparente de modificaciones visible en la oferta.
   - **Banco de Etiquetas**: permite consultar y crear nuevas etiquetas reutilizables para vacantes.
4. **Informes de Candidatos**:
   - **+ Solicitar Informe / Formular Preguntas**: permite elegir un candidato de su área, definir nivel de urgencia (*Baja*, *Media*, *Alta*, *Urgente*), fecha límite referencial, destinatarios (*Evaluador* y/o *Analista*) y una o más preguntas específicas.
   - Permite agregar preguntas adicionales en informes abiertos, revisar las respuestas recibidas y cerrar o reabrir el requerimiento en cualquier momento.
5. **Calendario y Citaciones**:
   - Permite visualizar y coordinar entrevistas de los postulantes de su área.

---

## 7. Preguntas Frecuentes y Resolución de Problemas

| Situación | Causa habitual y solución |
|---|---|
| *El sistema rechaza mi RUT al postular o registrarme.* | El dígito verificador no coincide con el algoritmo Módulo 11. Verifique el número y la letra `K` si corresponde. |
| *No puedo subir mi CV o certificado.* | Solo se admiten archivos **PDF** (`.pdf`) con tamaño máximo de **10 MB**. Convierta el documento a PDF y verifique su peso. |
| *Como postulante autenticado, al presionar Postular me envía a "Editar Perfil".* | Falta al menos uno de los datos obligatorios (dirección, comuna, fecha de nacimiento o CV PDF). Complételos, guarde el perfil y vuelva a presionar Postular. |
| *El enlace de Google Meet o el correo indican "Modo Simulación".* | El entorno se está ejecutando sin credenciales activas de Google OAuth o Resend en `backend/.env`. El flujo opera normalmente con trazabilidad en base de datos y se conecta en vivo al configurar las variables. |
| *Como Jefatura no veo vacantes de otras áreas.* | Comportamiento esperado por diseño de seguridad: cada jefatura tiene acceso segregado exclusivamente a su área corporativa (`area_id`). |
