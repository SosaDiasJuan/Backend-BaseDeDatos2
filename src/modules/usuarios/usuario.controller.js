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

export async function listarFuncionarios(req, res, next) {
  try {
    res.json(await usuarioService.listarFuncionarios(req.usuario.email));
  } catch (err) {
    next(err);
  }
}

export async function crearFuncionario(req, res, next) {
  try {
    const funcionario = await usuarioService.crearFuncionario(req.usuario.email, req.body);
    res.status(201).json(funcionario);
  } catch (err) {
    next(err);
  }
}

export async function actualizarFuncionario(req, res, next) {
  try {
    const funcionario = await usuarioService.actualizarFuncionario(
      req.params.email,
      req.usuario.email,
      req.body
    );
    res.json(funcionario);
  } catch (err) {
    next(err);
  }
}

export async function eliminarFuncionario(req, res, next) {
  try {
    await usuarioService.eliminarFuncionario(req.params.email, req.usuario.email);
    res.status(204).send();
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

export async function actualizarPerfil(req, res, next) {
  try {
    const { email } = req.params;
    const usuario = await usuarioService.actualizarPerfilUsuarioGen(
      email,
      req.usuario.email,
      req.body
    );
    res.json(usuario);
  } catch (err) {
    next(err);
  }
}

// TODO: registrar, login.
