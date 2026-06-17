// Endpoints de usuarios: registro, login, perfil.
import * as usuarioService from './usuario.service.js';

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
