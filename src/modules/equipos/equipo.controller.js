import * as equipoService from './equipo.service.js';

export async function listar(req, res, next) {
  try {
    res.json(await equipoService.listar());
  } catch (err) {
    next(err);
  }
}
