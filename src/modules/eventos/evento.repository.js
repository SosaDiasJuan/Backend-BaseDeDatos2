import pool from '../../config/db.js';

export async function listar() {

  const [rows] = await pool.query(`
    SELECT
      e.id,
      e.fecha,
      e.hora,

      est.nombre AS estadio,

      local.nombre AS equipo_local,
      visitante.nombre AS equipo_visitante,

      s.codigo AS sector,
      s.costo_entrada AS precio,

      (
        s.capacidad_maxima -
        COUNT(ent.id)
      ) AS disponibilidad

    FROM evento e

    JOIN estadio est
      ON est.id = e.id_estadio

    JOIN equipo local
      ON local.id = e.id_equipo_local

    JOIN equipo visitante
      ON visitante.id = e.id_equipo_visitante

    JOIN evento_sector es
      ON es.id_evento = e.id

    JOIN sector s
      ON s.id = es.id_sector

    LEFT JOIN entrada ent
      ON ent.id_evento = e.id
      AND ent.id_sector = s.id

    GROUP BY
      e.id,
      s.id

    ORDER BY
      e.fecha,
      e.hora,
      s.codigo
  `);

  return rows;
}

export async function existeSolape(
  idEstadio,
  fecha,
  hora
) {

  const [rows] = await pool.query(
    `
    SELECT id
    FROM evento
    WHERE id_estadio = ?
      AND fecha = ?
      AND hora = ?
    `,
    [idEstadio, fecha, hora]
  );

  return rows.length > 0;
}

export async function crear(datos) {

  const [result] = await pool.query(
    `
    INSERT INTO evento
    (
      fecha,
      hora,
      id_estadio,
      email_admin,
      id_equipo_local,
      id_equipo_visitante
    )
    VALUES (?, ?, ?, ?, ?, ?)
    `,
    [
      datos.fecha,
      datos.hora,
      datos.id_estadio,
      datos.email_admin,
      datos.id_equipo_local,
      datos.id_equipo_visitante
    ]
  );

  return {
    id: result.insertId
  };
}

export async function habilitarSector(
  idEvento,
  idSector
) {

  await pool.query(
    `
    INSERT INTO evento_sector
    (
      id_evento,
      id_sector
    )
    VALUES (?, ?)
    `,
    [
      idEvento,
      idSector
    ]
  );

  return {
    mensaje: 'Sector habilitado'
  };
}

export async function rankingVentas() {

  const [rows] = await pool.query(
    `
    SELECT
      e.id,
      e.fecha,
      e.hora,
      local.nombre AS equipo_local,
      visitante.nombre AS equipo_visitante,
      COUNT(en.id) AS entradas_vendidas

    FROM evento e

    JOIN equipo local
      ON local.id = e.id_equipo_local

    JOIN equipo visitante
      ON visitante.id = e.id_equipo_visitante

    LEFT JOIN entrada en
      ON en.id_evento = e.id

    GROUP BY e.id

    ORDER BY entradas_vendidas DESC
    `
  );

  return rows;
}