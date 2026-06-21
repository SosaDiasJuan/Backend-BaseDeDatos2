import * as validacionRepo from './validacion.repository.js';

export async function dispositivosDe(emailFuncionario) {
  return validacionRepo.dispositivosDeFuncionario(emailFuncionario);
}

export async function validar(datos = {}, emailFuncionario) {
  const codigoToken = String(datos.codigo_token || '').trim();
  const idDispositivo = Number(datos.id_dispositivo);
  if (!codigoToken) lanzarError('TOKEN_QR_INVALIDO', 'El codigo del QR es obligatorio', 400);
  if (!Number.isInteger(idDispositivo) || idDispositivo <= 0) {
    lanzarError('DISPOSITIVO_NO_ENCONTRADO', 'Dispositivo invalido', 404);
  }
  return validacionRepo.validarEntrada(codigoToken, idDispositivo, emailFuncionario);
}

function lanzarError(code, message, status) {
  const err = new Error(message);
  err.code = code;
  err.status = status;
  throw err;
}
