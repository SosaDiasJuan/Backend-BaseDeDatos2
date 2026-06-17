// Logica de negocio de usuarios: hash de password, validacion de unicidad de
// email y documento, asignacion de rol (admin/funcionario/general).
import * as usuarioRepo from './usuario.repository.js';

export async function obtenerPorEmail(email) {
  return usuarioRepo.findByEmail(email);
}

// TODO: registrar(datos), login(email, password), verificarIdentidad(email).
