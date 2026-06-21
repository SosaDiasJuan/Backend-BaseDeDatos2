import * as validacionService from './validacion.service.js';

export async function dispositivosMios(req, res, next) {
  try {
    res.json(await validacionService.dispositivosDe(req.usuario.email));
  } catch (err) { next(err); }
}

export async function validar(req, res, next) {
  try {
    res.json(await validacionService.validar(req.body, req.usuario.email));
  } catch (err) { next(err); }
}
