/**
 * Utilidades de validación y sanitización del Backend (EFT-E02 / EFT-E05)
 */

/**
 * Calcula el dígito verificador esperado para un cuerpo de RUT chileno (Módulo 11).
 */
export function calcularDvRut(cuerpo) {
    const digitos = String(cuerpo || "").replace(/\D/g, "");
    if (!digitos || digitos.length < 7 || digitos.length > 8) return null;

    let suma = 0;
    let multiplicador = 2;
    for (let i = digitos.length - 1; i >= 0; i--) {
        suma += Number(digitos[i]) * multiplicador;
        multiplicador = multiplicador === 7 ? 2 : multiplicador + 1;
    }
    const resto = 11 - (suma % 11);
    if (resto === 11) return "0";
    if (resto === 10) return "K";
    return String(resto);
}

/**
 * Valida un RUT chileno completo (con o sin puntos/guión) usando Módulo 11.
 */
export function validarRutChileno(rut) {
    if (typeof rut !== "string") return false;
    const limpio = rut.replace(/\./g, "").replace(/-/g, "").trim().toUpperCase();
    if (!/^\d{7,8}[0-9K]$/.test(limpio)) return false;

    const cuerpo = limpio.slice(0, -1);
    const dvIngresado = limpio.slice(-1);
    const dvEsperado = calcularDvRut(cuerpo);
    return dvEsperado !== null && dvIngresado === dvEsperado;
}

/**
 * Valida formato básico de correo electrónico.
 */
export function validarEmail(email) {
    if (typeof email !== "string") return false;
    const limpio = email.trim();
    if (limpio.length < 5 || limpio.length > 254) return false;
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(limpio);
}

/**
 * Oculta campos de evaluación interna y rutas del servidor cuando quien consulta es un candidato.
 */
export function sanitizarPostulacionParaCandidato(postulacion) {
    if (!postulacion || typeof postulacion !== "object") return postulacion;
    const copia = { ...postulacion };
    delete copia.observaciones;
    delete copia.conclusiones;
    delete copia.fortalezas;
    delete copia.debilidades;
    delete copia.historial;
    delete copia.infoMedica;
    delete copia.candidatoInfoMedica;
    delete copia.rutaCarpetaPrivada;
    delete copia.rutaCvPrivado;
    delete copia.archivoInforme;
    delete copia.archivoTranscripcion;
    delete copia.transcripcionAutorizada;
    delete copia.cvDataUrl;
    return copia;
}

/**
 * Devuelve un comprobante seguro (sin PII ni datos sensibles de terceros) para postulaciones públicas sin login.
 */
export function resumirComprobantePostulacionPublica(postulacion) {
    if (!postulacion || typeof postulacion !== "object") return postulacion;
    return {
        id: postulacion.id,
        puestoTrabajoId: postulacion.puestoTrabajoId,
        puestoTitulo: postulacion.puestoTitulo || postulacion.cargo || "",
        planta: postulacion.planta || "",
        estado: postulacion.estado || "Postulado",
        fechaPostulacion: postulacion.fechaPostulacion,
        codigoCarpeta: postulacion.codigoCarpeta || "",
    };
}
