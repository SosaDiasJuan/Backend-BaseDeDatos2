// Logica de negocio del modulo entradas.
// Acá viven las reglas: estado activa/consumida, titularidad, limites.
// Nunca tocar SQL aca: llamar al repository.
import * as entradaRepo from './entrada.repository.js';

export async function listarPorUsuario(email) {
  return entradaRepo.getEntradasPorUsuario(email);
}

export async function obtenerPorId(id) {
  const entrada = await entradaRepo.getEntradaPorId(id);
  if (!entrada) {
    const err = new Error('Entrada no encontrada');
    err.status = 404;
    throw err;
  }
  return entrada;
}

// TODO: marcarConsumida(id, funcionarioEmail), cambiarPropietario(id, nuevoEmail), etc.
