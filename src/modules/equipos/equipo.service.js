import * as equipoRepository from './equipo.repository.js';

export async function listar() {
  return equipoRepository.listar();
}
