import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import IndicadorCard from '../components/IndicadorCard';
import AlertaExitoCerrable from '../components/AlertaExitoCerrable';
import BarraFiltros from '../components/BarraFiltros';
import PortalAuthPostulante from '../components/PortalAuthPostulante';
import TarjetaOferta from '../components/tarjetaOferta';
import { obtenerCamposFaltantesPerfil, registrarCuentaPostulante } from '../services/candidatosStorage';
import { api } from '../services/api';
import {
    registrarPuestoGlobal,
    actualizarPuestoGlobal,
} from '../services/puestosStorage';
import {
    construirUrlGoogleCalendar,
    registrarFechaEspecialCalendario,
} from '../utils/googleCalendar';
import ModalDetallePsicolaboral from '../components/ModalDetallePsicolaboral';
import EditarPerfilPostulanteView from '../components/EditarPerfilPostulanteView';
import PortalLoginEmpleado from '../components/PortalLoginEmpleado';
import CandidatoPage from '../pages/CandidatoPage';
import { normalizarDictamen } from '../utils/constantes';

describe('Componente: IndicadorCard', () => {
    it('debe renderizar el título y el valor numérico correctamente', () => {
        render(<IndicadorCard titulo="Candidatos Totales" valor={15} />);
        expect(screen.getByText('Candidatos Totales')).toBeInTheDocument();
        expect(screen.getByText('15')).toBeInTheDocument();
    });

    it('debe aplicar las clases de tarjeta y Bootstrap 5', () => {
        const { container } = render(<IndicadorCard titulo="En proceso" valor={3} />);
        const cardElement = container.querySelector('.card');
        expect(cardElement).toBeInTheDocument();
        expect(cardElement).toHaveClass('shadow-sm');
    });
});

describe('Componente: AlertaExitoCerrable', () => {
    it('no debe renderizar nada si el mensaje es vacío', () => {
        const { container } = render(<AlertaExitoCerrable mensaje="" onCerrar={() => {}} />);
        expect(container.firstChild).toBeNull();
    });

    it('debe mostrar el mensaje y responder al clic de cierre', () => {
        const handleCerrar = vi.fn();
        render(<AlertaExitoCerrable mensaje="Solicitud guardada con éxito" onCerrar={handleCerrar} />);

        expect(screen.getByText('Solicitud guardada con éxito')).toBeInTheDocument();

        const botonCerrar = screen.getByRole('button', { name: /cerrar alerta/i });
        fireEvent.click(botonCerrar);

        expect(handleCerrar).toHaveBeenCalledTimes(1);
    });
});

describe('Componente: BarraFiltros', () => {
    it('debe disparar la función onBusquedaChange al escribir en el buscador', () => {
        const handleBusqueda = vi.fn();
        render(
            <BarraFiltros
                busqueda=""
                onBusquedaChange={handleBusqueda}
                filtroEstado="todos"
                onFiltroEstadoChange={() => {}}
                filtroPlanta="todas"
                onFiltroPlantaChange={() => {}}
                totalResultados={5}
                totalOriginal={10}
                onLimpiarFiltros={() => {}}
            />
        );

        const input = screen.getByLabelText('Buscar solicitudes');
        fireEvent.change(input, { target: { value: 'González' } });

        expect(handleBusqueda).toHaveBeenCalledWith('González');
    });

    it('debe mostrar el botón de limpiar filtros cuando hay filtros activos', () => {
        const handleLimpiar = vi.fn();
        render(
            <BarraFiltros
                busqueda="Pedro"
                onBusquedaChange={() => {}}
                filtroEstado="todos"
                onFiltroEstadoChange={() => {}}
                filtroPlanta="todas"
                onFiltroPlantaChange={() => {}}
                totalResultados={1}
                totalOriginal={10}
                onLimpiarFiltros={handleLimpiar}
            />
        );

        const botonLimpiar = screen.getByRole('button', { name: /limpiar filtros/i });
        expect(botonLimpiar).toBeInTheDocument();

        fireEvent.click(botonLimpiar);
        expect(handleLimpiar).toHaveBeenCalledTimes(1);
    });
});

describe('Componente: PortalAuthPostulante (Registro e Inicio de Sesión B1 / B2)', () => {
    it('debe bloquear el registro y mostrar alerta cuando el RUT tiene dígito verificador inválido', () => {
        const handleAutenticado = vi.fn();
        render(<PortalAuthPostulante onAutenticado={handleAutenticado} onVolver={() => {}} />);

        // Cambiar a la pestaña de Crear Usuario Postulante (B1)
        const tabRegistro = screen.getByRole('button', { name: /crear usuario postulante/i });
        fireEvent.click(tabRegistro);

        fireEvent.change(screen.getByLabelText(/RUT \*/i), { target: { value: '11111111' } });
        fireEvent.change(screen.getByLabelText(/dígito verificador/i), { target: { value: '9' } });
        fireEvent.change(screen.getByLabelText(/Nombres \*/i), { target: { value: 'Juan' } });
        fireEvent.change(screen.getByLabelText(/Apellidos \*/i), { target: { value: 'Pérez' } });
        fireEvent.change(screen.getByLabelText(/Correo Electrónico/i), { target: { value: 'juan.perez@gmail.com' } });
        fireEvent.change(screen.getByLabelText(/Contraseña \* \(mín\. 6 caracteres\)/i), { target: { value: 'password123' } });
        fireEvent.change(screen.getByLabelText(/Confirmar Contraseña \*/i), { target: { value: 'password123' } });

        const btnSubmit = screen.getByRole('button', { name: /registrar cuenta de postulante/i });
        fireEvent.click(btnSubmit);

        expect(handleAutenticado).not.toHaveBeenCalled();
        expect(screen.getByRole('alert')).toHaveTextContent(/módulo 11/i);
    });

    it('debe bloquear el registro si no se aceptan las políticas de privacidad y tratamiento de datos', () => {
        const handleAutenticado = vi.fn();
        render(<PortalAuthPostulante onAutenticado={handleAutenticado} onVolver={() => {}} />);

        const tabRegistro = screen.getByRole('button', { name: /crear usuario postulante/i });
        fireEvent.click(tabRegistro);

        // RUT válido (21756200-7)
        fireEvent.change(screen.getByLabelText(/RUT \*/i), { target: { value: '21756200' } });
        fireEvent.change(screen.getByLabelText(/dígito verificador/i), { target: { value: '7' } });
        fireEvent.change(screen.getByLabelText(/Nombres \*/i), { target: { value: 'Juan' } });
        fireEvent.change(screen.getByLabelText(/Apellidos \*/i), { target: { value: 'Pérez' } });
        fireEvent.change(screen.getByLabelText(/Correo Electrónico/i), { target: { value: 'juan.perez@gmail.com' } });
        fireEvent.change(screen.getByLabelText(/Contraseña \* \(mín\. 6 caracteres\)/i), { target: { value: 'password123' } });
        fireEvent.change(screen.getByLabelText(/Confirmar Contraseña \*/i), { target: { value: 'password123' } });

        const btnSubmit = screen.getByRole('button', { name: /registrar cuenta de postulante/i });
        fireEvent.click(btnSubmit);

        expect(handleAutenticado).not.toHaveBeenCalled();
        expect(screen.getByRole('alert')).toHaveTextContent(/privacidad/i);
    });
});

describe('Validación de Perfil Completo antes de Postular (B4 -> F3)', () => {
    it('debe identificar los campos faltantes del perfil cuando recién se crea la cuenta', () => {
        const faltantes = obtenerCamposFaltantesPerfil({
            rut: '21.756.200-7',
            nombres: 'Juan',
            apellidos: 'Pérez',
            email: 'juan@gmail.com',
            direccion: '',
            comuna: '',
            fecha_nacimiento: '',
            cv_pdf: '',
        });

        expect(faltantes).toContain('Dirección');
        expect(faltantes).toContain('Comuna');
        expect(faltantes).toContain('Fecha de nacimiento');
        expect(faltantes).toContain('Currículum Vitae (CV)');
    });

    it('debe mostrar el botón de completar perfil en TarjetaOferta cuando perfilIncompleto es true', () => {
        const handleIrAPerfil = vi.fn();
        render(
            <TarjetaOferta
                puesto={{ id: 1, titulo: 'Buzo Básico', planta: 'Puerto Montt', familiaCargo: 'Operaciones', vacantes: 2 }}
                perfilIncompleto={true}
                onPostular={() => {}}
                onIrAPerfil={handleIrAPerfil}
            />
        );

        const btnCompletar = screen.getByRole('button', { name: /completa tu perfil para postular/i });
        expect(btnCompletar).toBeInTheDocument();
        fireEvent.click(btnCompletar);
        expect(handleIrAPerfil).toHaveBeenCalledTimes(1);
    });
});

describe('Edición de Ofertas e Historial de Modificaciones (F2)', () => {
    it('debe incrementar conteoModificaciones y registrar historialModificaciones al editar un puesto', () => {
        localStorage.clear();
        const creados = registrarPuestoGlobal({
            id: 99,
            area_id: 1,
            titulo: 'Analista QA',
            planta: 'Puerto Montt',
            familiaCargo: 'Sistemas y TI',
            vacantes: 1,
        });
        const inicial = creados.find((p) => p.id === 99);
        expect(inicial.conteoModificaciones).toBe(0);

        const actualizados = actualizarPuestoGlobal(99, {
            vacantes: 3,
            planta: 'Osorno',
            modificadoPor: 'Carlos Mendoza (Jefe Sistemas y TI)',
            forzarCalculoLocal: true,
        });
        const editado = actualizados.find((p) => p.id === 99);

        expect(editado.conteoModificaciones).toBe(1);
        expect(editado.historialModificaciones).toHaveLength(1);
        expect(editado.historialModificaciones[0].detalle).toMatch(/Vacantes: 1 → 3/);
        expect(editado.historialModificaciones[0].detalle).toMatch(/Planta: Puerto Montt → Osorno/);
    });
});

describe('Citaciones Google Calendar y Fechas Operativas (E1 -> E2 -> E3)', () => {
    it('debe construir una URL válida de Google Calendar con tipo de citación e invitado', () => {
        const url = construirUrlGoogleCalendar({
            tipoCitacion: 'Inscripciones a la escuela de buceo',
            fechaHora: '2026-10-25T10:00',
            candidatoNombre: 'Rafael Muñoz',
            candidatoEmail: 'rafael@gmail.com',
            puestoTitulo: 'Buzo Básico',
            planta: 'Puerto Montt',
            evaluador: 'Carolina Díaz',
        });

        expect(url).toContain('https://calendar.google.com/calendar/render?');
        expect(url).toContain('action=TEMPLATE');
        expect(url).toContain('Inscripciones+a+la+escuela+de+buceo');
        expect(url).toContain('add=rafael%40gmail.com');
    });

    it('debe registrar fechas operativas (cierres, vacaciones, mantenimientos, feriados) en el calendario', () => {
        localStorage.clear();
        const lista = registrarFechaEspecialCalendario({
            titulo: 'Cierre de planta por mantención anual',
            tipoEvento: 'Cierres de local',
            fecha: '2026-11-02T08:00',
            planta: 'Castro',
        });

        expect(lista[0].titulo).toBe('Cierre de planta por mantención anual');
        expect(lista[0].tipoEvento).toBe('Cierres de local');
        expect(lista[0].esEventoEspecial).toBe(true);
    });
});

describe('Fusión de Informes y Evaluación Psicolaboral (ModalDetallePsicolaboral)', () => {
    it('debe homologar el vocabulario histórico al estándar psicolaboral formal', () => {
        expect(normalizarDictamen('Recomendado')).toBe('Recomendable');
        expect(normalizarDictamen('Recomendable')).toBe('Recomendable');
        expect(normalizarDictamen('Recomendado con observaciones')).toBe('Con reservas');
        expect(normalizarDictamen('Con reservas')).toBe('Con reservas');
        expect(normalizarDictamen('No recomendado')).toBe('No recomendable');
        expect(normalizarDictamen('No recomendable')).toBe('No recomendable');
        expect(normalizarDictamen('Pendiente')).toBe('Pendiente');
    });

    it('debe renderizar la ficha del postulante y permitir alternar entre evaluación y consultas de jefatura', () => {
        const solicitudMock = {
            id: 1,
            rut: '21.756.200-7',
            nombre: 'Luis Mancilla Peralta',
            nombres: 'Luis Andrés',
            apellidos: 'Mancilla Peralta',
            cargo: 'Desarrollador Full Stack',
            planta: 'Puerto Montt',
            estado: 'En proceso',
            resultadoPsicologico: 'Recomendable',
            conclusiones: 'Excelente perfil técnico y proactividad.',
            fortalezas: ['Trabajo en equipo', 'React'],
            debilidades: ['Poca experiencia presencial'],
        };

        const informeMock = {
            id: 50,
            candidatoId: 1,
            estado: 'Abierta',
            urgencia: 'Alta',
            preguntas: [
                { id: 1, texto: '¿Tiene disponibilidad para turnos de emergencia?', respuestas: [] },
            ],
        };

        render(
            <ModalDetallePsicolaboral
                isOpen={true}
                solicitud={solicitudMock}
                informe={informeMock}
                rolActual="evaluador"
                onCerrar={() => {}}
            />
        );

        // Ficha del postulante en panel izquierdo
        expect(screen.getByText('Luis Mancilla Peralta')).toBeInTheDocument();
        expect(screen.getByText('21.756.200-7')).toBeInTheDocument();

        // Pestañas unificadas presentes
        expect(screen.getByRole('button', { name: /evaluación psicolaboral/i })).toBeInTheDocument();
        const tabConsultas = screen.getByRole('button', { name: /consultas e informe de jefatura/i });
        expect(tabConsultas).toBeInTheDocument();

        // Alternar a la pestaña de consultas de jefatura
        fireEvent.click(tabConsultas);
        expect(screen.getByText(/¿Tiene disponibilidad para turnos de emergencia\?/i)).toBeInTheDocument();
    });

    it('debe tener "Sin observaciones" por defecto en Dictamen Psicolaboral y pasar a "En proceso" al cerrar el informe', async () => {
        const handleGuardarEvaluacion = vi.fn();
        const handleCambiarEstadoInforme = vi.fn();
        const solicitudMock = {
            id: 2,
            rut: '20.345.118-3',
            nombre: 'Camila Soto Vargas',
            cargo: 'Prevencionista de Faena',
            planta: 'Osorno',
            estado: 'Pendiente',
            resultadoPsicologico: 'Pendiente',
        };
        const informeMock = {
            id: 60,
            candidatoId: 2,
            estado: 'Abierta',
            dictamen: 'Pendiente',
            preguntas: [],
        };

        render(
            <ModalDetallePsicolaboral
                isOpen={true}
                solicitud={solicitudMock}
                informe={informeMock}
                rolActual="evaluador"
                onGuardarEvaluacion={handleGuardarEvaluacion}
                onCambiarEstadoInforme={handleCambiarEstadoInforme}
                onCerrar={() => {}}
            />
        );

        const selectDictamen = screen.getByLabelText(/dictamen psicolaboral oficial/i);
        expect(selectDictamen.value).toBe('Sin observaciones');

        const textareaObs = screen.getByLabelText(/observaciones y conclusiones psicolaborales/i);
        expect(textareaObs.value).toBe('Sin observaciones');

        const btnCerrar = screen.getByRole('button', { name: /cerrar informe psicolaboral/i });
        fireEvent.click(btnCerrar);

        await waitFor(() => {
            expect(handleGuardarEvaluacion).toHaveBeenCalledWith(
                2,
                expect.objectContaining({
                    resultadoPsicologico: 'Sin observaciones',
                    conclusiones: 'Sin observaciones',
                    estado: 'En proceso',
                })
            );
            expect(handleCambiarEstadoInforme).toHaveBeenCalledWith(60, 'En proceso');
        });
    });
});

describe('Nuevos Requerimientos: Registro completo, Etiquetas y Múltiples PDFs', () => {
    it('debe permitir ingresar número de contacto, correo, dirección y ciudad en la creación de usuario postulante', () => {
        render(<PortalAuthPostulante onAutenticado={() => {}} onVolver={() => {}} />);
        fireEvent.click(screen.getByRole('button', { name: /crear usuario postulante/i }));

        expect(screen.getByLabelText(/número de contacto/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/correo electrónico/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/dirección/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/ciudad \/ comuna/i)).toBeInTheDocument();
    });

    it('debe mostrar "Etiquetas" en lugar de "Cualidades solicitadas" en TarjetaOferta', () => {
        render(
            <TarjetaOferta
                puesto={{
                    id: 10,
                    titulo: 'Operador de Planta',
                    planta: 'Puerto Montt',
                    familiaCargo: 'Operaciones Productivas',
                    vacantes: 2,
                    etiquetas: ['Licencia B', 'Trabajo en equipo'],
                }}
                onPostular={() => {}}
            />
        );
        expect(screen.getByText('Etiquetas')).toBeInTheDocument();
        expect(screen.queryByText(/cualidades solicitadas/i)).not.toBeInTheDocument();
    });

    it('debe mostrar la sección de múltiples documentos PDF en el perfil del postulante', () => {
        render(
            <EditarPerfilPostulanteView
                candidato={{
                    id: 1,
                    nombres: 'Luis',
                    apellidos: 'Mancilla',
                    rut: '21.756.200-7',
                    email: 'luis@gmail.com',
                    direccion: 'Av. Angelmó 1420',
                    comuna: 'Puerto Montt',
                    fecha_nacimiento: '1998-05-14',
                    cv_pdf: 'cv_luis.pdf',
                    documentos: [
                        { id: 'doc1', tipo: 'Licencia Profesional', nombre: 'Licencia A4', archivo: 'licencia_a4.pdf' },
                        { id: 'doc2', tipo: 'Examen de Salud', nombre: 'Examen Ocupacional', archivo: 'examen.pdf' },
                    ],
                }}
                onGuardar={() => {}}
                onVolver={() => {}}
            />
        );

        expect(screen.getByText('2 documentos adjuntos')).toBeInTheDocument();
        expect(screen.getByText('Licencia A4')).toBeInTheDocument();
        expect(screen.getByText('Examen Ocupacional')).toBeInTheDocument();
    });

    it('debe permitir registrar un postulante en modo local cuando el backend responde 502 Bad Gateway', async () => {
        localStorage.clear();
        const spy = vi.spyOn(api, 'registroCandidato').mockRejectedValueOnce(
            Object.assign(new Error('Error HTTP 502: Bad Gateway'), { status: 502 })
        );

        const sesion = await registrarCuentaPostulante({
            rut: '18.555.444-3',
            nombres: 'Carlos',
            apellidos: 'Méndez',
            email: 'carlos.mendez.502@gmail.com',
            telefono: '+56 9 8877 6655',
            direccion: 'Los Robles 120',
            comuna: 'Puerto Montt',
            password: 'password123',
            consentimientoPrivacidad: true,
        });

        expect(sesion.desdeBackend).toBe(false);
        expect(sesion.candidato.email).toBe('carlos.mendez.502@gmail.com');
        expect(sesion.candidato.telefono).toBe('+56 9 8877 6655');
        expect(sesion.candidato.direccion).toBe('Los Robles 120');
        expect(sesion.candidato.comuna).toBe('Puerto Montt');
        spy.mockRestore();
    });
});

describe('Seguridad EFT-E05: PortalLoginEmpleado (@aquachile.cl y Microsoft Entra ID)', () => {
    it('debe rechazar correos no corporativos antes de enviar credenciales', () => {
        const onAutenticado = vi.fn();
        render(<PortalLoginEmpleado onAutenticado={onAutenticado} onVolver={() => {}} />);

        fireEvent.change(screen.getByLabelText(/correo electrónico corporativo/i), {
            target: { value: 'externo@gmail.com' },
        });
        fireEvent.change(screen.getByLabelText(/contraseña/i), {
            target: { value: 'password123' },
        });

        fireEvent.click(screen.getByRole('button', { name: /iniciar sesión/i }));

        expect(onAutenticado).not.toHaveBeenCalled();
        expect(screen.getByRole('alert')).toHaveTextContent(/@aquachile\.cl/i);
    });

    it('debe mostrar la opción de ingreso con Microsoft Entra ID (Simulado)', () => {
        render(<PortalLoginEmpleado onAutenticado={() => {}} onVolver={() => {}} />);
        expect(
            screen.getByRole('button', { name: /ingresar con microsoft entra id/i })
        ).toBeInTheDocument();
    });
});

describe('EFT-E06: Portal Público sin Login y Ofertas Completas', () => {
    it('debe mostrar las ofertas laborales abiertas y formulario de postulación sin exigir inicio de sesión', () => {
        localStorage.clear();
        render(<CandidatoPage onVolver={() => {}} />);

        expect(screen.getByText(/portal público de empleos/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/buscar ofertas laborales/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/filtrar ofertas por área/i)).toBeInTheDocument();
        expect(screen.getByText('Desarrollador Full Stack')).toBeInTheDocument();

        const botonesPostular = screen.getAllByRole('button', { name: /^postular$/i });
        expect(botonesPostular.length).toBeGreaterThan(0);

        fireEvent.click(botonesPostular[0]);
        expect(screen.getByText(/formulario de postulación/i)).toBeInTheDocument();
    });
});
