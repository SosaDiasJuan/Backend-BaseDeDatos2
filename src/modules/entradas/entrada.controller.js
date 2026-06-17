// Controlador del modulo entradas.
// Recibe la request, llama al service, devuelve JSON. Sin SQL ni reglas de negocio.
import * as entradaService from './entrada.service.js';

export async function listarEntradas(req, res, next) {
  try {
    const { email } = req.params;
    const datos = await entradaService.listarPorUsuario(email);
    res.json(datos);
  } catch (err) {
    next(err);
  }
}

export async function obtenerEntrada(req, res, next) {
  try {
    const { id } = req.params;
    const entrada = await entradaService.obtenerPorId(id);
    res.json(entrada);
  } catch (err) {
    next(err);
  }
}
