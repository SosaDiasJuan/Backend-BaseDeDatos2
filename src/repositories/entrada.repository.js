import pool from '../database/connection.js';

export async function getEntradasPorUsuario(email) {
  const [rows] = await pool.query(
    'SELECT * FROM entrada WHERE email_propietario = ?',
    [email]
  );
  return rows;
}