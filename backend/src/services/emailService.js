/**
 * Servicio de notificaciones por correo electrónico (Resend · EFT-E08)
 *
 * Centraliza los envíos verificables de correo electrónico del flujo:
 *   1. Confirmación al postulante al registrar su postulación (sin adjuntar CV).
 *   2. Aviso de nueva postulación al analista (CORREO_INFORME).
 *   3. Citación y reprogramación de entrevistas (con enlace Google Meet y Calendar).
 *   4. Notificaciones de asignación de evaluador, avance de estado y cierre / decisión final respetuosa.
 *
 * Cada intento queda registrado de forma persistente en BD (resultados y errores)
 * sin exponer claves API ni adjuntar archivos privados.
 */
import { dataStore } from "../data/dataStore.js";

let clienteResend = null;
let apiKeyActiva = null;

/** Escapa caracteres HTML para evitar inyección en plantillas de correo */
export function escaparHtml(valor = "") {
    return String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function sanitizarUrlSegura(url = "") {
    const limpia = String(url || "").trim();
    if (/^https?:\/\//i.test(limpia)) return escaparHtml(limpia);
    return "";
}

/** Crea o renueva el cliente de Resend si la API key cambió en el entorno. */
async function obtenerCliente() {
    const apiKey = (process.env.RESEND_API_KEY || "").trim();
    if (!apiKey) {
        clienteResend = null;
        apiKeyActiva = null;
        return null;
    }
    if (!clienteResend || apiKeyActiva !== apiKey) {
        try {
            const { Resend } = await import("resend");
            clienteResend = new Resend(apiKey);
            apiKeyActiva = apiKey;
        } catch {
            console.warn("[correo] Paquete 'resend' no instalado: se omiten correos.");
            return null;
        }
    }
    return clienteResend;
}

function remitente() {
    return process.env.RESEND_FROM || "AquaChile Reclutamiento <onboarding@resend.dev>";
}

async function registrarLogSeguro(payload) {
    try {
        await dataStore.registrarNotificacionCorreo(payload);
    } catch (err) {
        console.warn("[correo] No se pudo persistir el log de notificación:", err.message);
    }
}

/**
 * Envía un correo individual vía Resend (o registra simulación controlada si falta API key)
 * y persiste siempre el resultado o error en base de datos.
 */
async function despacharCorreo({
    tipo,
    evento,
    destinatario,
    asunto,
    texto,
    html,
    postulacionId = null,
    candidatoId = null,
}) {
    const destino = String(destinatario || "").trim();
    if (!destino || !destino.includes("@")) {
        const motivo = "Destinatario sin correo electrónico válido.";
        await registrarLogSeguro({
            tipo,
            evento,
            destinatario: destino,
            asunto,
            estado: "omitido",
            modo: "sin_email",
            error: motivo,
            postulacionId,
            candidatoId,
        });
        return { ok: false, modo: "sin_email", mensaje: motivo };
    }

    const resend = await obtenerCliente();
    if (!resend) {
        const mensaje = `Notificación registrada para ${destino} (modo desarrollo sin RESEND_API_KEY).`;
        console.log(`[correo] (Simulación / Desarrollo) ${tipo} -> ${destino} | Asunto: ${asunto}`);
        await registrarLogSeguro({
            tipo,
            evento,
            destinatario: destino,
            asunto,
            estado: "simulacion",
            modo: "simulacion",
            postulacionId,
            candidatoId,
        });
        return { ok: true, modo: "simulacion", mensaje };
    }

    try {
        const respuesta = await resend.emails.send({
            from: remitente(),
            to: destino,
            subject: asunto,
            text: texto,
            html,
        });

        if (respuesta?.error) {
            const msgError = respuesta.error.message || "Error devuelto por Resend";
            console.warn(`[correo] Error de Resend (${tipo}):`, msgError);
            await registrarLogSeguro({
                tipo,
                evento,
                destinatario: destino,
                asunto,
                estado: "error",
                modo: "error_resend",
                error: msgError,
                postulacionId,
                candidatoId,
            });
            return { ok: false, modo: "error_resend", mensaje: msgError };
        }

        const resendId = respuesta?.data?.id || null;
        console.log(`[correo] Correo enviado vía Resend (${tipo}) a ${destino} (ID: ${resendId})`);
        await registrarLogSeguro({
            tipo,
            evento,
            destinatario: destino,
            asunto,
            estado: "enviado",
            modo: "enviado",
            resendId,
            postulacionId,
            candidatoId,
        });
        return { ok: true, modo: "enviado", id: resendId };
    } catch (error) {
        console.warn(`[correo] Excepción al enviar correo (${tipo}):`, error.message);
        await registrarLogSeguro({
            tipo,
            evento,
            destinatario: destino,
            asunto,
            estado: "error",
            modo: "error_red",
            error: error.message,
            postulacionId,
            candidatoId,
        });
        return { ok: false, modo: "error_red", mensaje: error.message };
    }
}

function envolverPlantillaHtml({ titulo, subtitulo, cuerpoHtml }) {
    return `
<div style="font-family: Arial, sans-serif; color: #212529; max-width: 600px; margin: 0 auto; border: 1px solid #e9ecef; border-radius: 8px; overflow: hidden;">
    <div style="background-color: #0b3b60; color: white; padding: 22px; text-align: center;">
        <h2 style="margin: 0; font-size: 20px;">AquaChile · ${escaparHtml(titulo)}</h2>
        <p style="margin: 6px 0 0; font-size: 13px; opacity: 0.9;">${escaparHtml(subtitulo || "Gestión de Personas y Evaluación Psicolaboral")}</p>
    </div>
    <div style="padding: 24px;">
        ${cuerpoHtml}
    </div>
    <div style="background-color: #f1f3f5; padding: 14px; text-align: center; font-size: 11px; color: #868e96;">
        AquaChile S.A. · Puerto Montt, Chile · Correo generado automáticamente por el sistema Aqua-Contratos (sin adjuntos privados)
    </div>
</div>`;
}

function textoConfirmacion({ nombre, cargo, codigoCarpeta }) {
    return [
        `Estimado(a) ${nombre || "Postulante"}:`,
        "",
        `Confirmamos la recepción exitosa de su postulación para el cargo de ${cargo}.`,
        codigoCarpeta ? `Código de seguimiento de su carpeta privada: ${codigoCarpeta}` : null,
        "",
        "Sus antecedentes y currículum fueron resguardados de forma privada. Nuestro equipo revisará su postulación y le notificará oportunamente los siguientes pasos.",
        "",
        "Atentamente,",
        "Equipo de Reclutamiento y Selección · AquaChile",
    ]
        .filter((l) => l !== null)
        .join("\n");
}

function htmlConfirmacion({ nombre, cargo, codigoCarpeta }) {
    return envolverPlantillaHtml({
        titulo: "Confirmación de Postulación",
        cuerpoHtml: `
        <p style="font-size: 15px;">Estimado(a) <strong>${escaparHtml(nombre || "Postulante")}</strong>,</p>
        <p style="font-size: 14px; line-height: 1.5;">
            Confirmamos la recepción exitosa de su postulación para el cargo de <strong>${escaparHtml(cargo)}</strong>.
        </p>
        <div style="background-color: #f8f9fa; border-left: 4px solid #0b3b60; padding: 14px; margin: 18px 0; border-radius: 4px; font-size: 14px;">
            <p style="margin: 4px 0;"><strong>Cargo postulado:</strong> ${escaparHtml(cargo)}</p>
            ${codigoCarpeta ? `<p style="margin: 4px 0;"><strong>Código de expediente privado:</strong> <code>${escaparHtml(codigoCarpeta)}</code></p>` : ""}
            <p style="margin: 4px 0;"><strong>Estado inicial:</strong> Postulación recibida</p>
        </div>
        <p style="font-size: 13px; color: #495057; line-height: 1.5;">
            Su currículum quedó resguardado en una carpeta privada con acceso restringido a personal autorizado. Le notificaremos por este medio cada avance relevante del proceso.
        </p>`,
    });
}

function textoAvisoAnalista({ nombre, email, rut, cargo, codigoCarpeta }) {
    return [
        "Estimado(a) Analista de Reclutamiento,",
        "",
        `Se ha registrado una nueva postulación para el cargo de ${cargo}.`,
        "",
        "Resumen de la postulación (sin adjuntar CV por privacidad):",
        `- Postulante: ${nombre}`,
        `- RUT: ${rut || "No informado"}`,
        `- Correo de contacto: ${email || "No informado"}`,
        codigoCarpeta ? `- Carpeta privada asignada: ${codigoCarpeta}` : null,
        "",
        "Por favor ingrese a la plataforma Aqua-Contratos con su cuenta corporativa para revisar el expediente y gestionar la evaluación psicolaboral.",
    ]
        .filter((l) => l !== null)
        .join("\n");
}

function htmlAvisoAnalista({ nombre, email, rut, cargo, codigoCarpeta }) {
    return envolverPlantillaHtml({
        titulo: "Nueva Postulación Recibida",
        cuerpoHtml: `
        <p style="font-size: 15px;">Estimado(a) <strong>Analista de Reclutamiento</strong>,</p>
        <p style="font-size: 14px; line-height: 1.5;">
            Se registró una nueva postulación para el cargo de <strong>${escaparHtml(cargo)}</strong>.
        </p>
        <div style="background-color: #f8f9fa; border-left: 4px solid #e8590c; padding: 14px; margin: 18px 0; border-radius: 4px; font-size: 14px;">
            <p style="margin: 4px 0;"><strong>Postulante:</strong> ${escaparHtml(nombre)}</p>
            <p style="margin: 4px 0;"><strong>RUT:</strong> ${escaparHtml(rut || "No informado")}</p>
            <p style="margin: 4px 0;"><strong>Correo de contacto:</strong> ${escaparHtml(email || "No informado")}</p>
            ${codigoCarpeta ? `<p style="margin: 4px 0;"><strong>Carpeta privada:</strong> <code>${escaparHtml(codigoCarpeta)}</code></p>` : ""}
        </div>
        <p style="font-size: 13px; color: #495057;">
            Por resguardo de datos personales, el currículum no se adjunta en este correo. Puede consultarlo directamente desde la plataforma autenticada.
        </p>`,
    });
}

/**
 * Envía la confirmación al postulante y el aviso al analista al registrar una postulación.
 */
export async function enviarCorreosPostulacion(datos) {
    const {
        nombre,
        email,
        rut,
        cargo,
        codigoCarpeta,
        postulacionId = null,
        candidatoId = null,
    } = datos || {};
    const cargoTexto = cargo || "el cargo publicado";
    const destinatarioInforme = (process.env.CORREO_INFORME || "").trim();

    const enviados = [];
    const errores = [];
    const detalle = [];

    if (email) {
        const resPostulante = await despacharCorreo({
            tipo: "confirmacion-postulante",
            evento: "nueva_postulacion",
            destinatario: email,
            asunto: `Confirmación de Postulación · ${cargoTexto} - AquaChile`,
            texto: textoConfirmacion({ nombre, cargo: cargoTexto, codigoCarpeta }),
            html: htmlConfirmacion({ nombre, cargo: cargoTexto, codigoCarpeta }),
            postulacionId,
            candidatoId,
        });
        detalle.push({ tipo: "confirmacion-postulante", ...resPostulante });
        if (resPostulante.ok) enviados.push("confirmacion-postulante");
        else errores.push(`confirmacion-postulante: ${resPostulante.mensaje}`);
    } else {
        console.warn("[correo] El postulante no informó email: se omite la confirmación.");
        errores.push("confirmacion-postulante: sin correo del postulante");
    }

    if (destinatarioInforme) {
        const resAnalista = await despacharCorreo({
            tipo: "aviso-analista",
            evento: "nueva_postulacion",
            destinatario: destinatarioInforme,
            asunto: `Nueva Postulación Recibida · ${cargoTexto} - AquaChile`,
            texto: textoAvisoAnalista({ nombre, email, rut, cargo: cargoTexto, codigoCarpeta }),
            html: htmlAvisoAnalista({ nombre, email, rut, cargo: cargoTexto, codigoCarpeta }),
            postulacionId,
            candidatoId,
        });
        detalle.push({ tipo: "aviso-analista", ...resAnalista });
        if (resAnalista.ok) enviados.push("aviso-analista");
        else errores.push(`aviso-analista: ${resAnalista.mensaje}`);
    } else {
        console.warn("[correo] CORREO_INFORME no configurado: se omite el aviso al analista.");
    }

    return { enviados, errores, detalle };
}

/**
 * Plantilla de texto para citación / reprogramación de entrevista
 */
function textoCitacionCandidato({
    nombre,
    cargo,
    fechaEntrevista,
    tipoCitacion,
    planta,
    evaluador,
    enlaceGoogleMeet,
    urlGoogleCalendar,
    observaciones,
    esReprogramacion = false,
}) {
    const esOnline = tipoCitacion === "Entrevistas online";
    const accion = esReprogramacion
        ? "se ha reprogramado su citación a evaluación"
        : "ha sido citado(a) a una evaluación";
    const lineas = [
        `Estimado(a) ${nombre || "Postulante"}:`,
        "",
        `Le informamos que ${accion} en el proceso de selección de AquaChile para el puesto de "${cargo || "Postulante"}".`,
        "",
        "Detalles de la Citación:",
        `- Tipo / Modalidad: ${tipoCitacion || "Entrevista"}`,
        `- Fecha y Hora: ${fechaEntrevista}`,
        evaluador ? `- Evaluador Responsable: ${evaluador}` : null,
        !esOnline && planta ? `- Ubicación: Planta AquaChile (${planta})` : null,
        esOnline && enlaceGoogleMeet ? `- Sala Google Meet (Videollamada): ${enlaceGoogleMeet}` : null,
        observaciones ? `- Indicaciones: ${observaciones}` : null,
        "",
        urlGoogleCalendar
            ? `Puede sincronizar esta cita en su Google Calendar mediante el siguiente enlace:\n${urlGoogleCalendar}\n`
            : null,
        "Por favor conéctese o preséntese puntualmente con su cédula de identidad vigente.",
        "",
        "Atentamente,",
        "Equipo de Reclutamiento y Selección · AquaChile",
    ].filter((l) => l !== null);

    return lineas.join("\n");
}

/**
 * Plantilla HTML con diseño corporativo y valores escapados para la citación
 */
function htmlCitacionCandidato({
    nombre,
    cargo,
    fechaEntrevista,
    tipoCitacion,
    planta,
    evaluador,
    enlaceGoogleMeet,
    urlGoogleCalendar,
    observaciones,
    esReprogramacion = false,
}) {
    const esOnline = tipoCitacion === "Entrevistas online";
    const meetHref = sanitizarUrlSegura(enlaceGoogleMeet);
    const calHref = sanitizarUrlSegura(urlGoogleCalendar);

    return envolverPlantillaHtml({
        titulo: esReprogramacion ? "Reprogramación de Citación" : "Citación Oficial a Entrevista",
        cuerpoHtml: `
        <p style="font-size: 15px;">Estimado(a) <strong>${escaparHtml(nombre || "Postulante")}</strong>,</p>
        <p style="font-size: 14px; line-height: 1.5;">
            ${
                esReprogramacion
                    ? "Le informamos que se ha actualizado el horario de su entrevista para el cargo de"
                    : "Nos complace citarle para continuar su proceso de postulación al cargo de"
            } <strong>${escaparHtml(cargo || "el cargo")}</strong>.
        </p>
        <div style="background-color: #f8f9fa; border-left: 4px solid #e8590c; padding: 16px; margin: 20px 0; border-radius: 4px; font-size: 14px;">
            <p style="margin: 5px 0;"><strong>Tipo de Citación:</strong> ${escaparHtml(tipoCitacion || "Entrevista")}</p>
            <p style="margin: 5px 0;"><strong>Fecha y Hora:</strong> ${escaparHtml(fechaEntrevista)}</p>
            ${evaluador ? `<p style="margin: 5px 0;"><strong>Evaluador(a):</strong> ${escaparHtml(evaluador)}</p>` : ""}
            ${!esOnline && planta ? `<p style="margin: 5px 0;"><strong>Lugar:</strong> Planta AquaChile · ${escaparHtml(planta)}</p>` : ""}
            ${
                esOnline && meetHref
                    ? `<div style="margin-top: 12px; padding-top: 10px; border-top: 1px dashed #ced4da;">
                        <strong>Videollamada Google Meet:</strong><br/>
                        <a href="${meetHref}" target="_blank" rel="noopener noreferrer" style="display: inline-block; margin-top: 6px; background-color: #1a73e8; color: white; padding: 8px 14px; border-radius: 4px; text-decoration: none; font-weight: bold; font-size: 13px;">
                            Unirse a Google Meet
                        </a>
                       </div>`
                    : ""
            }
            ${
                observaciones
                    ? `<p style="margin: 10px 0 0; color: #495057; font-size: 13px;"><em>Instrucciones: ${escaparHtml(observaciones)}</em></p>`
                    : ""
            }
        </div>
        ${
            calHref
                ? `<div style="text-align: center; margin: 22px 0;">
                    <a href="${calHref}" target="_blank" rel="noopener noreferrer" style="background-color: #0b3b60; color: white; text-decoration: none; padding: 10px 18px; border-radius: 5px; font-weight: bold; font-size: 13px; display: inline-block;">
                        Añadir a Google Calendar
                    </a>
                   </div>`
                : ""
        }
        <p style="font-size: 13px; color: #6c757d; line-height: 1.4;">
            Si necesita solicitar un cambio de fecha o indicar alguna observación, puede hacerlo ingresando a su portal de postulante en Aqua-Contratos.
        </p>`,
    });
}

/**
 * Envía el correo de citación o reprogramación al candidato.
 */
export async function enviarCorreoCitacion(datos) {
    const {
        email,
        cargo,
        esReprogramacion = false,
        postulacionId = null,
        candidatoId = null,
    } = datos || {};

    if (!email) {
        console.warn("[correo-citacion] Candidato sin correo registrado: se omite notificación.");
        await registrarLogSeguro({
            tipo: esReprogramacion ? "reprogramacion-citacion" : "citacion-entrevista",
            evento: esReprogramacion ? "reprogramacion_entrevista" : "citacion_entrevista",
            destinatario: "",
            asunto: `Citación a Entrevista - AquaChile · ${cargo || "Postulación"}`,
            estado: "omitido",
            modo: "sin_email",
            error: "Candidato sin correo electrónico.",
            postulacionId,
            candidatoId,
        });
        return { ok: false, modo: "sin_email", mensaje: "Candidato sin correo electrónico." };
    }

    const prefijoAsunto = esReprogramacion ? "Reprogramación de Entrevista" : "Citación a Entrevista";
    const asunto = `${prefijoAsunto} - AquaChile · ${cargo || "Postulación"}`;

    return despacharCorreo({
        tipo: esReprogramacion ? "reprogramacion-citacion" : "citacion-entrevista",
        evento: esReprogramacion ? "reprogramacion_entrevista" : "citacion_entrevista",
        destinatario: email,
        asunto,
        texto: textoCitacionCandidato(datos),
        html: htmlCitacionCandidato(datos),
        postulacionId,
        candidatoId,
    });
}

/**
 * Envía notificaciones respetuosas para eventos clave del flujo interno (EFT-E08 / Req. 7):
 * - asignacion_evaluador: aviso al postulante o evaluador
 * - cambio_estado: avance en el proceso (Pendiente -> En proceso -> Finalizado)
 * - cierre_proceso / decision_final: comunicación respetuosa de cierre, avance o rechazo
 */
export async function enviarCorreoEventoProceso({
    evento = "cambio_estado",
    email,
    nombre = "Postulante",
    cargo = "Postulación AquaChile",
    estadoNuevo = "",
    evaluador = "",
    decisionFinal = "",
    postulacionId = null,
    candidatoId = null,
}) {
    let titulo = "Actualización de Proceso";
    let asunto = `Actualización de tu Postulación · ${cargo} - AquaChile`;
    let cuerpoTexto = "";
    let cuerpoHtml = "";

    if (evento === "asignacion_evaluador") {
        titulo = "Asignación de Evaluador";
        asunto = `Evaluador Asignado · ${cargo} - AquaChile`;
        cuerpoTexto = `Estimado(a) ${nombre}:\n\nLe informamos que su proceso de evaluación psicolaboral para el cargo "${cargo}" ha sido asignado al profesional ${evaluador || "del equipo de selección"}. Pronto recibirá novedades respecto a su entrevista.\n\nAtentamente,\nEquipo de Reclutamiento y Selección · AquaChile`;
        cuerpoHtml = `
            <p style="font-size: 15px;">Estimado(a) <strong>${escaparHtml(nombre)}</strong>,</p>
            <p style="font-size: 14px; line-height: 1.5;">
                Le informamos que su proceso para el cargo de <strong>${escaparHtml(cargo)}</strong> ya cuenta con profesional evaluador asignado: <strong>${escaparHtml(evaluador || "Equipo de Evaluación")}</strong>.
            </p>
            <p style="font-size: 13px; color: #495057;">Pronto le comunicaremos la fecha y modalidad de su evaluación.</p>`;
    } else if (evento === "decision_final" || decisionFinal) {
        const esContratado = String(decisionFinal).toLowerCase() === "contratado";
        titulo = esContratado ? "Resultado Favorable del Proceso" : "Cierre de Proceso de Selección";
        asunto = `${titulo} · ${cargo} - AquaChile`;
        if (esContratado) {
            cuerpoTexto = `Estimado(a) ${nombre}:\n\nNos complace informarle que ha sido seleccionado(a) para el cargo de "${cargo}" en AquaChile. Nuestro equipo de Gestión de Personas se pondrá en contacto con usted para coordinar los pasos de incorporación.\n\nFelicitaciones,\nEquipo de Reclutamiento y Selección · AquaChile`;
            cuerpoHtml = `
                <p style="font-size: 15px;">Estimado(a) <strong>${escaparHtml(nombre)}</strong>,</p>
                <p style="font-size: 14px; line-height: 1.5;">
                    Nos complace comunicarle que ha sido <strong>seleccionado(a)</strong> en el proceso para el cargo de <strong>${escaparHtml(cargo)}</strong>.
                </p>
                <p style="font-size: 13px; color: #495057;">Nuestro equipo se comunicará a la brevedad para coordinar la firma de documentación e inducción.</p>`;
        } else {
            cuerpoTexto = `Estimado(a) ${nombre}:\n\nAgradecemos sinceramente el tiempo e interés demostrado al participar en el proceso de selección para el cargo de "${cargo}" en AquaChile. En esta oportunidad hemos decidido continuar con otros perfiles que se ajustan más específicamente a los requerimientos actuales del cargo.\n\nValoramos su participación y le invitamos a mantenerse atento(a) a futuras oportunidades en nuestro portal laboral.\n\nCordialmente,\nEquipo de Reclutamiento y Selección · AquaChile`;
            cuerpoHtml = `
                <p style="font-size: 15px;">Estimado(a) <strong>${escaparHtml(nombre)}</strong>,</p>
                <p style="font-size: 14px; line-height: 1.5;">
                    Agradecemos sinceramente su tiempo y participación en el proceso de selección para el cargo de <strong>${escaparHtml(cargo)}</strong>.
                </p>
                <p style="font-size: 14px; line-height: 1.5;">
                    En esta oportunidad hemos decidido avanzar con otros perfiles para esta vacante. Conservamos una muy buena impresión de su interés y le invitamos cordialmente a postular a futuras convocatorias en AquaChile.
                </p>`;
        }
    } else if (evento === "cierre_proceso" || String(estadoNuevo).toLowerCase().includes("finaliz")) {
        titulo = "Evaluación Psicolaboral Finalizada";
        asunto = `Cierre de Evaluación · ${cargo} - AquaChile`;
        cuerpoTexto = `Estimado(a) ${nombre}:\n\nLe informamos que la etapa de evaluación psicolaboral correspondiente a su postulación al cargo "${cargo}" ha sido finalizada. Los antecedentes han sido remitidos a la jefatura del área para la definición final del proceso.\n\nAtentamente,\nEquipo de Reclutamiento y Selección · AquaChile`;
        cuerpoHtml = `
            <p style="font-size: 15px;">Estimado(a) <strong>${escaparHtml(nombre)}</strong>,</p>
            <p style="font-size: 14px; line-height: 1.5;">
                Le informamos que la etapa de evaluación psicolaboral de su postulación al cargo <strong>${escaparHtml(cargo)}</strong> ha concluido satisfactoriamente.
            </p>
            <p style="font-size: 13px; color: #495057;">El equipo de selección y jefatura revisarán el resultado para informarle la definición final del proceso.</p>`;
    } else {
        titulo = "Avance en tu Postulación";
        asunto = `Avance de Postulación (${estadoNuevo || "Actualizada"}) · ${cargo} - AquaChile`;
        cuerpoTexto = `Estimado(a) ${nombre}:\n\nLe informamos que su postulación al cargo "${cargo}" ha pasado al estado: ${estadoNuevo || "En proceso"}.\n\nPuede revisar el seguimiento en cualquier momento desde el portal de postulantes.\n\nAtentamente,\nEquipo de Reclutamiento y Selección · AquaChile`;
        cuerpoHtml = `
            <p style="font-size: 15px;">Estimado(a) <strong>${escaparHtml(nombre)}</strong>,</p>
            <p style="font-size: 14px; line-height: 1.5;">
                Le informamos que su postulación para el cargo de <strong>${escaparHtml(cargo)}</strong> ha avanzado al estado: <strong>${escaparHtml(estadoNuevo || "En proceso")}</strong>.
            </p>
            <p style="font-size: 13px; color: #495057;">Puede consultar el detalle actualizado desde su portal de postulante en Aqua-Contratos.</p>`;
    }

    return despacharCorreo({
        tipo: `proceso-${evento}`,
        evento,
        destinatario: email,
        asunto,
        texto: cuerpoTexto,
        html: envolverPlantillaHtml({ titulo, cuerpoHtml }),
        postulacionId,
        candidatoId,
    });
}
