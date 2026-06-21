import { Router } from 'express';
import * as ctrl from './validacion.controller.js';
import { autenticar, requiereRol } from '../../middlewares/auth.js';

const router = Router();

router.get('/dispositivos', autenticar, requiereRol('Funcionario'), ctrl.dispositivosMios);
router.post('/', autenticar, requiereRol('Funcionario'), ctrl.validar);

export default router;
