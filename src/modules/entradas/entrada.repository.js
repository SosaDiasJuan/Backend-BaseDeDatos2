import pool from '../../config/db.js';

export async function getEntradasPorUsuario(email) {
  const [rows] = await pool.query(
    `SELECT e.*, v.estado AS estado_venta, v.fecha_pago,
            equipo_local.nombre AS equipo_local,
            equipo_visitante.nombre AS equipo_visitante
     FROM entrada e
     JOIN venta v ON v.id = e.id_venta
     JOIN evento ev ON ev.id = e.id_evento
     JOIN equipo equipo_local ON equipo_local.id = ev.id_equipo_local
     JOIN equipo equipo_visitante ON equipo_visitante.id = ev.id_equipo_visitante
     WHERE e.email_propietario = ? AND e.estado <> 'cancelada'
     ORDER BY e.id`,
    [email]
  );
  return rows;
}

export async function getEntradaPorId(id) {
  const [rows] = await pool.query(
    `SELECT e.*, v.estado AS estado_venta, v.email_usuario AS email_comprador,
            equipo_local.nombre AS equipo_local,
            equipo_visitante.nombre AS equipo_visitante
     FROM entrada e
     JOIN venta v ON v.id = e.id_venta
     JOIN evento ev ON ev.id = e.id_evento
     JOIN equipo equipo_local ON equipo_local.id = ev.id_equipo_local
     JOIN equipo equipo_visitante ON equipo_visitante.id = ev.id_equipo_visitante
     WHERE e.id = ?`,
    [id]
  );
  return rows[0] || null;
}

export async function reemplazarTokenQr(idEntrada, codigoToken) {
  await pool.query(
    `INSERT INTO token_entrada (id_entrada, codigo_token, fecha_expiracion)
     VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 SECOND))
     ON DUPLICATE KEY UPDATE
       codigo_token = VALUES(codigo_token),
       fecha_expiracion = VALUES(fecha_expiracion)`,
    [idEntrada, codigoToken]
  );
  const [rows] = await pool.query(
    `SELECT codigo_token, fecha_expiracion AS expira_en
     FROM token_entrada WHERE id_entrada = ?`,
    [idEntrada]
  );
  return rows[0];
}
