// SQL del modulo usuarios: registro, login, perfiles (admin/funcionario/general),
// direccion, telefonos, documento.
import pool from '../../config/db.js';

export async function findByEmail(email) {
  const [rows] = await pool.query(
    `SELECT
      u.email,
      u.password_hash AS password,
      u.nombre,
      u.apellido,
      u.rol,
      ug.estado_verificacion,
      COALESCE(ap.nombre_pais, f.nombre_pais) AS nombre_pais
    FROM usuario u
    LEFT JOIN adminpais ap ON ap.email_usuario = u.email
    LEFT JOIN funcionario f ON f.email_usuario = u.email
    LEFT JOIN usuariogen ug ON ug.email_usuario = u.email
    WHERE u.email = ?`,
    [email]
  );
  if (!rows[0]) return null;
  return {
    ...rows[0],
    estado_verificacion: rows[0].rol === 'UsuarioGen'
      ? Boolean(rows[0].estado_verificacion)
      : null,
  };
}

export async function findAll() {
  const [rows] = await pool.query(
    'SELECT email, nombre, apellido, rol FROM usuario ORDER BY apellido, nombre'
  );
  return rows;
}

export async function findDocumento(documento) {
  const [rows] = await pool.query(
    'SELECT documento, email_usuario FROM documento WHERE documento = ?',
    [documento]
  );
  return rows[0] || null;
}

export async function createFuncionario(datos) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    await connection.query(
      `INSERT INTO usuario (email, nombre, apellido, password_hash, rol) VALUES (?, ?, ?, ?, 'Funcionario')`,
      [datos.email, datos.nombre, datos.apellido, datos.password]
    );

    await connection.query(
      'INSERT INTO funcionario (email_usuario, numero_legajo, nombre_pais) VALUES (?, ?, ?)',
      [datos.email, datos.numero_legajo, datos.nombre_pais]
    );

    await connection.query(
      `INSERT INTO direccion (email_usuario, pais, localidad, calle, numero, codigo_postal) VALUES (?, ?, ?, ?, ?, ?)`,
      [datos.email, datos.direccion.pais, datos.direccion.localidad, datos.direccion.calle, datos.direccion.numero, datos.direccion.codigo_postal || null]
    );

    await connection.query(
      'INSERT INTO documento (documento, pais, tipo, email_usuario) VALUES (?, ?, ?, ?)',
      [datos.documento.documento, datos.documento.pais, datos.documento.tipo, datos.email]
    );

    const telefonos = datos.telefonos.map((t) => [t, datos.email]);
    await connection.query('INSERT INTO telefono (numero, email_usuario) VALUES ?', [telefonos]);

    await connection.commit();
    return findByEmail(datos.email);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function createAdminPais(datos) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    await connection.query(
      `INSERT INTO usuario (email, nombre, apellido, password_hash, rol) VALUES (?, ?, ?, ?, 'Administrador')`,
      [datos.email, datos.nombre, datos.apellido, datos.password]
    );

    await connection.query(
      'INSERT INTO adminpais (email_usuario, fecha_asignacion, nombre_pais) VALUES (?, ?, ?)',
      [datos.email, datos.fecha_asignacion, datos.nombre_pais]
    );

    await connection.query(
      `INSERT INTO direccion (email_usuario, pais, localidad, calle, numero, codigo_postal) VALUES (?, ?, ?, ?, ?, ?)`,
      [datos.email, datos.direccion.pais, datos.direccion.localidad, datos.direccion.calle, datos.direccion.numero, datos.direccion.codigo_postal || null]
    );

    await connection.query(
      'INSERT INTO documento (documento, pais, tipo, email_usuario) VALUES (?, ?, ?, ?)',
      [datos.documento.documento, datos.documento.pais, datos.documento.tipo, datos.email]
    );

    const telefonos = datos.telefonos.map((t) => [t, datos.email]);
    await connection.query('INSERT INTO telefono (numero, email_usuario) VALUES ?', [telefonos]);

    await connection.commit();
    return findByEmail(datos.email);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function createUsuarioGen(datos) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    await connection.query(
      `INSERT INTO usuario
        (email, nombre, apellido, password_hash, rol)
       VALUES (?, ?, ?, ?, 'UsuarioGen')`,
      [datos.email, datos.nombre, datos.apellido, datos.password]
    );

    await connection.query(
      'INSERT INTO usuariogen (email_usuario, fecha_registro, estado_verificacion) VALUES (?, CURDATE(), FALSE)',
      [datos.email]
    );

    await connection.query(
      `INSERT INTO direccion
        (email_usuario, pais, localidad, calle, numero, codigo_postal)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        datos.email,
        datos.direccion.pais,
        datos.direccion.localidad,
        datos.direccion.calle,
        datos.direccion.numero,
        datos.direccion.codigo_postal || null,
      ]
    );

    await connection.query(
      'INSERT INTO documento (documento, pais, tipo, email_usuario) VALUES (?, ?, ?, ?)',
      [
        datos.documento.documento,
        datos.documento.pais,
        datos.documento.tipo,
        datos.email,
      ]
    );

    const telefonos = datos.telefonos.map((telefono) => [telefono, datos.email]);
    await connection.query(
      'INSERT INTO telefono (numero, email_usuario) VALUES ?',
      [telefonos]
    );

    await connection.commit();
    return findByEmail(datos.email);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}
