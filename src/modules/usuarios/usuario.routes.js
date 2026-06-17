import { Router } from 'express';
import * as ctrl from './usuario.controller.js';

const router = Router();

router.get('/:email', ctrl.obtenerPerfil);
// TODO: POST /registro, POST /login

export default router;
