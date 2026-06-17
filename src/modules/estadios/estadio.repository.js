// SQL del modulo estadios: estadios, sectores, capacidades y costos.
import pool from '../../config/db.js';

export async function listarEstadios() {
  const [rows] = await pool.query('SELECT * FROM estadio');
  return rows;
}

export async function sectoresPorEstadio(idEstadio) {
  const [rows] = await pool.query(
    'SELECT * FROM sector WHERE id_estadio = ?',
    [idEstadio]
  );
  return rows;
}

// TODO: insertEstadio, insertSector, updateCapacidad, updateCosto.
