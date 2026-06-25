import { Router } from 'express';
import * as ctrl from './usuario.controller.js';
import { autenticar, requiereRol } from '../../middlewares/auth.js';

const router = Router();

router.get('/', autenticar, requiereRol('Administrador'), ctrl.listar);
router.get('/funcionarios', autenticar, requiereRol('Administrador'), ctrl.listarFuncionarios);
router.post('/funcionarios', autenticar, requiereRol('Administrador'), ctrl.crearFuncionario);
router.put('/funcionarios/:email', autenticar, requiereRol('Administrador'), ctrl.actualizarFuncionario);
router.delete('/funcionarios/:email', autenticar, requiereRol('Administrador'), ctrl.eliminarFuncionario);
router.post('/registro', ctrl.registrar);
router.post('/admin/registro', autenticar, requiereRol('Administrador'), ctrl.registrarComoAdmin);
router.post('/login', ctrl.login);
router.get('/:email', autenticar, ctrl.obtenerPerfil);
router.put('/:email', autenticar, requiereRol('UsuarioGen'), ctrl.actualizarPerfil);

export default router;
