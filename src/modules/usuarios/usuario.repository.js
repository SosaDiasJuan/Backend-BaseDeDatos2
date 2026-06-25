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
      COALESCE(ap.nombre_pais, f.nombre_pais, d.pais) AS nombre_pais
    FROM usuario u
    LEFT JOIN adminpais ap ON ap.email_usuario = u.email
    LEFT JOIN funcionario f ON f.email_usuario = u.email
    LEFT JOIN usuariogen ug ON ug.email_usuario = u.email
    LEFT JOIN direccion d ON d.email_usuario = u.email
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

export async function findPerfilCompleto(email) {
  const [rows] = await pool.query(
    `SELECT
      u.email,
      u.nombre,
      u.apellido,
      u.rol,
      ug.estado_verificacion,
      COALESCE(ap.nombre_pais, f.nombre_pais, d.pais) AS nombre_pais,
      d.pais AS direccion_pais,
      d.localidad,
      d.calle,
      d.numero,
      d.codigo_postal,
      doc.documento,
      doc.pais AS documento_pais,
      doc.tipo AS documento_tipo
    FROM usuario u
    LEFT JOIN adminpais ap ON ap.email_usuario = u.email
    LEFT JOIN funcionario f ON f.email_usuario = u.email
    LEFT JOIN usuariogen ug ON ug.email_usuario = u.email
    LEFT JOIN direccion d ON d.email_usuario = u.email
    LEFT JOIN documento doc ON doc.email_usuario = u.email
    WHERE u.email = ?`,
    [email]
  );
  if (!rows[0]) return null;

  const [telefonos] = await pool.query(
    'SELECT numero FROM telefono WHERE email_usuario = ? ORDER BY numero',
    [email]
  );

  return {
    email: rows[0].email,
    nombre: rows[0].nombre,
    apellido: rows[0].apellido,
    rol: rows[0].rol,
    estado_verificacion: rows[0].rol === 'UsuarioGen'
      ? Boolean(rows[0].estado_verificacion)
      : null,
    nombre_pais: rows[0].nombre_pais,
    direccion: {
      pais: rows[0].direccion_pais,
      localidad: rows[0].localidad,
      calle: rows[0].calle,
      numero: rows[0].numero,
      codigo_postal: rows[0].codigo_postal || '',
    },
    documento: {
      documento: rows[0].documento,
      pais: rows[0].documento_pais,
      tipo: rows[0].documento_tipo,
    },
    telefonos: telefonos.map((telefono) => telefono.numero),
  };
}

export async function findAll() {
  const [rows] = await pool.query(
    'SELECT email, nombre, apellido, rol FROM usuario ORDER BY apellido, nombre'
  );
  return rows;
}

export async function findPaisAdmin(emailAdmin) {
  const [[admin]] = await pool.query(
    'SELECT nombre_pais FROM adminpais WHERE email_usuario = ?',
    [emailAdmin]
  );
  return admin?.nombre_pais || null;
}

export async function findFuncionariosPorPais(nombrePais) {
  const [rows] = await pool.query(
    `SELECT
       u.email,
       u.nombre,
       u.apellido,
       f.numero_legajo,
       f.nombre_pais,
       d.pais AS direccion_pais,
       d.localidad,
       d.calle,
       d.numero,
       d.codigo_postal,
       doc.documento,
       doc.pais AS documento_pais,
       doc.tipo AS documento_tipo,
       COUNT(DISTINCT dis.id) AS dispositivos,
       COUNT(DISTINCT fse.id_evento, fse.id_sector) AS asignaciones,
       COUNT(DISTINCT val.id_entrada) AS validaciones
     FROM funcionario f
     JOIN usuario u ON u.email = f.email_usuario
     LEFT JOIN direccion d ON d.email_usuario = u.email
     LEFT JOIN documento doc ON doc.email_usuario = u.email
     LEFT JOIN dispositivo dis ON dis.email_funcionario = u.email
     LEFT JOIN funcionario_sector_evento fse ON fse.email_funcionario = u.email
     LEFT JOIN validacion val ON val.email_funcionario = u.email
     WHERE LOWER(f.nombre_pais) = LOWER(?)
     GROUP BY u.email, u.nombre, u.apellido, f.numero_legajo, f.nombre_pais,
       d.pais, d.localidad, d.calle, d.numero, d.codigo_postal,
       doc.documento, doc.pais, doc.tipo
     ORDER BY u.apellido, u.nombre`,
    [nombrePais]
  );

  if (rows.length === 0) return [];

  const [telefonos] = await pool.query(
    `SELECT email_usuario, numero
     FROM telefono
     WHERE email_usuario IN (?)
     ORDER BY numero`,
    [rows.map((row) => row.email)]
  );
  const telefonosPorEmail = telefonos.reduce((acc, telefono) => {
    if (!acc.has(telefono.email_usuario)) acc.set(telefono.email_usuario, []);
    acc.get(telefono.email_usuario).push(telefono.numero);
    return acc;
  }, new Map());

  return rows.map((row) => ({
    email: row.email,
    nombre: row.nombre,
    apellido: row.apellido,
    rol: 'Funcionario',
    numero_legajo: row.numero_legajo,
    nombre_pais: row.nombre_pais,
    direccion: {
      pais: row.direccion_pais,
      localidad: row.localidad,
      calle: row.calle,
      numero: row.numero,
      codigo_postal: row.codigo_postal || '',
    },
    documento: {
      documento: row.documento,
      pais: row.documento_pais,
      tipo: row.documento_tipo,
    },
    telefonos: telefonosPorEmail.get(row.email) || [],
    dispositivos: Number(row.dispositivos || 0),
    asignaciones: Number(row.asignaciones || 0),
    validaciones: Number(row.validaciones || 0),
  }));
}

export async function findDocumento(documento) {
  const [rows] = await pool.query(
    'SELECT documento, email_usuario FROM documento WHERE documento = ?',
    [documento]
  );
  return rows[0] || null;
}

export async function updateUsuarioGenPerfil(email, datos) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [[usuario]] = await connection.query(
      'SELECT email, rol FROM usuario WHERE email = ? FOR UPDATE',
      [email]
    );
    if (!usuario) return null;
    if (usuario.rol !== 'UsuarioGen') {
      const err = new Error('Solo los usuarios generales pueden editar este perfil');
      err.status = 403;
      throw err;
    }

    const [[documentoExistente]] = await connection.query(
      'SELECT email_usuario FROM documento WHERE documento = ? AND email_usuario <> ?',
      [datos.documento.documento, email]
    );
    if (documentoExistente) {
      const err = new Error('Ya existe un usuario con ese documento');
      err.status = 409;
      throw err;
    }

    await connection.query(
      'UPDATE usuario SET nombre = ?, apellido = ? WHERE email = ?',
      [datos.nombre, datos.apellido, email]
    );

    await connection.query(
      `UPDATE direccion
       SET pais = ?, localidad = ?, calle = ?, numero = ?, codigo_postal = ?
       WHERE email_usuario = ?`,
      [
        datos.direccion.pais,
        datos.direccion.localidad,
        datos.direccion.calle,
        datos.direccion.numero,
        datos.direccion.codigo_postal || null,
        email,
      ]
    );

    await connection.query(
      `UPDATE documento
       SET documento = ?, pais = ?, tipo = ?
       WHERE email_usuario = ?`,
      [datos.documento.documento, datos.documento.pais, datos.documento.tipo, email]
    );

    await connection.query('DELETE FROM telefono WHERE email_usuario = ?', [email]);
    await connection.query(
      'INSERT INTO telefono (numero, email_usuario) VALUES ?',
      [datos.telefonos.map((telefono) => [telefono, email])]
    );

    await connection.commit();
    return findPerfilCompleto(email);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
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

export async function updateFuncionario(email, datos, nombrePaisAdmin) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [[funcionario]] = await connection.query(
      `SELECT u.email, f.nombre_pais
       FROM usuario u
       JOIN funcionario f ON f.email_usuario = u.email
       WHERE u.email = ? FOR UPDATE`,
      [email]
    );
    if (!funcionario) return null;
    if (funcionario.nombre_pais.toLowerCase() !== nombrePaisAdmin.toLowerCase()) {
      const err = new Error('El funcionario no pertenece a tu pais');
      err.status = 403;
      throw err;
    }

    const [[documentoExistente]] = await connection.query(
      'SELECT email_usuario FROM documento WHERE documento = ? AND email_usuario <> ?',
      [datos.documento.documento, email]
    );
    if (documentoExistente) {
      const err = new Error('Ya existe un usuario con ese documento');
      err.status = 409;
      throw err;
    }

    const [[legajoExistente]] = await connection.query(
      'SELECT email_usuario FROM funcionario WHERE numero_legajo = ? AND email_usuario <> ?',
      [datos.numero_legajo, email]
    );
    if (legajoExistente) {
      const err = new Error('Ya existe un funcionario con ese legajo');
      err.status = 409;
      throw err;
    }

    await connection.query(
      'UPDATE usuario SET nombre = ?, apellido = ? WHERE email = ?',
      [datos.nombre, datos.apellido, email]
    );
    await connection.query(
      'UPDATE funcionario SET numero_legajo = ? WHERE email_usuario = ?',
      [datos.numero_legajo, email]
    );
    await connection.query(
      `UPDATE direccion
       SET pais = ?, localidad = ?, calle = ?, numero = ?, codigo_postal = ?
       WHERE email_usuario = ?`,
      [
        datos.direccion.pais,
        datos.direccion.localidad,
        datos.direccion.calle,
        datos.direccion.numero,
        datos.direccion.codigo_postal || null,
        email,
      ]
    );
    await connection.query(
      `UPDATE documento
       SET documento = ?, pais = ?, tipo = ?
       WHERE email_usuario = ?`,
      [datos.documento.documento, datos.documento.pais, datos.documento.tipo, email]
    );
    await connection.query('DELETE FROM telefono WHERE email_usuario = ?', [email]);
    await connection.query(
      'INSERT INTO telefono (numero, email_usuario) VALUES ?',
      [datos.telefonos.map((telefono) => [telefono, email])]
    );

    await connection.commit();
    return findFuncionariosPorPais(nombrePaisAdmin);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function deleteFuncionario(email, nombrePaisAdmin) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [[funcionario]] = await connection.query(
      'SELECT email_usuario, nombre_pais FROM funcionario WHERE email_usuario = ? FOR UPDATE',
      [email]
    );
    if (!funcionario) return false;
    if (funcionario.nombre_pais.toLowerCase() !== nombrePaisAdmin.toLowerCase()) {
      const err = new Error('El funcionario no pertenece a tu pais');
      err.status = 403;
      throw err;
    }

    const [[conteoValidaciones]] = await connection.query(
      'SELECT COUNT(*) AS total FROM validacion WHERE email_funcionario = ?',
      [email]
    );
    if (Number(conteoValidaciones.total || 0) > 0) {
      const err = new Error('No se puede borrar un funcionario con validaciones registradas');
      err.status = 409;
      throw err;
    }

    await connection.query('DELETE FROM dispositivo WHERE email_funcionario = ?', [email]);
    await connection.query('DELETE FROM funcionario_sector_evento WHERE email_funcionario = ?', [email]);
    await connection.query('DELETE FROM usuario WHERE email = ?', [email]);

    await connection.commit();
    return true;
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
