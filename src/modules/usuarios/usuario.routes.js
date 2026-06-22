import { Router } from 'express';
import * as ctrl from './usuario.controller.js';
import { autenticar, requiereRol } from '../../middlewares/auth.js';

const router = Router();

router.get('/', autenticar, requiereRol('Administrador'), ctrl.listar);
router.post('/registro', ctrl.registrar);
router.post('/admin/registro', autenticar, requiereRol('Administrador'), ctrl.registrarComoAdmin);
router.post('/login', ctrl.login);
router.get('/:email', autenticar, ctrl.obtenerPerfil);

export default router;
