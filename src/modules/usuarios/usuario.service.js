// Logica de negocio de usuarios: hash de password, validacion de unicidad de
// email y documento, asignacion de rol (admin/funcionario/general).
import crypto from 'crypto';
import { promisify } from 'util';
import jwt from 'jsonwebtoken';
import * as usuarioRepo from './usuario.repository.js';

const scrypt = promisify(crypto.scrypt);
const PASSWORD_PREFIX = 'scrypt';

export async function obtenerPorEmail(email) {
  return usuarioRepo.findPerfilCompleto(email);
}

export async function listar() {
  return usuarioRepo.findAll();
}

export async function listarFuncionarios(emailAdmin) {
  const paisAdmin = await obtenerPaisAdmin(emailAdmin);
  return usuarioRepo.findFuncionariosPorPais(paisAdmin);
}

export async function registrarComoAdmin(datos) {
  const ROLES_VALIDOS = ['UsuarioGen', 'Funcionario', 'Administrador'];
  if (!ROLES_VALIDOS.includes(datos.rol)) {
    const err = new Error('Rol invalido');
    err.status = 400;
    throw err;
  }

  const payload = normalizarRegistro(datos);

  const usuarioExistente = await usuarioRepo.findByEmail(payload.email);
  if (usuarioExistente) {
    const err = new Error('Ya existe un usuario con ese email');
    err.status = 409;
    throw err;
  }

  const documentoExistente = await usuarioRepo.findDocumento(payload.documento.documento);
  if (documentoExistente) {
    const err = new Error('Ya existe un usuario con ese documento');
    err.status = 409;
    throw err;
  }

  const passwordHash = await hashPassword(payload.password);
  const base = { ...payload, password: passwordHash };

  let usuario;
  if (datos.rol === 'Funcionario') {
    if (!datos.numero_legajo) {
      const err = new Error('numero_legajo es obligatorio para Funcionario');
      err.status = 400;
      throw err;
    }
    if (!datos.nombre_pais) {
      const err = new Error('nombre_pais es obligatorio para Funcionario');
      err.status = 400;
      throw err;
    }
    usuario = await usuarioRepo.createFuncionario({
      ...base,
      numero_legajo: String(datos.numero_legajo).trim(),
      nombre_pais: String(datos.nombre_pais).trim(),
    });
  } else if (datos.rol === 'Administrador') {
    if (!datos.nombre_pais) {
      const err = new Error('nombre_pais es obligatorio para Administrador');
      err.status = 400;
      throw err;
    }
    const fecha = datos.fecha_asignacion || new Date().toISOString().split('T')[0];
    usuario = await usuarioRepo.createAdminPais({
      ...base,
      fecha_asignacion: fecha,
      nombre_pais: String(datos.nombre_pais).trim(),
    });
  } else {
    usuario = await usuarioRepo.createUsuarioGen(base);
  }

  const { password, ...safe } = usuario;
  return safe;
}

export async function crearFuncionario(emailAdmin, datos) {
  const paisAdmin = await obtenerPaisAdmin(emailAdmin);
  const payload = normalizarRegistro({
    ...datos,
    rol: 'Funcionario',
    nombre_pais: paisAdmin,
  });

  const usuarioExistente = await usuarioRepo.findByEmail(payload.email);
  if (usuarioExistente) {
    const err = new Error('Ya existe un usuario con ese email');
    err.status = 409;
    throw err;
  }

  const documentoExistente = await usuarioRepo.findDocumento(payload.documento.documento);
  if (documentoExistente) {
    const err = new Error('Ya existe un usuario con ese documento');
    err.status = 409;
    throw err;
  }

  if (!datos.numero_legajo) {
    const err = new Error('numero_legajo es obligatorio para Funcionario');
    err.status = 400;
    throw err;
  }

  const passwordHash = await hashPassword(payload.password);
  const usuario = await usuarioRepo.createFuncionario({
    ...payload,
    password: passwordHash,
    numero_legajo: String(datos.numero_legajo).trim(),
    nombre_pais: paisAdmin,
  });
  const { password, ...safe } = usuario;
  return safe;
}

export async function registrar(datos) {
  const payload = normalizarRegistro(datos);

  const usuarioExistente = await usuarioRepo.findByEmail(payload.email);
  if (usuarioExistente) {
    const err = new Error('Ya existe un usuario con ese email');
    err.status = 409;
    throw err;
  }

  const documentoExistente = await usuarioRepo.findDocumento(payload.documento.documento);
  if (documentoExistente) {
    const err = new Error('Ya existe un usuario con ese documento');
    err.status = 409;
    throw err;
  }

  const passwordHash = await hashPassword(payload.password);
  const usuario = await usuarioRepo.createUsuarioGen({
    ...payload,
    password: passwordHash,
  });

  return crearSesion(usuario);
}

export async function login(email, password) {
  if (!email || !password) {
    const err = new Error('Email y password son obligatorios');
    err.status = 400;
    throw err;
  }

  const usuario = await usuarioRepo.findByEmail(String(email).trim().toLowerCase());
  if (!usuario || !(await verificarPassword(password, usuario.password))) {
    const err = new Error('Credenciales invalidas');
    err.status = 401;
    throw err;
  }

  return crearSesion(usuario);
}

export async function validarPasswordActual(email, password) {
  if (!password) return false;
  const usuario = await usuarioRepo.findByEmail(String(email).trim().toLowerCase());
  return Boolean(usuario && await verificarPassword(password, usuario.password));
}

export async function actualizarPerfilUsuarioGen(emailObjetivo, emailSesion, datos) {
  if (emailObjetivo !== emailSesion) {
    const err = new Error('No puedes editar el perfil de otro usuario');
    err.status = 403;
    throw err;
  }

  const payload = normalizarPerfil(datos);
  const usuario = await usuarioRepo.updateUsuarioGenPerfil(emailObjetivo, payload);
  if (!usuario) {
    const err = new Error('Usuario no encontrado');
    err.status = 404;
    throw err;
  }
  return usuario;
}

export async function actualizarFuncionario(emailObjetivo, emailAdmin, datos) {
  const paisAdmin = await obtenerPaisAdmin(emailAdmin);
  const payload = normalizarFuncionario(datos);
  const funcionarios = await usuarioRepo.updateFuncionario(
    String(emailObjetivo).trim().toLowerCase(),
    payload,
    paisAdmin
  );
  if (!funcionarios) {
    const err = new Error('Funcionario no encontrado');
    err.status = 404;
    throw err;
  }
  return funcionarios.find((funcionario) => funcionario.email === String(emailObjetivo).trim().toLowerCase()) || null;
}

export async function eliminarFuncionario(emailObjetivo, emailAdmin) {
  const paisAdmin = await obtenerPaisAdmin(emailAdmin);
  const borrado = await usuarioRepo.deleteFuncionario(
    String(emailObjetivo).trim().toLowerCase(),
    paisAdmin
  );
  if (!borrado) {
    const err = new Error('Funcionario no encontrado');
    err.status = 404;
    throw err;
  }
}

async function obtenerPaisAdmin(emailAdmin) {
  const paisAdmin = await usuarioRepo.findPaisAdmin(emailAdmin);
  if (!paisAdmin) {
    const err = new Error('El administrador no tiene pais asignado');
    err.status = 403;
    throw err;
  }
  return paisAdmin;
}

function normalizarRegistro(datos = {}) {
  const required = ['email', 'password', 'nombre', 'apellido'];
  for (const field of required) {
    if (!datos[field]) {
      const err = new Error(`El campo ${field} es obligatorio`);
      err.status = 400;
      throw err;
    }
  }

  if (!datos.direccion || !datos.documento) {
    const err = new Error('Direccion y documento son obligatorios');
    err.status = 400;
    throw err;
  }

  const telefonos = Array.isArray(datos.telefonos)
    ? datos.telefonos.map((telefono) => String(telefono).trim()).filter(Boolean)
    : [];

  if (telefonos.length === 0) {
    const err = new Error('Debe ingresar al menos un telefono');
    err.status = 400;
    throw err;
  }

  return {
    email: String(datos.email).trim().toLowerCase(),
    password: String(datos.password),
    nombre: String(datos.nombre).trim(),
    apellido: String(datos.apellido).trim(),
    direccion: {
      pais: String(datos.direccion.pais || '').trim(),
      localidad: String(datos.direccion.localidad || '').trim(),
      calle: String(datos.direccion.calle || '').trim(),
      numero: String(datos.direccion.numero || '').trim(),
      codigo_postal: String(datos.direccion.codigo_postal || '').trim(),
    },
    documento: {
      documento: String(datos.documento.documento || '').trim(),
      pais: String(datos.documento.pais || '').trim(),
      tipo: String(datos.documento.tipo || '').trim(),
    },
    telefonos,
  };
}

function normalizarFuncionario(datos = {}) {
  const payload = normalizarPerfil(datos);
  if (!String(datos.numero_legajo || '').trim()) {
    const err = new Error('El campo numero_legajo es obligatorio');
    err.status = 400;
    throw err;
  }
  return {
    ...payload,
    numero_legajo: String(datos.numero_legajo).trim(),
  };
}

function normalizarPerfil(datos = {}) {
  const required = ['nombre', 'apellido'];
  for (const field of required) {
    if (!String(datos[field] || '').trim()) {
      const err = new Error(`El campo ${field} es obligatorio`);
      err.status = 400;
      throw err;
    }
  }

  if (!datos.direccion || !datos.documento) {
    const err = new Error('Direccion y documento son obligatorios');
    err.status = 400;
    throw err;
  }

  const direccionRequired = ['pais', 'localidad', 'calle', 'numero'];
  for (const field of direccionRequired) {
    if (!String(datos.direccion[field] || '').trim()) {
      const err = new Error(`El campo direccion.${field} es obligatorio`);
      err.status = 400;
      throw err;
    }
  }

  const documentoRequired = ['documento', 'pais', 'tipo'];
  for (const field of documentoRequired) {
    if (!String(datos.documento[field] || '').trim()) {
      const err = new Error(`El campo documento.${field} es obligatorio`);
      err.status = 400;
      throw err;
    }
  }

  const telefonos = Array.isArray(datos.telefonos)
    ? datos.telefonos.map((telefono) => String(telefono).trim()).filter(Boolean)
    : [];

  if (telefonos.length === 0) {
    const err = new Error('Debe ingresar al menos un telefono');
    err.status = 400;
    throw err;
  }

  return {
    nombre: String(datos.nombre).trim(),
    apellido: String(datos.apellido).trim(),
    direccion: {
      pais: String(datos.direccion.pais).trim(),
      localidad: String(datos.direccion.localidad).trim(),
      calle: String(datos.direccion.calle).trim(),
      numero: String(datos.direccion.numero).trim(),
      codigo_postal: String(datos.direccion.codigo_postal || '').trim(),
    },
    documento: {
      documento: String(datos.documento.documento).trim(),
      pais: String(datos.documento.pais).trim(),
      tipo: String(datos.documento.tipo).trim(),
    },
    telefonos,
  };
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = await scrypt(password, salt, 64);
  return `${PASSWORD_PREFIX}:${salt}:${derivedKey.toString('hex')}`;
}

async function verificarPassword(password, storedPassword) {
  if (!storedPassword?.startsWith(`${PASSWORD_PREFIX}:`)) {
    return password === storedPassword;
  }

  const [, salt, key] = storedPassword.split(':');
  const derivedKey = await scrypt(password, salt, 64);
  const storedBuffer = Buffer.from(key, 'hex');
  return storedBuffer.length === derivedKey.length
    && crypto.timingSafeEqual(storedBuffer, derivedKey);
}

function crearSesion(usuario) {
  const { password, ...safeUsuario } = usuario;
  const token = jwt.sign(
    { email: safeUsuario.email, rol: safeUsuario.rol },
    process.env.JWT_SECRET,
    { expiresIn: '8h' },
  );

  return { usuario: safeUsuario, token };
}
