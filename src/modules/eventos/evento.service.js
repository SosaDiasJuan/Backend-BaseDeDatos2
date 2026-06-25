import * as repository from './evento.repository.js';
import { DURACION_RESERVA_EVENTO_MINUTOS } from '../../config/eventos.js';

export async function listar(usuario) {
  if (usuario?.rol === 'Funcionario') {
    return repository.listarAsignadosAFuncionario(usuario.email);
  }
  return repository.listar();
}

export async function obtenerSectorHabilitado(idEvento, idSector) {
  return repository.obtenerSectorHabilitado(idEvento, idSector);
}

export async function crear(datos = {}, emailAdmin) {
  const evento = normalizarEvento(datos);

  try {
    return await repository.crearConSectores(
      { ...evento, email_admin: emailAdmin },
      DURACION_RESERVA_EVENTO_MINUTOS
    );
  } catch (err) {
    traducirError(err);
  }
}

export async function actualizar(idEvento, datos = {}, emailAdmin) {
  const id = normalizarId(idEvento, 'Id de evento invalido');
  const evento = normalizarEvento(datos);

  try {
    return await repository.actualizarConSectores(
      id,
      { ...evento, email_admin: emailAdmin },
      DURACION_RESERVA_EVENTO_MINUTOS
    );
  } catch (err) {
    traducirError(err);
  }
}

export async function habilitarSectores(idEvento, datos = {}, emailAdmin) {
  const id = normalizarId(idEvento, 'Id de evento invalido');
  const idsSectores = normalizarSectores(datos);

  try {
    return await repository.habilitarSectores(id, idsSectores, emailAdmin);
  } catch (err) {
    traducirError(err);
  }
}

export async function rankingVentas() {
  return repository.rankingVentas();
}

export async function asignaciones(idEvento, emailAdmin) {
  try {
    return await repository.obtenerAsignaciones(normalizarId(idEvento, 'Id de evento invalido'), emailAdmin);
  } catch (err) { traducirError(err); }
}

export async function guardarAsignaciones(idEvento, datos = {}, emailAdmin) {
  const id = normalizarId(idEvento, 'Id de evento invalido');
  if (!Array.isArray(datos.asignaciones)) {
    const err = new Error('Las asignaciones deben ser una lista');
    err.status = 400;
    throw err;
  }
  const asignaciones = datos.asignaciones.map((item) => ({
    email_funcionario: String(item.email_funcionario || '').trim().toLowerCase(),
    id_sector: normalizarId(item.id_sector, 'Id de sector invalido'),
  }));
  if (asignaciones.some((item) => !item.email_funcionario)) {
    const err = new Error('El funcionario es obligatorio');
    err.status = 400;
    throw err;
  }
  const claves = asignaciones.map((item) => `${item.email_funcionario}|${item.id_sector}`);
  if (new Set(claves).size !== claves.length) {
    const err = new Error('Hay asignaciones duplicadas');
    err.code = 'ASIGNACION_DUPLICADA';
    err.status = 400;
    throw err;
  }
  try {
    return await repository.reemplazarAsignaciones(id, asignaciones, emailAdmin);
  } catch (err) { traducirError(err); }
}

export async function coberturaValidacion(idEvento, emailAdmin) {
  try {
    return await repository.obtenerCobertura(normalizarId(idEvento, 'Id de evento invalido'), emailAdmin);
  } catch (err) { traducirError(err); }
}

export async function cerrar(idEvento, emailAdmin) {
  try {
    return await repository.cerrarEvento(normalizarId(idEvento, 'Id de evento invalido'), emailAdmin);
  } catch (err) { traducirError(err); }
}

function normalizarEvento(datos) {
  const idEstadio = normalizarId(datos.id_estadio, 'El estadio es obligatorio');
  const idEquipoLocal = normalizarId(datos.id_equipo_local, 'El equipo local es obligatorio');
  const idEquipoVisitante = normalizarId(
    datos.id_equipo_visitante,
    'El equipo visitante es obligatorio'
  );

  if (idEquipoLocal === idEquipoVisitante) {
    const err = new Error('El equipo local y el visitante deben ser distintos');
    err.status = 400;
    throw err;
  }

  const fecha = String(datos.fecha || '').trim();
  const horaOriginal = String(datos.hora || '').trim();
  if (!esFechaValida(fecha)) {
    const err = new Error('La fecha debe tener formato AAAA-MM-DD y ser valida');
    err.status = 400;
    throw err;
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(horaOriginal)) {
    const err = new Error('La hora debe tener formato HH:MM o HH:MM:SS');
    err.status = 400;
    throw err;
  }

  return {
    fecha,
    hora: horaOriginal.length === 5 ? `${horaOriginal}:00` : horaOriginal,
    id_estadio: idEstadio,
    id_equipo_local: idEquipoLocal,
    id_equipo_visitante: idEquipoVisitante,
    ids_sectores: normalizarSectores(datos),
  };
}

function normalizarSectores(datos) {
  let sectores = datos.ids_sectores ?? datos.sectores;
  // Compatibilidad con el contrato anterior de POST /:id/sectores.
  if (sectores == null && datos.idSector != null) sectores = [datos.idSector];

  if (!Array.isArray(sectores) || sectores.length === 0) {
    const err = new Error('Debe habilitar al menos un sector');
    err.status = 400;
    throw err;
  }

  const ids = sectores.map((sector) =>
    normalizarId(
      sector && typeof sector === 'object' ? sector.id : sector,
      'Id de sector invalido'
    )
  );
  if (new Set(ids).size !== ids.length) {
    const err = new Error('No se puede enviar el mismo sector mas de una vez');
    err.status = 400;
    throw err;
  }
  return ids;
}

function normalizarId(valor, mensaje) {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) {
    const err = new Error(mensaje);
    err.status = 400;
    throw err;
  }
  return id;
}

function esFechaValida(fecha) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const fechaUtc = new Date(`${fecha}T00:00:00Z`);
  return !Number.isNaN(fechaUtc.getTime()) && fechaUtc.toISOString().slice(0, 10) === fecha;
}

function traducirError(err) {
  if (err.code === 'EVENTO_SOLAPADO') err.status = 409;
  if (err.code === 'EQUIPO_NO_DISPONIBLE') err.status = 409;
  if (err.code === 'FUERA_DE_JURISDICCION') err.status = 403;
  if (['ESTADIO_NO_ENCONTRADO', 'EVENTO_NO_ENCONTRADO'].includes(err.code)) err.status = 404;
  if (err.code === 'ADMIN_NO_ENCONTRADO') err.status = 403;
  if (['EQUIPO_NO_ENCONTRADO', 'SECTOR_INVALIDO'].includes(err.code)) err.status = 400;
  if (err.code === 'SECTOR_EN_USO') err.status = 409;
  if (err.code === 'EVENTO_CERRADO') err.status = 409;
  if (err.code === 'EVENTO_SIN_ASIGNACIONES') err.status = 409;
  if (err.code === 'SECTORES_SIN_VALIDAR') err.status = 409;
  if (err.code === 'FUNCIONARIO_INVALIDO') err.status = 400;
  if (err.code === 'ASIGNACION_DUPLICADA') err.status = 400;
  throw err;
}
