import pool from '../../config/db.js';

export async function dispositivosDeFuncionario(emailFuncionario) {
  const [rows] = await pool.query(
    'SELECT * FROM dispositivo WHERE email_funcionario = ? ORDER BY id',
    [emailFuncionario]
  );
  return rows;
}

export async function validarEntrada(codigoToken, idDispositivo, emailFuncionario) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [dispositivos] = await connection.query(
      'SELECT id, email_funcionario FROM dispositivo WHERE id = ? FOR SHARE',
      [idDispositivo]
    );
    if (!dispositivos[0]) lanzarError('DISPOSITIVO_NO_ENCONTRADO', 'Dispositivo no encontrado', 404);
    if (dispositivos[0].email_funcionario !== emailFuncionario) {
      lanzarError('DISPOSITIVO_AJENO', 'El dispositivo pertenece a otro funcionario', 403);
    }

    const [tokens] = await connection.query(
      `SELECT id_entrada, fecha_expiracion, fecha_expiracion >= NOW() AS vigente
       FROM token_entrada WHERE codigo_token = ? FOR UPDATE`,
      [codigoToken]
    );
    if (!tokens[0]) {
      const [anteriores] = await connection.query(
        'SELECT id_entrada FROM validacion WHERE codigo_token = ? FOR UPDATE',
        [codigoToken]
      );
      if (anteriores[0]) lanzarError('ENTRADA_YA_CONSUMIDA', 'La entrada ya fue consumida', 409);
      lanzarError('TOKEN_QR_INVALIDO', 'El codigo QR no es valido', 400);
    }
    if (!tokens[0].vigente) lanzarError('TOKEN_QR_EXPIRADO', 'El codigo QR esta vencido', 400);

    const [entradas] = await connection.query(
      `SELECT e.id, e.estado, e.id_evento, e.id_sector, v.estado AS estado_venta
       FROM entrada e JOIN venta v ON v.id = e.id_venta
       WHERE e.id = ? FOR UPDATE`,
      [tokens[0].id_entrada]
    );
    const entrada = entradas[0];
    if (!entrada) lanzarError('ENTRADA_NO_ENCONTRADA', 'Entrada no encontrada', 404);
    if (entrada.estado === 'consumida') {
      lanzarError('ENTRADA_YA_CONSUMIDA', 'La entrada ya fue consumida', 409);
    }
    if (entrada.estado === 'cancelada') {
      lanzarError('ENTRADA_CANCELADA', 'La entrada esta cancelada', 409);
    }
    if (entrada.estado_venta !== 'paga') {
      lanzarError('ENTRADA_NO_PAGA', 'La venta de la entrada no esta paga', 409);
    }

    const [eventos] = await connection.query(
      'SELECT cerrado FROM evento WHERE id = ? FOR UPDATE',
      [entrada.id_evento]
    );
    if (eventos[0]?.cerrado) lanzarError('EVENTO_CERRADO', 'El evento esta cerrado', 409);

    const [asignaciones] = await connection.query(
      `SELECT 1 FROM funcionario_sector_evento
       WHERE email_funcionario = ? AND id_evento = ? AND id_sector = ?`,
      [emailFuncionario, entrada.id_evento, entrada.id_sector]
    );
    if (!asignaciones[0]) {
      lanzarError('FUNCIONARIO_NO_ASIGNADO', 'El funcionario no esta asignado a este sector', 403);
    }

    await connection.query(
      `INSERT INTO validacion
        (id_entrada, codigo_token, id_dispositivo, email_funcionario, fecha_hora)
       VALUES (?, ?, ?, ?, NOW())`,
      [entrada.id, codigoToken, idDispositivo, emailFuncionario]
    );
    await connection.query("UPDATE entrada SET estado = 'consumida' WHERE id = ?", [entrada.id]);
    await connection.query('DELETE FROM token_entrada WHERE id_entrada = ?', [entrada.id]);
    const [registro] = await connection.query(
      `SELECT val.id_entrada, val.codigo_token, val.id_dispositivo,
              d.device, d.descripcion AS dispositivo_descripcion,
              val.email_funcionario, u.nombre AS funcionario_nombre,
              u.apellido AS funcionario_apellido, val.fecha_hora,
              e.estado, e.email_propietario,
              propietario.nombre AS propietario_nombre,
              propietario.apellido AS propietario_apellido,
              ev.id AS id_evento, ev.fecha AS evento_fecha, ev.hora AS evento_hora,
              est.nombre AS estadio, est.pais AS evento_pais,
              local.nombre AS equipo_local,
              visitante.nombre AS equipo_visitante,
              s.id AS id_sector, s.codigo AS sector
       FROM validacion val
       JOIN dispositivo d ON d.id = val.id_dispositivo
       JOIN usuario u ON u.email = val.email_funcionario
       JOIN entrada e ON e.id = val.id_entrada
       JOIN usuario propietario ON propietario.email = e.email_propietario
       JOIN evento ev ON ev.id = e.id_evento
       JOIN estadio est ON est.id = ev.id_estadio
       JOIN equipo local ON local.id = ev.id_equipo_local
       JOIN equipo visitante ON visitante.id = ev.id_equipo_visitante
       JOIN sector s ON s.id = e.id_sector
       WHERE val.id_entrada = ?`,
      [entrada.id]
    );
    await connection.commit();
    return registro[0];
  } catch (err) {
    await connection.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      lanzarError('ENTRADA_YA_CONSUMIDA', 'La entrada ya fue consumida', 409);
    }
    throw err;
  } finally {
    connection.release();
  }
}

function lanzarError(code, message, status) {
  const err = new Error(message);
  err.code = code;
  err.status = status;
  throw err;
}
