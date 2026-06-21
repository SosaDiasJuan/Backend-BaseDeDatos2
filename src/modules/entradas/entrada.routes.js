import { Router } from 'express';
import * as ctrl from './entrada.controller.js';
import { autenticar, requiereRol } from '../../middlewares/auth.js';

const router = Router();

router.get('/mias', autenticar, requiereRol('UsuarioGen'), ctrl.listarMias);
router.get('/:id/qr', autenticar, requiereRol('UsuarioGen'), ctrl.generarQr);
router.get('/:id', autenticar, requiereRol('UsuarioGen'), ctrl.obtenerEntrada);

export default router;
