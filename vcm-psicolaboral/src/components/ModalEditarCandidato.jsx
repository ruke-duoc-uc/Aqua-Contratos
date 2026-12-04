/** Modal para Modificar Información de un Candidato Existente
 * @Autor Amaro Villalobos
 * Permite al Analista de Reclutamiento actualizar antecedentes personales,
 * RUT, nombres, apellidos, dirección, comuna, fecha de nacimiento y CV de un postulante.
 **/
import { useState } from "react";
import BotonOrange from "./BotonOrange";
import Icono from "./Icono";
import { validarRutCompleto } from "../utils/calcularRut";
import { COMUNAS } from "../utils/constantes";

function ModalEditarCandidato({ candidato, isOpen, onCerrar, onGuardar }) {
    const nombresIniciales = candidato?.nombres || (candidato?.nombre ? candidato.nombre.split(" ").slice(0, -2).join(" ") || candidato.nombre.split(" ")[0] : "");
    const apellidosIniciales = candidato?.apellidos || (candidato?.nombre ? candidato.nombre.split(" ").slice(-2).join(" ") : "");

    const [rut, setRut] = useState(candidato?.rut || "");
    const [nombres, setNombres] = useState(nombresIniciales);
    const [apellidos, setApellidos] = useState(apellidosIniciales);
    const [email, setEmail] = useState(candidato?.email || "");
    const [telefono, setTelefono] = useState(candidato?.telefono || "");
    const [direccion, setDireccion] = useState(candidato?.direccion || "");
    const [comuna, setComuna] = useState(candidato?.comuna || "");
    const [fechaNacimiento, setFechaNacimiento] = useState(candidato?.fecha_nacimiento || "");
    const [cvPdf, setCvPdf] = useState(candidato?.cv_pdf || candidato?.cvArchivo || "");
    const [especialidad, setEspecialidad] = useState(candidato?.especialidad || "");
    const [antecedentes, setAntecedentes] = useState(candidato?.antecedentes || "");
    const [error, setError] = useState("");
    const [intentoGuardar, setIntentoGuardar] = useState(false);

    if (!isOpen || !candidato) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        setIntentoGuardar(true);

        if (!rut.trim()) {
            setError("El RUT es obligatorio.");
            return;
        }
        if (!validarRutCompleto(rut)) {
            setError("El RUT ingresado no es válido según el algoritmo Módulo 11.");
            return;
        }
        if (!nombres.trim()) {
            setError("Los nombres son obligatorios.");
            return;
        }
        if (!apellidos.trim()) {
            setError("Los apellidos son obligatorios.");
            return;
        }

        setError("");

        const nombreCompleto = `${nombres.trim()} ${apellidos.trim()}`;

        onGuardar({
            ...candidato,
            rut: rut.trim(),
            nombres: nombres.trim(),
            apellidos: apellidos.trim(),
            nombre: nombreCompleto,
            email: email.trim().toLowerCase(),
            telefono: telefono.trim(),
            direccion: direccion.trim(),
            comuna: comuna.trim(),
            planta: comuna.trim(), // Sincronizado para retrocompatibilidad
            fecha_nacimiento: fechaNacimiento,
            cv_pdf: cvPdf.trim() || `cv_${nombres.trim().toLowerCase().replace(/\s+/g, "_")}.pdf`,
            especialidad: especialidad.trim() || candidato.especialidad || "Postulante General",
            antecedentes: antecedentes.trim(),
        });

        onCerrar();
    };

    const mostrarEstadoRut = rut.includes("-") || rut.replace(/[^0-9kK]/g, "").length >= 8;
    const rutValido = mostrarEstadoRut ? validarRutCompleto(rut) : null;

    return (
        <div className="modal-overlay" onClick={onCerrar}>
            <div
                className="modal-contenido"
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                style={{ maxWidth: "680px" }}
            >
                <div className="modal-header">
                    <h3 style={{ display: "flex", alignItems: "center", gap: "8px", margin: 0 }}>
                        <Icono nombre="edit" size={18} color="#e8590c" />
                        Modificar Información del Postulante
                    </h3>
                    <button
                        type="button"
                        className="modal-cerrar-btn"
                        onClick={onCerrar}
                        aria-label="Cerrar modal"
                    >
                        ×
                    </button>
                </div>

                <form onSubmit={handleSubmit} noValidate>
                    <div className="modal-body">
                        {error && (
                            <div className="form-error-mensaje" role="alert" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <Icono nombre="alert" size={16} />
                                <span><strong>Atención: </strong>{error}</span>
                            </div>
                        )}

                        <div className="form-grid">
                            <div className="form-grupo">
                                <label htmlFor="editar-rut">RUT *</label>
                                <input
                                    id="editar-rut"
                                    type="text"
                                    className="form-input"
                                    value={rut}
                                    onChange={(e) => {
                                        setRut(e.target.value);
                                        setError("");
                                        setIntentoGuardar(false);
                                    }}
                                    placeholder="11.111.111-1"
                                />
                                {intentoGuardar && mostrarEstadoRut && !rutValido && (
                                    <div style={{ marginTop: "4px" }}>
                                        <span style={{ color: "#dc3545", fontSize: "12px", fontWeight: "bold" }}>
                                            ✕ Dígito verificador inválido
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div className="form-grupo">
                                <label htmlFor="editar-fecha-nac">Fecha de Nacimiento</label>
                                <input
                                    id="editar-fecha-nac"
                                    type="date"
                                    className="form-input"
                                    value={fechaNacimiento}
                                    onChange={(e) => setFechaNacimiento(e.target.value)}
                                />
                            </div>

                            <div className="form-grupo">
                                <label htmlFor="editar-nombres">Nombres *</label>
                                <input
                                    id="editar-nombres"
                                    type="text"
                                    className="form-input"
                                    value={nombres}
                                    onChange={(e) => setNombres(e.target.value)}
                                    placeholder="Ej. Luis Andrés"
                                    required
                                />
                            </div>

                            <div className="form-grupo">
                                <label htmlFor="editar-apellidos">Apellidos *</label>
                                <input
                                    id="editar-apellidos"
                                    type="text"
                                    className="form-input"
                                    value={apellidos}
                                    onChange={(e) => setApellidos(e.target.value)}
                                    placeholder="Ej. Mancilla Peralta"
                                    required
                                />
                            </div>

                            <div className="form-grupo">
                                <label htmlFor="editar-email">Correo de Contacto</label>
                                <input
                                    id="editar-email"
                                    type="email"
                                    className="form-input"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="Ej. luis.mancilla@gmail.com"
                                />
                            </div>

                            <div className="form-grupo">
                                <label htmlFor="editar-telefono">Teléfono de Contacto</label>
                                <input
                                    id="editar-telefono"
                                    type="tel"
                                    className="form-input"
                                    value={telefono}
                                    onChange={(e) => setTelefono(e.target.value)}
                                    placeholder="Ej. +56 9 8765 4321"
                                />
                            </div>

                            <div className="form-grupo">
                                <label htmlFor="editar-direccion">Dirección</label>
                                <input
                                    id="editar-direccion"
                                    type="text"
                                    className="form-input"
                                    value={direccion}
                                    onChange={(e) => setDireccion(e.target.value)}
                                    placeholder="Ej. Av. Angelmó 1420"
                                />
                            </div>

                            <div className="form-grupo">
                                <label htmlFor="editar-comuna">Comuna</label>
                                <select
                                    id="editar-comuna"
                                    className="form-select"
                                    value={comuna}
                                    onChange={(e) => setComuna(e.target.value)}
                                >
                                    <option value="">Seleccionar Comuna</option>
                                    {COMUNAS.map((c) => (
                                        <option key={c} value={c}>
                                            {c}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-grupo">
                                <label htmlFor="editar-cv">Nombre archivo CV (PDF)</label>
                                <input
                                    id="editar-cv"
                                    type="text"
                                    className="form-input"
                                    value={cvPdf}
                                    onChange={(e) => setCvPdf(e.target.value)}
                                    placeholder="cv_postulante.pdf"
                                />
                            </div>

                            <div className="form-grupo">
                                <label htmlFor="editar-especialidad">Especialidad / Cargo</label>
                                <input
                                    id="editar-especialidad"
                                    type="text"
                                    className="form-input"
                                    value={especialidad}
                                    onChange={(e) => setEspecialidad(e.target.value)}
                                    placeholder="Ej. Operador Planta"
                                />
                            </div>

                            <div className="form-grupo form-col-span-2">
                                <label htmlFor="editar-antecedentes">
                                    Antecedentes, Experiencia Laboral y Observaciones
                                </label>
                                <textarea
                                    id="editar-antecedentes"
                                    rows="3"
                                    className="form-textarea"
                                    placeholder="Detalle experiencia previa, condiciones de salud laboral o certificaciones..."
                                    value={antecedentes}
                                    onChange={(e) => setAntecedentes(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="modal-footer">
                        <button
                            type="button"
                            className="boton-secundario"
                            onClick={onCerrar}
                        >
                            Cancelar
                        </button>
                        <BotonOrange texto="Guardar Cambios" type="submit" />
                    </div>
                </form>
            </div>
        </div>
    );
}

export default ModalEditarCandidato;

/**/