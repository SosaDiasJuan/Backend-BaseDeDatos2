import { Router } from 'express';
import * as ctrl from '../controllers/entrada.controller.js';

const router = Router();
router.get('/usuario/:email', ctrl.listarEntradas);
export default router;