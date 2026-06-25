import { Router } from 'express';
import * as ctrl from './estadio.controller.js';
import { autenticar, requiereRol } from '../../middlewares/auth.js';

const router = Router();

router.get('/', ctrl.listar);
router.post('/', autenticar, requiereRol('Administrador'), ctrl.crear);
router.put('/:id', autenticar, requiereRol('Administrador'), ctrl.actualizar);
router.delete('/:id', autenticar, requiereRol('Administrador'), ctrl.eliminar);
router.get('/:id/sectores', ctrl.sectores);

export default router;
