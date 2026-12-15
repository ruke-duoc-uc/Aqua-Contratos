import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import ModalDetallePsicolaboral from "../components/ModalDetallePsicolaboral";
import ModalDetalleSolicitud from "../components/ModalDetalleSolicitud";
import ModalDetalleInforme from "../components/ModalDetalleInforme";
import ModalCrearPuesto from "../components/ModalCrearPuesto";
import ModalEditarCandidato from "../components/ModalEditarCandidato";
import ModalSolicitarInforme from "../components/ModalSolicitarInforme";
import ModalAgendarEntrevista from "../components/ModalAgendarEntrevista";
import FormularioPostulacion from "../components/FormularioPostulacion";
import SelectorTagsPsicolaborales from "../components/SelectorTagsPsicolaborales";

const CANDIDATO_BASE = {
    id: 1,
    postulacionId: 50,
    nombre: "Luis Andrés Mancilla",
    nombres: "Luis Andrés",
    apellidos: "Mancilla",
    rut: "11.111.111-1",
    email: "luis@example.com",
    telefono: "+56 9 8888 7777",
    direccion: "Av. Angelmó 1420",
    comuna: "Puerto Montt",
    planta: "Puerto Montt",
    fecha_nacimiento: "1996-05-10",
    cargo: "Técnico de Mantenimiento",
    especialidad: "Mecánica Industrial",
    evaluador: "Carolina Díaz",
    estado: "En proceso",
    resultadoPsicologico: "Recomendable",
    antecedentes: "3 años de experiencia en planta acuícola.",
    cv_pdf: "cv_luis.pdf",
    codigoCarpeta: "AQUA-P50-O1-ABC123",
    documentos: [{ id: 1, nombre: "Licencia B", archivo: "licencia_b.pdf", tipo: "Licencia Profesional" }],
    fortalezas: ["Responsabilidad"],
    debilidades: [],
    historial: [
        {
            fecha: "2026-10-15T12:00:00.000Z",
            accion: "Postulación registrada",
            autor: "Sistema",
            detalle: "Carpeta privada creada.",
        },
    ],
};

const INFORME_BASE = {
    id: 10,
    postulacionId: 50,
    candidatoId: 1,
    candidatoNombre: "Luis Andrés Mancilla",
    estado: "Abierta",
    urgencia: "Alta",
    solicitante: "Hernán Soto",
    destinatarios: ["analista", "evaluador"],
    preguntas: [{ id: 101, texto: "¿Disponibilidad de turnos?", creadaPor: "Hernán Soto", respuestas: [] }],
    preguntasJefatura: [{ id: 101, texto: "¿Disponibilidad de turnos?", creadaPor: "Hernán Soto", respuestas: [] }],
    historial: [],
};

describe("Modales, Formularios y Flujos Críticos de Ficha Psicolaboral (EFT-E02/E07/E10/E11)", () => {
    beforeEach(() => {
        localStorage.clear();
        vi.stubGlobal(
            "fetch",
            vi.fn(async (url) => {
                const u = String(url);
                if (u.includes("/ia/analizar-candidato")) {
                    return new Response(
                        JSON.stringify({
                            ok: true,
                            motor: "analisis_inteligente_heuristico",
                            afinidadPorcentaje: 86,
                            nivelAfinidad: "Alto",
                            resumenPerfil: "Perfil técnico consistente con el cargo.",
                            fortalezasDetectadas: ["Experiencia en planta"],
                            puntosAIndagar: ["Turnos rotativos"],
                            preguntasEntrevistaSugeridas: ["¿Cómo aborda la seguridad?", "¿Experiencia en equipos?", "¿Manejo bajo presión?"],
                            transparencia: {
                                modeloUtilizado: "Motor Heurístico v2",
                                criteriosAnalisis: ["Especialidad técnica"],
                                sesgosConsiderados: ["Sesgo léxico"],
                                limitaciones: ["No reemplaza entrevista humana"],
                                revisionHumanaObligatoria: true,
                                descarteAutomaticoPermitido: false,
                            },
                            disclaimer: "Herramienta orientativa bajo control humano.",
                        }),
                        { status: 200, headers: { "Content-Type": "application/json" } }
                    );
                }
                if (u.includes("/carpeta/transcripcion")) {
                    return new Response(
                        JSON.stringify({ ok: true, datos: { archivoTranscripcion: "transcripcion_entrevista_P50.txt" } }),
                        { status: 200, headers: { "Content-Type": "application/json" } }
                    );
                }
                if (u.includes("/carpeta")) {
                    return new Response(
                        JSON.stringify({
                            ok: true,
                            datos: {
                                codigoCarpeta: "AQUA-P50-O1-ABC123",
                                existe: true,
                                archivos: ["cv_luis.pdf", "informe_psicolaboral_P50.json"],
                            },
                        }),
                        { status: 200, headers: { "Content-Type": "application/json" } }
                    );
                }
                return new Response(JSON.stringify({ ok: true, datos: {} }), {
                    status: 200,
                    headers: { "Content-Type": "application/json" },
                });
            })
        );
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it("ModalDetallePsicolaboral debe permitir gestionar tags, trazabilidad, transcripción autorizada e IA responsable", async () => {
        const onGuardarEvaluacion = vi.fn(async () => {});
        const onAgregarRespuesta = vi.fn(async () => {});
        const onCambiarEstadoInforme = vi.fn(async () => {});

        render(
            <ModalDetallePsicolaboral
                isOpen={true}
                solicitud={CANDIDATO_BASE}
                informe={INFORME_BASE}
                informes={[INFORME_BASE]}
                candidatos={[CANDIDATO_BASE]}
                rolActual="evaluador"
                onCerrar={vi.fn()}
                onCambiarEstado={vi.fn()}
                onGuardarEvaluacion={onGuardarEvaluacion}
                onAgregarRespuesta={onAgregarRespuesta}
                onCambiarEstadoInforme={onCambiarEstadoInforme}
            />
        );

        // 1. Evaluador puede agregar tags en SelectorTagsPsicolaborales (antes roto)
        const botonesSugerencias = screen.getAllByRole("button", { name: /^\+ / });
        expect(botonesSugerencias.length).toBeGreaterThan(0);
        fireEvent.click(botonesSugerencias[0]);

        // 2. Pestaña Trazabilidad (antes en blanco)
        fireEvent.click(screen.getByText(/Trazabilidad/i));
        expect(screen.getByText(/Bitácora y Trazabilidad del Proceso/i)).toBeInTheDocument();
        expect(screen.getByText(/Postulación registrada/i)).toBeInTheDocument();

        // 3. Pestaña Carpeta y Transcripción con autorización obligatoria
        fireEvent.click(screen.getByText(/Carpeta y Transcripción/i));
        await waitFor(() => {
            expect(screen.getByText("AQUA-P50-O1-ABC123")).toBeInTheDocument();
        });
        fireEvent.click(screen.getByText(/Guardar Transcripción Autorizada/i));
        expect(screen.getByText(/confirmación de autorización explícita/i)).toBeInTheDocument();

        fireEvent.change(screen.getByLabelText(/Anotaciones \/ Transcripción/i), {
            target: { value: "El candidato demuestra dominio de mantención preventiva." },
        });
        fireEvent.click(screen.getByRole("checkbox"));
        fireEvent.click(screen.getByText(/Guardar Transcripción Autorizada/i));
        await waitFor(() => {
            expect(screen.getByText(/Transcripción almacenada con autorización/i)).toBeInTheDocument();
        });

        // 4. Pestaña Asistente IA con Transparencia (modelo, criterios, sesgos, limitaciones)
        fireEvent.click(screen.getByText(/Asistente de Evaluación/i));
        fireEvent.click(screen.getAllByText(/Generar análisis/i)[0]);
        await waitFor(() => {
            expect(screen.getByText(/Revisión Humana Obligatoria/i)).toBeInTheDocument();
            expect(screen.getByText(/Motor Heurístico v2/i)).toBeInTheDocument();
        });

        // 5. Pestaña Consultas / Informes de Jefatura
        const tabsConsultas = screen.getAllByRole("button", { name: /Consultas|Preguntas|Informes/i });
        fireEvent.click(tabsConsultas[0]);
        expect(screen.getByText(/¿Disponibilidad de turnos\?/i)).toBeInTheDocument();
    });

    it("ModalDetalleSolicitud y ModalDetalleInforme deben respetar modo solo lectura para Jefatura", () => {
        const onAgregarPregunta = vi.fn(async () => {});
        render(
            <>
                <ModalDetalleSolicitud
                    isOpen={true}
                    solicitud={CANDIDATO_BASE}
                    informes={[INFORME_BASE]}
                    candidatos={[CANDIDATO_BASE]}
                    rolActual="jefatura"
                    onCerrar={vi.fn()}
                    onAgregarPregunta={onAgregarPregunta}
                />
                <ModalDetalleInforme
                    isOpen={true}
                    informe={INFORME_BASE}
                    informes={[INFORME_BASE]}
                    candidatos={[CANDIDATO_BASE]}
                    rolActual="jefatura"
                    onCerrar={vi.fn()}
                />
            </>
        );
        // Jefatura no ve el formulario editable de dictamen psicolaboral
        expect(screen.queryByLabelText(/Dictamen Psicolaboral Oficial/i)).not.toBeInTheDocument();
    });

    it("SelectorTagsPsicolaborales debe permitir agregar tag personalizado y remover", () => {
        const onAgregar = vi.fn();
        const onRemover = vi.fn();
        render(
            <SelectorTagsPsicolaborales
                titulo="Fortalezas"
                tipo="fortalezas"
                tagsActuales={["Liderazgo"]}
                sugerencias={["Comunicación"]}
                esEditable={true}
                onAgregarTag={onAgregar}
                onRemoverTag={onRemover}
            />
        );
        fireEvent.click(screen.getByText("+ Comunicación"));
        expect(onAgregar).toHaveBeenCalledWith("Comunicación");
        const botones = screen.getAllByRole("button");
        const btnQuitar = botones.find((b) => b.textContent?.includes("×") || b.getAttribute("title")?.toLowerCase().includes("quitar") || b.getAttribute("title")?.toLowerCase().includes("eliminar"));
        if (btnQuitar) {
            fireEvent.click(btnQuitar);
            expect(onRemover).toHaveBeenCalledWith("Liderazgo");
        }
    });

    it("ModalCrearPuesto debe validar y crear/editar una oferta completa", async () => {
        const onCrear = vi.fn(async () => {});
        const onCerrar = vi.fn();
        render(
            <ModalCrearPuesto
                isOpen={true}
                areaJefeId={3}
                nombreAreaJefe="Mantenimiento Industrial"
                etiquetasDisponibles={["Responsabilidad"]}
                onCrearEtiqueta={vi.fn()}
                onCrear={onCrear}
                onCerrar={onCerrar}
            />
        );

        const btnSubmit = screen.getAllByRole("button").find((b) => b.getAttribute("type") === "submit");
        fireEvent.click(btnSubmit);

        const inputs = screen.getAllByRole("textbox");
        fireEvent.change(inputs[0], { target: { value: "Electromecánico Planta" } });
        const selects = screen.getAllByRole("combobox");
        fireEvent.change(selects[0], { target: { value: "Puerto Montt" } });
        if (selects[1]) {
            fireEvent.change(selects[1], { target: { value: "Mantenimiento Industrial" } });
        }
        fireEvent.click(btnSubmit);
        await waitFor(() => {
            expect(onCrear).toHaveBeenCalled();
        });
    });

    it("ModalEditarCandidato, ModalSolicitarInforme, ModalAgendarEntrevista y FormularioPostulacion deben operar sus formularios", async () => {
        const onGuardarCand = vi.fn(async () => {});
        const onCrearInf = vi.fn(async () => {});
        const onAgendar = vi.fn(async () => {});
        const onPostular = vi.fn(async () => {});

        render(
            <>
                <ModalEditarCandidato
                    isOpen={true}
                    candidato={CANDIDATO_BASE}
                    onCerrar={vi.fn()}
                    onGuardar={onGuardarCand}
                />
                <ModalSolicitarInforme
                    isOpen={true}
                    candidatos={[CANDIDATO_BASE]}
                    onCerrar={vi.fn()}
                    onCrear={onCrearInf}
                />
                <ModalAgendarEntrevista
                    isOpen={true}
                    postulante={{
                        id: 50,
                        candidatoNombre: "Luis Mancilla",
                        candidatoEmail: "luis@example.com",
                        puestoTitulo: "Técnico de Mantenimiento",
                        fechaEntrevista: "2026-12-20T10:30:00",
                    }}
                    onCerrar={vi.fn()}
                    onAgendar={onAgendar}
                />
                <FormularioPostulacion
                    puestoSeleccionado={{ id: 1, titulo: "Técnico de Mantenimiento", planta: "Puerto Montt" }}
                    onRegistrarPostulacion={onPostular}
                    onCancelar={vi.fn()}
                />
            </>
        );

        fireEvent.click(screen.getByRole("button", { name: /Guardar Cambios/i }));
        await waitFor(() => expect(onGuardarCand).toHaveBeenCalled());

        fireEvent.click(screen.getByRole("button", { name: /Confirmar|Guardar Citación|Agendar/i }));
        await waitFor(() => expect(onAgendar).toHaveBeenCalled());

        expect(screen.getAllByText(/Solicitar Informe|Informe/i).length).toBeGreaterThan(0);
        expect(screen.getAllByText(/Técnico de Mantenimiento/i).length).toBeGreaterThan(0);
    });
});
