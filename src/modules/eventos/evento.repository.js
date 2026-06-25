import pool from '../../config/db.js';

export async function listar() {
  const [rows] = await pool.query(`
    SELECT
      e.id,
      e.fecha,
      e.hora,
      e.id_estadio,
      est.nombre AS estadio,
      est.pais,
      e.id_equipo_local,
      equipo_local.nombre AS equipo_local,
      e.id_equipo_visitante,
      equipo_visitante.nombre AS equipo_visitante,
      e.cerrado,
      e.fecha_cierre,
      s.id AS id_sector,
      s.codigo AS sector,
      s.costo_entrada AS precio,
      COUNT(v.id) AS entradas_vendidas,
      GREATEST(s.capacidad_maxima - COUNT(v.id), 0) AS disponibilidad
    FROM evento e
    JOIN estadio est ON est.id = e.id_estadio
    JOIN equipo equipo_local ON equipo_local.id = e.id_equipo_local
    JOIN equipo equipo_visitante ON equipo_visitante.id = e.id_equipo_visitante
    JOIN evento_sector es ON es.id_evento = e.id
    JOIN sector s ON s.id = es.id_sector
    LEFT JOIN entrada ent
      ON ent.id_evento = e.id
      AND ent.id_sector = s.id
      AND ent.estado <> 'cancelada'
    LEFT JOIN venta v
      ON v.id = ent.id_venta
      AND v.estado IN ('confirmada', 'paga')
    GROUP BY e.id, s.id
    ORDER BY e.fecha, e.hora, e.id, s.codigo
  `);

  return rows;
}

export async function listarAsignadosAFuncionario(emailFuncionario) {
  const [rows] = await pool.query(
    `
      SELECT
        e.id,
        e.fecha,
        e.hora,
        e.id_estadio,
        est.nombre AS estadio,
        est.pais,
        e.id_equipo_local,
        equipo_local.nombre AS equipo_local,
        e.id_equipo_visitante,
        equipo_visitante.nombre AS equipo_visitante,
        e.cerrado,
        e.fecha_cierre,
        s.id AS id_sector,
        s.codigo AS sector,
        s.costo_entrada AS precio,
        COUNT(v.id) AS entradas_vendidas,
        GREATEST(s.capacidad_maxima - COUNT(v.id), 0) AS disponibilidad
      FROM funcionario_sector_evento fse
      JOIN evento e ON e.id = fse.id_evento
      JOIN estadio est ON est.id = e.id_estadio
      JOIN equipo equipo_local ON equipo_local.id = e.id_equipo_local
      JOIN equipo equipo_visitante ON equipo_visitante.id = e.id_equipo_visitante
      JOIN sector s ON s.id = fse.id_sector
      LEFT JOIN entrada ent
        ON ent.id_evento = e.id
        AND ent.id_sector = s.id
        AND ent.estado <> 'cancelada'
      LEFT JOIN venta v
        ON v.id = ent.id_venta
        AND v.estado IN ('confirmada', 'paga')
      WHERE fse.email_funcionario = ?
      GROUP BY e.id, s.id
      ORDER BY e.fecha, e.hora, e.id, s.codigo
    `,
    [emailFuncionario]
  );

  return rows;
}

export async function obtenerSectorHabilitado(idEvento, idSector) {
  const [rows] = await pool.query(
    `SELECT e.id AS id_evento, e.fecha, s.id AS id_sector,
            s.costo_entrada, s.capacidad_maxima
     FROM evento e
     JOIN evento_sector es ON es.id_evento = e.id
     JOIN sector s ON s.id = es.id_sector
     WHERE e.id = ? AND s.id = ?`,
    [idEvento, idSector]
  );
  return rows[0] || null;
}

export async function actualizarConSectores(idEvento, datos, duracionReservaMinutos) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [eventos] = await connection.query(
      `SELECT e.id_estadio, est.pais
       FROM evento e
       JOIN estadio est ON est.id = e.id_estadio
       WHERE e.id = ?
       FOR UPDATE`,
      [idEvento]
    );
    if (eventos.length === 0) lanzarError('EVENTO_NO_ENCONTRADO', 'Evento no encontrado');

    const [administradores] = await connection.query(
      'SELECT nombre_pais FROM adminpais WHERE email_usuario = ?',
      [datos.email_admin]
    );
    if (administradores.length === 0) {
      lanzarError('ADMIN_NO_ENCONTRADO', 'El administrador no tiene una jurisdiccion asignada');
    }
    const jurisdiccion = administradores[0].nombre_pais;
    if (!mismoTexto(eventos[0].pais, jurisdiccion)) {
      lanzarError('FUERA_DE_JURISDICCION', 'No puede editar eventos fuera de su jurisdiccion');
    }

    const [estadios] = await connection.query(
      'SELECT id, pais FROM estadio WHERE id = ? FOR UPDATE',
      [datos.id_estadio]
    );
    if (estadios.length === 0) lanzarError('ESTADIO_NO_ENCONTRADO', 'Estadio no encontrado');
    if (!mismoTexto(estadios[0].pais, jurisdiccion)) {
      lanzarError('FUERA_DE_JURISDICCION', 'El nuevo estadio esta fuera de su jurisdiccion');
    }

    await verificarEquiposDisponibles(connection, datos, idEvento);

    await verificarSectores(connection, datos.id_estadio, datos.ids_sectores);

    const [solapes] = await connection.query(
      `SELECT id
       FROM evento
       WHERE id_estadio = ?
         AND id <> ?
         AND ABS(TIMESTAMPDIFF(
           MINUTE,
           TIMESTAMP(fecha, hora),
           TIMESTAMP(?, ?)
         )) < ?
       LIMIT 1`,
      [datos.id_estadio, idEvento, datos.fecha, datos.hora, duracionReservaMinutos]
    );
    if (solapes.length > 0) {
      lanzarError('EVENTO_SOLAPADO', 'Ya existe un evento con horario solapado en ese estadio');
    }

    const [actuales] = await connection.query(
      'SELECT id_sector FROM evento_sector WHERE id_evento = ? FOR UPDATE',
      [idEvento]
    );
    const idsActuales = actuales.map((fila) => Number(fila.id_sector));
    const idsAEliminar = idsActuales.filter((id) => !datos.ids_sectores.includes(id));
    if (idsAEliminar.length > 0) {
      await connection.query(
        'DELETE FROM evento_sector WHERE id_evento = ? AND id_sector IN (?)',
        [idEvento, idsAEliminar]
      );
    }

    await connection.query(
      `UPDATE evento
       SET fecha = ?, hora = ?, id_estadio = ?,
           id_equipo_local = ?, id_equipo_visitante = ?
       WHERE id = ?`,
      [
        datos.fecha,
        datos.hora,
        datos.id_estadio,
        datos.id_equipo_local,
        datos.id_equipo_visitante,
        idEvento,
      ]
    );
    await insertarSectores(connection, idEvento, datos.ids_sectores, true);
    await connection.commit();

    return { id: idEvento, sectores_habilitados: datos.ids_sectores };
  } catch (err) {
    await connection.rollback();
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      lanzarError(
        'SECTOR_EN_USO',
        'No se puede quitar un sector que ya tiene entradas emitidas'
      );
    }
    throw err;
  } finally {
    connection.release();
  }
}

export async function crearConSectores(datos, duracionReservaMinutos) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    // El bloqueo del estadio serializa altas concurrentes en el mismo lugar.
    const [estadios] = await connection.query(
      'SELECT id, pais FROM estadio WHERE id = ? FOR UPDATE',
      [datos.id_estadio]
    );
    if (estadios.length === 0) lanzarError('ESTADIO_NO_ENCONTRADO', 'Estadio no encontrado');

    const [administradores] = await connection.query(
      'SELECT nombre_pais FROM adminpais WHERE email_usuario = ?',
      [datos.email_admin]
    );
    if (administradores.length === 0) {
      lanzarError('ADMIN_NO_ENCONTRADO', 'El administrador no tiene una jurisdiccion asignada');
    }
    if (!mismoTexto(estadios[0].pais, administradores[0].nombre_pais)) {
      lanzarError('FUERA_DE_JURISDICCION', 'El estadio esta fuera de la jurisdiccion del administrador');
    }

    await verificarEquiposDisponibles(connection, datos);

    await verificarSectores(connection, datos.id_estadio, datos.ids_sectores);

    const [solapes] = await connection.query(
      `SELECT id
       FROM evento
       WHERE id_estadio = ?
         AND ABS(TIMESTAMPDIFF(
           MINUTE,
           TIMESTAMP(fecha, hora),
           TIMESTAMP(?, ?)
         )) < ?
       LIMIT 1`,
      [datos.id_estadio, datos.fecha, datos.hora, duracionReservaMinutos]
    );
    if (solapes.length > 0) {
      lanzarError('EVENTO_SOLAPADO', 'Ya existe un evento con horario solapado en ese estadio');
    }

    const [resultado] = await connection.query(
      `INSERT INTO evento
        (fecha, hora, id_estadio, email_admin, id_equipo_local, id_equipo_visitante)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        datos.fecha,
        datos.hora,
        datos.id_estadio,
        datos.email_admin,
        datos.id_equipo_local,
        datos.id_equipo_visitante,
      ]
    );

    await insertarSectores(connection, resultado.insertId, datos.ids_sectores);
    await connection.commit();

    return {
      id: resultado.insertId,
      sectores_habilitados: datos.ids_sectores,
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function habilitarSectores(idEvento, idsSectores, emailAdmin) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const [eventos] = await connection.query(
      `SELECT e.id_estadio, est.pais
       FROM evento e
       JOIN estadio est ON est.id = e.id_estadio
       WHERE e.id = ?
       FOR UPDATE`,
      [idEvento]
    );
    if (eventos.length === 0) lanzarError('EVENTO_NO_ENCONTRADO', 'Evento no encontrado');

    const [administradores] = await connection.query(
      'SELECT nombre_pais FROM adminpais WHERE email_usuario = ?',
      [emailAdmin]
    );
    if (administradores.length === 0) {
      lanzarError('ADMIN_NO_ENCONTRADO', 'El administrador no tiene una jurisdiccion asignada');
    }
    if (!mismoTexto(eventos[0].pais, administradores[0].nombre_pais)) {
      lanzarError('FUERA_DE_JURISDICCION', 'No puede modificar eventos fuera de su jurisdiccion');
    }

    await verificarSectores(connection, eventos[0].id_estadio, idsSectores);
    await insertarSectores(connection, idEvento, idsSectores, true);
    await connection.commit();

    return { id_evento: idEvento, sectores_habilitados: idsSectores };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function rankingVentas() {
  const [rows] = await pool.query(`
    SELECT
      e.id,
      e.fecha,
      e.hora,
      equipo_local.nombre AS equipo_local,
      equipo_visitante.nombre AS equipo_visitante,
      COUNT(v.id) AS entradas_vendidas
    FROM evento e
    JOIN equipo equipo_local ON equipo_local.id = e.id_equipo_local
    JOIN equipo equipo_visitante ON equipo_visitante.id = e.id_equipo_visitante
    LEFT JOIN entrada en ON en.id_evento = e.id AND en.estado <> 'cancelada'
    LEFT JOIN venta v ON v.id = en.id_venta AND v.estado = 'paga'
    GROUP BY e.id
    ORDER BY entradas_vendidas DESC, e.fecha, e.hora, e.id
  `);

  return rows;
}

export async function obtenerAsignaciones(idEvento, emailAdmin) {
  const contexto = await obtenerContextoGestion(pool, idEvento, emailAdmin);
  const [asignaciones] = await pool.query(
    `SELECT fse.email_funcionario, u.nombre, u.apellido, fse.id_sector, s.codigo AS sector
     FROM funcionario_sector_evento fse
     JOIN usuario u ON u.email = fse.email_funcionario
     JOIN sector s ON s.id = fse.id_sector
     WHERE fse.id_evento = ? ORDER BY s.codigo, u.apellido, u.nombre`,
    [idEvento]
  );
  const [funcionarios] = await pool.query(
    `SELECT u.email, u.nombre, u.apellido
     FROM funcionario f JOIN usuario u ON u.email = f.email_usuario
     WHERE LOWER(f.nombre_pais) = LOWER(?) ORDER BY u.apellido, u.nombre`,
    [contexto.pais]
  );
  const [sectores] = await pool.query(
    `SELECT s.id, s.codigo FROM evento_sector es JOIN sector s ON s.id = es.id_sector
     WHERE es.id_evento = ? ORDER BY s.codigo`,
    [idEvento]
  );
  return { cerrado: Boolean(contexto.cerrado), asignaciones, funcionarios, sectores };
}

export async function reemplazarAsignaciones(idEvento, asignaciones, emailAdmin) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const contexto = await obtenerContextoGestion(connection, idEvento, emailAdmin, true);
    if (contexto.cerrado) lanzarError('EVENTO_CERRADO', 'El evento esta cerrado');

    if (asignaciones.length > 0) {
      const emails = [...new Set(asignaciones.map((item) => item.email_funcionario))];
      const [funcionarios] = await connection.query(
        `SELECT f.email_usuario FROM funcionario f
         WHERE f.email_usuario IN (?) AND LOWER(f.nombre_pais) = LOWER(?)`,
        [emails, contexto.pais]
      );
      if (funcionarios.length !== emails.length) {
        lanzarError('FUNCIONARIO_INVALIDO', 'Todos los funcionarios deben pertenecer al pais del evento');
      }
      const sectoresIds = [...new Set(asignaciones.map((item) => item.id_sector))];
      const [sectores] = await connection.query(
        'SELECT id_sector FROM evento_sector WHERE id_evento = ? AND id_sector IN (?)',
        [idEvento, sectoresIds]
      );
      if (sectores.length !== sectoresIds.length) {
        lanzarError('SECTOR_INVALIDO', 'Todos los sectores deben estar habilitados para el evento');
      }
    }

    await connection.query('DELETE FROM funcionario_sector_evento WHERE id_evento = ?', [idEvento]);
    if (asignaciones.length > 0) {
      await connection.query(
        `INSERT INTO funcionario_sector_evento
          (email_funcionario, id_evento, id_sector) VALUES ?`,
        [asignaciones.map((item) => [item.email_funcionario, idEvento, item.id_sector])]
      );
    }
    await connection.commit();
    return { id_evento: idEvento, asignaciones };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally { connection.release(); }
}

export async function obtenerCobertura(idEvento, emailAdmin) {
  await obtenerContextoGestion(pool, idEvento, emailAdmin);
  const asignaciones = await consultarCobertura(pool, idEvento);
  return { completa: asignaciones.length > 0 && asignaciones.every((item) => Boolean(item.validado)), asignaciones };
}

export async function cerrarEvento(idEvento, emailAdmin) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const contexto = await obtenerContextoGestion(connection, idEvento, emailAdmin, true);
    if (contexto.cerrado) lanzarError('EVENTO_CERRADO', 'El evento ya esta cerrado');
    const asignaciones = await consultarCobertura(connection, idEvento);
    if (asignaciones.length === 0) {
      lanzarError('EVENTO_SIN_ASIGNACIONES', 'El evento no tiene funcionarios asignados');
    }
    const pendientes = asignaciones.filter((item) => !item.validado);
    if (pendientes.length > 0) {
      const err = new Error('Hay sectores asignados sin validar');
      err.code = 'SECTORES_SIN_VALIDAR';
      err.pendientes = pendientes;
      throw err;
    }
    await connection.query(
      'UPDATE evento SET cerrado = TRUE, fecha_cierre = NOW() WHERE id = ?',
      [idEvento]
    );
    await connection.commit();
    return { id: idEvento, cerrado: true };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally { connection.release(); }
}

async function consultarCobertura(connection, idEvento) {
  const [rows] = await connection.query(
    `SELECT fse.email_funcionario, u.nombre, u.apellido, fse.id_sector, s.codigo AS sector,
       EXISTS(
         SELECT 1 FROM validacion val
         JOIN entrada ent ON ent.id = val.id_entrada
         WHERE val.email_funcionario = fse.email_funcionario
           AND ent.id_evento = fse.id_evento AND ent.id_sector = fse.id_sector
       ) AS validado
     FROM funcionario_sector_evento fse
     JOIN usuario u ON u.email = fse.email_funcionario
     JOIN sector s ON s.id = fse.id_sector
     WHERE fse.id_evento = ? ORDER BY s.codigo, u.apellido, u.nombre`,
    [idEvento]
  );
  return rows.map((row) => ({ ...row, validado: Boolean(row.validado) }));
}

async function obtenerContextoGestion(connection, idEvento, emailAdmin, bloquear = false) {
  const [rows] = await connection.query(
    `SELECT e.cerrado, est.pais, ap.nombre_pais AS jurisdiccion
     FROM evento e JOIN estadio est ON est.id = e.id_estadio
     JOIN adminpais ap ON ap.email_usuario = ?
     WHERE e.id = ? ${bloquear ? 'FOR UPDATE' : ''}`,
    [emailAdmin, idEvento]
  );
  if (!rows[0]) lanzarError('EVENTO_NO_ENCONTRADO', 'Evento no encontrado');
  if (!mismoTexto(rows[0].pais, rows[0].jurisdiccion)) {
    lanzarError('FUERA_DE_JURISDICCION', 'No puede gestionar eventos fuera de su jurisdiccion');
  }
  return rows[0];
}

async function verificarSectores(connection, idEstadio, idsSectores) {
  const [sectores] = await connection.query(
    'SELECT id FROM sector WHERE id_estadio = ? AND id IN (?) FOR UPDATE',
    [idEstadio, idsSectores]
  );
  if (sectores.length !== idsSectores.length) {
    lanzarError('SECTOR_INVALIDO', 'Todos los sectores deben pertenecer al estadio del evento');
  }
}

async function verificarEquiposDisponibles(connection, datos, idEventoExcluir = null) {
  // Bloquear los equipos serializa altas concurrentes incluso si son en estadios distintos.
  const [equipos] = await connection.query(
    'SELECT id FROM equipo WHERE id IN (?, ?) ORDER BY id FOR UPDATE',
    [datos.id_equipo_local, datos.id_equipo_visitante]
  );
  if (equipos.length !== 2) lanzarError('EQUIPO_NO_ENCONTRADO', 'Uno de los equipos no existe');

  const excluirEvento = idEventoExcluir == null ? '' : 'AND id <> ?';
  const parametros = [
    datos.fecha,
    datos.id_equipo_local,
    datos.id_equipo_visitante,
    datos.id_equipo_local,
    datos.id_equipo_visitante,
    ...(idEventoExcluir == null ? [] : [idEventoExcluir]),
  ];
  const [ocupados] = await connection.query(
    `SELECT id
     FROM evento
     WHERE fecha = ?
       AND (
         id_equipo_local IN (?, ?)
         OR id_equipo_visitante IN (?, ?)
       )
       ${excluirEvento}
     LIMIT 1`,
    parametros
  );
  if (ocupados.length > 0) {
    lanzarError(
      'EQUIPO_NO_DISPONIBLE',
      'Uno de los equipos ya tiene un evento programado para esa fecha'
    );
  }
}

async function insertarSectores(connection, idEvento, idsSectores, ignorarExistentes = false) {
  const modificador = ignorarExistentes ? 'IGNORE ' : '';
  await connection.query(
    `INSERT ${modificador}INTO evento_sector (id_evento, id_sector) VALUES ?`,
    [idsSectores.map((idSector) => [idEvento, idSector])]
  );
}

function mismoTexto(a, b) {
  return String(a).localeCompare(String(b), undefined, { sensitivity: 'base' }) === 0;
}

function lanzarError(code, message) {
  const err = new Error(message);
  err.code = code;
  throw err;
}
