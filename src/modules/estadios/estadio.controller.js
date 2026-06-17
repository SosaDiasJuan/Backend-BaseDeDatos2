import * as estadioService from './estadio.service.js';

export async function listar(req, res, next) {
  try {
    res.json(await estadioService.listar());
  } catch (err) { next(err); }
}

export async function sectores(req, res, next) {
  try {
    const { id } = req.params;
    res.json(await estadioService.sectoresDe(id));
  } catch (err) { next(err); }
}
