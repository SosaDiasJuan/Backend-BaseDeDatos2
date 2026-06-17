// SQL del modulo ventas: alta de venta + entradas asociadas, listar por usuario.
import pool from '../../config/db.js';

export async function listarVentasPorUsuario(email) {
  const [rows] = await pool.query(
    'SELECT * FROM venta WHERE email_usuario = ? ORDER BY fecha DESC',
    [email]
  );
  return rows;
}

// TODO: insertVenta + insertEntradas en una transaccion (pool.getConnection()).
