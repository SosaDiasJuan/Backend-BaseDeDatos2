// Capa de acceso a datos del modulo entradas.
// UNICA capa que toca la BD. Devuelve filas crudas o ya mapeadas.
import pool from '../../config/db.js';

export async function getEntradasPorUsuario(email) {
  const [rows] = await pool.query(
    'SELECT * FROM entrada WHERE email_propietario = ?',
    [email]
  );
  return rows;
}

export async function getEntradaPorId(id) {
  const [rows] = await pool.query(
    'SELECT * FROM entrada WHERE id = ?',
    [id]
  );
  return rows[0] || null;
}

// TODO: insertEntrada, updateEstado, incrementarTransferencias, etc.
