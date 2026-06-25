// SQL del modulo estadios: estadios, sectores, capacidades y costos.
import pool from '../../config/db.js';

export async function listarEstadios() {
  const [rows] = await pool.query(`
    SELECT
      e.id,
      e.nombre,
      e.pais,
      e.ciudad,
      COUNT(s.id) AS cantidad_sectores,
      COALESCE(SUM(s.capacidad_maxima), 0) AS capacidad_total
    FROM estadio e
    LEFT JOIN sector s ON s.id_estadio = e.id
    GROUP BY e.id, e.nombre, e.pais, e.ciudad
    ORDER BY e.pais, e.ciudad, e.nombre
  `);
  return rows;
}

export async function obtenerJurisdiccionAdmin(emailAdmin) {
  const [rows] = await pool.query(
    `SELECT ap.nombre_pais
     FROM adminpais ap
     JOIN usuario u ON u.email = ap.email_usuario
     WHERE ap.email_usuario = ? AND u.rol = 'Administrador'`,
    [emailAdmin]
  );
  return rows[0]?.nombre_pais || null;
}

export async function obtenerEstadioPorId(idEstadio) {
  const [rows] = await pool.query(
    'SELECT id, nombre, pais, ciudad FROM estadio WHERE id = ?',
    [idEstadio]
  );
  return rows[0] || null;
}

export async function crearEstadioConSectores({ nombre, pais, ciudad, sectores }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [result] = await connection.query(
      'INSERT INTO estadio (nombre, pais, ciudad) VALUES (?, ?, ?)',
      [nombre, pais, ciudad]
    );

    const idEstadio = result.insertId;
    const filas = sectores.map((sector) => [
      sector.codigo,
      sector.capacidad_maxima,
      sector.costo_entrada,
      idEstadio,
    ]);
    await connection.query(
      `INSERT INTO sector
        (codigo, capacidad_maxima, costo_entrada, id_estadio)
       VALUES ?`,
      [filas]
    );

    await connection.commit();
    return {
      id: idEstadio,
      nombre,
      pais,
      ciudad,
      cantidad_sectores: sectores.length,
      capacidad_total: sectores.reduce((total, sector) => total + sector.capacidad_maxima, 0),
      sectores,
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function actualizarEstadioConSectores(idEstadio, { nombre, pais, ciudad, sectores }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [estadios] = await connection.query(
      'SELECT id FROM estadio WHERE id = ? FOR UPDATE',
      [idEstadio]
    );
    if (estadios.length === 0) {
      const err = new Error('Estadio no encontrado');
      err.code = 'ESTADIO_NO_ENCONTRADO';
      throw err;
    }

    const [actuales] = await connection.query(
      'SELECT id FROM sector WHERE id_estadio = ? FOR UPDATE',
      [idEstadio]
    );
    const idsActuales = new Set(actuales.map((sector) => Number(sector.id)));
    const idsConservados = sectores
      .filter((sector) => sector.id != null)
      .map((sector) => Number(sector.id));

    if (idsConservados.some((id) => !idsActuales.has(id))) {
      const err = new Error('Uno de los sectores no pertenece al estadio');
      err.code = 'SECTOR_INVALIDO';
      throw err;
    }

    const idsAEliminar = [...idsActuales].filter((id) => !idsConservados.includes(id));
    if (idsAEliminar.length > 0) {
      await connection.query(
        'DELETE FROM sector WHERE id_estadio = ? AND id IN (?)',
        [idEstadio, idsAEliminar]
      );
    }

    await connection.query(
      'UPDATE estadio SET nombre = ?, pais = ?, ciudad = ? WHERE id = ?',
      [nombre, pais, ciudad, idEstadio]
    );

    // Los codigos temporales permiten intercambiar codigos existentes sin
    // chocar transitoriamente con la unicidad (id_estadio, codigo).
    for (const idSector of idsConservados) {
      await connection.query(
        'UPDATE sector SET codigo = ? WHERE id = ? AND id_estadio = ?',
        [`~${idSector.toString(36)}`, idSector, idEstadio]
      );
    }

    for (const sector of sectores) {
      if (sector.id != null) {
        await connection.query(
          `UPDATE sector
           SET codigo = ?, capacidad_maxima = ?, costo_entrada = ?
           WHERE id = ? AND id_estadio = ?`,
          [sector.codigo, sector.capacidad_maxima, sector.costo_entrada, sector.id, idEstadio]
        );
      } else {
        await connection.query(
          `INSERT INTO sector (codigo, capacidad_maxima, costo_entrada, id_estadio)
           VALUES (?, ?, ?, ?)`,
          [sector.codigo, sector.capacidad_maxima, sector.costo_entrada, idEstadio]
        );
      }
    }

    await connection.commit();
    return {
      id: Number(idEstadio),
      nombre,
      pais,
      ciudad,
      cantidad_sectores: sectores.length,
      capacidad_total: sectores.reduce((total, sector) => total + sector.capacidad_maxima, 0),
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function sectoresPorEstadio(idEstadio) {
  const [rows] = await pool.query(
    'SELECT * FROM sector WHERE id_estadio = ? ORDER BY codigo',
    [idEstadio]
  );
  return rows;
}

export async function eliminarEstadio(idEstadio) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [[uso]] = await connection.query(
      'SELECT COUNT(*) AS cantidad FROM evento WHERE id_estadio = ?',
      [idEstadio]
    );
    if (Number(uso.cantidad) > 0) {
      const err = new Error('Estadio con eventos asociados');
      err.code = 'ESTADIO_CON_EVENTOS';
      throw err;
    }

    await connection.query('DELETE FROM sector WHERE id_estadio = ?', [idEstadio]);
    await connection.query('DELETE FROM estadio WHERE id = ?', [idEstadio]);

    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}
