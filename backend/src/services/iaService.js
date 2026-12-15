/**
 * Servicio de Inteligencia Artificial Responsable de Apoyo Laboral (EFT-E11)
 *
 * Genera análisis orientativo de CV/antecedentes ficticios: afinidad estimada,
 * síntesis profesional y preguntas sugeridas para entrevista.
 *
 * Principios de IA responsable:
 * - Excluye deliberadamente datos médicos, edad, género o atributos sensibles.
 * - Transparencia explícita de modelo, criterios de análisis, sesgos y limitaciones.
 * - Control humano obligatorio: no se permite el descarte automático de postulantes.
 */

const DISCLAIMER_HUMANO =
    "Herramienta orientativa de apoyo a la selección bajo control humano obligatorio. No realiza descarte automático; la evaluación psicolaboral y la decisión final corresponden exclusivamente al equipo responsable de AquaChile.";

const CRITERIOS_ANALISIS = [
    "Coincidencia entre especialidad/formación y requisitos técnicos del cargo publicado.",
    "Experiencia laboral previa en entornos acuícolas, industriales, logísticos o de planta.",
    "Antecedentes de trabajo bajo protocolos de seguridad, inocuidad y turnos operacionales.",
];

const SESGOS_CONSIDERADOS = [
    "Sesgo léxico: postulantes con buena experiencia práctica pero redactada con distinta terminología pueden recibir menor puntaje heurístico.",
    "Sesgo de brevedad: CVs sintéticos o con menor texto pueden subestimar competencias reales.",
    "Mitigación aplicada: se excluyen datos médicos, dirección, edad y atributos personales protegidos del análisis.",
];

const LIMITACIONES_MODELO = [
    "No evalúa habilidades interpersonales, pruebas proyectivas ni desempeño en entrevista real.",
    "No reemplaza el criterio clínico-organizacional del psicólogo evaluador.",
    "No está autorizado para filtrar ni descartar automáticamente ningún postulante.",
];

export const iaService = {
    /**
     * Analiza el perfil del postulante respecto a la vacante (excluyendo datos médicos/sensibles).
     */
    async analizarCandidato({
        candidatoId,
        nombre = "Postulante",
        especialidad = "",
        experienciaLaboral = "",
        antecedentes = "",
        cargoPostulado = "Operador de Planta",
        planta = "Puerto Montt",
        requisitos = "",
    }) {
        const apiKey = (process.env.GEMINI_API_KEY || "").trim();
        const modeloGemini = (process.env.GEMINI_MODEL || "gemini-2.0-flash").trim();
        const experienciaEfectiva = String(experienciaLaboral || antecedentes || "").trim();

        const transparenciaBase = (modelo) => ({
            modeloUtilizado: modelo,
            criteriosAnalisis: CRITERIOS_ANALISIS,
            sesgosConsiderados: SESGOS_CONSIDERADOS,
            limitaciones: LIMITACIONES_MODELO,
            revisionHumanaObligatoria: true,
            descarteAutomaticoPermitido: false,
            datosExcluidosPorPrivacidad: ["infoMedica", "fecha_nacimiento", "direccion", "rut"],
        });

        // Si hay GEMINI_API_KEY configurada, consultar modelo generativo pasando clave en cabecera HTTP
        if (apiKey) {
            try {
                const prompt = [
                    "Actúa como un asistente técnico de apoyo en selección laboral para AquaChile.",
                    "Reglas estrictas: no descartes candidatos, no infieras condiciones médicas ni atributos personales protegidos, y limítate a los datos profesionales provistos.",
                    `Cargo objetivo: "${String(cargoPostulado).slice(0, 120)}" en planta "${String(planta).slice(0, 80)}".`,
                    `Especialidad / Formación: "${String(especialidad || "No informada").slice(0, 200)}".`,
                    `Experiencia / Antecedentes laborales: "${String(experienciaEfectiva || "Sin detalle adicional").slice(0, 800)}".`,
                    `Requisitos del cargo: "${String(requisitos || "Responsabilidad, seguridad y trabajo en equipo").slice(0, 400)}".`,
                    "",
                    "Responde estrictamente en JSON con la estructura:",
                    `{"afinidadPorcentaje": number (1-100), "nivelAfinidad": "Alto" | "Medio" | "Con reservas", "resumenPerfil": "string", "fortalezasDetectadas": ["string"], "puntosAIndagar": ["string"], "preguntasEntrevistaSugeridas": ["string", "string", "string", "string"]}`,
                ].join("\n");

                const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modeloGemini)}:generateContent`;
                const resGemini = await fetch(url, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "x-goog-api-key": apiKey,
                    },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: prompt }] }],
                        generationConfig: { responseMimeType: "application/json" },
                    }),
                });

                if (resGemini.ok) {
                    const data = await resGemini.json();
                    const textoRespuesta = data?.candidates?.[0]?.content?.parts?.[0]?.text;
                    if (textoRespuesta) {
                        const parsed = JSON.parse(textoRespuesta);
                        return {
                            ok: true,
                            motor: "gemini_api_en_vivo",
                            candidatoId,
                            nombre,
                            cargoPostulado,
                            ...parsed,
                            transparencia: transparenciaBase(`Google Gemini (${modeloGemini})`),
                            disclaimer: DISCLAIMER_HUMANO,
                        };
                    }
                }
            } catch (err) {
                console.warn("[iaService] Falló consulta a Gemini API, usando motor heurístico:", err.message);
            }
        }

        // Motor heurístico determinista de respaldo (rango real: 58 a 95 → cubre Con reservas, Medio y Alto)
        const expTexto = experienciaEfectiva.toLowerCase();
        const espTexto = String(especialidad || "").toLowerCase();
        const cargoTexto = String(cargoPostulado || "").toLowerCase();
        const reqTexto = String(requisitos || "").toLowerCase();

        let afinidad = 58;
        const fortalezasDetectadas = [];
        const puntosAIndagar = [];

        if (/(acu[ií]col|salm[oó]n|piscicult|planta|biosegur|mar[ií]tim|buceo)/.test(expTexto + " " + espTexto)) {
            afinidad += 14;
            fortalezasDetectadas.push("Antecedentes vinculados directamente al rubro acuícola o de planta.");
        } else {
            puntosAIndagar.push("Experiencia práctica o capacidad de adaptación a normativas de bioseguridad en planta.");
        }

        if (/(t[eé]cnico|ingenier|operador|mec[aá]nic|el[eé]ctric|prevenci[oó]n|mantenci[oó]n)/.test(espTexto)) {
            afinidad += 12;
            fortalezasDetectadas.push("Formación técnica compatible con perfiles operacionales de AquaChile.");
        } else {
            puntosAIndagar.push("Nivel de formación técnica o certificaciones requeridas para el puesto.");
        }

        if (/(a[nñ]o|experiencia|cargo|turno|jefe|supervisor|equipo)/.test(expTexto)) {
            afinidad += 8;
            fortalezasDetectadas.push("Trayectoria laboral documentada en los antecedentes del postulante.");
        } else {
            puntosAIndagar.push("Profundizar en trayectoria previa y estabilidad en funciones similares.");
        }

        // Coincidencia de palabras clave con el cargo y requisitos
        const palabrasCargo = `${cargoTexto} ${reqTexto}`
            .split(/[^a-zA-Záéíóúñ]+/)
            .filter((p) => p.length >= 5);
        const coincidencias = palabrasCargo.filter((p) => (expTexto + " " + espTexto).includes(p));
        if (coincidencias.length > 0) {
            afinidad += Math.min(8, coincidencias.length * 3);
        }

        afinidad = Math.max(45, Math.min(95, afinidad));
        const nivel = afinidad >= 85 ? "Alto" : afinidad >= 70 ? "Medio" : "Con reservas";

        if (fortalezasDetectadas.length === 0) {
            fortalezasDetectadas.push("Interés formal en participar del proceso de selección para la planta.");
        }
        puntosAIndagar.push("Disponibilidad para turnos rotativos y cumplimiento de estándares de seguridad laboral.");

        const preguntas = [
            `¿Cómo ha sido su experiencia previa adaptándose a normativas estrictas de bioseguridad e inocuidad alimentaria en faenas de ${planta}?`,
            `En situaciones de alta exigencia o turnos rotativos para el cargo de ${cargoPostulado}, ¿qué estrategias utiliza para mantener la concentración y seguridad?`,
            `Describa una ocasión en que haya tenido que colaborar estrechamente con su equipo para resolver un problema operativo imprevisto.`,
            `¿Cuáles considera que son sus principales competencias técnicas frente a los requerimientos de ${cargoPostulado}?`,
        ];

        return {
            ok: true,
            motor: "analisis_inteligente_heuristico",
            candidatoId,
            nombre,
            cargoPostulado,
            afinidadPorcentaje: afinidad,
            nivelAfinidad: nivel,
            resumenPerfil: `Análisis orientativo de ${nombre} para "${cargoPostulado}" (planta ${planta}): presenta una afinidad estimada de ${afinidad}% (${nivel}) basada en su formación en "${especialidad || "área general"}" y antecedentes laborales informados. Este resultado debe contrastarse mediante entrevista psicolaboral humana.`,
            fortalezasDetectadas,
            puntosAIndagar,
            preguntasEntrevistaSugeridas: preguntas,
            transparencia: transparenciaBase("Motor Heurístico Ponderado Aqua-Contratos v2 (respaldo local)"),
            disclaimer: DISCLAIMER_HUMANO,
        };
    },
};
