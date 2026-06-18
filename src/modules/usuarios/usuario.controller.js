// Endpoints de usuarios: registro, login, perfil.
import * as usuarioService from './usuario.service.js';

export async function listar(req, res, next) {
  try {
    const usuarios = await usuarioService.listar();
    res.json(usuarios);
  } catch (err) {
    next(err);
  }
}

export async function registrarComoAdmin(req, res, next) {
  try {
    const usuario = await usuarioService.registrarComoAdmin(req.body);
    res.status(201).json(usuario);
  } catch (err) {
    next(err);
  }
}

export async function registrar(req, res, next) {
  try {
    const sesion = await usuarioService.registrar(req.body);
    res.status(201).json(sesion);
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const sesion = await usuarioService.login(email, password);
    res.json(sesion);
  } catch (err) {
    next(err);
  }
}

export async function obtenerPerfil(req, res, next) {
  try {
    const { email } = req.params;
    const usuario = await usuarioService.obtenerPorEmail(email);
    if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });
    // Nunca devolver el password en respuestas.
    const { password, ...safe } = usuario;
    res.json(safe);
  } catch (err) {
    next(err);
  }
}

// TODO: registrar, login.
