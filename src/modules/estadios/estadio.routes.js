import { Router } from 'express';
import * as ctrl from './estadio.controller.js';

const router = Router();

router.get('/', ctrl.listar);
router.get('/:id/sectores', ctrl.sectores);

export default router;
