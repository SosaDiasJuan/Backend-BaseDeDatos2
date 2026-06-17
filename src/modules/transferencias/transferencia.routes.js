import { Router } from 'express';
import * as ctrl from './transferencia.controller.js';

const router = Router();

router.get('/usuario/:email', ctrl.listarPorUsuario);

export default router;
