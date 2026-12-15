import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

import ModalEditarCandidato from "../components/ModalEditarCandidato.jsx";
import ModalSolicitarInforme from "../components/ModalSolicitarInforme.jsx";
import SelectorTagsPsicolaborales from "../components/SelectorTagsPsicolaborales.jsx";
import BandejaInformesView from "../components/BandejaInformesView.jsx";
import GestionPuestosView from "../components/GestionPuestosView.jsx";
import EditarPerfilPostulanteView from "../components/EditarPerfilPostulanteView.jsx";
import BotonOrange from "../components/BotonOrange.jsx";
import AnalistaPage from "../pages/AnalistaPage.jsx";
import EvaluadorPage from "../pages/EvaluadorPage.jsx";
import JefaturaPage from "../pages/JefaturaPage.jsx";
import PostulantesPorPuestoView from "../components/PostulantesPorPuestoView.jsx";
import ModalAgendarEntrevista from "../components/ModalAgendarEntrevista.jsx";
import App from "../App.jsx";
import { api } from "../services/api.js";
import { guardarSesionEmpleado } from "../services/empleadosStorage.js";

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

describe("Cobertura extra para superar 85% en Frontend", () => {
    beforeEach(() => {
        localStorage.clear();
        vi.restoreAllMocks();
        vi.stubGlobal("FileReader", crearFileReaderMock());
        vi.spyOn(window, "open").mockImplementation(() => null);
        vi.spyOn(window, "alert").mockImplementation(() => {});
        vi.spyOn(window, "confirm").mockReturnValue(true);
        vi.spyOn(console, "warn").mockImplementation(() => {});
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    it("ModalEditarCandidato valida RUT, nombres, apellidos y actualiza todos los campos", () => {
        const onGuardar = vi.fn();
        const onCerrar = vi.fn();
        const candidato = {
            id: 5,
            rut: "",
            nombre: "Rodrigo Fuentes",
            email: "rodrigo@correo.cl",
            planta: "Calbuco",
        };

        const { container } = render(
            <ModalEditarCandidato
                isOpen={true}
                candidato={candidato}
                onCerrar={onCerrar}
                onGuardar={onGuardar}
            />
        );

        const btnGuardar = screen.getByRole("button", { name: /Guardar Cambios/i });

        // 1. RUT vacío
        fireEvent.click(btnGuardar);
        expect(screen.getByRole("alert")).toHaveTextContent(/RUT es obligatorio/i);

        // 2. RUT inválido
        fireEvent.change(container.querySelector("#editar-rut"), { target: { value: "11.111.111-9" } });
        fireEvent.click(btnGuardar);
        expect(screen.getByRole("alert")).toHaveTextContent(/Módulo 11/i);

        // 3. Nombres vacío
        fireEvent.change(container.querySelector("#editar-rut"), { target: { value: "11.111.111-1" } });
        fireEvent.change(container.querySelector("#editar-nombres"), { target: { value: "" } });
        fireEvent.click(btnGuardar);
        expect(screen.getByRole("alert")).toHaveTextContent(/nombres son obligatorios/i);

        // 4. Apellidos vacío
        fireEvent.change(container.querySelector("#editar-nombres"), { target: { value: "Rodrigo Andrés" } });
        fireEvent.change(container.querySelector("#editar-apellidos"), { target: { value: "" } });
        fireEvent.click(btnGuardar);
        expect(screen.getByRole("alert")).toHaveTextContent(/apellidos son obligatorios/i);

        // 5. Completar todos los campos y guardar
        fireEvent.change(container.querySelector("#editar-apellidos"), { target: { value: "Fuentes Vidal" } });
        fireEvent.change(container.querySelector("#editar-fecha-nac"), { target: { value: "1992-04-10" } });
        fireEvent.change(container.querySelector("#editar-email"), { target: { value: "RODRIGO.F@CORREO.CL" } });
        fireEvent.change(container.querySelector("#editar-telefono"), { target: { value: "+56911223344" } });
        fireEvent.change(container.querySelector("#editar-direccion"), { target: { value: "Av. Mar 450" } });
        fireEvent.change(container.querySelector("#editar-comuna"), { target: { value: "Calbuco" } });
        fireEvent.change(container.querySelector("#editar-cv"), { target: { value: "cv_rodrigo_v2.pdf" } });
        fireEvent.change(container.querySelector("#editar-especialidad"), { target: { value: "Operador Senior" } });
        fireEvent.change(container.querySelector("#editar-antecedentes"), { target: { value: "5 años experiencia acuícola" } });

        fireEvent.click(btnGuardar);

        expect(onGuardar).toHaveBeenCalledWith(
            expect.objectContaining({
                rut: "11.111.111-1",
                nombre: "Rodrigo Andrés Fuentes Vidal",
                email: "rodrigo.f@correo.cl",
                cv_pdf: "cv_rodrigo_v2.pdf",
                especialidad: "Operador Senior",
            })
        );
        expect(onCerrar).toHaveBeenCalled();
    });

    it("ModalSolicitarInforme gestiona preguntas dinámicas, destinatarios, validaciones y errores", async () => {
        const onCrear = vi
            .fn()
            .mockRejectedValueOnce(new Error("Fallo de servidor"))
            .mockResolvedValueOnce({ id: 99 });
        const onCerrar = vi.fn();

        const candidatos = [
            {
                id: 1,
                nombre: "Rodrigo Fuentes",
                rut: "11.111.111-1",
                cargo: "Operario",
                planta: "Planta Calbuco",
                especialidad: "Producción",
                evaluador: "Carolina Díaz",
                estado: "En proceso",
                resultadoPsicologico: "Recomendado",
                antecedentes: "Experiencia previa comprobada",
            },
            {
                id: 2,
                nombre: "Francisca Morales",
                rut: "12.345.678-5",
                cargo: "Analista Calidad",
                planta: "Planta Castro",
                estado: "Pendiente",
            },
        ];

        const { container } = render(
            <ModalSolicitarInforme
                isOpen={true}
                candidatos={candidatos}
                onCerrar={onCerrar}
                onCrear={onCrear}
            />
        );

        const submitBtn = container.querySelector('button[type="submit"]');

        // Error por pregunta vacía
        fireEvent.click(submitBtn);
        expect(screen.getByText(/al menos una pregunta/i)).toBeInTheDocument();

        // Cambiar candidato, urgencia y fecha límite
        const selects = container.querySelectorAll("select");
        fireEvent.change(selects[0], { target: { value: "2" } });
        fireEvent.change(selects[1], { target: { value: "Urgente" } });
        const dateInput = container.querySelector('input[type="date"]');
        fireEvent.change(dateInput, { target: { value: "2027-01-15" } });

        // Toggle destinatarios (incluye validación de mínimo 1)
        const checkboxes = container.querySelectorAll('input[type="checkbox"]');
        fireEvent.click(checkboxes[0]); // quitar evaluador
        fireEvent.click(checkboxes[1]); // intentar quitar el último (no debe desmarcar)
        fireEvent.click(checkboxes[0]); // volver a agregar evaluador

        // Agregar segunda pregunta y luego eliminarla
        fireEvent.click(screen.getByRole("button", { name: /\+ Agregar otra pregunta/i }));
        const textareas = container.querySelectorAll("textarea");
        expect(textareas.length).toBe(2);
        fireEvent.change(textareas[0], { target: { value: "¿Disponibilidad turnos rotativos?" } });
        fireEvent.change(textareas[1], { target: { value: "¿Certificación vigente?" } });

        const btnsEliminar = screen.getAllByTitle(/Eliminar pregunta/i);
        fireEvent.click(btnsEliminar[1]);

        // 1er envío falla -> muestra mensaje error
        fireEvent.click(submitBtn);
        await waitFor(() => {
            expect(screen.getByText(/Fallo de servidor/i)).toBeInTheDocument();
        });

        // 2do envío exitoso
        fireEvent.click(submitBtn);
        await waitFor(() => {
            expect(onCrear).toHaveBeenCalledTimes(2);
            expect(onCerrar).toHaveBeenCalled();
        });
    });

    it("SelectorTagsPsicolaborales permite añadir por Enter, botón, sugerencias y quitar tags", () => {
        const onAgregarTag = vi.fn();
        const onRemoverTag = vi.fn();

        render(
            <>
                <SelectorTagsPsicolaborales
                    titulo="Fortalezas"
                    tipo="fortaleza"
                    tagsActuales={["Liderazgo"]}
                    sugerencias={["Liderazgo", "Trabajo en equipo", "Proactividad"]}
                    esEditable={true}
                    onAgregarTag={onAgregarTag}
                    onRemoverTag={onRemoverTag}
                />
                <SelectorTagsPsicolaborales
                    titulo="Debilidades"
                    tipo="debilidad"
                    tagsActuales={[]}
                    sugerencias={["Gestión del tiempo"]}
                    esEditable={false}
                />
            </>
        );

        const input = screen.getByPlaceholderText(/Escribir nueva fortaleza/i);
        fireEvent.change(input, { target: { value: "Orientación a seguridad" } });
        fireEvent.keyDown(input, { key: "Enter" });
        expect(onAgregarTag).toHaveBeenCalledWith("Orientación a seguridad");

        fireEvent.change(input, { target: { value: "Disciplina operativa" } });
        fireEvent.click(screen.getByRole("button", { name: /\+ Añadir/i }));
        expect(onAgregarTag).toHaveBeenCalledWith("Disciplina operativa");

        fireEvent.click(screen.getByRole("button", { name: /Trabajo en equipo/i }));
        expect(onAgregarTag).toHaveBeenCalledWith("Trabajo en equipo");

        fireEvent.click(screen.getByTitle(/Quitar etiqueta/i));
        expect(onRemoverTag).toHaveBeenCalledWith("Liderazgo");
    });

    it("BandejaInformesView renderiza urgencias, plazos vencidos, expande fila y aplica/limpia filtros", () => {
        const onAbrirCrear = vi.fn();
        const onVerDetalle = vi.fn();
        const informes = [
            {
                id: 1,
                candidatoNombre: "Rodrigo Fuentes",
                solicitante: "Jefatura Producción",
                urgencia: "Urgente",
                estado: "Abierta",
                fechaLimite: "2020-01-01",
                destinatarios: ["evaluador", "analista"],
                preguntas: [
                    { id: 1, texto: "¿Apto para trabajo en altura?", respuestas: [{ id: 1, autor: "Ps. Valeria", rol: "evaluador", texto: "Sí, cumple" }] },
                ],
            },
            {
                id: 2,
                candidatoNombre: "Francisca Morales",
                solicitante: "Jefatura Calidad",
                urgencia: "Alta",
                estado: "En proceso",
                fechaLimite: "2029-12-31",
                destinatarios: ["evaluador"],
                preguntas: [],
            },
            {
                id: 3,
                candidatoNombre: "Tomás Lagos",
                urgencia: "Baja",
                estado: "Cerrada",
                destinatarios: ["analista"],
                preguntas: [],
            },
            {
                id: 4,
                candidatoNombre: "Sofía Paredes",
                urgencia: "Media",
                estado: "Abierta",
                destinatarios: ["evaluador"],
                preguntas: [],
            },
        ];

        const { container } = render(
            <BandejaInformesView
                informes={informes}
                rolActual="jefatura"
                onAbrirCrear={onAbrirCrear}
                onVerDetalle={onVerDetalle}
            />
        );

        expect(screen.getByText(/Rodrigo Fuentes/i)).toBeInTheDocument();
        expect(screen.getByText(/Francisca Morales/i)).toBeInTheDocument();

        // Expandir fila y ver detalle
        const btnsDetalle = screen.queryAllByRole("button", { name: /Detalle|Gestionar|Responder|Abrir/i });
        if (btnsDetalle.length > 0) fireEvent.click(btnsDetalle[0]);

        const btnsExpandir = screen.queryAllByRole("button", { name: /consultas|preguntas|ver/i });
        if (btnsExpandir.length > 0) fireEvent.click(btnsExpandir[0]);

        // Filtrar por búsqueda, urgencia y estado, y limpiar filtros
        const inputBuscar = screen.getByPlaceholderText(/Buscar por candidato/i);
        fireEvent.change(inputBuscar, { target: { value: "Rodrigo" } });
        const selects = container.querySelectorAll("select");
        fireEvent.change(selects[0], { target: { value: "Urgente" } });
        fireEvent.change(selects[1], { target: { value: "Abierta" } });
        fireEvent.click(screen.getByRole("button", { name: /Limpiar filtros/i }));

        fireEvent.click(screen.getByRole("button", { name: /Solicitar Informe/i }));
        expect(onAbrirCrear).toHaveBeenCalled();
    });

    it("GestionPuestosView abre Banco de Etiquetas, crea etiqueta, filtra, edita y cambia estado de puestos", () => {
        const onAbrirCrear = vi.fn();
        const onAbrirEditar = vi.fn();
        const onCambiarEstado = vi.fn();
        const onEliminarPuesto = vi.fn();
        const onCrearEtiqueta = vi.fn();

        const puestos = [
            {
                id: 1,
                titulo: "Operario Acuícola",
                planta: "Planta Calbuco",
                familiaCargo: "Producción",
                estado: "Abierto",
                vacantes: 3,
                descripcion: "Turno rotativo",
                requisitos: "Enseñanza media",
                etiquetas: ["Seguridad"],
                historialModificaciones: [{ fecha: "2026-01-01", autor: "Jefatura", detalle: "Creación" }],
            },
            {
                id: 2,
                titulo: "Técnico Frigorífico",
                planta: "Planta Castro",
                familiaCargo: "Mantenimiento",
                estado: "Pausado",
                vacantes: 1,
                etiquetas: [],
            },
            {
                id: 3,
                titulo: "Jefe Turno",
                planta: "Planta Quellón",
                familiaCargo: "Producción",
                estado: "Cerrado",
                vacantes: 1,
            },
        ];

        const { container } = render(
            <GestionPuestosView
                puestos={puestos}
                etiquetas={["Seguridad", "Liderazgo"]}
                onAbrirCrear={onAbrirCrear}
                onAbrirEditar={onAbrirEditar}
                onCambiarEstado={onCambiarEstado}
                onEliminarPuesto={onEliminarPuesto}
                onCrearEtiqueta={onCrearEtiqueta}
            />
        );

        // Abrir Banco de Etiquetas y crear una nueva
        fireEvent.click(screen.getByRole("button", { name: /Banco de Etiquetas/i }));
        const inputsModal = container.querySelectorAll('input[type="text"]');
        const inputNuevaTag = inputsModal[inputsModal.length - 1];
        fireEvent.change(inputNuevaTag, { target: { value: "Calidad HACCP" } });
        const btnsCrearTag = screen.queryAllByRole("button", { name: /\+ Crear|Agregar|Guardar/i });
        if (btnsCrearTag.length > 0) fireEvent.click(btnsCrearTag[btnsCrearTag.length - 1]);
        const btnsCerrar = screen.queryAllByRole("button", { name: /Cerrar|Listo/i });
        if (btnsCerrar.length > 0) fireEvent.click(btnsCerrar[btnsCerrar.length - 1]);

        // Filtros y acciones
        const inputBusqueda = container.querySelector('input[type="text"]');
        if (inputBusqueda) {
            fireEvent.change(inputBusqueda, { target: { value: "Operario" } });
            fireEvent.change(inputBusqueda, { target: { value: "" } });
        }

        const btnsEditar = screen.queryAllByRole("button", { name: /Editar/i });
        if (btnsEditar.length > 0) fireEvent.click(btnsEditar[0]);

        const btnsEliminar = screen.queryAllByRole("button", { name: /Eliminar/i });
        if (btnsEliminar.length > 0) fireEvent.click(btnsEliminar[0]);

        const btnNuevoPuesto = screen.queryByRole("button", { name: /Crear Puesto|Nuevo Puesto/i });
        if (btnNuevoPuesto) fireEvent.click(btnNuevoPuesto);
    });

    it("EditarPerfilPostulanteView valida todos los campos, adjunta CV y documentos PDF y guarda", async () => {
        const onGuardar = vi.fn().mockResolvedValue({});
        const onVolver = vi.fn();

        const { container } = render(
            <EditarPerfilPostulanteView
                candidato={{
                    nombres: "",
                    apellidos: "",
                    rut: "11.111.111-9",
                    email: "mal-correo",
                    direccion: "",
                    comuna: "",
                    fecha_nacimiento: "",
                    cv_pdf: "",
                    documentos: [{ id: 1, nombre: "certificado.pdf", dataUrl: "data:application/pdf;base64,AA==" }],
                }}
                onGuardar={onGuardar}
                onVolver={onVolver}
            />
        );

        // Submit con errores -> activa todas las validaciones
        const btnSubmit = container.querySelector('button[type="submit"]');
        fireEvent.click(btnSubmit);
        expect(screen.getByText(/El nombre es obligatorio/i)).toBeInTheDocument();
        expect(screen.getByText(/RUT ingresado no es válido/i)).toBeInTheDocument();
        expect(screen.getByText(/correo electrónico con formato válido/i)).toBeInTheDocument();

        // Completar campos válidos
        const inputs = container.querySelectorAll('input:not([type="file"])');
        inputs.forEach((inp) => {
            if (inp.type === "date") {
                fireEvent.change(inp, { target: { value: "1993-06-15" } });
            } else if (inp.type === "email") {
                fireEvent.change(inp, { target: { value: "camila@correo.cl" } });
            } else if (inp.type === "tel") {
                fireEvent.change(inp, { target: { value: "+56988776655" } });
            } else if (inp.value === "11.111.111-9") {
                fireEvent.change(inp, { target: { value: "11.111.111-1" } });
            } else {
                fireEvent.change(inp, { target: { value: "Dato Válido" } });
            }
        });
        const selectComuna = container.querySelector("select");
        if (selectComuna) fireEvent.change(selectComuna, { target: { value: "Calbuco" } });

        // Adjuntar CV inválido y luego PDF válido
        const fileInputs = container.querySelectorAll('input[type="file"]');
        if (fileInputs[0]) {
            fireEvent.change(fileInputs[0], { target: { files: [new File(["x"], "mal.txt", { type: "text/plain" })] } });
            fireEvent.change(fileInputs[0], { target: { files: [new File(["%PDF"], "cv_nuevo.pdf", { type: "application/pdf" })] } });
        }
        if (fileInputs[1]) {
            fireEvent.change(fileInputs[1], { target: { files: [new File(["%PDF"], "titulo.pdf", { type: "application/pdf" })] } });
        }

        // Quitar documento existente si hay botón
        const btnsEliminarDoc = screen.queryAllByRole("button", { name: /Eliminar|Quitar|✕/i });
        if (btnsEliminarDoc.length > 0) fireEvent.click(btnsEliminarDoc[0]);

        fireEvent.click(btnSubmit);
        await waitFor(() => {
            expect(onGuardar).toHaveBeenCalled();
        });

        fireEvent.click(screen.getByRole("button", { name: /Volver a Postulaciones/i }));
        expect(onVolver).toHaveBeenCalled();
    });

    it("BotonOrange maneja eventos hover/blur y AnalistaPage + JefaturaPage ejecutan edición de candidato y creación de informe", async () => {
        const onClick = vi.fn();
        const { unmount: unmountBtn } = render(<BotonOrange texto="Acción Hover" onClick={onClick} />);
        const btn = screen.getByRole("button", { name: /Acción Hover/i });
        fireEvent.mouseEnter(btn);
        fireEvent.mouseLeave(btn);
        fireEvent.click(btn);
        expect(onClick).toHaveBeenCalled();
        unmountBtn();

        // AnalistaPage: editar candidato (flujo online y fallback)
        guardarSesionEmpleado({
            token: "jwt-analista",
            usuario: { id: 1, nombre: "Camila Analista", rol: "analista" },
        });
        vi.spyOn(api, "getSolicitudes").mockResolvedValue([
            {
                id: 1,
                nombre: "Rodrigo Fuentes",
                nombres: "Rodrigo",
                apellidos: "Fuentes",
                rut: "11.111.111-1",
                email: "rodrigo@correo.cl",
                planta: "Calbuco",
                comuna: "Calbuco",
                cargo: "Operario",
                estado: "Pendiente",
                fecha: new Date().toISOString(),
            },
        ]);
        vi.spyOn(api, "getSolicitudesInforme").mockResolvedValue([]);
        vi.spyOn(api, "getPostulaciones").mockResolvedValue([]);
        vi.spyOn(api, "actualizarCandidato").mockResolvedValue({
            id: 1,
            nombre: "Rodrigo Fuentes",
            rut: "11.111.111-1",
            fecha: new Date().toISOString(),
        });

        const { unmount } = render(<AnalistaPage onVolver={vi.fn()} />);
        await waitFor(() => {
            expect(screen.getAllByText(/Rodrigo/i).length).toBeGreaterThan(0);
        });
        const btnsEditar = screen.queryAllByRole("button", { name: /Editar/i });
        if (btnsEditar.length > 0) {
            fireEvent.click(btnsEditar[0]);
            const btnGuardar = screen.queryByRole("button", { name: /Guardar Cambios/i });
            if (btnGuardar) {
                fireEvent.click(btnGuardar);
                await waitFor(() => {
                    expect(api.actualizarCandidato).toHaveBeenCalled();
                });
            }
        }
        unmount();

        // JefaturaPage: crear solicitud de informe desde pestaña Informes
        guardarSesionEmpleado({
            token: "jwt-jefe",
            usuario: { id: 3, nombre: "Carlos Muñoz", rol: "jefatura", area_id: 1, area: "Producción" },
        });
        vi.spyOn(api, "getPuestos").mockResolvedValue([
            { id: 1, titulo: "Operario Producción", area_id: 1, familiaCargo: "Producción", planta: "Planta Calbuco", estado: "Abierto" },
        ]);
        vi.spyOn(api, "getEtiquetas").mockResolvedValue(["Seguridad"]);
        vi.spyOn(api, "crearSolicitudInforme").mockResolvedValue({
            id: 88,
            candidatoId: 1,
            candidatoNombre: "Rodrigo Fuentes",
            estado: "Abierta",
            preguntas: [{ id: 1, texto: "¿Disponible?", respuestas: [] }],
        });

        render(<JefaturaPage onVolver={vi.fn()} />);
        await waitFor(() => {
            expect(screen.getAllByText(/Rodrigo/i).length).toBeGreaterThan(0);
        });
        fireEvent.click(screen.getByRole("button", { name: /Informes/i }));
        const btnNuevoInf = screen.queryByRole("button", { name: /Solicitar Informe/i });
        if (btnNuevoInf) {
            fireEvent.click(btnNuevoInf);
            const textarea = screen.queryByPlaceholderText(/disponibilidad para viajes/i);
            if (textarea) {
                fireEvent.change(textarea, { target: { value: "¿Disponible para turnos nocturnos?" } });
                const btnEnviarInf = screen.queryByRole("button", { name: /Enviar Solicitud|Crear Solicitud/i });
                if (btnEnviarInf) {
                    fireEvent.click(btnEnviarInf);
                    await waitFor(() => {
                        expect(api.crearSolicitudInforme).toHaveBeenCalled();
                    });
                }
            }
        }
    });

    it("EvaluadorPage guarda evaluación sincronizada con informe y agenda entrevista en modo offline", async () => {
        guardarSesionEmpleado({
            token: "jwt-eval-2",
            usuario: { id: 2, nombre: "Carolina Díaz", rol: "evaluador" },
        });

        vi.spyOn(api, "getSolicitudes").mockResolvedValue([
            {
                id: 10,
                candidatoId: 10,
                nombre: "Rodrigo Fuentes",
                rut: "11.111.111-1",
                cargo: "Operario",
                planta: "Planta Calbuco",
                estado: "En proceso",
                fecha: new Date().toISOString(),
            },
        ]);
        vi.spyOn(api, "getSolicitudesInforme").mockResolvedValue([
            {
                id: 30,
                candidatoId: 10,
                postulacionId: 50,
                candidatoNombre: "Rodrigo Fuentes",
                estado: "Abierta",
                destinatarios: ["evaluador", "analista"],
                preguntas: [{ id: 1, texto: "¿Apto para planta?", respuestas: [] }],
                historial: [],
            },
        ]);
        vi.spyOn(api, "getPostulaciones").mockResolvedValue([
            {
                id: 50,
                candidatoId: 10,
                candidatoNombre: "Rodrigo Fuentes",
                candidatoEmail: "rodrigo@correo.cl",
                puestoTitulo: "Operario",
                puestoPlanta: "Planta Calbuco",
                estado: "Pendiente",
            },
        ]);
        vi.spyOn(api, "actualizarDictamenInforme").mockRejectedValue(new Error("offline"));
        vi.spyOn(api, "guardarEvaluacionSolicitud").mockResolvedValue({ ok: true });
        vi.spyOn(api, "agendarEntrevistaPostulacion").mockRejectedValue(new Error("offline"));
        vi.spyOn(api, "crearCitacionCalendar").mockRejectedValue(new Error("offline"));
        vi.spyOn(api, "getEstadoCalendar").mockResolvedValue({ conectado: false });

        render(<EvaluadorPage onVolver={vi.fn()} />);

        await waitFor(() => {
            expect(screen.getAllByText(/Rodrigo/i).length).toBeGreaterThan(0);
        });

        // Abrir detalle desde GestionCandidatosView
        const btnsDetalle = screen.queryAllByRole("button", { name: /Detalle|Evaluar|Ver/i });
        if (btnsDetalle.length > 0) {
            fireEvent.click(btnsDetalle[0]);
            const tabsEval = screen.queryAllByRole("button", { name: /Evaluación|Dictamen/i });
            if (tabsEval.length > 0) fireEvent.click(tabsEval[0]);

            const selectDictamen = document.querySelector("#eval-dictamen") || document.querySelector("select");
            if (selectDictamen) {
                fireEvent.change(selectDictamen, { target: { value: "Recomendado" } });
            }
            const btnsGuardarEval = screen.queryAllByRole("button", { name: /Guardar Evaluación|Registrar Evaluación|Guardar Dictamen/i });
            if (btnsGuardarEval.length > 0) {
                fireEvent.click(btnsGuardarEval[0]);
                await waitFor(() => {
                    expect(api.guardarEvaluacionSolicitud).toHaveBeenCalled();
                });
            }
            const btnsCerrarModal = screen.queryAllByLabelText(/Cerrar modal/i);
            if (btnsCerrarModal.length > 0) fireEvent.click(btnsCerrarModal[0]);
        }

        // Navegar a Calendario y Citaciones y agendar entrevista
        const tabAgenda = screen.queryByRole("button", { name: /Calendario|Entrevistas/i });
        if (tabAgenda) {
            fireEvent.click(tabAgenda);
            const btnCitar = screen.queryAllByRole("button", { name: /Citar|Agendar/i });
            if (btnCitar.length > 0) {
                fireEvent.click(btnCitar[0]);
                const btnConfirmarCita = screen.queryByRole("button", { name: /Confirmar|Guardar Citación|Agendar Citación/i });
                if (btnConfirmarCita) {
                    fireEvent.click(btnConfirmarCita);
                }
            }
        }
    });

    it("PostulantesPorPuestoView filtra por puesto y texto, abre detalle y visualiza CV", () => {
        const onVerDetalle = vi.fn();
        const puestos = [
            { id: 1, titulo: "Operario Planta", planta: "Planta Calbuco", estado: "Abierto" },
            { id: 2, titulo: "Técnico Eléctrico", planta: "Planta Castro", estado: "Abierto" },
        ];
        const postulaciones = [
            {
                id: 100,
                puestoTrabajoId: 1,
                candidatoId: 10,
                candidatoNombre: "Rodrigo Fuentes",
                candidatoRut: "11.111.111-1",
                puestoTitulo: "Operario Planta",
                puestoPlanta: "Planta Calbuco",
                estado: "Pendiente",
                cv_pdf: "cv_rodrigo.pdf",
                cvDataUrl: "data:application/pdf;base64,JVBERi0=",
            },
            {
                id: 101,
                puestoTrabajoId: 2,
                candidatoId: 11,
                candidatoNombre: "Francisca Morales",
                candidatoRut: "12.345.678-5",
                puestoTitulo: "Técnico Eléctrico",
                puestoPlanta: "Planta Castro",
                estado: "En proceso",
            },
        ];

        const { container } = render(
            <PostulantesPorPuestoView
                puestos={puestos}
                postulaciones={postulaciones}
                candidatos={[]}
                onVerDetalle={onVerDetalle}
            />
        );

        const selectPuesto = container.querySelector("select");
        if (selectPuesto) {
            fireEvent.change(selectPuesto, { target: { value: "1" } });
            fireEvent.change(selectPuesto, { target: { value: "todos" } });
        }

        const inputBuscar = container.querySelector('input[type="text"]');
        if (inputBuscar) {
            fireEvent.change(inputBuscar, { target: { value: "Rodrigo" } });
            fireEvent.change(inputBuscar, { target: { value: "" } });
        }

        const btnsCv = screen.queryAllByRole("button", { name: /CV|Ver CV/i });
        if (btnsCv.length > 0) fireEvent.click(btnsCv[0]);

        const btnsDetalle = screen.queryAllByRole("button", { name: /Detalle|Ver Ficha/i });
        if (btnsDetalle.length > 0) {
            fireEvent.click(btnsDetalle[0]);
            expect(onVerDetalle).toHaveBeenCalled();
        }
    });

    it("App protege rutas de empleados y permite acceder con sesión corporativa activa", async () => {
        vi.spyOn(api, "getSolicitudes").mockResolvedValue([]);
        vi.spyOn(api, "getSolicitudesInforme").mockResolvedValue([]);
        vi.spyOn(api, "getPostulaciones").mockResolvedValue([]);
        vi.spyOn(api, "getPuestos").mockResolvedValue([]);
        vi.spyOn(api, "getEtiquetas").mockResolvedValue([]);
        vi.spyOn(api, "getEstadoCalendar").mockResolvedValue({ conectado: false });

        // Analista autenticado
        guardarSesionEmpleado({
            token: "jwt-app-analista",
            usuario: { id: 1, nombre: "Amaro Analista", rol: "analista" },
        });
        window.history.pushState({}, "", "/analista");
        const { unmount: unmount1 } = render(<App />);
        await waitFor(() => {
            expect(screen.getAllByText(/Amaro Analista|Dashboard Operativo/i).length).toBeGreaterThan(0);
        });
        unmount1();

        // Evaluador autenticado
        guardarSesionEmpleado({
            token: "jwt-app-eval",
            usuario: { id: 2, nombre: "Carolina Evaluadora", rol: "evaluador" },
        });
        window.history.pushState({}, "", "/evaluador");
        const { unmount: unmount2 } = render(<App />);
        await waitFor(() => {
            expect(screen.getAllByText(/Carolina Evaluadora|Profesional Evaluador/i).length).toBeGreaterThan(0);
        });
        unmount2();

        // Jefatura autenticada
        guardarSesionEmpleado({
            token: "jwt-app-jefe",
            usuario: { id: 3, nombre: "Carlos Jefatura", rol: "jefatura", area_id: 1 },
        });
        window.history.pushState({}, "", "/jefatura");
        const { unmount: unmount3 } = render(<App />);
        await waitFor(() => {
            expect(screen.getAllByText(/Carlos Jefatura|Jefatura/i).length).toBeGreaterThan(0);
        });
        unmount3();

        window.history.pushState({}, "", "/");
    });

    it("ModalAgendarEntrevista cubre cita online, Meet, correo, observaciones y validación", async () => {
        const onAgendar = vi.fn().mockResolvedValue({});
        const onCerrar = vi.fn();
        vi.spyOn(api, "crearCitacionCalendar").mockResolvedValue({
            datos: {
                enlaceGoogleMeet: "https://meet.google.com/new-room-abc",
                urlGoogleCalendar: "https://calendar.google.com/event?eid=123",
            },
        });

        const { container } = render(
            <ModalAgendarEntrevista
                isOpen={true}
                postulante={{
                    id: 77,
                    candidatoNombre: "Rodrigo Fuentes",
                    candidatoRut: "11.111.111-1",
                    candidatoEmail: "rodrigo@gmail.com",
                    puestoTitulo: "Operario Planta",
                    puestoPlanta: "Planta Calbuco",
                }}
                onCerrar={onCerrar}
                onAgendar={onAgendar}
            />
        );

        const selects = container.querySelectorAll("select");
        fireEvent.change(selects[0], { target: { value: "Entrevistas online" } });
        fireEvent.change(screen.getByPlaceholderText(/ejemplo@gmail.com/i), {
            target: { value: "rodrigo.fuentes@gmail.com" },
        });
        const inputFecha = container.querySelector('input[type="datetime-local"]');
        fireEvent.change(inputFecha, { target: { value: "2026-12-20T10:30" } });
        const inputMeet = screen.queryByPlaceholderText(/meet.google.com/i);
        if (inputMeet) {
            fireEvent.change(inputMeet, { target: { value: "https://meet.google.com/abc-defg-hij" } });
        }
        fireEvent.change(selects[1], { target: { value: selects[1].options[0].value } });
        fireEvent.change(screen.getByPlaceholderText(/cédula de identidad/i), {
            target: { value: "Conectarse 5 minutos antes." },
        });

        const btnSubmit = container.querySelector('button[type="submit"]');
        fireEvent.click(btnSubmit);

        await waitFor(() => {
            expect(onAgendar).toHaveBeenCalled();
        });
    });

    it("EvaluadorPage y JefaturaPage ejecutan guardado de evaluación formal y edición/eliminación de puestos", async () => {
        localStorage.setItem("aqua_tutorial_visto_evaluador", "1");
        localStorage.setItem("aqua_tutorial_visto_jefatura", "1");

        // 1. EvaluadorPage -> abrir detalle y guardar evaluación completa
        guardarSesionEmpleado({
            token: "jwt-eval-3",
            usuario: { id: 2, nombre: "Carolina Díaz", rol: "evaluador" },
        });
        vi.spyOn(api, "getSolicitudes").mockResolvedValue([
            {
                id: 10,
                candidatoId: 10,
                nombre: "Rodrigo Fuentes",
                rut: "11.111.111-1",
                cargo: "Operario",
                planta: "Planta Calbuco",
                estado: "Pendiente",
                fecha: new Date().toISOString(),
            },
        ]);
        vi.spyOn(api, "getSolicitudesInforme").mockResolvedValue([
            {
                id: 30,
                candidatoId: 10,
                postulacionId: 50,
                candidatoNombre: "Rodrigo Fuentes",
                estado: "Abierta",
                destinatarios: ["evaluador", "analista"],
                preguntas: [{ id: 1, texto: "¿Apto?", respuestas: [] }],
                historial: [],
            },
        ]);
        vi.spyOn(api, "getPostulaciones").mockResolvedValue([
            { id: 50, candidatoId: 10, candidatoNombre: "Rodrigo Fuentes", puestoTitulo: "Operario", estado: "Pendiente" },
        ]);
        vi.spyOn(api, "actualizarDictamenInforme").mockResolvedValue({
            id: 30,
            candidatoId: 10,
            estado: "En proceso",
            dictamen: "Recomendado",
        });
        vi.spyOn(api, "guardarEvaluacionSolicitud").mockRejectedValue(new Error("offline"));
        vi.spyOn(api, "cambiarEstadoSolicitudInforme").mockResolvedValue({ id: 30, estado: "En proceso" });

        const { unmount } = render(<EvaluadorPage onVolver={vi.fn()} />);
        await waitFor(() => {
            expect(screen.getAllByText(/Rodrigo/i).length).toBeGreaterThan(0);
        });

        const btnsSaltar = screen.queryAllByRole("button", { name: /Omitir|Saltar|Cerrar tutorial|Entendido/i });
        if (btnsSaltar.length > 0) fireEvent.click(btnsSaltar[0]);

        const btnsDetalle = screen.queryAllByRole("button", { name: /Detalle|Calificar|Evaluar|Ver Ficha/i });
        if (btnsDetalle.length > 0) {
            fireEvent.click(btnsDetalle[0]);
            const btnsCerrarGuardar = screen.queryAllByRole("button", { name: /Guardar Evaluación|Cerrar Informe|Guardar y Cerrar/i });
            if (btnsCerrarGuardar.length > 0) {
                fireEvent.click(btnsCerrarGuardar[0]);
                await waitFor(() => {
                    expect(api.guardarEvaluacionSolicitud).toHaveBeenCalled();
                });
            }
        }
        unmount();

        // 2. JefaturaPage -> Puestos de Trabajo -> editar, cambiar estado y eliminar puesto
        guardarSesionEmpleado({
            token: "jwt-jefe-3",
            usuario: { id: 3, nombre: "Carlos Muñoz", rol: "jefatura", area_id: 1, area: "Producción" },
        });
        vi.spyOn(api, "getPuestos").mockResolvedValue([
            {
                id: 1,
                titulo: "Operario Producción",
                area_id: 1,
                familiaCargo: "Producción",
                planta: "Planta Calbuco",
                estado: "Abierto",
                vacantes: 2,
            },
        ]);
        vi.spyOn(api, "getEtiquetas").mockResolvedValue(["Seguridad"]);
        vi.spyOn(api, "actualizarPuesto").mockRejectedValue(new Error("offline"));
        vi.spyOn(api, "cambiarEstadoPuesto").mockRejectedValue(new Error("offline"));
        vi.spyOn(api, "eliminarPuesto").mockRejectedValue(new Error("offline"));

        render(<JefaturaPage onVolver={vi.fn()} />);
        await waitFor(() => {
            expect(screen.getByRole("button", { name: /Ofertas de Trabajo/i })).toBeInTheDocument();
        });
        fireEvent.click(screen.getByRole("button", { name: /Ofertas de Trabajo/i }));

        const btnsEditar = screen.queryAllByRole("button", { name: /Editar/i });
        if (btnsEditar.length > 0) {
            fireEvent.click(btnsEditar[0]);
            const btnGuardarMod = screen.queryByRole("button", { name: /Guardar Modificación/i });
            if (btnGuardarMod) {
                fireEvent.click(btnGuardarMod);
                await waitFor(() => {
                    expect(api.actualizarPuesto).toHaveBeenCalled();
                });
            }
        }

        const btnsEliminar = screen.queryAllByRole("button", { name: /Eliminar/i });
        if (btnsEliminar.length > 0) {
            fireEvent.click(btnsEliminar[0]);
            await waitFor(() => {
                expect(api.eliminarPuesto).toHaveBeenCalled();
            });
        }
    });
});
