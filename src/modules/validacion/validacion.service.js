// Logica de negocio de validacion:
//   - QR dinamico cada 30s (token debe estar vigente).
//   - Dispositivo debe estar autorizado y vinculado al funcionario.
//   - Una entrada solo se valida una vez (PK en tabla validacion).
//   - Funcionario debe haber sido asignado al sector del evento.
import * as validacionRepo from './validacion.repository.js';

export async function dispositivosDe(emailFuncionario) {
  return validacionRepo.dispositivosDeFuncionario(emailFuncionario);
}

// TODO: validarEntrada(idEntrada, codigoToken, idDispositivo, emailFuncionario).
