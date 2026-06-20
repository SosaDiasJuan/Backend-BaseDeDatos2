import { Router } from 'express';
import * as controller from './evento.controller.js';
import { autenticar, requiereRol, requiereUnoDeLosRoles } from '../../middlewares/auth.js';

const router = Router();

router.get('/', controller.listar);

router.post('/', autenticar, requiereRol('Administrador'), controller.crear);

router.put('/:id', autenticar, requiereRol('Administrador'), controller.actualizar);

router.post(
  '/:id/sectores',
  autenticar,
  requiereRol('Administrador'),
  controller.habilitarSectores
);

router.get(
  '/ranking/ventas',
  autenticar,
  requiereUnoDeLosRoles('Administrador', 'UsuarioGen'),
  controller.rankingVentas
);

export default router;
