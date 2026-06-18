import { Router } from 'express';
import * as ctrl from './usuario.controller.js';

const router = Router();

router.get('/', ctrl.listar);
router.post('/registro', ctrl.registrar);
router.post('/admin/registro', ctrl.registrarComoAdmin);
router.post('/login', ctrl.login);
router.get('/:email', ctrl.obtenerPerfil);

export default router;
