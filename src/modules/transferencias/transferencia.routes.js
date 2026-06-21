import { Router } from 'express';
import * as ctrl from './transferencia.controller.js';
import { autenticar, requiereRol } from '../../middlewares/auth.js';

const router = Router();

router.get('/usuario/:email', autenticar, ctrl.listarPorUsuario);
router.post('/', autenticar, requiereRol('UsuarioGen'), ctrl.solicitar);
router.put('/:id/aceptar', autenticar, requiereRol('UsuarioGen'), ctrl.aceptar);
router.put('/:id/rechazar', autenticar, requiereRol('UsuarioGen'), ctrl.rechazar);

export default router;
