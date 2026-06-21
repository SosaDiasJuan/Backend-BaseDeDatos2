import * as transferenciaRepo from './transferencia.repository.js';
import * as entradaRepo from '../entradas/entrada.repository.js';
import pool from '../../config/db.js';

export async function listarDeUsuario(email) {
  return transferenciaRepo.listarPorUsuario(email);
}

export async function solicitarTransferencia(idEntrada, emailEmisor, emailReceptor) {
  const entrada = await entradaRepo.getEntradaPorId(idEntrada);

  if (!entrada) {
    const err = new Error('Entrada no encontrada');
    err.status = 404;
    throw err;
  }
  if (entrada.email_propietario !== emailEmisor) {
    const err = new Error('No eres el propietario de esta entrada');
    err.status = 403;
    throw err;
  }
  if (entrada.estado_venta !== 'paga') {
    const err = new Error('La entrada no se puede transferir hasta que la venta este paga');
    err.code = 'VENTA_NO_PAGA';
    err.status = 409;
    throw err;
  }
  if (entrada.estado === 'cancelada') {
    const err = new Error('La entrada fue cancelada y no puede transferirse');
    err.code = 'ENTRADA_CANCELADA';
    err.status = 409;
    throw err;
  }
  if (entrada.estado === 'consumida') {
    const err = new Error('La entrada ya fue consumida y no puede transferirse');
    err.status = 400;
    throw err;
  }
  if (entrada.nro_transferencias >= 3) {
    const err = new Error('La entrada alcanzó el límite de 3 transferencias');
    err.status = 400;
    throw err;
  }

  const [receptorRows] = await pool.query(
    `SELECT u.email FROM usuario u
     JOIN usuariogen ug ON ug.email_usuario = u.email
     WHERE u.email = ?`,
    [emailReceptor]
  );
  if (receptorRows.length === 0) {
    const err = new Error('El receptor no existe o no es UsuarioGen');
    err.status = 400;
    throw err;
  }

  const [pendientes] = await pool.query(
    `SELECT id FROM transferencia
     WHERE id_entrada = ? AND estado = 'pendiente'`,
    [idEntrada]
  );
  if (pendientes.length > 0) {
    const err = new Error('Ya existe una transferencia pendiente para esta entrada');
    err.status = 400;
    throw err;
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const insertId = await transferenciaRepo.insertarTransferencia(conn, {
      id_entrada: idEntrada,
      email_emisor: emailEmisor,
      email_receptor: emailReceptor,
    });
    await conn.commit();
    return { id: insertId };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function responderTransferencia(idTransferencia, emailReceptor, accion) {
  const transferencia = await transferenciaRepo.getTransferenciaPorId(idTransferencia);

  if (!transferencia) {
    const err = new Error('Transferencia no encontrada');
    err.status = 404;
    throw err;
  }
  if (transferencia.email_receptor !== emailReceptor) {
    const err = new Error('No eres el receptor de esta transferencia');
    err.status = 403;
    throw err;
  }
  if (transferencia.estado !== 'pendiente') {
    const err = new Error(`La transferencia ya fue ${transferencia.estado}`);
    err.status = 400;
    throw err;
  }

  if (accion === 'rechazar') {
    await transferenciaRepo.actualizarEstadoTransferencia(null, idTransferencia, 'rechazada');
    return { estado: 'rechazada' };
  }

  const entrada = await entradaRepo.getEntradaPorId(transferencia.id_entrada);
  if (!entrada || entrada.estado_venta !== 'paga') {
    const err = new Error('La entrada no se puede transferir hasta que la venta este paga');
    err.code = 'VENTA_NO_PAGA';
    err.status = 409;
    throw err;
  }
  if (entrada.estado === 'cancelada' || entrada.estado === 'consumida') {
    const err = new Error('La entrada ya no se puede transferir');
    err.code = 'ENTRADA_NO_TRANSFERIBLE';
    err.status = 409;
    throw err;
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await transferenciaRepo.actualizarPropietarioEntrada(conn, transferencia.id_entrada, emailReceptor);
    await transferenciaRepo.actualizarEstadoTransferencia(conn, idTransferencia, 'aceptada', true);
    await conn.commit();
    return { estado: 'aceptada' };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
