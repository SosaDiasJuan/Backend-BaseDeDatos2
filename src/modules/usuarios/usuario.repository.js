// SQL del modulo usuarios: registro, login, perfiles (admin/funcionario/general),
// direccion, telefonos, documento.
import pool from '../../config/db.js';

export async function findByEmail(email) {
  const [rows] = await pool.query(
    'SELECT * FROM usuario WHERE email = ?',
    [email]
  );
  return rows[0] || null;
}

// TODO: insertUsuario, insertUsuarioGen, insertAdminPais, insertFuncionario,
// insertDireccion, insertTelefono, insertDocumento, updatePassword.
