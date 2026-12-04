/**
 * Portal de Autenticación de Postulantes (B1: Crear Usuario Postulantes, B2: Inicio de sesión Postulantes)
 * Permite a los postulantes iniciar sesión con su correo o RUT + contraseña,
 * o crear una cuenta de forma ágil con sus datos básicos de identificación (RUT, Nombres, Apellidos, Email y Contraseña).
 */
import { useState } from "react";
import BotonOrange from "./BotonOrange";
import Icono from "./Icono";
import LogoAquaChile from "./LogoAquaChile";
import { NARANJA, NARANJA_OSCURO, NARANJA_CLARO, AZUL_MARINO_AQUA } from "./Estilos";
import { calcularRut, obtenerDvEsperado } from "../utils/calcularRut";
import { COMUNAS } from "../utils/constantes";
import {
    iniciarSesionPostulante,
    registrarCuentaPostulante,
    CANDIDATOS_BASE,
} from "../services/candidatosStorage";

function PortalAuthPostulante({ onAutenticado, onVolver }) {
    const [modo, setModo] = useState("login"); // "login" (B2) | "registro" (B1)
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState("");
    const [mostrarPassword, setMostrarPassword] = useState(false);

    // Estado Inicio de Sesión (B2)
    const [identificador, setIdentificador] = useState("");
    const [passwordLogin, setPasswordLogin] = useState("");

    // Estado Crear Usuario Postulante (B1)
    const [registro, setRegistro] = useState({
        rutCuerpo: "",
        rutDv: "",
        nombres: "",
        apellidos: "",
        email: "",
        telefono: "",
        direccion: "",
        comuna: "",
        password: "",
        confirmarPassword: "",
        aceptaPrivacidad: false,
    });
    const [intentoRegistro, setIntentoRegistro] = useState(false);

    const cambiarModo = (nuevoModo) => {
        setModo(nuevoModo);
        setError("");
        setIntentoRegistro(false);
    };

    const handleSeleccionarDemo = (candidatoDemo) => {
        setModo("login");
        setIdentificador(candidatoDemo.email);
        setPasswordLogin("password123");
        setError("");
    };

    const handleGenerarRutPrueba = () => {
        const cuerpoAleatorio = Math.floor(14000000 + Math.random() * 12000000).toString();
        const dvAleatorio = obtenerDvEsperado(cuerpoAleatorio);
        setRegistro((prev) => ({
            ...prev,
            rutCuerpo: cuerpoAleatorio,
            rutDv: dvAleatorio,
        }));
        setError("");
        setIntentoRegistro(false);
    };

    const handleLoginSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!identificador.trim() || !passwordLogin) {
            setError("Debes ingresar tu correo electrónico (o RUT) y tu contraseña.");
            return;
        }

        setCargando(true);
        try {
            const sesion = await iniciarSesionPostulante({
                identificador: identificador.trim(),
                password: passwordLogin,
            });
            onAutenticado(sesion);
        } catch (err) {
            setError(err.message || "No fue posible iniciar sesión. Verifica tus credenciales.");
        } finally {
            setCargando(false);
        }
    };

    const handleRegistroSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setIntentoRegistro(true);

        let cuerpo = (registro.rutCuerpo || "").replace(/\D/g, "").slice(0, 8);
        let dv = (registro.rutDv || "").trim().toUpperCase().slice(0, 1);

        // Si el DV está vacío y el cuerpo tiene longitud válida, autocompletarlo con el DV esperado
        if (cuerpo.length >= 7 && !dv) {
            dv = obtenerDvEsperado(cuerpo);
            setRegistro((prev) => ({ ...prev, rutDv: dv }));
        }

        if (!calcularRut(cuerpo, dv)) {
            setError("El RUT ingresado no es válido según el algoritmo Módulo 11. Revisa el cuerpo y el dígito verificador.");
            return;
        }
        if (!registro.nombres.trim() || !registro.apellidos.trim()) {
            setError("Los nombres y apellidos son obligatorios.");
            return;
        }
        if (!registro.email.trim() || !registro.email.includes("@")) {
            setError("Debes ingresar un correo electrónico válido.");
            return;
        }
        if (!registro.password || registro.password.length < 6) {
            setError("La contraseña debe tener al menos 6 caracteres.");
            return;
        }
        if (registro.password !== registro.confirmarPassword) {
            setError("Las contraseñas ingresadas no coinciden.");
            return;
        }
        if (!registro.aceptaPrivacidad) {
            setError("Debes autorizar el Tratamiento de Datos Personales y Privacidad para crear tu cuenta de postulante.");
            return;
        }

        const rutFormateado = `${cuerpo}-${dv}`;

        setCargando(true);
        try {
            const sesion = await registrarCuentaPostulante({
                rut: rutFormateado,
                nombres: registro.nombres.trim(),
                apellidos: registro.apellidos.trim(),
                email: registro.email.trim().toLowerCase(),
                telefono: registro.telefono.trim(),
                direccion: registro.direccion.trim(),
                comuna: registro.comuna.trim(),
                password: registro.password,
                consentimientoPrivacidad: true,
            });
            onAutenticado(sesion);
        } catch (err) {
            setError(err.message || "Error al crear la cuenta de postulante.");
        } finally {
            setCargando(false);
        }
    };

    const rutCompleto = Boolean(registro.rutCuerpo && registro.rutDv);
    const rutValido = rutCompleto ? calcularRut(registro.rutCuerpo, registro.rutDv) : null;

    return (
        <main
            style={{
                backgroundColor: "#f3f6f9",
                fontFamily: "'Segoe UI', system-ui, -apple-system, Arial, sans-serif",
                padding: "24px 16px",
                minHeight: "100vh",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
            }}
        >
            {/* Barra superior */}
            <header
                style={{
                    width: "100%",
                    maxWidth: "720px",
                    backgroundColor: "white",
                    borderRadius: "10px",
                    borderTop: `4px solid ${AZUL_MARINO_AQUA}`,
                    boxShadow: "0 3px 10px rgba(34, 59, 76, 0.06)",
                    padding: "14px 20px",
                    marginBottom: "24px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                    flexWrap: "wrap",
                }}
            >
                <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                    <LogoAquaChile height={42} />
                    <div style={{ borderLeft: "2px solid #dbe3eb", paddingLeft: "12px" }}>
                        <h1 style={{ margin: 0, fontSize: "1.1rem", color: "#223b4c" }}>AquaChile · Aqua-Contratos</h1>
                        <span style={{ fontSize: "12px", color: "#5c7485" }}>
                            Portal de Postulantes · Acceso y Registro de Cuenta
                        </span>
                    </div>
                </div>

                {onVolver && (
                    <button
                        type="button"
                        className="boton-secundario"
                        onClick={onVolver}
                        title="Volver al portal de inicio"
                    >
                        ← Volver al Portal de Inicio
                    </button>
                )}
            </header>

            {/* Tarjeta de Autenticación (B1 / B2) */}
            <section
                style={{
                    width: "100%",
                    maxWidth: "720px",
                    backgroundColor: "white",
                    borderRadius: "12px",
                    borderTop: `6px solid ${AZUL_MARINO_AQUA}`,
                    boxShadow: "0 4px 14px rgba(34, 59, 76, 0.08)",
                    overflow: "hidden",
                }}
            >
                {/* Pestañas Iniciar Sesión / Crear Usuario */}
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        borderBottom: "1px solid #e9ecef",
                        backgroundColor: "#fafafa",
                    }}
                >
                    <button
                        type="button"
                        onClick={() => cambiarModo("login")}
                        style={{
                            padding: "16px",
                            border: "none",
                            backgroundColor: modo === "login" ? "white" : "transparent",
                            color: modo === "login" ? NARANJA_OSCURO : "#6c757d",
                            fontWeight: "bold",
                            fontSize: "15px",
                            borderBottom: modo === "login" ? `3px solid ${NARANJA}` : "3px solid transparent",
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "8px",
                        }}
                    >
                        <Icono nombre="key" size={16} />
                        Iniciar Sesión Postulante
                    </button>
                    <button
                        type="button"
                        onClick={() => cambiarModo("registro")}
                        style={{
                            padding: "16px",
                            border: "none",
                            backgroundColor: modo === "registro" ? "white" : "transparent",
                            color: modo === "registro" ? NARANJA_OSCURO : "#6c757d",
                            fontWeight: "bold",
                            fontSize: "15px",
                            borderBottom: modo === "registro" ? `3px solid ${NARANJA}` : "3px solid transparent",
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "8px",
                        }}
                    >
                        <Icono nombre="fileText" size={16} />
                        Crear Usuario Postulante
                    </button>
                </div>

                <div style={{ padding: "24px" }}>
                    {error && (
                        <div
                            className="form-error-mensaje"
                            role="alert"
                            style={{ marginBottom: "18px", display: "flex", alignItems: "center", gap: "8px" }}
                        >
                            <Icono nombre="alert" size={16} />
                            <span><strong>Atención: </strong>{error}</span>
                        </div>
                    )}

                    {modo === "login" ? (
                        /* ==================== VISTA B2: INICIO DE SESIÓN POSTULANTES ==================== */
                        <div>
                            <div style={{ marginBottom: "20px" }}>
                                <h2 style={{ margin: "0 0 6px 0", fontSize: "1.35rem", color: "#212529" }}>
                                    Ingresa a tu Cuenta de Postulante
                                </h2>
                                <p style={{ margin: 0, fontSize: "13.5px", color: "#6c757d" }}>
                                    Accede con tu correo electrónico o RUT y contraseña para postular a las ofertas de AquaChile y revisar tus postulaciones en curso.
                                </p>
                            </div>

                            <form onSubmit={handleLoginSubmit} noValidate>
                                <div className="form-grid" style={{ marginBottom: "18px" }}>
                                    <div className="form-grupo form-col-span-2">
                                        <label htmlFor="login-identificador">
                                            Correo Electrónico o RUT *
                                        </label>
                                        <input
                                            id="login-identificador"
                                            type="text"
                                            className="form-input"
                                            placeholder="Ej. luis.mancilla@gmail.com o 21.756.200-7"
                                            value={identificador}
                                            onChange={(e) => {
                                                setIdentificador(e.target.value);
                                                setError("");
                                            }}
                                            required
                                        />
                                    </div>

                                    <div className="form-grupo form-col-span-2">
                                        <label htmlFor="login-password">Contraseña *</label>
                                        <div style={{ display: "flex", gap: "8px" }}>
                                            <input
                                                id="login-password"
                                                type={mostrarPassword ? "text" : "password"}
                                                className="form-input"
                                                style={{ flex: 1 }}
                                                placeholder="Ingresa tu contraseña"
                                                value={passwordLogin}
                                                onChange={(e) => {
                                                    setPasswordLogin(e.target.value);
                                                    setError("");
                                                }}
                                                required
                                            />
                                            <button
                                                type="button"
                                                className="boton-secundario"
                                                onClick={() => setMostrarPassword((v) => !v)}
                                                style={{ whiteSpace: "nowrap" }}
                                            >
                                                {mostrarPassword ? "Ocultar" : "Mostrar"}
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
                                    <BotonOrange
                                        type="submit"
                                        texto={cargando ? "Verificando credenciales..." : "Iniciar Sesión →"}
                                        disabled={cargando}
                                    />
                                    <button
                                        type="button"
                                        className="boton-secundario"
                                        onClick={() => cambiarModo("registro")}
                                    >
                                        ¿No tienes cuenta? Crear usuario
                                    </button>
                                </div>
                            </form>

                            {/* Acceso rápido con cuentas semilla para demostración */}
                            <div
                                style={{
                                    marginTop: "28px",
                                    padding: "16px",
                                    backgroundColor: "#fff8f1",
                                    border: `1px solid ${NARANJA_CLARO}`,
                                    borderRadius: "8px",
                                }}
                            >
                                <div style={{ fontSize: "12.5px", fontWeight: "bold", color: NARANJA_OSCURO, marginBottom: "8px", display: "flex", alignItems: "center", gap: "6px" }}>
                                    <Icono nombre="zap" size={15} />
                                    Cuentas de Postulantes registradas (Clic para autocompletar · Contraseña: password123):
                                </div>
                                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                                    {CANDIDATOS_BASE.slice(0, 4).map((cand) => (
                                        <button
                                            key={cand.id}
                                            type="button"
                                            onClick={() => handleSeleccionarDemo(cand)}
                                            style={{
                                                fontSize: "12px",
                                                padding: "6px 10px",
                                                borderRadius: "6px",
                                                border: "1px solid #ffd8a8",
                                                backgroundColor: "white",
                                                color: "#333",
                                                cursor: "pointer",
                                                fontWeight: "600",
                                                display: "inline-flex",
                                                alignItems: "center",
                                                gap: "6px",
                                            }}
                                        >
                                            <Icono nombre="user" size={13} color={NARANJA_OSCURO} />
                                            {cand.nombres} {cand.apellidos} ({cand.rut})
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ) : (
                        /* ==================== VISTA B1: CREAR USUARIO POSTULANTE (DATOS SIMPLES DE CUENTA) ==================== */
                        <div>
                            <div style={{ marginBottom: "20px" }}>
                                <h2 style={{ margin: "0 0 6px 0", fontSize: "1.35rem", color: "#212529" }}>
                                    Crear Cuenta de Postulante
                                </h2>
                                <p style={{ margin: 0, fontSize: "13.5px", color: "#6c757d" }}>
                                    Regístrate con tus datos de identificación, contacto y ubicación para crear tu cuenta. Tu currículum y documentos complementarios se podrán adjuntar en tu perfil.
                                </p>
                            </div>

                            <form onSubmit={handleRegistroSubmit} noValidate>
                                <div
                                    style={{
                                        display: "grid",
                                        gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                                        gap: "16px",
                                    }}
                                >
                                    {/* RUT dividido en cuerpo y verificador con autocompletado y soporte para pegar */}
                                    <div className="form-grupo">
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                                            <label htmlFor="registro-rut-cuerpo" style={{ margin: 0 }}>RUT *</label>
                                            <button
                                                type="button"
                                                onClick={handleGenerarRutPrueba}
                                                style={{
                                                    background: "none",
                                                    border: "none",
                                                    color: "#f37021",
                                                    fontSize: "12px",
                                                    fontWeight: "600",
                                                    cursor: "pointer",
                                                    padding: 0,
                                                    textDecoration: "underline",
                                                }}
                                                title="Generar un RUT válido matemáticamente para pruebas"
                                            >
                                                🎲 Generar RUT de prueba
                                            </button>
                                        </div>
                                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                            <input
                                                id="registro-rut-cuerpo"
                                                type="text"
                                                placeholder="12345678"
                                                className="form-input"
                                                style={{ flex: 1, minWidth: 0 }}
                                                value={registro.rutCuerpo}
                                                onChange={(e) => {
                                                    const raw = e.target.value;
                                                    if (raw.includes("-")) {
                                                        const [cuerpoPart, dvPart] = raw.split("-");
                                                        const cuerpo = cuerpoPart.replace(/\D/g, "").slice(0, 8);
                                                        const dv = dvPart ? dvPart.replace(/[^0-9kK]/g, "").toUpperCase().slice(0, 1) : obtenerDvEsperado(cuerpo);
                                                        setRegistro((prev) => ({ ...prev, rutCuerpo: cuerpo, rutDv: dv }));
                                                    } else {
                                                        const soloNum = raw.replace(/\D/g, "");
                                                        if (soloNum.length === 9) {
                                                            const cuerpo = soloNum.slice(0, 8);
                                                            const dv = soloNum.slice(8, 9).toUpperCase();
                                                            setRegistro((prev) => ({ ...prev, rutCuerpo: cuerpo, rutDv: dv }));
                                                        } else {
                                                            const cuerpo = soloNum.slice(0, 8);
                                                            const dvSugerido = cuerpo.length >= 7 ? obtenerDvEsperado(cuerpo) : "";
                                                            setRegistro((prev) => ({
                                                                ...prev,
                                                                rutCuerpo: cuerpo,
                                                                rutDv: prev.rutDv || dvSugerido,
                                                            }));
                                                        }
                                                    }
                                                    setError("");
                                                    setIntentoRegistro(false);
                                                }}
                                            />
                                            <span>-</span>
                                            <input
                                                id="registro-rut-dv"
                                                type="text"
                                                placeholder="K"
                                                maxLength={1}
                                                aria-label="Dígito verificador"
                                                className="form-input"
                                                style={{ width: "52px", textAlign: "center" }}
                                                value={registro.rutDv}
                                                onChange={(e) => {
                                                    setRegistro((prev) => ({
                                                        ...prev,
                                                        rutDv: e.target.value
                                                            .replace(/[^0-9kK]/g, "")
                                                            .toUpperCase()
                                                            .slice(0, 1),
                                                    }));
                                                    setError("");
                                                    setIntentoRegistro(false);
                                                }}
                                            />
                                        </div>
                                        {intentoRegistro && rutCompleto && !rutValido && (
                                            <div style={{ marginTop: "4px" }}>
                                                <span style={{ color: "#dc3545", fontSize: "12px", fontWeight: "bold" }}>
                                                    ✕ Dígito verificador incorrecto
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Email */}
                                    <div className="form-grupo">
                                        <label htmlFor="registro-email">Correo Electrónico de Contacto (E-mail) *</label>
                                        <input
                                            id="registro-email"
                                            type="email"
                                            className="form-input"
                                            placeholder="Ej. rafael.munoz@gmail.com"
                                            value={registro.email}
                                            onChange={(e) => {
                                                setRegistro((prev) => ({ ...prev, email: e.target.value }));
                                                setError("");
                                            }}
                                        />
                                    </div>

                                    {/* Teléfono de Contacto */}
                                    <div className="form-grupo">
                                        <label htmlFor="registro-telefono">Número de Contacto (Teléfono)</label>
                                        <input
                                            id="registro-telefono"
                                            type="tel"
                                            className="form-input"
                                            placeholder="Ej. +56 9 8765 4321"
                                            value={registro.telefono}
                                            onChange={(e) => {
                                                setRegistro((prev) => ({ ...prev, telefono: e.target.value }));
                                                setError("");
                                            }}
                                        />
                                    </div>

                                    {/* Nombres */}
                                    <div className="form-grupo">
                                        <label htmlFor="registro-nombres">Nombres *</label>
                                        <input
                                            id="registro-nombres"
                                            type="text"
                                            className="form-input"
                                            placeholder="Ej. Rafael Andrés"
                                            value={registro.nombres}
                                            onChange={(e) => {
                                                setRegistro((prev) => ({ ...prev, nombres: e.target.value }));
                                                setError("");
                                            }}
                                        />
                                    </div>

                                    {/* Apellidos */}
                                    <div className="form-grupo">
                                        <label htmlFor="registro-apellidos">Apellidos *</label>
                                        <input
                                            id="registro-apellidos"
                                            type="text"
                                            className="form-input"
                                            placeholder="Ej. Muñoz Soto"
                                            value={registro.apellidos}
                                            onChange={(e) => {
                                                setRegistro((prev) => ({ ...prev, apellidos: e.target.value }));
                                                setError("");
                                            }}
                                        />
                                    </div>

                                    {/* Dirección */}
                                    <div className="form-grupo">
                                        <label htmlFor="registro-direccion">Dirección</label>
                                        <input
                                            id="registro-direccion"
                                            type="text"
                                            className="form-input"
                                            placeholder="Ej. Av. Angelmó 1420"
                                            value={registro.direccion}
                                            onChange={(e) => {
                                                setRegistro((prev) => ({ ...prev, direccion: e.target.value }));
                                                setError("");
                                            }}
                                        />
                                    </div>

                                    {/* Ciudad / Comuna */}
                                    <div className="form-grupo">
                                        <label htmlFor="registro-comuna">Ciudad / Comuna</label>
                                        <select
                                            id="registro-comuna"
                                            className="form-select"
                                            value={registro.comuna}
                                            onChange={(e) => {
                                                setRegistro((prev) => ({ ...prev, comuna: e.target.value }));
                                                setError("");
                                            }}
                                        >
                                            <option value="">Seleccionar Ciudad / Comuna</option>
                                            {COMUNAS.map((c) => (
                                                <option key={c} value={c}>
                                                    {c}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Contraseña */}
                                    <div className="form-grupo">
                                        <label htmlFor="registro-password">Contraseña * (mín. 6 caracteres)</label>
                                        <input
                                            id="registro-password"
                                            type={mostrarPassword ? "text" : "password"}
                                            className="form-input"
                                            placeholder="Crea una contraseña segura"
                                            value={registro.password}
                                            onChange={(e) => {
                                                setRegistro((prev) => ({ ...prev, password: e.target.value }));
                                                setError("");
                                            }}
                                        />
                                    </div>

                                    {/* Confirmar Contraseña */}
                                    <div className="form-grupo">
                                        <label htmlFor="registro-confirmar-password">Confirmar Contraseña *</label>
                                        <input
                                            id="registro-confirmar-password"
                                            type={mostrarPassword ? "text" : "password"}
                                            className="form-input"
                                            placeholder="Repite tu contraseña"
                                            value={registro.confirmarPassword}
                                            onChange={(e) => {
                                                setRegistro((prev) => ({
                                                    ...prev,
                                                    confirmarPassword: e.target.value,
                                                }));
                                                setError("");
                                            }}
                                        />
                                    </div>
                                </div>

                                {/* Consentimiento y Términos de Privacidad */}
                                <div
                                    style={{
                                        marginTop: "16px",
                                        padding: "12px 14px",
                                        backgroundColor: "#f8f9fa",
                                        border: "1px solid #e9ecef",
                                        borderRadius: "6px",
                                        display: "flex",
                                        alignItems: "flex-start",
                                        gap: "10px",
                                    }}
                                >
                                    <input
                                        id="registro-consentimiento-privacidad"
                                        type="checkbox"
                                        checked={registro.aceptaPrivacidad}
                                        onChange={(e) => {
                                            setRegistro((prev) => ({
                                                ...prev,
                                                aceptaPrivacidad: e.target.checked,
                                            }));
                                            setError("");
                                        }}
                                        style={{
                                            marginTop: "3px",
                                            width: "16px",
                                            height: "16px",
                                            accentColor: "#f37021",
                                            cursor: "pointer",
                                        }}
                                    />
                                    <label
                                        htmlFor="registro-consentimiento-privacidad"
                                        style={{
                                            fontSize: "13px",
                                            color: "#495057",
                                            lineHeight: "1.4",
                                            cursor: "pointer",
                                            userSelect: "none",
                                        }}
                                    >
                                        He leído y autorizo el <strong>Tratamiento de mis Datos Personales y Curriculum Vitae</strong> conforme a las políticas de privacidad y selección de AquaChile, con la finalidad exclusiva de participar en procesos de evaluación y contratación laboral.
                                    </label>
                                </div>

                                <div style={{ display: "flex", gap: "12px", alignItems: "center", marginTop: "22px", flexWrap: "wrap" }}>
                                    <BotonOrange
                                        type="submit"
                                        texto={cargando ? "Creando cuenta..." : "Registrar Cuenta de Postulante"}
                                        disabled={cargando}
                                    />
                                    <button
                                        type="button"
                                        className="boton-secundario"
                                        onClick={() => cambiarModo("login")}
                                    >
                                        Ya tengo cuenta · Iniciar Sesión
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}
                </div>
            </section>
        </main>
    );
}

export default PortalAuthPostulante;
