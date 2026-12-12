# Registro de Cambios EFT - Aqua-Contratos

Documento de seguimiento tecnico con los cambios aplicados y las tareas pendientes frente a la pauta de Evaluacion Final Transversal (DSY1104 - AquaChile 2026).

---

## Estado General de Requerimientos EFT (Pendiente / Completado)

### Bloque 1: Seguridad, JWT, Privacidad, Dominio @aquachile.cl y Microsoft Entra ID (EFT-E05)
- Endurecimiento de middleware JWT y validacion de secretos en tiempo de ejecucion (`backend/src/middlewares/authMiddleware.js`) - (completado)
- Proteccion con `verificarToken` y `verificarRol` en rutas de candidatos, CVs, documentos, postulaciones, solicitudes, dashboard, etiquetas y calendar - (completado)
- Control de propiedad para evitar acceso cruzado entre postulantes y bloqueo de edicion de campos de evaluacion por parte de candidatos - (completado)
- Validacion de dominio corporativo `@aquachile.cl` en inicio de sesion de empleados (`backend/src/controllers/authController.js`, `PortalLoginEmpleado.jsx`) - (completado)
- Simulacion funcional de acceso corporativo Microsoft Entra ID (`GET /api/auth/entra-id/estado`, `POST /api/auth/entra-id/login` y boton SSO en frontend) - (completado)
- Descarga y apertura autenticada de CVs y documentos PDF mediante `fetch` con cabecera `Authorization: Bearer` (`api.js`, `ModalDetallePsicolaboral.jsx`, `visorCv.js`) - (completado)

### Bloque 2: Portal Publico sin Login, Ofertas Completas y Carpeta Privada por Postulacion (EFT-E06 / EFT-E07)
- Acceso publico al catalogo de ofertas laborales y postulacion sin exigir inicio de sesion (`CandidatoPage.jsx`, `FormularioPostulacion.jsx`) - (completado)
- Campos completos en ofertas laborales: `modalidad`, `fechaPublicacion`, `fechaCierre`, `funciones`, `beneficios`, `remuneracion` y `motivoCierre` (`models.js`, `db.js`, `seedData.js`, `ModalCrearPuesto.jsx`, `tarjetaOferta.jsx`, `GestionPuestosView.jsx`) - (completado)
- Estados de ofertas `Borrador`, `Abierto`, `Pausado` y `Cerrado` con acciones de Publicar, Despublicar, Pausar y Cerrar y filtro de visibilidad publica solo para ofertas en estado `Abierto` (`puestosController.js`, `GestionPuestosView.jsx`) - (completado)
- Creacion automatica de carpeta privada unica por cada postulacion (`postulacion_AQUA-P<id>-O<oferta>-<hex>_<nombre>`) asociada a oferta y postulacion, con registro de `metadata.json` (`cvStorageService.js`, `postulacionesController.js`) - (completado)
- Validacion de formato PDF (`%PDF-`, extension `.pdf`, MIME) y tamano maximo (10 MB) + prevencion de path traversal en archivos (`cvStorageService.js`, `FormularioPostulacion.jsx`) - (completado)
- Almacenamiento persistente del informe psicolaboral y archivo de anotaciones/transcripcion en tiempo real con autorizacion explicita dentro de la carpeta de la postulacion (`informesController.js`, `postulacionesRoutes.js`) - (completado)
- Interfaz de gestion de transcripcion/anotaciones en tiempo real dentro de la ficha del evaluador en frontend (`ModalDetallePsicolaboral.jsx`) - (pendiente)

### Bloque 3: Integraciones Externas Reales - Resend y Google Calendar/Meet (EFT-E08 / EFT-E09)
- Conectar `enviarCorreosPostulacion` de Resend en el flujo real de `POST /api/postulaciones` (confirmacion al postulante y aviso al analista) - (pendiente)
- Enviar correos automaticos con Resend al asignar evaluador, cambiar estado y registrar decision final o cierre - (pendiente)
- Registrar resultados y errores de envios Resend con trazabilidad en base de datos y feedback en interfaz - (pendiente)
- Configurar `RESEND_API_KEY` en `backend/.env` de demostracion autorizado (sin exponer claves en el repositorio) - (pendiente)
- Conectar `ModalAgendarEntrevista.jsx` con los endpoints reales de `api.js` (`POST /api/calendar/citacion` / `PATCH /api/postulaciones/:id/agendar`) reemplazando URLs simuladas locales - (pendiente)
- Persistir `eventoId` de Google Calendar en `Postulacion` y habilitar reprogramacion real (`PATCH` sobre el evento existente sin duplicarlo) - (pendiente)
- Incluir correo del evaluador como invitado (`attendees`) en eventos de Google Calendar - (pendiente)

### Bloque 4: Backend, Reglas de Negocio y Swagger/OpenAPI (EFT-E04)
- Completar documentacion Swagger/OpenAPI en `backend/src/docs/swaggerSpec.js` para todos los endpoints reales (puestos, postulaciones, carpetas, informes, areas, etiquetas, dashboard, calendar, ia) - (pendiente)
- Corregir contrato Swagger en `POST /api/puestos` y sincronizar `PATCH /api/postulaciones/:id/evaluacion` con `SolicitudInforme` y `Candidato` - (pendiente)
- Validar existencia de `preguntaId` en `informesController.agregarRespuesta` (retornar 404 si no existe) - (pendiente)

### Bloque 5: Flujo Interno, Tablero Kanban, Panel de Jefatura y Bugs de UI (EFT-E10)
- Implementar tablero Kanban (`Pendiente -> En proceso -> Finalizada`) con persistencia y trazabilidad de fechas y responsables - (pendiente)
- Incorporar graficos, filtros por evaluador/responsable, carga de trabajo, plazos y casos atrasados en `JefaturaPage.jsx` (manteniendo acceso de solo consulta) - (pendiente)
- Corregir props incompatibles de `SelectorTagsPsicolaborales` en `ModalDetallePsicolaboral.jsx` - (pendiente)
- Corregir prop `onCambiarEstado` en `ModalDetalleInforme` dentro de `JefaturaPage.jsx` - (pendiente)
- Revisar datos iniciales y vista de pestana "Informes de Candidatos" para Jefatura de Mantenimiento Industrial segun observacion de `Feedback/` - (pendiente)

### Bloque 6: Validaciones de Formularios e IA Responsable (EFT-E02 / EFT-E11)
- Validar RUT (Modulo 11), email y estados/dictamenes permitidos en todos los controladores de backend - (pendiente)
- Eliminar prellenado `"Sin observaciones"` en `ModalDetallePsicolaboral.jsx` y corregir `noValidate` / validaciones pendientes en `EditarPerfilPostulanteView.jsx` y `ModalAgendarEntrevista.jsx` - (pendiente)
- Excluir `infoMedica` del prompt de Gemini en `iaService.js` y documentar en UI modelo, criterios, sesgos y limitaciones junto a la revision humana obligatoria - (pendiente)

### Bloque 7: Pruebas Automatizadas y Cobertura Minima 85% por Capa (EFT-E12)
- Instalar/configurar `@vitest/coverage-v8` en frontend y script reproducible de cobertura en backend - (pendiente)
- Alcanzar cobertura de lineas >= 85% en backend (actualmente 63.38% en archivos cargados; faltan controladores y rutas) - (pendiente)
- Alcanzar cobertura de lineas >= 85% en frontend (paginas, servicios y modales) - (pendiente)

### Bloque 8: UX Responsive, Tutorial Guiado y Ajustes Esteticos Menores (EFT-E01 / Req. 15)
- Incorporar tutorial guiado para nuevos usuarios de perfiles internos - (pendiente)
- Adaptar a pantallas moviles los `gridTemplateColumns` fijos en tablas y modales (`BandejaInformesView.jsx`, `ModalDetallePsicolaboral.jsx`, `ModalSolicitarInforme.jsx`, `EditarPerfilPostulanteView.jsx`) - (pendiente)
- Homologar estilo de selectores (`form-select` / `paddingRight`) en `BandejaInformesView.jsx` y `GestionPuestosView.jsx` - (pendiente)

### Bloque 9: Documentacion Final EFT y Limpieza del Repositorio (EFT-E03)
- Eliminar del repositorio carpetas de prueba con nombres genericos (`candidato_999_esteban_dido`, `candidato_11_test_user`) y archivo huerfano `aqua_contratos.db` - (pendiente)
- Actualizar `README.md` y generar en `evidencias/` el Manual de Usuario EFT, Informe Tecnico EFT, Informe de Pruebas (>= 85%) y Registro de Correcciones (EA2, EA3 y AquaChile) - (pendiente)

---

## Detalle Tecnico de Cambios Implementados

### Bloque 1: Seguridad, JWT, Dominio @aquachile.cl y Microsoft Entra ID
- **Backend:**
  - `backend/src/middlewares/authMiddleware.js`: agregado `obtenerJwtSecret()`, `esCorreoCorporativo()`, `esEmpleadoAutorizado()` y `puedeAccederCandidato()`.
  - `backend/src/routes/`: protegidas rutas en `authRoutes.js`, `candidatosRoutes.js`, `postulacionesRoutes.js`, `solicitudesRoutes.js`, `dashboardRoutes.js`, `etiquetasRoutes.js` y `calendarRoutes.js`.
  - `backend/src/controllers/authController.js`: validacion de `@aquachile.cl` en login interno, `estadoEntraId` y `loginEntraId`.
  - `backend/src/controllers/candidatosController.js` y `postulacionesController.js`: control de propiedad por `candidatoId`, segregacion por area y proteccion de campos de evaluacion.
- **Frontend:**
  - `vcm-psicolaboral/src/services/api.js`, `ModalDetallePsicolaboral.jsx`, `visorCv.js`: descarga y apertura autenticada de CVs y documentos PDF con token JWT via `Blob`.
  - `vcm-psicolaboral/src/services/empleadosStorage.js`, `PortalLoginEmpleado.jsx`: validacion `@aquachile.cl` y flujo simulado de Microsoft Entra ID.
- **Pruebas:**
  - `backend/src/test/auth.test.js` (5 pruebas nuevas) y `vcm-psicolaboral/src/test/components.test.jsx` (2 pruebas nuevas).

### Bloque 2: Portal Publico sin Login, Ofertas Completas y Carpeta Privada por Postulacion
- **Backend:**
  - `backend/src/data/models.js`, `db.js`, `seedData.js`, `dataStore.js`: agregados campos de ofertas (`modalidad`, `funciones`, `beneficios`, `remuneracion`, `fechaPublicacion`, `fechaCierre`, `motivoCierre`) y campos de carpeta privada en `Postulacion` (`codigoCarpeta`, `rutaCarpetaPrivada`, `rutaCvPrivado`, `archivoInforme`, `transcripcionAutorizada`, `archivoTranscripcion`).
  - `backend/src/controllers/puestosController.js`: validacion de estados `Borrador`, `Abierto`, `Pausado`, `Cerrado` y restriccion del portal publico para mostrar solo ofertas `Abierto`.
  - `backend/src/services/cvStorageService.js`: validacion estricta de PDF (`%PDF-`, extension, MIME y limite 10 MB), proteccion contra path traversal, creacion de carpeta unica por postulacion (`crearCarpetaPostulacion`), guardado de informe psicolaboral (`guardarInformeEnCarpetaPostulacion`) y transcripcion con autorizacion explicita (`guardarTranscripcionEnCarpetaPostulacion`).
  - `backend/src/controllers/postulacionesController.js`, `postulacionesRoutes.js` e `informesController.js`: creacion de carpeta unica al postular, respaldo automatico del informe en la carpeta, y endpoints protegidos `GET /:id/carpeta`, `GET /:id/carpeta/cv`, `POST /:id/carpeta/transcripcion` y `GET /:id/carpeta/transcripcion`.
- **Frontend:**
  - `vcm-psicolaboral/src/pages/CandidatoPage.jsx` y `FormularioPostulacion.jsx`: acceso publico inmediato a ofertas laborales sin login, validacion completa del formulario de postulacion y envio de postulaciones con codigo unico de carpeta privada.
  - `vcm-psicolaboral/src/services/puestosStorage.js`, `ModalCrearPuesto.jsx`, `GestionPuestosView.jsx`, `tarjetaOferta.jsx` y `ComprobantePostulacion.jsx`: soporte visual completo para `modalidad`, `remuneracion`, `fechas`, `funciones`, `beneficios`, estado `Borrador`/Publicar/Despublicar y visualizacion del codigo de carpeta privada.
  - `vcm-psicolaboral/src/services/api.js`: agregados `getCarpetaPostulacion()` y `guardarTranscripcionPostulacion()`.
- **Pruebas:**
  - `backend/src/test/serviciosAdicionales.test.js` (2 pruebas nuevas sobre validacion PDF, carpeta unica por postulacion, informe y transcripcion con autorizacion).
  - `vcm-psicolaboral/src/test/components.test.jsx` (1 prueba nueva verificando portal publico accesible y apertura de formulario de postulacion sin login).
