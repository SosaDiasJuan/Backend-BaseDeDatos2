import * as repository from './evento.repository.js';

export async function listar() {
  return repository.listar();
}

export async function crear(datos) {

  const existeSolape =
    await repository.existeSolape(
      datos.id_estadio,
      datos.fecha,
      datos.hora
    );

  if (existeSolape) {
    throw new Error(
      'Ya existe un evento en ese estadio para esa fecha y hora'
    );
  }

  return repository.crear(datos);
}

export async function habilitarSector(
  idEvento,
  idSector
) {
  return repository.habilitarSector(
    idEvento,
    idSector
  );
}

export async function rankingVentas() {
  return repository.rankingVentas();
}