// Logica de negocio de estadios y sectores.
// Reglas tipicas: capacidad maxima como tope duro, costo por sector.
import * as estadioRepo from './estadio.repository.js';
import { validarPasswordActual } from '../usuarios/usuario.service.js';

export async function listar() {
  return estadioRepo.listarEstadios();
}

export async function sectoresDe(idEstadio) {
  return estadioRepo.sectoresPorEstadio(idEstadio);
}

export async function crear(datos = {}, emailAdmin) {
  const nombre = String(datos.nombre || '').trim();
  const pais = String(datos.pais || '').trim();
  const ciudad = String(datos.ciudad || '').trim();

  if (!nombre || !pais || !ciudad) {
    const err = new Error('Nombre, pais y ciudad son obligatorios');
    err.status = 400;
    throw err;
  }

  const sectores = normalizarSectores(datos.sectores);

  const jurisdiccion = await estadioRepo.obtenerJurisdiccionAdmin(emailAdmin);
  if (!jurisdiccion) {
    const err = new Error('El administrador no tiene una jurisdiccion asignada');
    err.status = 403;
    throw err;
  }

  if (jurisdiccion.toLocaleLowerCase() !== pais.toLocaleLowerCase()) {
    const err = new Error(`Solo puede registrar estadios de ${jurisdiccion}`);
    err.status = 403;
    throw err;
  }

  try {
    return await estadioRepo.crearEstadioConSectores({
      nombre,
      pais: jurisdiccion,
      ciudad,
      sectores,
    });
  } catch (err) {
    if (err.code === 'ER_NO_REFERENCED_ROW_2') {
      const badRequest = new Error(`El pais ${jurisdiccion} no existe`);
      badRequest.status = 400;
      throw badRequest;
    }
    throw err;
  }
}

export async function actualizar(idEstadio, datos = {}, emailAdmin) {
  const id = Number(idEstadio);
  if (!Number.isInteger(id) || id <= 0) {
    const err = new Error('Id de estadio invalido');
    err.status = 400;
    throw err;
  }

  const nombre = String(datos.nombre || '').trim();
  const pais = String(datos.pais || '').trim();
  const ciudad = String(datos.ciudad || '').trim();
  if (!nombre || !pais || !ciudad) {
    const err = new Error('Nombre, pais y ciudad son obligatorios');
    err.status = 400;
    throw err;
  }
  const sectores = normalizarSectores(datos.sectores, true);

  const [jurisdiccion, estadio] = await Promise.all([
    estadioRepo.obtenerJurisdiccionAdmin(emailAdmin),
    estadioRepo.obtenerEstadioPorId(id),
  ]);
  if (!estadio) {
    const err = new Error('Estadio no encontrado');
    err.status = 404;
    throw err;
  }
  if (!jurisdiccion || estadio.pais.toLocaleLowerCase() !== jurisdiccion.toLocaleLowerCase()) {
    const err = new Error('No puede editar estadios fuera de su jurisdiccion');
    err.status = 403;
    throw err;
  }
  if (pais.toLocaleLowerCase() !== jurisdiccion.toLocaleLowerCase()) {
    const err = new Error(`El estadio debe permanecer dentro de ${jurisdiccion}`);
    err.status = 403;
    throw err;
  }

  try {
    return await estadioRepo.actualizarEstadioConSectores(id, {
      nombre,
      pais: jurisdiccion,
      ciudad,
      sectores,
    });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      const conflict = new Error('No se puede quitar un sector utilizado por eventos o entradas');
      conflict.status = 409;
      throw conflict;
    }
    if (err.code === 'SECTOR_INVALIDO') {
      err.status = 400;
    }
    if (err.code === 'ESTADIO_NO_ENCONTRADO') {
      err.status = 404;
    }
    throw err;
  }
}

export async function eliminar(idEstadio, emailAdmin, password) {
  const id = Number(idEstadio);
  if (!Number.isInteger(id) || id <= 0) {
    const err = new Error('Id de estadio invalido');
    err.status = 400;
    throw err;
  }

  const [jurisdiccion, estadio] = await Promise.all([
    estadioRepo.obtenerJurisdiccionAdmin(emailAdmin),
    estadioRepo.obtenerEstadioPorId(id),
  ]);
  if (!estadio) {
    const err = new Error('Estadio no encontrado');
    err.status = 404;
    throw err;
  }
  if (!jurisdiccion || estadio.pais.toLocaleLowerCase() !== jurisdiccion.toLocaleLowerCase()) {
    const err = new Error('No puede borrar estadios fuera de su jurisdiccion');
    err.status = 403;
    throw err;
  }
  if (!(await validarPasswordActual(emailAdmin, password))) {
    const err = new Error('Contraseña incorrecta');
    err.status = 401;
    throw err;
  }

  try {
    await estadioRepo.eliminarEstadio(id);
  } catch (err) {
    if (err.code === 'ESTADIO_CON_EVENTOS') {
      const conflict = new Error('No se puede borrar un estadio que ya tiene eventos asociados');
      conflict.status = 409;
      throw conflict;
    }
    throw err;
  }
}

function normalizarSectores(datosSectores, mantenerIds = false) {
  if (!Array.isArray(datosSectores) || datosSectores.length === 0) {
    const err = new Error('Debe ingresar al menos un sector');
    err.status = 400;
    throw err;
  }

  const sectores = datosSectores.map((sector, index) => {
    const codigo = String(sector.codigo || '').trim().toUpperCase();
    const capacidad = Number(sector.capacidad_maxima);
    const costo = Number(sector.costo_entrada);
    const id = sector.id == null || sector.id === '' ? null : Number(sector.id);

    if (!codigo) {
      const err = new Error(`El codigo del sector ${index + 1} es obligatorio`);
      err.status = 400;
      throw err;
    }
    if (codigo.length > 10) {
      const err = new Error(`El codigo del sector ${index + 1} no puede superar 10 caracteres`);
      err.status = 400;
      throw err;
    }
    if (!Number.isInteger(capacidad) || capacidad <= 0) {
      const err = new Error(`La capacidad del sector ${codigo} debe ser un entero mayor a cero`);
      err.status = 400;
      throw err;
    }
    if (!Number.isFinite(costo) || costo < 0) {
      const err = new Error(`El costo del sector ${codigo} debe ser mayor o igual a cero`);
      err.status = 400;
      throw err;
    }
    if (mantenerIds && id != null && (!Number.isInteger(id) || id <= 0)) {
      const err = new Error(`El id del sector ${codigo} es invalido`);
      err.status = 400;
      throw err;
    }

    return {
      ...(mantenerIds && id != null ? { id } : {}),
      codigo,
      capacidad_maxima: capacidad,
      costo_entrada: costo,
    };
  });

  const codigos = sectores.map((sector) => sector.codigo);
  if (new Set(codigos).size !== codigos.length) {
    const err = new Error('Los codigos de sector no pueden repetirse dentro del estadio');
    err.status = 400;
    throw err;
  }
  const ids = sectores.filter((sector) => sector.id != null).map((sector) => sector.id);
  if (new Set(ids).size !== ids.length) {
    const err = new Error('No se puede enviar el mismo sector mas de una vez');
    err.status = 400;
    throw err;
  }

  return sectores;
}
