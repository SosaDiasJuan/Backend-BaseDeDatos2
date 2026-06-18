import { Router } from 'express';
import * as controller from './evento.controller.js';

const router = Router();

router.get('/', controller.listar);

router.post('/', controller.crear);

router.post('/:id/sectores', controller.habilitarSector);

router.get('/ranking/ventas', controller.rankingVentas);

export default router;