import * as entradaRepo from './entrada.repository.js';

export async function listarMias(email) {
  return entradaRepo.getEntradasPorUsuario(email);
}

export async function obtenerPorId(id, email) {
  const entrada = await entradaRepo.getEntradaPorId(normalizarId(id));
  if (!entrada) lanzarError('ENTRADA_NO_ENCONTRADA', 'Entrada no encontrada', 404);
  if (entrada.email_propietario !== email) {
    lanzarError('ENTRADA_AJENA', 'La entrada pertenece a otro usuario', 403);
  }
  return entrada;
}

function normalizarId(valor) {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) lanzarError('ID_INVALIDO', 'Id de entrada invalido', 400);
  return id;
}

function lanzarError(code, message, status) {
  const err = new Error(message);
  err.code = code;
  err.status = status;
  throw err;
}
