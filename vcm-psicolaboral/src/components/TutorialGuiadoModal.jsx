/**
 * Tutorial Guiado Interactivo para Nuevos Usuarios Internos (Req. 15 EFT)
 * Recorrido introductorio adaptado al rol (Analista, Evaluador o Jefatura)
 * que explica navegación, funciones principales, Kanban, carpetas privadas y controles.
 */
import { useState } from "react";
import Icono from "./Icono.jsx";

const PASOS_POR_ROL = {
    analista: [
        {
            titulo: "Bienvenido(a) al Panel de Analista de Reclutamiento",
            descripcion:
                "Desde esta vista centralizas las postulaciones recibidas desde el portal público, mantienes actualizados los datos de candidatos y coordinas las evaluaciones psicolaborales.",
            tips: [
                "Revisa los indicadores superiores para identificar solicitudes pendientes y procesos activos.",
                "Cada postulación genera automáticamente una carpeta privada única con el CV en formato PDF.",
            ],
        },
        {
            titulo: "Tablero Kanban y Seguimiento del Flujo",
            descripcion:
                "Utiliza la pestaña 'Tablero Kanban' para visualizar y mover candidatos entre Pendiente → En proceso → Finalizada con persistencia en base de datos y notificación automática por correo.",
            tips: [
                "Filtra por evaluador o planta para detectar rápidamente casos atrasados.",
                "Abre cualquier tarjeta con 'Ver ficha' para consultar su trazabilidad y carpeta privada.",
            ],
        },
        {
            titulo: "Calendario, Google Meet y Asistencia IA",
            descripcion:
                "En 'Calendario y Citaciones' puedes agendar o reprogramar entrevistas sincronizadas con Google Calendar y Google Meet, enviando invitaciones al candidato y al evaluador.",
            tips: [
                "En la ficha del postulante dispones del Asistente IA orientativo (siempre bajo revisión humana, sin descarte automático).",
                "Responde oportunamente las consultas de Jefatura en 'Informes de Candidatos'.",
            ],
        },
    ],
    evaluador: [
        {
            titulo: "Bienvenido(a) al Panel de Evaluador Psicolaboral",
            descripcion:
                "Aquí gestionas las entrevistas psicolaborales, emites dictámenes oficiales, registras fortalezas/debilidades y documentas las anotaciones autorizadas de cada entrevista.",
            tips: [
                "Tu perfil es el único habilitado para emitir o modificar dictámenes psicolaborales oficiales.",
                "Todo cambio queda registrado automáticamente en la pestaña 'Trazabilidad'.",
            ],
        },
        {
            titulo: "Ficha Unificada, Carpeta Privada y Transcripción",
            descripcion:
                "Al abrir un candidato accedes en una sola ventana al perfil completo, CV privado, evaluación técnica, consultas de jefatura, transcripción autorizada y Asistente IA.",
            tips: [
                "Para guardar anotaciones o transcripción en tiempo real debes confirmar la autorización explícita del postulante.",
                "El Asistente IA sugiere preguntas y afinidad orientativa, nunca realiza descarte automático.",
            ],
        },
        {
            titulo: "Tablero Kanban y Agenda Google Calendar / Meet",
            descripcion:
                "Coordina tus entrevistas en 'Calendario y Citaciones' con enlaces Meet y gestiona tus procesos en curso desde el 'Tablero Kanban'.",
            tips: [
                "Al cerrar un informe psicolaboral, el respaldo JSON se guarda automáticamente en la carpeta privada de la postulación.",
            ],
        },
    ],
    jefatura: [
        {
            titulo: "Bienvenido(a) al Panel de Jefatura de Área",
            descripcion:
                "Tu vista está segregada automáticamente a tu área operativa. Puedes gestionar ofertas laborales, supervisar indicadores y formular consultas sobre los candidatos.",
            tips: [
                "Tu acceso a evaluaciones y Kanban es de solo consulta para resguardar la independencia del dictamen psicolaboral.",
                "Revisa el panel de indicadores para monitorear carga por evaluador y alertas de casos atrasados (> 7 días).",
            ],
        },
        {
            titulo: "Gestión Completa de Ofertas Laborales",
            descripcion:
                "En 'Ofertas de Trabajo' puedes crear, editar, guardar en borrador, publicar, pausar o cerrar vacantes de tu área, manteniendo historial transparente de modificaciones.",
            tips: [
                "Solo las ofertas en estado 'Abierto' son visibles en el portal público de postulantes.",
            ],
        },
        {
            titulo: "Informes, Trazabilidad y Carpeta Privada",
            descripcion:
                "En 'Informes de Candidatos' solicita aclaraciones a analistas y evaluadores con nivel de urgencia y fecha límite, y consulta el historial completo de cada proceso.",
            tips: [
                "Puedes volver a abrir este tutorial en cualquier momento desde el botón 'Tutorial' en la barra superior.",
            ],
        },
    ],
};

function obtenerClaveTutorialRol(rol) {
    return `aqua_tutorial_guiado_visto_${rol || "interno"}`;
}

export default function TutorialGuiadoModal({ isOpen, rol = "analista", onCerrar }) {
    const pasos = PASOS_POR_ROL[rol] || PASOS_POR_ROL.analista;
    const [indice, setIndice] = useState(0);

    if (!isOpen) return null;

    const pasoActual = pasos[indice] || pasos[0];
    const esUltimo = indice === pasos.length - 1;

    const finalizar = () => {
        try {
            localStorage.setItem(obtenerClaveTutorialRol(rol), "true");
        } catch {
            // Ignorar si no hay localStorage
        }
        setIndice(0);
        onCerrar();
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="tutorial-guiado-titulo"
            style={{
                position: "fixed",
                inset: 0,
                backgroundColor: "rgba(15, 23, 42, 0.6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "16px",
                zIndex: 1300,
            }}
            onClick={finalizar}
        >
            <div
                style={{
                    backgroundColor: "#ffffff",
                    borderRadius: "12px",
                    maxWidth: "560px",
                    width: "100%",
                    boxShadow: "0 20px 45px rgba(0,0,0,0.25)",
                    overflow: "hidden",
                }}
                onClick={(e) => e.stopPropagation()}
            >
                <div
                    style={{
                        backgroundColor: "#0b3b60",
                        color: "#ffffff",
                        padding: "18px 22px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                    }}
                >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <Icono nombre="help" size={20} color="#ffffff" />
                        <div>
                            <div style={{ fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.8px", opacity: 0.85 }}>
                                Recorrido Guiado · Paso {indice + 1} de {pasos.length}
                            </div>
                            <h3 id="tutorial-guiado-titulo" style={{ margin: 0, fontSize: "17px", fontWeight: "700" }}>
                                {pasoActual.titulo}
                            </h3>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={finalizar}
                        aria-label="Cerrar tutorial"
                        style={{
                            background: "transparent",
                            border: "none",
                            color: "#ffffff",
                            fontSize: "20px",
                            cursor: "pointer",
                            lineHeight: 1,
                        }}
                    >
                        ×
                    </button>
                </div>

                <div style={{ padding: "22px" }}>
                    <p style={{ margin: "0 0 14px", fontSize: "14px", lineHeight: 1.6, color: "#334155" }}>
                        {pasoActual.descripcion}
                    </p>

                    <div
                        style={{
                            backgroundColor: "#f0f9ff",
                            border: "1px solid #bae6fd",
                            borderRadius: "8px",
                            padding: "12px 14px",
                        }}
                    >
                        <strong style={{ fontSize: "12.5px", color: "#0369a1", display: "block", marginBottom: "6px" }}>
                            Puntos clave para tu gestión:
                        </strong>
                        <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13px", color: "#0c4a6e", lineHeight: 1.55 }}>
                            {pasoActual.tips.map((tip, idx) => (
                                <li key={idx} style={{ marginBottom: "4px" }}>{tip}</li>
                            ))}
                        </ul>
                    </div>

                    {/* Indicadores de progreso */}
                    <div style={{ display: "flex", justifyContent: "center", gap: "6px", marginTop: "18px" }}>
                        {pasos.map((_, i) => (
                            <span
                                key={i}
                                style={{
                                    width: i === indice ? "24px" : "8px",
                                    height: "8px",
                                    borderRadius: "999px",
                                    backgroundColor: i === indice ? "#0e97b3" : "#cbd5e1",
                                    transition: "all 0.2s",
                                }}
                            />
                        ))}
                    </div>
                </div>

                <div
                    style={{
                        padding: "14px 22px",
                        backgroundColor: "#f8fafc",
                        borderTop: "1px solid #e2e8f0",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                    }}
                >
                    <button
                        type="button"
                        className="btn btn-sm btn-link text-secondary"
                        onClick={finalizar}
                    >
                        Omitir recorrido
                    </button>

                    <div style={{ display: "flex", gap: "8px" }}>
                        {indice > 0 && (
                            <button
                                type="button"
                                className="btn btn-sm btn-outline-secondary"
                                onClick={() => setIndice((i) => Math.max(0, i - 1))}
                            >
                                Anterior
                            </button>
                        )}
                        {esUltimo ? (
                            <button
                                type="button"
                                className="btn btn-sm btn-primary"
                                style={{ backgroundColor: "#0b3b60", borderColor: "#0b3b60" }}
                                onClick={finalizar}
                            >
                                Entendido, comenzar
                            </button>
                        ) : (
                            <button
                                type="button"
                                className="btn btn-sm btn-primary"
                                style={{ backgroundColor: "#0e97b3", borderColor: "#0e97b3" }}
                                onClick={() => setIndice((i) => Math.min(pasos.length - 1, i + 1))}
                            >
                                Siguiente →
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
