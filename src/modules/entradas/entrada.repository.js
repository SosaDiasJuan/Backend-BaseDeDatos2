import pool from '../../config/db.js';

export async function getEntradasPorUsuario(email) {
  const [rows] = await pool.query(
    `SELECT e.*, v.estado AS estado_venta, v.fecha_pago
     FROM entrada e
     JOIN venta v ON v.id = e.id_venta
     WHERE e.email_propietario = ? AND e.estado <> 'cancelada'
     ORDER BY e.id`,
    [email]
  );
  return rows;
}

export async function getEntradaPorId(id) {
  const [rows] = await pool.query(
    `SELECT e.*, v.estado AS estado_venta, v.email_usuario AS email_comprador
     FROM entrada e
     JOIN venta v ON v.id = e.id_venta
     WHERE e.id = ?`,
    [id]
  );
  return rows[0] || null;
}
