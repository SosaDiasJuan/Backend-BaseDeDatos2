// SQL del modulo transferencias: solicitar, aceptar/rechazar, listar historico.
import pool from '../../config/db.js';

export async function listarPorUsuario(email) {
  const [rows] = await pool.query(
    `SELECT * FROM transferencia
     WHERE email_emisor = ? OR email_receptor = ?
     ORDER BY fecha_solicitud DESC`,
    [email, email]
  );
  return rows;
}

// TODO: insertTransferencia, aceptarTransferencia (transaccion: update transferencia + entrada).
