import { Router } from 'express';
import * as controller from './evento.controller.js';
import { autenticar, autenticarOpcional, requiereRol, requiereUnoDeLosRoles } from '../../middlewares/auth.js';

const router = Router();

router.get('/', autenticarOpcional, controller.listar);

router.post('/', autenticar, requiereRol('Administrador'), controller.crear);

router.put('/:id', autenticar, requiereRol('Administrador'), controller.actualizar);

router.post(
  '/:id/sectores',
  autenticar,
  requiereRol('Administrador'),
  controller.habilitarSectores
);

router.get('/:id/asignaciones', autenticar, requiereRol('Administrador'), controller.asignaciones);
router.put('/:id/asignaciones', autenticar, requiereRol('Administrador'), controller.guardarAsignaciones);
router.get('/:id/cobertura-validacion', autenticar, requiereRol('Administrador'), controller.coberturaValidacion);
router.post('/:id/cerrar', autenticar, requiereRol('Administrador'), controller.cerrar);

router.get(
  '/ranking/ventas',
  autenticar,
  requiereUnoDeLosRoles('Administrador', 'UsuarioGen'),
  controller.rankingVentas
);

export default router;
