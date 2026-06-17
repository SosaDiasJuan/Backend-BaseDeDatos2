// Logica de negocio de estadios y sectores.
// Reglas tipicas: capacidad maxima como tope duro, costo por sector.
import * as estadioRepo from './estadio.repository.js';

export async function listar() {
  return estadioRepo.listarEstadios();
}

export async function sectoresDe(idEstadio) {
  return estadioRepo.sectoresPorEstadio(idEstadio);
}
