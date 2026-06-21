import * as ventaService from './venta.service.js';

export async function crear(req, res, next) {
  try {
    res.status(201).json(await ventaService.crear(req.body, req.usuario.email));
  } catch (err) { next(err); }
}

export async function configuracion(req, res, next) {
  try {
    res.json(ventaService.configuracion());
  } catch (err) { next(err); }
}

export async function listarMias(req, res, next) {
  try {
    res.json(await ventaService.listarMias(req.usuario.email));
  } catch (err) { next(err); }
}

export async function ranking(req, res, next) {
  try {
    res.json(await ventaService.rankingCompradores());
  } catch (err) { next(err); }
}

export async function confirmar(req, res, next) {
  try {
    res.json(await ventaService.confirmar(req.params.id, req.usuario.email));
  } catch (err) { next(err); }
}

export async function pagar(req, res, next) {
  try {
    res.json(await ventaService.pagar(req.params.id, req.usuario.email));
  } catch (err) { next(err); }
}

export async function completar(req, res, next) {
  try {
    res.json(await ventaService.completar(req.params.id, req.usuario.email));
  } catch (err) { next(err); }
}

export async function cancelar(req, res, next) {
  try {
    res.json(await ventaService.cancelar(req.params.id, req.usuario.email));
  } catch (err) { next(err); }
}

export async function obtener(req, res, next) {
  try {
    res.json(await ventaService.obtener(req.params.id, req.usuario.email));
  } catch (err) { next(err); }
}
