// Rutas del modulo entradas. Se montan en /api/entradas desde src/routes/index.js.
import { Router } from 'express';
import * as ctrl from './entrada.controller.js';

const router = Router();

router.get('/usuario/:email', ctrl.listarEntradas);
router.get('/:id', ctrl.obtenerEntrada);

export default router;
