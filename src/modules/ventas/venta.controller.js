import * as ventaService from './venta.service.js';

export async function listarPorUsuario(req, res, next) {
  try {
    const { email } = req.params;
    res.json(await ventaService.listarDeUsuario(email));
  } catch (err) { next(err); }
}

// TODO: crear (POST /).
