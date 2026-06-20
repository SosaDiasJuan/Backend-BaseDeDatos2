import pool from '../../config/db.js';

export async function listar() {
  const [rows] = await pool.query(`
    SELECT id, nombre, pais
    FROM equipo
    ORDER BY nombre, id
  `);

  return rows;
}
