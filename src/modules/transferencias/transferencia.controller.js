import * as transferenciaService from './transferencia.service.js';

export async function listarPorUsuario(req, res, next) {
  try {
    const { email } = req.params;
    res.json(await transferenciaService.listarDeUsuario(email));
  } catch (err) { next(err); }
}
