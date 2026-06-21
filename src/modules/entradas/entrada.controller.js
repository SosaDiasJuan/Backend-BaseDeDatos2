import * as entradaService from './entrada.service.js';

export async function listarMias(req, res, next) {
  try {
    res.json(await entradaService.listarMias(req.usuario.email));
  } catch (err) { next(err); }
}

export async function obtenerEntrada(req, res, next) {
  try {
    res.json(await entradaService.obtenerPorId(req.params.id, req.usuario.email));
  } catch (err) { next(err); }
}

export async function generarQr(req, res, next) {
  try {
    res.json(await entradaService.generarQr(req.params.id, req.usuario.email));
  } catch (err) { next(err); }
}
