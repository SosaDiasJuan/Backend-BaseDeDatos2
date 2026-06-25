import pool from '../../config/db.js';

export async function obtenerComprador(email) {
  const [rows] = await pool.query(
    'SELECT email_usuario, estado_verificacion FROM usuariogen WHERE email_usuario = ?',
    [email]
  );
  return rows[0] || null;
}

export async function obtenerResumenTopes(email, idEvento) {
  const [[evento]] = await pool.query('SELECT fecha FROM evento WHERE id = ?', [idEvento]);
  if (!evento) return null;

  const [[conteos]] = await pool.query(
    `SELECT
       COUNT(CASE WHEN v.id_evento = ? THEN e.id END) AS entradas_evento,
       COUNT(e.id) AS entradas_torneo
     FROM venta v
     JOIN entrada e ON e.id_venta = v.id AND e.estado <> 'cancelada'
     WHERE v.email_usuario = ?
       AND v.estado IN ('confirmada', 'paga')`,
    [idEvento, email]
  );

  const [[dia]] = await pool.query(
    `SELECT COUNT(DISTINCT v.id_evento) AS partidos_dia
     FROM venta v
     JOIN evento ev ON ev.id = v.id_evento
     WHERE v.email_usuario = ?
       AND v.estado IN ('confirmada', 'paga')
       AND ev.fecha = ?
       AND v.id_evento <> ?`,
    [email, evento.fecha, idEvento]
  );

  return {
    entradas_evento: Number(conteos.entradas_evento),
    entradas_torneo: Number(conteos.entradas_torneo),
    otros_partidos_dia: Number(dia.partidos_dia),
  };
}

export async function crearVentaConDetalle({
  emailUsuario,
  idEvento,
  items,
  montoTotal,
  comisionAplicada,
}) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [resultado] = await connection.query(
      `INSERT INTO venta
         (fecha, estado, monto_total, comision_aplicada, email_usuario, id_evento)
       VALUES (NOW(), 'pendiente', ?, ?, ?, ?)`,
      [montoTotal, comisionAplicada, emailUsuario, idEvento]
    );
    const idVenta = resultado.insertId;
    await connection.query(
      `INSERT INTO venta_detalle
         (id_venta, id_sector, cantidad, precio_unitario)
       VALUES ?`,
      [items.map((item) => [
        idVenta,
        item.id_sector,
        item.cantidad,
        item.precio_unitario,
      ])]
    );
    await connection.commit();
    return obtenerVentaConDetalle(idVenta);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function confirmarVenta(idVenta, emailUsuario, reglas) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [ventas] = await connection.query(
      'SELECT * FROM venta WHERE id = ? FOR UPDATE',
      [idVenta]
    );
    const venta = ventas[0];
    validarVenta(venta, emailUsuario, 'pendiente');

    const [usuarios] = await connection.query(
      `SELECT email_usuario, estado_verificacion
       FROM usuariogen WHERE email_usuario = ? FOR UPDATE`,
      [emailUsuario]
    );
    if (usuarios.length === 0) {
      lanzarError('USUARIO_NO_GEN', 'El comprador no es un Usuario General', 403);
    }
    if (reglas.exigirVerificacion && !usuarios[0].estado_verificacion) {
      lanzarError('USUARIO_NO_VERIFICADO', 'Debes verificar tu identidad para comprar', 403);
    }

    const [items] = await connection.query(
      `SELECT id_sector, cantidad, precio_unitario
       FROM venta_detalle WHERE id_venta = ? ORDER BY id_sector FOR SHARE`,
      [idVenta]
    );
    if (items.length === 0) {
      lanzarError('ITEMS_VACIOS', 'La venta no tiene entradas para confirmar', 409);
    }
    const idsSectores = items.map((item) => Number(item.id_sector));
    const cantidadSolicitada = items.reduce((total, item) => total + Number(item.cantidad), 0);

    const [sectores] = await connection.query(
      `SELECT id, capacidad_maxima
       FROM sector WHERE id IN (?) ORDER BY id FOR UPDATE`,
      [idsSectores]
    );
    if (sectores.length !== idsSectores.length) {
      lanzarError('SECTOR_NO_HABILITADO', 'Uno de los sectores ya no existe', 409);
    }

    const [habilitados] = await connection.query(
      `SELECT id_sector FROM evento_sector
       WHERE id_evento = ? AND id_sector IN (?)
       ORDER BY id_sector FOR SHARE`,
      [venta.id_evento, idsSectores]
    );
    if (habilitados.length !== idsSectores.length) {
      lanzarError('SECTOR_NO_HABILITADO', 'Uno de los sectores ya no esta habilitado', 409);
    }

    await validarTopes(connection, venta, emailUsuario, cantidadSolicitada, reglas);

    const [ocupaciones] = await connection.query(
      `SELECT e.id_sector, COUNT(*) AS emitidas
       FROM entrada e
       JOIN venta v ON v.id = e.id_venta
       WHERE e.id_evento = ? AND e.id_sector IN (?)
         AND e.estado <> 'cancelada'
         AND v.estado IN ('confirmada', 'paga')
       GROUP BY e.id_sector`,
      [venta.id_evento, idsSectores]
    );
    const emitidasPorSector = new Map(
      ocupaciones.map((fila) => [Number(fila.id_sector), Number(fila.emitidas)])
    );
    const capacidades = new Map(
      sectores.map((sector) => [Number(sector.id), Number(sector.capacidad_maxima)])
    );
    for (const item of items) {
      const idSector = Number(item.id_sector);
      const disponibles = capacidades.get(idSector) - (emitidasPorSector.get(idSector) || 0);
      if (Number(item.cantidad) > disponibles) {
        lanzarError('SECTOR_AGOTADO', 'No hay disponibilidad suficiente en uno de los sectores', 409);
      }
    }

    const entradas = items.flatMap((item) => Array.from(
      { length: Number(item.cantidad) },
      () => [idVenta, emailUsuario, venta.id_evento, item.id_sector]
    ));
    const [resultadoEntradas] = await connection.query(
      `INSERT INTO entrada
         (estado, nro_transferencias, id_venta, email_propietario, id_evento, id_sector)
       VALUES ${entradas.map(() => "('emitida', 0, ?, ?, ?, ?)").join(', ')}`,
      entradas.flat()
    );
    const idsEntradas = Array.from(
      { length: entradas.length },
      (_, indice) => resultadoEntradas.insertId + indice
    );

    await connection.query(
      `UPDATE venta SET estado = 'confirmada', fecha_confirmacion = NOW()
       WHERE id = ? AND estado = 'pendiente'`,
      [idVenta]
    );
    await connection.commit();
    return {
      ...venta,
      estado: 'confirmada',
      entradas: idsEntradas.map((id) => ({ id })),
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function pagarVenta(idVenta, emailUsuario) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query('SELECT * FROM venta WHERE id = ? FOR UPDATE', [idVenta]);
    validarVenta(rows[0], emailUsuario, 'confirmada');
    await connection.query(
      `UPDATE venta SET estado = 'paga', fecha_pago = NOW()
       WHERE id = ? AND estado = 'confirmada'`,
      [idVenta]
    );
    await connection.commit();
    return { ...rows[0], estado: 'paga' };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function cancelarVenta(idVenta, emailUsuario) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query('SELECT * FROM venta WHERE id = ? FOR UPDATE', [idVenta]);
    const venta = rows[0];
    if (!venta) lanzarError('VENTA_NO_ENCONTRADA', 'Venta no encontrada', 404);
    if (venta.email_usuario !== emailUsuario) lanzarError('VENTA_AJENA', 'La venta pertenece a otro usuario', 403);
    if (!['pendiente', 'confirmada'].includes(venta.estado)) {
      lanzarError('ESTADO_INVALIDO', 'La venta no se puede cancelar en su estado actual', 409);
    }
    await connection.query(
      "UPDATE entrada SET estado = 'cancelada' WHERE id_venta = ? AND estado <> 'cancelada'",
      [idVenta]
    );
    await connection.query(
      `UPDATE venta SET estado = 'cancelada', fecha_cancelacion = NOW()
       WHERE id = ? AND estado IN ('pendiente', 'confirmada')`,
      [idVenta]
    );
    await connection.commit();
    return { ...venta, estado: 'cancelada' };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function vencerVentas(fechaLimitePendiente, fechaLimiteConfirmada) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query(
      `SELECT id FROM venta
       WHERE (estado = 'pendiente' AND fecha < ?)
          OR (estado = 'confirmada' AND fecha_confirmacion < ?)
       ORDER BY id FOR UPDATE`,
      [fechaLimitePendiente, fechaLimiteConfirmada]
    );
    if (rows.length === 0) {
      await connection.commit();
      return 0;
    }
    const ids = rows.map((fila) => Number(fila.id));
    await connection.query(
      "UPDATE entrada SET estado = 'cancelada' WHERE id_venta IN (?) AND estado <> 'cancelada'",
      [ids]
    );
    const [resultado] = await connection.query(
      `UPDATE venta SET estado = 'cancelada', fecha_cancelacion = NOW()
       WHERE id IN (?) AND estado IN ('pendiente', 'confirmada')`,
      [ids]
    );
    await connection.commit();
    return resultado.affectedRows;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

export async function listarVentasPorUsuario(email) {
  const [rows] = await pool.query(
    `SELECT v.*,
            ev.fecha AS evento_fecha,
            ev.hora AS evento_hora,
            est.nombre AS estadio,
            est.pais AS evento_pais,
            equipo_local.nombre AS equipo_local,
            equipo_visitante.nombre AS equipo_visitante,
            COUNT(CASE WHEN e.estado <> 'cancelada' THEN e.id END) AS cantidad_entradas
     FROM venta v
     JOIN evento ev ON ev.id = v.id_evento
     JOIN estadio est ON est.id = ev.id_estadio
     JOIN equipo equipo_local ON equipo_local.id = ev.id_equipo_local
     JOIN equipo equipo_visitante ON equipo_visitante.id = ev.id_equipo_visitante
     LEFT JOIN entrada e ON e.id_venta = v.id
     WHERE v.email_usuario = ?
     GROUP BY v.id
     ORDER BY v.fecha DESC`,
    [email]
  );
  return rows;
}

export async function obtenerVentaConDetalle(idVenta) {
  const [ventas] = await pool.query(
    `SELECT v.*,
            ev.fecha AS evento_fecha,
            ev.hora AS evento_hora,
            est.nombre AS estadio,
            est.pais AS evento_pais,
            equipo_local.nombre AS equipo_local,
            equipo_visitante.nombre AS equipo_visitante
     FROM venta v
     JOIN evento ev ON ev.id = v.id_evento
     JOIN estadio est ON est.id = ev.id_estadio
     JOIN equipo equipo_local ON equipo_local.id = ev.id_equipo_local
     JOIN equipo equipo_visitante ON equipo_visitante.id = ev.id_equipo_visitante
     WHERE v.id = ?`,
    [idVenta]
  );
  if (ventas.length === 0) return null;
  const [items] = await pool.query(
    `SELECT vd.*, s.codigo AS sector
     FROM venta_detalle vd
     JOIN sector s ON s.id = vd.id_sector
     WHERE vd.id_venta = ? ORDER BY s.codigo`,
    [idVenta]
  );
  const [entradas] = await pool.query(
    `SELECT e.*, s.codigo AS sector
     FROM entrada e
     JOIN sector s ON s.id = e.id_sector
     WHERE e.id_venta = ? ORDER BY id`,
    [idVenta]
  );
  return { ...ventas[0], items, entradas };
}

export async function rankingCompradores() {
  const [rows] = await pool.query(
    `SELECT v.email_usuario, u.nombre, u.apellido,
            COUNT(e.id) AS entradas_compradas
     FROM venta v
     JOIN entrada e ON e.id_venta = v.id AND e.estado <> 'cancelada'
     JOIN usuario u ON u.email = v.email_usuario
     WHERE v.estado = 'paga'
     GROUP BY v.email_usuario, u.nombre, u.apellido
     ORDER BY entradas_compradas DESC, v.email_usuario`
  );
  return rows;
}

async function validarTopes(connection, venta, emailUsuario, solicitadas, reglas) {
  const [[conteos]] = await connection.query(
    `SELECT
       COUNT(CASE WHEN v.id_evento = ? THEN e.id END) AS entradas_evento,
       COUNT(e.id) AS entradas_torneo
     FROM venta v
     JOIN entrada e ON e.id_venta = v.id AND e.estado <> 'cancelada'
     WHERE v.email_usuario = ?
       AND v.estado IN ('confirmada', 'paga')`,
    [venta.id_evento, emailUsuario]
  );
  if (Number(conteos.entradas_evento) + solicitadas > reglas.limiteEvento) {
    lanzarError('LIMITE_USUARIO_EVENTO', 'Superas el limite de entradas para este evento', 409);
  }
  if (Number(conteos.entradas_torneo) + solicitadas > reglas.limiteTorneo) {
    lanzarError('LIMITE_USUARIO_TORNEO', 'Superas el limite total de entradas del torneo', 409);
  }

  const [[evento]] = await connection.query('SELECT fecha FROM evento WHERE id = ?', [venta.id_evento]);
  const [[dia]] = await connection.query(
    `SELECT COUNT(DISTINCT v.id_evento) AS otros_partidos
     FROM venta v
     JOIN evento ev ON ev.id = v.id_evento
     WHERE v.email_usuario = ?
       AND v.estado IN ('confirmada', 'paga')
       AND ev.fecha = ?
       AND v.id_evento <> ?`,
    [emailUsuario, evento.fecha, venta.id_evento]
  );
  if (Number(dia.otros_partidos) + 1 > reglas.maxPartidosDia) {
    lanzarError('LIMITE_PARTIDOS_DIA', 'Solo puedes comprar entradas para un partido por dia', 409);
  }
}

function validarVenta(venta, emailUsuario, estadoEsperado) {
  if (!venta) lanzarError('VENTA_NO_ENCONTRADA', 'Venta no encontrada', 404);
  if (venta.email_usuario !== emailUsuario) lanzarError('VENTA_AJENA', 'La venta pertenece a otro usuario', 403);
  if (venta.estado !== estadoEsperado) {
    lanzarError('ESTADO_INVALIDO', `La venta debe estar ${estadoEsperado}`, 409);
  }
}

function lanzarError(code, message, status) {
  const err = new Error(message);
  err.code = code;
  err.status = status;
  throw err;
}
