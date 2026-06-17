import * as entradaRepo from '../repositories/entrada.repository.js';

export async function listarEntradas(req, res, next) {
  try {
    const { email } = req.params;
    const datos = await entradaRepo.getEntradasPorUsuario(email);
    res.json(datos);
  } catch (err) {
    next(err);
  }
}