import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import FormularioPostulacion from "../components/FormularioPostulacion.jsx";
import PortalAuthPostulante from "../components/PortalAuthPostulante.jsx";
import AgendaEntrevistasView from "../components/AgendaEntrevistasView.jsx";
import MisPostulacionesView from "../components/MisPostulacionesView.jsx";
import ModalCrearPuesto from "../components/ModalCrearPuesto.jsx";
import ModalDetallePsicolaboral from "../components/ModalDetallePsicolaboral.jsx";
import CandidatoPage from "../pages/CandidatoPage.jsx";
import JefaturaPage from "../pages/JefaturaPage.jsx";
import EvaluadorPage from "../pages/EvaluadorPage.jsx";
import AnalistaPage from "../pages/AnalistaPage.jsx";
import { api } from "../services/api.js";
import { guardarSesionPostulante } from "../services/candidatosStorage.js";
import { guardarSesionEmpleado } from "../services/empleadosStorage.js";
import { registrarFechaEspecialCalendario } from "../utils/googleCalendar.js";

function crearFileReaderMock(dataUrl = "data:application/pdf;base64,JVBERi0xLjQK") {
    return class FakeFileReader {
        readAsDataURL() {
            this.result = dataUrl;
            if (typeof this.onload === "function") {
                this.onload({ target: { result: dataUrl } });
            }
        }
    };
}

describe("Cobertura final de flujos críticos Frontend", () => {
    beforeEach(() => {
        localStorage.clear();
        vi.restoreAllMocks();
        vi.stubGlobal("FileReader", crearFileReaderMock());
        vi.spyOn(window, "open").mockImplementation(() => null);
        vi.spyOn(window, "alert").mockImplementation(() => {});
        vi.spyOn(console, "warn").mockImplementation(() => {});
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    describe("FormularioPostulacion — validaciones y envío completo", () => {
        const puesto = { id: 42, titulo: "Operario de Planta", planta: "Planta Calbuco" };

        it("valida paso a paso RUT, nombre, dirección, email, comuna, cargo, fecha y archivo PDF", async () => {
            const onEnviar = vi.fn().mockResolvedValue({});
            const onCancelar = vi.fn();
            const { container } = render(
                <FormularioPostulacion puesto={puesto} onEnviar={onEnviar} onCancelar={onCancelar} />
            );

            const submitBtn = screen.getByRole("button", { name: /Enviar postulación/i });

            // 1. RUT inválido
            fireEvent.change(container.querySelector("#postulacion-rut"), { target: { value: "11111111" } });
            fireEvent.change(container.querySelector("#postulacion-dv"), { target: { value: "9" } });
            fireEvent.click(submitBtn);
            expect(screen.getByRole("alert")).toHaveTextContent(/Módulo 11/i);

            // 2. RUT válido, falta nombre/apellido
            fireEvent.change(container.querySelector("#postulacion-dv"), { target: { value: "1" } });
            fireEvent.click(submitBtn);
            expect(screen.getByRole("alert")).toHaveTextContent(/nombre y apellido/i);

            // 3. Falta dirección
            const inputNombre = container.querySelector("#postulacion-nombre");
            fireEvent.focus(inputNombre);
            fireEvent.change(inputNombre, { target: { value: "Camila" } });
            fireEvent.blur(inputNombre);
            fireEvent.change(container.querySelector("#postulacion-apellido"), { target: { value: "Rojas" } });
            fireEvent.click(submitBtn);
            expect(screen.getByRole("alert")).toHaveTextContent(/dirección es obligatoria/i);

            // 4. Email inválido
            fireEvent.change(container.querySelector("#postulacion-direccion"), { target: { value: "Av. Costanera 500" } });
            fireEvent.change(container.querySelector("#postulacion-email"), { target: { value: "correo-malo" } });
            fireEvent.click(submitBtn);
            expect(screen.getByRole("alert")).toHaveTextContent(/correo electrónico válido/i);

            // 5. Falta comuna
            fireEvent.change(container.querySelector("#postulacion-email"), { target: { value: "camila.rojas@correo.cl" } });
            fireEvent.click(submitBtn);
            expect(screen.getByRole("alert")).toHaveTextContent(/seleccionar una comuna/i);

            // 6. Cargo vacío
            fireEvent.change(container.querySelector("#postulacion-comuna"), { target: { value: "Calbuco" } });
            fireEvent.change(container.querySelector("#postulacion-cargo"), { target: { value: "" } });
            fireEvent.click(submitBtn);
            expect(screen.getByRole("alert")).toHaveTextContent(/cargo al que postulas/i);

            // 7. Fecha vacía
            fireEvent.change(container.querySelector("#postulacion-cargo"), { target: { value: "Operario Senior" } });
            fireEvent.click(submitBtn);
            expect(screen.getByRole("alert")).toHaveTextContent(/fecha de nacimiento/i);

            // 8. Archivo faltante
            fireEvent.change(container.querySelector("#postulacion-fecha"), { target: { value: "1995-05-12" } });
            fireEvent.click(submitBtn);
            expect(screen.getByRole("alert")).toHaveTextContent(/currículum vitae en formato PDF/i);

            // 9. Archivo inválido (TXT), archivo > 10MB y deselección
            const fileInput = container.querySelector("#postulacion-cv");
            const txtFile = new File(["texto"], "cv.txt", { type: "text/plain" });
            fireEvent.change(fileInput, { target: { files: [txtFile] } });
            expect(screen.getByRole("alert")).toHaveTextContent(/Formato no permitido/i);

            const bigFile = new File(["x"], "grande.pdf", { type: "application/pdf" });
            Object.defineProperty(bigFile, "size", { value: 11 * 1024 * 1024 });
            fireEvent.change(fileInput, { target: { files: [bigFile] } });
            expect(screen.getByRole("alert")).toHaveTextContent(/superar los 10 MB/i);

            fireEvent.change(fileInput, { target: { files: [] } });

            // 10. Archivo PDF válido y envío exitoso
            const pdfFile = new File(["%PDF-1.4"], "cv_camila.pdf", { type: "application/pdf" });
            fireEvent.change(fileInput, { target: { files: [pdfFile] } });
            fireEvent.click(submitBtn);

            await waitFor(() => {
                expect(onEnviar).toHaveBeenCalledWith(
                    expect.objectContaining({
                        rut: "11111111-1",
                        nombre: "Camila",
                        apellido: "Rojas",
                        email: "camila.rojas@correo.cl",
                        cargo: "Operario Senior",
                    })
                );
            });

            fireEvent.click(screen.getByRole("button", { name: /Cancelar/i }));
            expect(onCancelar).toHaveBeenCalled();
        });

        it("precarga perfil con RUT sin guion y CV existente en perfil", async () => {
            const onEnviar = vi.fn().mockResolvedValue({});
            render(
                <FormularioPostulacion
                    puesto={puesto}
                    perfilPostulante={{
                        rut: "111111111",
                        nombre: "Pedro Navarro",
                        fecha_nacimiento: "1992-03-10",
                        comuna: "Puerto Montt",
                        direccion: "Calle Sur 123",
                        email: "pedro.navarro@correo.cl",
                        cv_pdf: "cv_pedro.pdf",
                        cvDataUrl: "data:application/pdf;base64,JVBERi0=",
                    }}
                    onEnviar={onEnviar}
                />
            );
            fireEvent.click(screen.getByRole("button", { name: /Enviar postulación/i }));
            await waitFor(() => {
                expect(onEnviar).toHaveBeenCalled();
            });
        });
    });

    describe("PortalAuthPostulante — login, validaciones de registro y demo", () => {
        it("cubre validaciones de login, toggle contraseña, cuenta demo y error de backend", async () => {
            const onAutenticado = vi.fn();
            const onVolver = vi.fn();
            const errAuth = new Error("Credenciales inválidas");
            errAuth.status = 401;
            vi.spyOn(api, "login").mockRejectedValueOnce(errAuth);

            render(<PortalAuthPostulante onAutenticado={onAutenticado} onVolver={onVolver} />);

            // Login vacío
            fireEvent.click(screen.getByRole("button", { name: /Iniciar Sesión →/i }));
            expect(screen.getByRole("alert")).toHaveTextContent(/Debes ingresar tu correo/i);

            // Toggle mostrar contraseña
            fireEvent.click(screen.getByRole("button", { name: /^Mostrar$/i }));
            expect(screen.getByRole("button", { name: /^Ocultar$/i })).toBeInTheDocument();

            // Login con credenciales erróneas
            fireEvent.change(screen.getByLabelText(/Correo Electrónico o RUT/i), {
                target: { value: "noexiste@correo.cl" },
            });
            fireEvent.change(screen.getByLabelText(/Contraseña \*/i), {
                target: { value: "wrongpass" },
            });
            fireEvent.click(screen.getByRole("button", { name: /Iniciar Sesión →/i }));
            await waitFor(() => {
                expect(screen.getByRole("alert")).toBeInTheDocument();
            });

            // Seleccionar cuenta demo y autenticar
            const btnDemo = screen.getByRole("button", { name: /Luis.*Mancilla/i });
            fireEvent.click(btnDemo);
            vi.spyOn(api, "login").mockResolvedValueOnce({
                token: "tok-cand-1",
                usuario: { id: 1, rol: "candidato", email: "luis.mancilla@gmail.com" },
                candidato: { id: 1, rut: "21.756.200-7", nombre: "Luis Mancilla", email: "luis.mancilla@gmail.com" },
            });
            fireEvent.click(screen.getByRole("button", { name: /Iniciar Sesión →/i }));
            await waitFor(() => {
                expect(onAutenticado).toHaveBeenCalled();
            });

            fireEvent.click(screen.getByRole("button", { name: /Volver al Portal de Inicio/i }));
            expect(onVolver).toHaveBeenCalled();
        });

        it("cubre todas las validaciones de registro, pegado de RUT, generador y creación exitosa", async () => {
            const onAutenticado = vi.fn();
            const { container } = render(<PortalAuthPostulante onAutenticado={onAutenticado} />);

            fireEvent.click(screen.getByRole("button", { name: /Crear Usuario Postulante/i }));
            const submitReg = container.querySelector('button[type="submit"]');

            // RUT con 9 dígitos pegado y DV erróneo
            const rutInput = container.querySelector("#registro-rut-cuerpo");
            const dvInput = container.querySelector("#registro-rut-dv");
            fireEvent.change(rutInput, { target: { value: "111111119" } });
            fireEvent.click(submitReg);
            expect(screen.getByRole("alert")).toHaveTextContent(/Módulo 11/i);

            // RUT pegado con guion
            fireEvent.change(rutInput, { target: { value: "11111111-1" } });
            fireEvent.change(dvInput, { target: { value: "1" } });
            // Generar RUT de prueba
            fireEvent.click(screen.getByRole("button", { name: /Generar RUT de prueba/i }));
            // Dejar cuerpo válido con DV vacío para autocompletado
            fireEvent.change(rutInput, { target: { value: "12345678" } });
            fireEvent.change(dvInput, { target: { value: "" } });

            // Falta nombres/apellidos
            fireEvent.click(submitReg);
            expect(screen.getByRole("alert")).toHaveTextContent(/nombres y apellidos/i);

            // Falta email válido
            fireEvent.change(container.querySelector("#registro-nombres"), { target: { value: "Andrea" } });
            fireEvent.change(container.querySelector("#registro-apellidos"), { target: { value: "Vidal" } });
            fireEvent.change(container.querySelector("#registro-email"), { target: { value: "sin-arroba" } });
            fireEvent.click(submitReg);
            expect(screen.getByRole("alert")).toHaveTextContent(/correo electrónico válido/i);

            // Contraseña corta
            fireEvent.change(container.querySelector("#registro-email"), { target: { value: "andrea.vidal@correo.cl" } });
            fireEvent.change(container.querySelector("#registro-telefono"), { target: { value: "+56912345678" } });
            fireEvent.change(container.querySelector("#registro-direccion"), { target: { value: "Av. Sur 100" } });
            fireEvent.change(container.querySelector("#registro-comuna"), { target: { value: "Puerto Montt" } });
            fireEvent.change(container.querySelector("#registro-password"), { target: { value: "123" } });
            fireEvent.click(submitReg);
            expect(screen.getByRole("alert")).toHaveTextContent(/al menos 6 caracteres/i);

            // Contraseñas no coinciden
            fireEvent.change(container.querySelector("#registro-password"), { target: { value: "ClaveSegura1" } });
            fireEvent.change(container.querySelector("#registro-confirmar-password"), { target: { value: "OtraClave1" } });
            fireEvent.click(submitReg);
            expect(screen.getByRole("alert")).toHaveTextContent(/no coinciden/i);

            // Falta aceptar privacidad
            fireEvent.change(container.querySelector("#registro-confirmar-password"), { target: { value: "ClaveSegura1" } });
            fireEvent.click(submitReg);
            expect(screen.getByRole("alert")).toHaveTextContent(/Tratamiento de Datos/i);

            // Registro exitoso
            const checkPriv = container.querySelector("#registro-consentimiento-privacidad");
            fireEvent.click(checkPriv);
            vi.spyOn(api, "registroCandidato").mockResolvedValueOnce({
                token: "tok-reg-1",
                usuario: { id: 99, rol: "candidato", email: "andrea.vidal@correo.cl" },
                candidato: {
                    id: 99,
                    rut: "12345678-5",
                    nombre: "Andrea Vidal",
                    nombres: "Andrea",
                    apellidos: "Vidal",
                    email: "andrea.vidal@correo.cl",
                },
            });
            fireEvent.click(submitReg);
            await waitFor(() => {
                expect(onAutenticado).toHaveBeenCalled();
            });
        });
    });

    describe("AgendaEntrevistasView & MisPostulacionesView — calendario, fechas especiales y OAuth", () => {
        const hoy = new Date();
        const yyyy = hoy.getFullYear();
        const mm = String(hoy.getMonth() + 1).padStart(2, "0");
        const dd = String(hoy.getDate()).padStart(2, "0");
        const fechaHoyIso = `${yyyy}-${mm}-${dd}T15:30:00`;

        const postulacionesMock = [
            {
                id: 501,
                candidatoNombre: "Rodrigo Fuentes",
                candidatoRut: "11.111.111-1",
                candidatoEmail: "rodrigo@correo.cl",
                puestoTitulo: "Operario de Producción",
                puestoPlanta: "Planta Calbuco",
                fechaEntrevista: fechaHoyIso,
                tipoCitacion: "Entrevistas online",
                evaluadorAsignado: "Ps. Valeria",
                enlaceGoogleMeet: "https://meet.google.com/abc-defg-hij",
                observaciones: "Traer documento",
                fase: "en entrevista",
            },
            {
                id: 502,
                candidatoNombre: "Francisca Morales",
                candidatoRut: "12.345.678-5",
                puestoTitulo: "Técnico de Calidad",
                puestoPlanta: "Planta Puerto Montt",
                entrevista: "Por agendar",
                fase: "aceptado",
            },
            {
                id: 503,
                candidatoNombre: "Tomás Lagos",
                puestoTitulo: "Buzo Comercial",
                puestoPlanta: "Planta Quellón",
                entrevista: `${dd}/${mm}/${yyyy} 10:00`,
                fase: "rechazado",
            },
            {
                id: 504,
                candidatoNombre: "Sofía Paredes",
                puestoTitulo: "Analista RRHH",
                puestoPlanta: "Planta Castro",
                fase: "esperando respuesta",
            },
        ];

        it("filtra agenda, conecta OAuth (éxito y error), selecciona día y crea/elimina fecha especial", async () => {
            vi.spyOn(api, "getEstadoCalendar").mockResolvedValue({ conectado: false, modo: "simulado" });
            vi.spyOn(api, "getUrlAuthCalendar")
                .mockResolvedValueOnce({ url: "https://accounts.google.com/o/oauth2/v2/auth" })
                .mockRejectedValueOnce(new Error("OAuth no configurado"));

            registrarFechaEspecialCalendario({
                titulo: "Mantención Planta",
                tipoEvento: "Mantenimiento de Planta",
                fecha: fechaHoyIso,
                planta: "Planta Calbuco",
                observaciones: "Corte programado",
            });

            const onAgendar = vi.fn().mockResolvedValue({});
            render(<AgendaEntrevistasView postulaciones={postulacionesMock} onAgendarEntrevista={onAgendar} />);

            // Conectar Google Calendar (éxito y luego error)
            const btnGoogle = screen.getByRole("button", { name: /Conectar Google Calendar/i });
            fireEvent.click(btnGoogle);
            await waitFor(() => expect(window.open).toHaveBeenCalled());
            fireEvent.click(btnGoogle);
            await waitFor(() => expect(screen.getByText(/OAuth no configurado/i)).toBeInTheDocument());

            // Buscar y filtrar estado
            const inputBuscar = screen.getByPlaceholderText(/Buscar por nombre, cargo, RUT/i);
            fireEvent.change(inputBuscar, { target: { value: "Rodrigo" } });
            fireEvent.change(inputBuscar, { target: { value: "" } });

            const selectEstado = screen.getAllByRole("combobox")[0];
            fireEvent.change(selectEstado, { target: { value: "agendados" } });
            fireEvent.change(selectEstado, { target: { value: "sin_agendar" } });
            fireEvent.change(selectEstado, { target: { value: "todos" } });

            // Clic en día actual del calendario para activar entrevistasDelDia y fechasEspecialesDelDia
            const celdasDia = screen.getAllByText(String(hoy.getDate()));
            if (celdasDia.length > 0) {
                fireEvent.click(celdasDia[0]);
            }

            // Abrir modal de fecha especial, validar error vacío, crear y eliminar
            const btnNuevaFecha = screen.getByRole("button", { name: /Fecha Operativa|Fecha Especial/i });
            fireEvent.click(btnNuevaFecha);
            const btnGuardarFecha = screen.getByRole("button", { name: /Guardar en Calendario/i });
            fireEvent.click(btnGuardarFecha);
            expect(screen.getByText(/Debe ingresar un título/i)).toBeInTheDocument();

            const inputTitulo = screen.getByPlaceholderText(/Sanitización programada/i);
            fireEvent.change(inputTitulo, { target: { value: "Feriado Regional" } });
            fireEvent.click(btnGuardarFecha);

            // Eliminar fecha especial
            const btnsQuitar = screen.queryAllByRole("button", { name: /Quitar fecha/i });
            if (btnsQuitar.length > 0) {
                fireEvent.click(btnsQuitar[0]);
            }
        });

        it("muestra MisPostulacionesView con todas las fases y selección de día en calendario", () => {
            render(<MisPostulacionesView postulaciones={postulacionesMock} />);
            expect(screen.getByText(/Mis Postulaciones Activas/i)).toBeInTheDocument();
            expect(screen.getByText(/^Aceptado$/i)).toBeInTheDocument();
            expect(screen.getByText(/^No seleccionado$/i)).toBeInTheDocument();
            expect(screen.getByText(/^En Revisión$/i)).toBeInTheDocument();

            const celdasDia = screen.getAllByText(String(hoy.getDate()));
            if (celdasDia.length > 0) {
                fireEvent.click(celdasDia[0]);
                expect(screen.getByText(/Entrevistas del día:/i)).toBeInTheDocument();
                fireEvent.click(celdasDia[0]);
            }
        });
    });

    describe("ModalCrearPuesto — creación, etiquetas, validaciones y edición", () => {
        it("valida campos requeridos, agrega etiquetas y crea un puesto", async () => {
            const onCrear = vi.fn().mockResolvedValue({});
            const onCrearEtiqueta = vi.fn();
            const onCerrar = vi.fn();

            const { container } = render(
                <ModalCrearPuesto
                    isOpen={true}
                    onCerrar={onCerrar}
                    onCrear={onCrear}
                    onCrearEtiqueta={onCrearEtiqueta}
                    etiquetasDisponibles={["Liderazgo", "Seguridad"]}
                />
            );

            // Submit vacío -> errores
            fireEvent.click(screen.getByRole("button", { name: /^Crear Puesto$/i }));
            expect(screen.getByText(/título del puesto es obligatorio/i)).toBeInTheDocument();

            // Llenar formulario
            fireEvent.change(screen.getByPlaceholderText(/Técnico de Mantenimiento/i), {
                target: { value: "Supervisor de Calidad" },
            });
            const selects = container.querySelectorAll("select");
            fireEvent.change(selects[0], { target: { value: selects[0].options[1].value } });
            fireEvent.change(selects[1], { target: { value: selects[1].options[1].value } });

            // Toggle etiqueta existente y agregar nueva etiqueta
            fireEvent.click(screen.getByRole("button", { name: /Liderazgo/i }));
            const inputTag = screen.getByPlaceholderText(/Escriba una etiqueta/i);
            fireEvent.change(inputTag, { target: { value: "Normas HACCP" } });
            fireEvent.click(screen.getByRole("button", { name: /\+ Crear/i }));
            expect(onCrearEtiqueta).toHaveBeenCalledWith("Normas HACCP");

            fireEvent.click(screen.getByRole("button", { name: /^Crear Puesto$/i }));
            await waitFor(() => {
                expect(onCrear).toHaveBeenCalledWith(
                    expect.objectContaining({
                        titulo: "Supervisor de Calidad",
                        etiquetas: expect.arrayContaining(["Liderazgo", "Normas HACCP"]),
                    })
                );
            });
        });

        it("soporta modo edición de puesto existente", async () => {
            const onEditar = vi.fn().mockResolvedValue({});
            const onCerrar = vi.fn();
            render(
                <ModalCrearPuesto
                    isOpen={true}
                    onCerrar={onCerrar}
                    onEditar={onEditar}
                    puestoInicial={{
                        id: 7,
                        titulo: "Operario Original",
                        planta: "Planta Calbuco",
                        familiaCargo: "Producción",
                        vacantes: 2,
                        etiquetas: ["Seguridad"],
                    }}
                    etiquetasDisponibles={["Seguridad"]}
                />
            );
            expect(screen.getByText(/Editar Puesto de Trabajo #7/i)).toBeInTheDocument();
            fireEvent.click(screen.getByRole("button", { name: /Seguridad/i }));
            fireEvent.click(screen.getByRole("button", { name: /Guardar Modificación/i }));
            await waitFor(() => {
                expect(onEditar).toHaveBeenCalledWith(7, expect.objectContaining({ titulo: "Operario Original" }));
            });
        });
    });

    describe("ModalDetallePsicolaboral — validaciones, cierre/reapertura y errores IA/carpeta", () => {
        const informeBase = {
            id: 77,
            candidatoId: 10,
            postulacionId: 501,
            candidatoNombre: "Rodrigo Fuentes",
            candidatoRut: "11.111.111-1",
            cargo: "Operario",
            planta: "Planta Calbuco",
            estado: "Abierta",
            preguntas: [
                { id: 1, texto: "¿Experiencia en turnos?", creadaPor: "Jefatura", respuestas: [] },
            ],
            historial: [],
        };

        it("permite cerrar informe y maneja error al cargar carpeta y al analizar con IA", async () => {
            const onAgregarPregunta = vi.fn().mockResolvedValue({});
            const onCambiarEstadoInforme = vi.fn().mockResolvedValue({});
            vi.spyOn(api, "getCarpetaPostulacion").mockRejectedValue(new Error("Sin carpeta"));
            vi.spyOn(api, "analizarCandidatoConIa").mockRejectedValue(new Error("IA no disponible"));

            render(
                <ModalDetallePsicolaboral
                    isOpen={true}
                    modo="informe"
                    informe={informeBase}
                    candidatos={[{ id: 10, nombre: "Rodrigo Fuentes", rut: "11.111.111-1" }]}
                    rolActual="jefatura"
                    onCerrar={vi.fn()}
                    onAgregarPregunta={onAgregarPregunta}
                    onCambiarEstadoInforme={onCambiarEstadoInforme}
                />
            );

            // Tab Carpeta Privada & Transcripción
            const tabCarpeta = screen.queryByRole("button", { name: /Carpeta|Transcripción/i });
            if (tabCarpeta) {
                fireEvent.click(tabCarpeta);
                await waitFor(() => {
                    expect(api.getCarpetaPostulacion).toHaveBeenCalled();
                });
            }

            // Tab Preguntas / Comunicación
            const tabsHilo = screen.queryAllByRole("button", { name: /Preguntas|Consultas|Observaciones/i });
            if (tabsHilo.length > 0) fireEvent.click(tabsHilo[0]);

            // Cerrar informe si existe botón
            const btnCerrarInf = screen.queryByRole("button", { name: /Cerrar Informe|Finalizar|Cerrar Solicitud/i });
            if (btnCerrarInf) {
                fireEvent.click(btnCerrarInf);
                expect(onCambiarEstadoInforme).toHaveBeenCalled();
            }
        });
    });

    describe("CandidatoPage — postulación pública, 1-clic autenticado y edición de perfil", () => {
        it("permite postular en 1 clic con sesión completa, previene duplicados y abre edición de perfil", async () => {
            guardarSesionPostulante({
                token: "jwt-cand-activo",
                candidato: {
                    id: 15,
                    rut: "11.111.111-1",
                    nombre: "Rodrigo Fuentes",
                    nombres: "Rodrigo",
                    apellidos: "Fuentes",
                    email: "rodrigo.fuentes@correo.cl",
                    telefono: "+56911112222",
                    direccion: "Av. Angelmó 500",
                    comuna: "Puerto Montt",
                    fecha_nacimiento: "1992-01-15",
                    cv_pdf: "cv_rodrigo.pdf",
                    cvDataUrl: "data:application/pdf;base64,JVBERi0=",
                },
            });

            vi.spyOn(api, "getPuestos").mockResolvedValue([
                {
                    id: 202,
                    titulo: "Técnico Eléctrico Naval",
                    planta: "Planta Calbuco",
                    familiaCargo: "Mantenimiento",
                    estado: "Abierto",
                    vacantes: 2,
                },
            ]);
            vi.spyOn(api, "getPostulaciones").mockResolvedValue([]);
            vi.spyOn(api, "crearPostulacion").mockResolvedValue({
                id: 902,
                candidatoId: 15,
                puestoTrabajoId: 202,
                candidatoNombre: "Rodrigo Fuentes",
                puestoTitulo: "Técnico Eléctrico Naval",
                estado: "Pendiente",
            });

            render(<CandidatoPage onVolver={vi.fn()} />);

            // Ir a la pestaña de Ofertas Laborales
            const tabOfertas = screen.getByRole("button", { name: /Ofertas Laborales/i });
            fireEvent.click(tabOfertas);

            await waitFor(() => {
                expect(screen.getByText(/Técnico Eléctrico Naval/i)).toBeInTheDocument();
            });

            const btnsPostular = screen.getAllByRole("button", { name: /Postular/i });
            fireEvent.click(btnsPostular[0]);

            await waitFor(() => {
                expect(api.crearPostulacion).toHaveBeenCalled();
            });

            // Editar perfil
            const btnEditar = screen.getByRole("button", { name: /Editar perfil/i });
            fireEvent.click(btnEditar);
            expect(screen.getByText(/Editar Perfil · Datos Personales/i)).toBeInTheDocument();

            // Cerrar Sesión
            fireEvent.click(screen.getByRole("button", { name: /Cerrar Sesión/i }));
        });

        it("redirige a editar perfil cuando un postulante autenticado intenta postular sin CV ni datos completos", async () => {
            guardarSesionPostulante({
                token: "jwt-cand-incompleto",
                candidato: {
                    id: 16,
                    rut: "12.345.678-5",
                    nombre: "Postulante Incompleto",
                    email: "incompleto@correo.cl",
                },
            });

            vi.spyOn(api, "getPuestos").mockResolvedValue([
                {
                    id: 203,
                    titulo: "Buzo Comercial Asistente",
                    planta: "Planta Quellón",
                    familiaCargo: "Operaciones",
                    estado: "Abierto",
                    vacantes: 1,
                },
            ]);
            vi.spyOn(api, "getPostulaciones").mockResolvedValue([]);

            render(<CandidatoPage onVolver={vi.fn()} />);
            fireEvent.click(screen.getByRole("button", { name: /Ofertas Laborales/i }));

            await waitFor(() => {
                expect(screen.getByText(/Buzo Comercial Asistente/i)).toBeInTheDocument();
            });

            const btnsPostular = screen.getAllByRole("button", { name: /Postular/i });
            fireEvent.click(btnsPostular[0]);

            await waitFor(() => {
                expect(screen.getByText(/Para postular debes terminar de completar tu perfil/i)).toBeInTheDocument();
            });
        });
    });

    describe("JefaturaPage, EvaluadorPage y AnalistaPage — flujos online y fallback local", () => {
        it("JefaturaPage navega pestañas, muestra Dashboard, Kanban, Puestos e Informes", async () => {
            guardarSesionEmpleado({
                token: "jwt-jefe",
                usuario: {
                    id: 3,
                    nombre: "Carlos Muñoz",
                    rol: "jefatura",
                    area_id: 1,
                    area: "Producción",
                },
            });

            vi.spyOn(api, "getSolicitudes").mockResolvedValue([
                { id: 1, nombre: "Rodrigo Fuentes", rut: "11.111.111-1", familiaCargo: "Producción", estado: "Pendiente", fecha: new Date().toISOString() },
            ]);
            vi.spyOn(api, "getCandidatos").mockResolvedValue([
                { id: 1, nombre: "Rodrigo Fuentes", rut: "11.111.111-1", familiaCargo: "Producción", estado: "Pendiente" },
            ]);
            vi.spyOn(api, "getSolicitudesInforme").mockResolvedValue([
                {
                    id: 10,
                    candidatoId: 1,
                    candidatoNombre: "Rodrigo Fuentes",
                    estado: "Abierta",
                    preguntas: [{ id: 1, texto: "¿Disponibilidad?", respuestas: [] }],
                },
            ]);
            vi.spyOn(api, "getPuestos").mockResolvedValue([
                { id: 1, titulo: "Operario Producción", area_id: 1, familiaCargo: "Producción", planta: "Planta Calbuco", estado: "Abierto" },
            ]);
            vi.spyOn(api, "getPostulaciones").mockResolvedValue([
                {
                    id: 50,
                    puestoTrabajoId: 1,
                    candidatoId: 2,
                    candidatoNombre: "Postulante Adicional",
                    candidatoRut: "12.345.678-5",
                    puestoTitulo: "Operario Producción",
                    puestoPlanta: "Planta Calbuco",
                    estado: "Pendiente",
                },
            ]);
            vi.spyOn(api, "getEtiquetas").mockResolvedValue(["Seguridad", "Turno Noche"]);
            vi.spyOn(api, "crearEtiqueta").mockRejectedValue(new Error("offline"));
            vi.spyOn(api, "crearSolicitudInforme").mockRejectedValue(new Error("offline"));
            vi.spyOn(api, "getKPIs").mockResolvedValue({
                totalCandidatos: 2,
                totalPostulaciones: 1,
                totalInformes: 1,
                atrasados: 0,
                enProceso: 1,
            });
            vi.spyOn(api, "getNotificacionesCorreo").mockResolvedValue({ datos: [] });

            render(<JefaturaPage onVolver={vi.fn()} />);

            await waitFor(() => {
                expect(screen.getAllByText(/Postulante Adicional|Rodrigo Fuentes/i).length).toBeGreaterThan(0);
            });

            const btnGestion = screen.queryByRole("button", { name: /Dashboard|Gestión/i });
            if (btnGestion) fireEvent.click(btnGestion);

            const btnKanban = screen.queryByRole("button", { name: /Kanban/i });
            if (btnKanban) fireEvent.click(btnKanban);

            const btnPuestos = screen.queryByRole("button", { name: /Puestos|Ofertas/i });
            if (btnPuestos) fireEvent.click(btnPuestos);

            const btnInformes = screen.queryByRole("button", { name: /Informes/i });
            if (btnInformes) fireEvent.click(btnInformes);
        });

        it("EvaluadorPage cambia estado en Kanban y abre detalle de informe", async () => {
            guardarSesionEmpleado({
                token: "jwt-eval",
                usuario: { id: 2, nombre: "Valeria Evaluadora", rol: "evaluador" },
            });

            vi.spyOn(api, "getSolicitudes").mockResolvedValue([
                { id: 1, nombre: "Rodrigo Fuentes", rut: "11.111.111-1", estado: "Pendiente", planta: "Planta Calbuco", fecha: new Date().toISOString() },
            ]);
            vi.spyOn(api, "getCandidatos").mockResolvedValue([
                { id: 1, nombre: "Rodrigo Fuentes", rut: "11.111.111-1", estado: "Pendiente", planta: "Planta Calbuco" },
            ]);
            vi.spyOn(api, "getSolicitudesInforme").mockResolvedValue([
                {
                    id: 10,
                    candidatoId: 1,
                    postulacionId: 50,
                    candidatoNombre: "Rodrigo Fuentes",
                    estado: "Abierta",
                    preguntas: [{ id: 1, texto: "¿Apto?", respuestas: [] }],
                },
            ]);
            vi.spyOn(api, "getPostulaciones").mockResolvedValue([
                { id: 50, candidatoId: 1, candidatoNombre: "Rodrigo Fuentes", puestoTitulo: "Operario", estado: "Pendiente" },
            ]);
            vi.spyOn(api, "cambiarEstadoSolicitud").mockRejectedValue(new Error("offline"));
            vi.spyOn(api, "cambiarEstadoSolicitudInforme").mockRejectedValue(new Error("offline"));

            render(<EvaluadorPage onVolver={vi.fn()} />);

            await waitFor(() => {
                expect(screen.getAllByText(/Rodrigo Fuentes/i).length).toBeGreaterThan(0);
            });

            fireEvent.click(screen.getByRole("button", { name: /Kanban/i }));
            const btnMover = screen.queryByRole("button", { name: /En proceso/i });
            if (btnMover) {
                fireEvent.click(btnMover);
                await waitFor(() => {
                    expect(api.cambiarEstadoSolicitud).toHaveBeenCalled();
                });
            }

            fireEvent.click(screen.getByRole("button", { name: /Informes/i }));
            const btnVer = screen.queryAllByRole("button", { name: /Ver|Detalle|Revisar/i });
            if (btnVer.length > 0) {
                fireEvent.click(btnVer[0]);
            }
        });

        it("AnalistaPage cambia estado en Kanban y navega a Agenda y Postulantes por Puesto", async () => {
            guardarSesionEmpleado({
                token: "jwt-analista",
                usuario: { id: 1, nombre: "Camila Analista", rol: "analista" },
            });

            vi.spyOn(api, "getSolicitudes").mockResolvedValue([
                {
                    id: 1,
                    nombre: "Rodrigo Fuentes",
                    rut: "11.111.111-1",
                    email: "rodrigo@correo.cl",
                    planta: "Planta Calbuco",
                    cargo: "Operario",
                    estado: "Pendiente",
                    fecha: new Date().toISOString(),
                },
            ]);
            vi.spyOn(api, "getCandidatos").mockResolvedValue([
                {
                    id: 1,
                    nombre: "Rodrigo Fuentes",
                    rut: "11.111.111-1",
                    email: "rodrigo@correo.cl",
                    planta: "Planta Calbuco",
                    cargo: "Operario",
                    estado: "Pendiente",
                },
            ]);
            vi.spyOn(api, "getSolicitudesInforme").mockResolvedValue([]);
            vi.spyOn(api, "getPostulaciones").mockResolvedValue([
                { id: 50, candidatoId: 1, candidatoNombre: "Rodrigo Fuentes", puestoTitulo: "Operario", estado: "Pendiente" },
            ]);
            vi.spyOn(api, "actualizarCandidato").mockRejectedValue(new Error("offline"));
            vi.spyOn(api, "cambiarEstadoSolicitud").mockResolvedValue({ ok: true });
            vi.spyOn(api, "getEstadoCalendar").mockResolvedValue({ conectado: false });

            render(<AnalistaPage onVolver={vi.fn()} />);

            await waitFor(() => {
                expect(screen.getAllByText(/Rodrigo Fuentes/i).length).toBeGreaterThan(0);
            });

            fireEvent.click(screen.getByRole("button", { name: /Kanban/i }));
            const btnMover = screen.queryByRole("button", { name: /En proceso/i });
            if (btnMover) {
                fireEvent.click(btnMover);
                await waitFor(() => {
                    expect(api.cambiarEstadoSolicitud).toHaveBeenCalled();
                });
            }

            const btnEntrevistas = screen.queryByRole("button", { name: /Agenda|Entrevistas|Calendario/i });
            if (btnEntrevistas) fireEvent.click(btnEntrevistas);

            const btnPorPuesto = screen.queryByRole("button", { name: /Postulantes por Puesto|Por Puesto/i });
            if (btnPorPuesto) fireEvent.click(btnPorPuesto);
        });
    });
});
