import { Router } from 'express';
import * as equipoController from './equipo.controller.js';

const router = Router();

router.get('/', equipoController.listar);

export default router;
