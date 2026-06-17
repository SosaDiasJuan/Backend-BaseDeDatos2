// Logica de negocio de eventos: validar no superposicion en el mismo estadio,
// habilitacion de sectores, asignacion de funcionarios.
import * as eventoRepo from './evento.repository.js';

export async function listar() {
  return eventoRepo.listarEventos();
}

export async function validarNoSuperposicion(idEstadio, fecha, hora) {
  const ocupado = await eventoRepo.hayEventoEnHorario(idEstadio, fecha, hora);
  if (ocupado) {
    const err = new Error('Ya existe un evento en ese estadio, fecha y hora');
    err.status = 409;
    throw err;
  }
}

// TODO: crearEvento(datos) -> valida no superposicion + insert + habilita sectores.
