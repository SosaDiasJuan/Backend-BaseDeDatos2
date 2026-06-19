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
    const resultado = await eventoService.crear(req.body);
    res.status(201).json(resultado);
  } catch (err) {
    next(err);
  }
}

export async function habilitarSector(req, res, next) {
  try {
    const { id } = req.params;

    const resultado = await eventoService.habilitarSector(
      id,
      req.body.idSector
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