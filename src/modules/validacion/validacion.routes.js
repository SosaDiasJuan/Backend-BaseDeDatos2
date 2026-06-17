import { Router } from 'express';
import * as ctrl from './validacion.controller.js';

const router = Router();

router.get('/dispositivos/:email', ctrl.dispositivosDe);

export default router;
