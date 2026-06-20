import * as eventoService from './evento.service.js';

export async function listar(req, res, next) {
  try {
    res.json(await eventoService.listar());
  } catch (err) {
    next(err);
  }
}

export async function crear(req, res, next) {
  try {
    const resultado = await eventoService.crear(req.body, req.usuario.email);
    res.status(201).json(resultado);
  } catch (err) {
    next(err);
  }
}

export async function habilitarSectores(req, res, next) {
  try {
    const { id } = req.params;

    const resultado = await eventoService.habilitarSectores(
      id,
      req.body,
      req.usuario.email
    );

    res.json(resultado);
  } catch (err) {
    next(err);
  }
}

export async function rankingVentas(req, res, next) {
  try {
    res.json(await eventoService.rankingVentas());
  } catch (err) {
    next(err);
  }
}

export async function actualizar(req, res, next) {
  try {
    const resultado = await eventoService.actualizar(
      req.params.id,
      req.body,
      req.usuario.email
    );
    res.json(resultado);
  } catch (err) {
    next(err);
  }
}
