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

export async function crear(req, res, next) {
  try {
    const estadio = await estadioService.crear(req.body, req.usuario.email);
    res.status(201).json(estadio);
  } catch (err) { next(err); }
}

export async function actualizar(req, res, next) {
  try {
    const estadio = await estadioService.actualizar(
      req.params.id,
      req.body,
      req.usuario.email
    );
    res.json(estadio);
  } catch (err) { next(err); }
}

export async function eliminar(req, res, next) {
  try {
    await estadioService.eliminar(req.params.id, req.usuario.email, req.body?.password);
    res.status(204).send();
  } catch (err) { next(err); }
}
