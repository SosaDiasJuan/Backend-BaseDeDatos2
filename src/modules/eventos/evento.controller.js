import * as eventoService from './evento.service.js';

export async function listar(req, res, next) {
  try {
    res.json(await eventoService.listar());
  } catch (err) { next(err); }
}

// TODO: crear (POST /), habilitarSector (POST /:id/sectores).
