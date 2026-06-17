// Logica de negocio de transferencias:
//   - Maximo 3 transferencias por entrada (CHECK en BD; aca chequear amistosamente).
//   - Emisor debe ser el actual propietario.
//   - Solo entradas en estado 'emitida' (no consumidas).
import * as transferenciaRepo from './transferencia.repository.js';

export async function listarDeUsuario(email) {
  return transferenciaRepo.listarPorUsuario(email);
}

// TODO: solicitar(idEntrada, emisor, receptor), aceptar(idTransferencia, receptor).
