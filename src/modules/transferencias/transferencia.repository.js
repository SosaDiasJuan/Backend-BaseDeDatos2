import pool from '../../config/db.js';

export async function listarPorUsuario(email) {
  const [rows] = await pool.query(
    `SELECT t.*, e.estado AS estado_entrada, e.id_evento, e.id_sector
     FROM transferencia t
     JOIN entrada e ON e.id = t.id_entrada
     WHERE t.email_emisor = ? OR t.email_receptor = ?
     ORDER BY t.fecha_solicitud DESC`,
    [email, email]
  );
  return rows;
}

export async function getTransferenciaPorId(id) {
  const [rows] = await pool.query(
    'SELECT * FROM transferencia WHERE id = ?',
    [id]
  );
  return rows[0] || null;
}

export async function insertarTransferencia(conn, { id_entrada, email_emisor, email_receptor }) {
  const [result] = await conn.query(
    `INSERT INTO transferencia (fecha_solicitud, estado, id_entrada, email_emisor, email_receptor)
     VALUES (NOW(), 'pendiente', ?, ?, ?)`,
    [id_entrada, email_emisor, email_receptor]
  );
  return result.insertId;
}

export async function actualizarEstadoTransferencia(conn, id, estado, conFecha = false) {
  const db = conn || pool;
  if (conFecha) {
    await db.query(
      'UPDATE transferencia SET estado = ?, fecha_aceptacion = NOW() WHERE id = ?',
      [estado, id]
    );
  } else {
    await db.query(
      'UPDATE transferencia SET estado = ? WHERE id = ?',
      [estado, id]
    );
  }
}

export async function actualizarPropietarioEntrada(conn, idEntrada, nuevoEmail) {
  await conn.query(
    `UPDATE entrada
     SET email_propietario = ?, nro_transferencias = nro_transferencias + 1
     WHERE id = ?`,
    [nuevoEmail, idEntrada]
  );
}

