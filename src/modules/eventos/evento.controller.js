import * as eventoService from './evento.service.js';

export async function listar(req, res, next) {
  try {
    res.json(await eventoService.listar(req.usuario));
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

export async function asignaciones(req, res, next) {
  try {
    res.json(await eventoService.asignaciones(req.params.id, req.usuario.email));
  } catch (err) { next(err); }
}

export async function guardarAsignaciones(req, res, next) {
  try {
    res.json(await eventoService.guardarAsignaciones(req.params.id, req.body, req.usuario.email));
  } catch (err) { next(err); }
}

export async function coberturaValidacion(req, res, next) {
  try {
    res.json(await eventoService.coberturaValidacion(req.params.id, req.usuario.email));
  } catch (err) { next(err); }
}

export async function cerrar(req, res, next) {
  try {
    res.json(await eventoService.cerrar(req.params.id, req.usuario.email));
  } catch (err) { next(err); }
}
