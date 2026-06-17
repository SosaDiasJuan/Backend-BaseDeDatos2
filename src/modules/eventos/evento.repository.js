// SQL del modulo eventos: alta, listar, sectores habilitados,
// asignacion de funcionarios a sectores por evento.
import pool from '../../config/db.js';

export async function listarEventos() {
  const [rows] = await pool.query('SELECT * FROM evento');
  return rows;
}

export async function hayEventoEnHorario(idEstadio, fecha, hora) {
  const [rows] = await pool.query(
    'SELECT id FROM evento WHERE id_estadio = ? AND fecha = ? AND hora = ?',
    [idEstadio, fecha, hora]
  );
  return rows.length > 0;
}

// TODO: insertEvento, habilitarSector, asignarFuncionarioSector.
