// SQL del modulo validacion: dispositivos autorizados, registro de ingreso.
import pool from '../../config/db.js';

export async function dispositivosDeFuncionario(emailFuncionario) {
  const [rows] = await pool.query(
    'SELECT * FROM dispositivo WHERE email_funcionario = ?',
    [emailFuncionario]
  );
  return rows;
}

// TODO: insertValidacion (transaccion: insert validacion + update entrada a consumida),
// verificarTokenActivo(idEntrada, codigoToken).
