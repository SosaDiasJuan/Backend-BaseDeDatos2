import assert from 'node:assert/strict';
import { test } from 'node:test';
import app from '../src/app.js';
import pool from '../src/config/db.js';

const marca = Date.now();

function token(email, rol) {
  return Buffer.from(JSON.stringify({ email, rol, iat: Date.now() }), 'utf8').toString('base64url');
}

test('RF-29 a RF-33 - QR, validacion y cierre', async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  const usuarioToken = token('bruno@mail.com', 'UsuarioGen');
  const funcionarioToken = token('func1@mundial.com', 'Funcionario');
  const adminToken = token('admin.usa@mundial.com', 'Administrador');
  const consoleErrorOriginal = console.error;
  console.error = () => {};
  let eventoId;
  let ventaId;
  let entradas = [];

  async function request(path, { method = 'GET', auth, body } = {}) {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    return { status: response.status, data: await response.json() };
  }

  try {
    const [evento] = await pool.query(
      `INSERT INTO evento
        (fecha, hora, id_estadio, email_admin, id_equipo_local, id_equipo_visitante)
       VALUES (?, '17:00:00', 1, 'admin.usa@mundial.com', 1, 2)`,
      [`${2050 + (marca % 20)}-06-20`]
    );
    eventoId = evento.insertId;
    await pool.query('INSERT INTO evento_sector (id_evento, id_sector) VALUES (?, 1)', [eventoId]);
    const [venta] = await pool.query(
      `INSERT INTO venta
        (fecha, fecha_confirmacion, fecha_pago, estado, monto_total, comision_aplicada, email_usuario, id_evento)
       VALUES (NOW(), NOW(), NOW(), 'paga', 100, 5, 'bruno@mail.com', ?)`,
      [eventoId]
    );
    ventaId = venta.insertId;
    await pool.query(
      'INSERT INTO venta_detalle (id_venta, id_sector, cantidad, precio_unitario) VALUES (?, 1, 2, 50)',
      [ventaId]
    );
    const [resultadoEntradas] = await pool.query(
      `INSERT INTO entrada
        (estado, id_venta, email_propietario, id_evento, id_sector)
       VALUES ('emitida', ?, 'bruno@mail.com', ?, 1), ('emitida', ?, 'bruno@mail.com', ?, 1)`,
      [ventaId, eventoId, ventaId, eventoId]
    );
    entradas = [resultadoEntradas.insertId, resultadoEntradas.insertId + 1];

    await t.test('protege dispositivos y devuelve solamente los propios', async () => {
      const sinAuth = await request('/validacion/dispositivos');
      assert.equal(sinAuth.status, 401);
      const propios = await request('/validacion/dispositivos', { auth: funcionarioToken });
      assert.equal(propios.status, 200);
      assert.ok(propios.data.length >= 1);
      assert.ok(propios.data.every((item) => item.email_funcionario === 'func1@mundial.com'));
    });

    await t.test('genera QR solo para el propietario y rechaza token vencido', async () => {
      const qr = await request(`/entradas/${entradas[0]}/qr`, { auth: usuarioToken });
      assert.equal(qr.status, 200);
      assert.match(qr.data.codigo_token, /^[0-9a-f-]{36}$/);
      await pool.query(
        'UPDATE token_entrada SET fecha_expiracion = DATE_SUB(NOW(), INTERVAL 1 SECOND) WHERE id_entrada = ?',
        [entradas[0]]
      );
      const vencido = await request('/validacion', {
        method: 'POST', auth: funcionarioToken,
        body: { codigo_token: qr.data.codigo_token, id_dispositivo: 1 },
      });
      assert.equal(vencido.status, 400);
      assert.equal(vencido.data.code, 'TOKEN_QR_EXPIRADO');
    });

    await t.test('asigna, valida atomicamente y registra el consumo', async () => {
      const sinAsignaciones = await request(`/eventos/${eventoId}/cerrar`, { method: 'POST', auth: adminToken, body: {} });
      assert.equal(sinAsignaciones.status, 409);
      assert.equal(sinAsignaciones.data.code, 'EVENTO_SIN_ASIGNACIONES');

      const guardadas = await request(`/eventos/${eventoId}/asignaciones`, {
        method: 'PUT', auth: adminToken,
        body: { asignaciones: [{ email_funcionario: 'func1@mundial.com', id_sector: 1 }] },
      });
      assert.equal(guardadas.status, 200);

      const pendiente = await request(`/eventos/${eventoId}/cerrar`, { method: 'POST', auth: adminToken, body: {} });
      assert.equal(pendiente.status, 409);
      assert.equal(pendiente.data.code, 'SECTORES_SIN_VALIDAR');

      const qr = await request(`/entradas/${entradas[0]}/qr`, { auth: usuarioToken });
      const ajeno = await request('/validacion', {
        method: 'POST', auth: funcionarioToken,
        body: { codigo_token: qr.data.codigo_token, id_dispositivo: 2 },
      });
      assert.equal(ajeno.status, 403);
      assert.equal(ajeno.data.code, 'DISPOSITIVO_AJENO');

      const [primero, segundo] = await Promise.all([
        request('/validacion', { method: 'POST', auth: funcionarioToken, body: { codigo_token: qr.data.codigo_token, id_dispositivo: 1 } }),
        request('/validacion', { method: 'POST', auth: funcionarioToken, body: { codigo_token: qr.data.codigo_token, id_dispositivo: 1 } }),
      ]);
      assert.deepEqual([primero.status, segundo.status].sort(), [200, 409]);
      const exitosa = primero.status === 200 ? primero : segundo;
      assert.equal(exitosa.data.id_entrada, entradas[0]);
      assert.equal(exitosa.data.codigo_token, qr.data.codigo_token);
      assert.equal(exitosa.data.id_dispositivo, 1);
      assert.equal(exitosa.data.device, 'SCAN-01');
      assert.equal(exitosa.data.email_funcionario, 'func1@mundial.com');
      assert.equal(exitosa.data.funcionario_nombre, 'Pedro');
      assert.equal(exitosa.data.funcionario_apellido, 'Gomez');
      assert.ok(exitosa.data.fecha_hora);
      assert.equal(exitosa.data.estado, 'consumida');
      const [registros] = await pool.query('SELECT * FROM validacion WHERE id_entrada = ?', [entradas[0]]);
      assert.equal(registros.length, 1);
      assert.equal(registros[0].email_funcionario, 'func1@mundial.com');
      const [consumida] = await pool.query('SELECT estado FROM entrada WHERE id = ?', [entradas[0]]);
      assert.equal(consumida[0].estado, 'consumida');
    });

    await t.test('cierra con cobertura completa y bloquea validaciones posteriores', async () => {
      const cobertura = await request(`/eventos/${eventoId}/cobertura-validacion`, { auth: adminToken });
      assert.equal(cobertura.status, 200);
      assert.equal(cobertura.data.completa, true);

      const cierre = await request(`/eventos/${eventoId}/cerrar`, { method: 'POST', auth: adminToken, body: {} });
      assert.equal(cierre.status, 200);
      const qr = await request(`/entradas/${entradas[1]}/qr`, { auth: usuarioToken });
      const posterior = await request('/validacion', {
        method: 'POST', auth: funcionarioToken,
        body: { codigo_token: qr.data.codigo_token, id_dispositivo: 1 },
      });
      assert.equal(posterior.status, 409);
      assert.equal(posterior.data.code, 'EVENTO_CERRADO');
    });
  } finally {
    if (entradas.length) {
      await pool.query('DELETE FROM token_entrada WHERE id_entrada IN (?)', [entradas]);
      await pool.query('DELETE FROM validacion WHERE id_entrada IN (?)', [entradas]);
      await pool.query('DELETE FROM entrada WHERE id IN (?)', [entradas]);
    }
    if (ventaId) {
      await pool.query('DELETE FROM venta_detalle WHERE id_venta = ?', [ventaId]);
      await pool.query('DELETE FROM venta WHERE id = ?', [ventaId]);
    }
    if (eventoId) await pool.query('DELETE FROM evento WHERE id = ?', [eventoId]);
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
    console.error = consoleErrorOriginal;
  }
});
