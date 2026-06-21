import { Router } from 'express';
import * as ctrl from './venta.controller.js';
import { autenticar, requiereRol, requiereUnoDeLosRoles } from '../../middlewares/auth.js';

const router = Router();

router.post('/', autenticar, requiereRol('UsuarioGen'), ctrl.crear);
router.get('/configuracion', autenticar, ctrl.configuracion);
router.get('/mias', autenticar, requiereRol('UsuarioGen'), ctrl.listarMias);
router.get(
  '/ranking/compradores',
  autenticar,
  requiereUnoDeLosRoles('Administrador', 'UsuarioGen'),
  ctrl.ranking
);
router.post('/:id/confirmar', autenticar, requiereRol('UsuarioGen'), ctrl.confirmar);
router.post('/:id/pagar', autenticar, requiereRol('UsuarioGen'), ctrl.pagar);
router.post('/:id/completar', autenticar, requiereRol('UsuarioGen'), ctrl.completar);
router.post('/:id/cancelar', autenticar, requiereRol('UsuarioGen'), ctrl.cancelar);
router.get('/:id', autenticar, requiereRol('UsuarioGen'), ctrl.obtener);

export default router;
