import * as validacionService from './validacion.service.js';

export async function dispositivosDe(req, res, next) {
  try {
    const { email } = req.params;
    res.json(await validacionService.dispositivosDe(email));
  } catch (err) { next(err); }
}

// TODO: validar (POST /).
