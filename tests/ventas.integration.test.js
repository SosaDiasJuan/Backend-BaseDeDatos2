import assert from 'node:assert/strict';
import { test } from 'node:test';
import app from '../src/app.js';
import pool from '../src/config/db.js';

const SUFIJO = Date.now();
const compradorEmail = `ventas.${SUFIJO}@test.com`;
const segundoEmail = `ventas2.${SUFIJO}@test.com`;

test('RF-16 a RF-22 - venta de entradas', async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;
  const tokenComprador = token(compradorEmail, 'UsuarioGen');
  const tokenSegundo = token(segundoEmail, 'UsuarioGen');
  const tokenAdmin = token('admin.usa@mundial.com', 'Administrador');
  const originalConsoleError = console.error;
  console.error = () => {};

  let estadioId;
  let eventoId;
  let eventoAlternativoId;
  let eventoTorneoId;
  let sectorAgotable;
  let sectorCancelable;
  let sectorConcurrente;
  let entradaTransferida;
  const ventas = [];

  async function request(path, { method = 'GET', auth, body } = {}) {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const data = await response.json();
    return { status: response.status, data };
  }

  try {
    await prepararDatos();

    await t.test('expone configuracion y protege la creacion', async () => {
      const config = await request('/ventas/configuracion', { auth: tokenComprador });
      assert.equal(config.status, 200);
      assert.equal(config.data.limite_transaccion, 5);
      assert.equal(config.data.limite_evento, 4);

      const sinToken = await request('/ventas', {
        method: 'POST',
        body: ventaBody(sectorAgotable, 1),
      });
      assert.equal(sinToken.status, 401);
    });

    await t.test('valida limite y sector habilitado', async () => {
      const limite = await request('/ventas', {
        method: 'POST',
        auth: tokenComprador,
        body: ventaBody(sectorAgotable, 6),
      });
      assert.equal(limite.status, 400);
      assert.equal(limite.data.code, 'LIMITE_TRANSACCION');

      const invalido = await request('/ventas', {
        method: 'POST',
        auth: tokenComprador,
        body: ventaBody(2147483647, 1),
      });
      assert.equal(invalido.status, 400);
      assert.equal(invalido.data.code, 'SECTOR_NO_HABILITADO');

      const duplicado = await request('/ventas', {
        method: 'POST',
        auth: tokenComprador,
        body: {
          id_evento: eventoId,
          items: [
            { id_sector: sectorCancelable, cantidad: 1 },
            { id_sector: sectorCancelable, cantidad: 1 },
          ],
        },
      });
      assert.equal(duplicado.status, 400);
      assert.equal(duplicado.data.code, 'ITEM_DUPLICADO');

      await pool.query(
        'UPDATE usuariogen SET estado_verificacion = FALSE WHERE email_usuario = ?',
        [segundoEmail]
      );
      const noVerificado = await request('/ventas', {
        method: 'POST',
        auth: tokenSegundo,
        body: ventaBody(sectorCancelable, 1),
      });
      assert.equal(noVerificado.status, 403);
      assert.equal(noVerificado.data.code, 'USUARIO_NO_VERIFICADO');
      await pool.query(
        'UPDATE usuariogen SET estado_verificacion = TRUE WHERE email_usuario = ?',
        [segundoEmail]
      );
    });

    await t.test('revalida identidad al confirmar', async () => {
      const creada = await request('/ventas', {
        method: 'POST',
        auth: tokenSegundo,
        body: ventaBody(sectorCancelable, 1),
      });
      assert.equal(creada.status, 201);
      ventas.push(creada.data.id);
      await pool.query(
        'UPDATE usuariogen SET estado_verificacion = FALSE WHERE email_usuario = ?',
        [segundoEmail]
      );

      const confirmacion = await request(`/ventas/${creada.data.id}/confirmar`, {
        method: 'POST',
        auth: tokenSegundo,
      });
      assert.equal(confirmacion.status, 403);
      assert.equal(confirmacion.data.code, 'USUARIO_NO_VERIFICADO');

      await pool.query(
        'UPDATE usuariogen SET estado_verificacion = TRUE WHERE email_usuario = ?',
        [segundoEmail]
      );
      await request(`/ventas/${creada.data.id}/cancelar`, {
        method: 'POST',
        auth: tokenSegundo,
      });
    });

    await t.test('vence una venta pendiente antes de confirmarla', async () => {
      const creada = await request('/ventas', {
        method: 'POST',
        auth: tokenSegundo,
        body: ventaBody(sectorCancelable, 1),
      });
      assert.equal(creada.status, 201);
      ventas.push(creada.data.id);
      await pool.query(
        'UPDATE venta SET fecha = DATE_SUB(NOW(), INTERVAL 16 MINUTE) WHERE id = ?',
        [creada.data.id]
      );

      const confirmacion = await request(`/ventas/${creada.data.id}/confirmar`, {
        method: 'POST',
        auth: tokenSegundo,
      });
      assert.equal(confirmacion.status, 409);
      assert.equal(confirmacion.data.code, 'ESTADO_INVALIDO');
      const [[venta]] = await pool.query('SELECT estado FROM venta WHERE id = ?', [creada.data.id]);
      assert.equal(venta.estado, 'cancelada');
    });

    let ventaPaga;
    await t.test('crea, confirma, bloquea transferencia impaga y paga', async () => {
      const creada = await request('/ventas', {
        method: 'POST',
        auth: tokenComprador,
        body: ventaBody(sectorAgotable, 2),
      });
      assert.equal(creada.status, 201);
      assert.equal(creada.data.estado, 'pendiente');
      assert.equal(Number(creada.data.monto_total), 42);
      assert.equal(Number(creada.data.items[0].precio_unitario), 20);
      ventas.push(creada.data.id);

      await pool.query('UPDATE sector SET costo_entrada = 99 WHERE id = ?', [sectorAgotable]);
      const detalleCongelado = await request(`/ventas/${creada.data.id}`, { auth: tokenComprador });
      assert.equal(Number(detalleCongelado.data.items[0].precio_unitario), 20);
      assert.equal(Number(detalleCongelado.data.monto_total), 42);

      const confirmada = await request(`/ventas/${creada.data.id}/confirmar`, {
        method: 'POST',
        auth: tokenComprador,
      });
      assert.equal(confirmada.status, 200);
      assert.equal(confirmada.data.estado, 'confirmada');
      assert.equal(confirmada.data.entradas.length, 2);

      const transferencia = await request('/transferencias', {
        method: 'POST',
        auth: tokenComprador,
        body: {
          id_entrada: confirmada.data.entradas[0].id,
          email_receptor: segundoEmail,
        },
      });
      assert.equal(transferencia.status, 409);
      assert.equal(transferencia.data.code, 'VENTA_NO_PAGA');

      const pagada = await request(`/ventas/${creada.data.id}/pagar`, {
        method: 'POST',
        auth: tokenComprador,
      });
      assert.equal(pagada.status, 200);
      assert.equal(pagada.data.estado, 'paga');
      ventaPaga = creada.data.id;

      const transferenciaPagada = await request('/transferencias', {
        method: 'POST',
        auth: tokenComprador,
        body: {
          id_entrada: confirmada.data.entradas[0].id,
          email_receptor: segundoEmail,
        },
      });
      assert.equal(transferenciaPagada.status, 201);
      const aceptada = await request(`/transferencias/${transferenciaPagada.data.id}/aceptar`, {
        method: 'PUT',
        auth: tokenSegundo,
      });
      assert.equal(aceptada.status, 200);
      entradaTransferida = confirmada.data.entradas[0].id;
      await pool.query('UPDATE sector SET costo_entrada = 20 WHERE id = ?', [sectorAgotable]);

      const listado = await request('/eventos');
      const fila = listado.data.find(
        (item) => Number(item.id) === eventoId && Number(item.id_sector) === sectorAgotable
      );
      assert.equal(Number(fila.disponibilidad), 0);
    });

    await t.test('aplica propiedad en entradas y conserva comprador original', async () => {
      const entradasReceptor = await request('/entradas/mias', { auth: tokenSegundo });
      assert.equal(entradasReceptor.status, 200);
      assert.ok(entradasReceptor.data.some((entrada) => Number(entrada.id) === entradaTransferida));

      const accesoAnterior = await request(`/entradas/${entradaTransferida}`, { auth: tokenComprador });
      assert.equal(accesoAnterior.status, 403);
      assert.equal(accesoAnterior.data.code, 'ENTRADA_AJENA');

      const [[ventaOriginal]] = await pool.query(
        'SELECT email_usuario FROM venta WHERE id = ?',
        [ventaPaga]
      );
      assert.equal(ventaOriginal.email_usuario, compradorEmail);
    });

    await t.test('impide comprar para otro partido el mismo dia', async () => {
      const otroPartido = await request('/ventas', {
        method: 'POST',
        auth: tokenComprador,
        body: {
          id_evento: eventoAlternativoId,
          items: [{ id_sector: sectorCancelable, cantidad: 1 }],
        },
      });
      assert.equal(otroPartido.status, 409);
      assert.equal(otroPartido.data.code, 'LIMITE_PARTIDOS_DIA');
    });

    await t.test('aplica el limite global de 40 entradas', async () => {
      const [ventaHistorica] = await pool.query(
        `INSERT INTO venta
           (fecha, fecha_confirmacion, fecha_pago, estado, monto_total,
            comision_aplicada, email_usuario, id_evento)
         VALUES (NOW(), NOW(), NOW(), 'paga', 0, 5, ?, ?)`,
        [compradorEmail, eventoId]
      );
      const idVentaHistorica = ventaHistorica.insertId;
      try {
        await pool.query(
          `INSERT INTO entrada
             (estado, nro_transferencias, id_venta, email_propietario, id_evento, id_sector)
           VALUES ?`,
          [Array.from({ length: 37 }, () => [
            'emitida', 0, idVentaHistorica, compradorEmail, eventoId, sectorCancelable,
          ])]
        );

        const superaTorneo = await request('/ventas', {
          method: 'POST',
          auth: tokenComprador,
          body: {
            id_evento: eventoTorneoId,
            items: [{ id_sector: sectorCancelable, cantidad: 2 }],
          },
        });
        assert.equal(superaTorneo.status, 409);
        assert.equal(superaTorneo.data.code, 'LIMITE_USUARIO_TORNEO');
      } finally {
        await pool.query('DELETE FROM entrada WHERE id_venta = ?', [idVentaHistorica]);
        await pool.query('DELETE FROM venta WHERE id = ?', [idVentaHistorica]);
      }
    });

    await t.test('rechaza sobreventa y una transicion repetida', async () => {
      const nueva = await request('/ventas', {
        method: 'POST',
        auth: tokenSegundo,
        body: ventaBody(sectorAgotable, 1),
      });
      assert.equal(nueva.status, 201);
      ventas.push(nueva.data.id);

      const confirmacion = await request(`/ventas/${nueva.data.id}/confirmar`, {
        method: 'POST',
        auth: tokenSegundo,
      });
      assert.equal(confirmacion.status, 409);
      assert.equal(confirmacion.data.code, 'SECTOR_AGOTADO');

      const pagoRepetido = await request(`/ventas/${ventaPaga}/pagar`, {
        method: 'POST',
        auth: tokenComprador,
      });
      assert.equal(pagoRepetido.status, 409);
      assert.equal(pagoRepetido.data.code, 'ESTADO_INVALIDO');

      const superaTopeFifa = await request('/ventas', {
        method: 'POST',
        auth: tokenComprador,
        body: ventaBody(sectorCancelable, 3),
      });
      assert.equal(superaTopeFifa.status, 409);
      assert.equal(superaTopeFifa.data.code, 'LIMITE_USUARIO_EVENTO');
    });

    await t.test('serializa confirmaciones concurrentes y evita sobreventa', async () => {
      const [primera, segunda] = await Promise.all([
        request('/ventas', {
          method: 'POST',
          auth: tokenComprador,
          body: ventaBody(sectorConcurrente, 1),
        }),
        request('/ventas', {
          method: 'POST',
          auth: tokenSegundo,
          body: ventaBody(sectorConcurrente, 1),
        }),
      ]);
      assert.equal(primera.status, 201);
      assert.equal(segunda.status, 201);
      ventas.push(primera.data.id, segunda.data.id);

      const resultados = await Promise.all([
        request(`/ventas/${primera.data.id}/confirmar`, {
          method: 'POST', auth: tokenComprador,
        }),
        request(`/ventas/${segunda.data.id}/confirmar`, {
          method: 'POST', auth: tokenSegundo,
        }),
      ]);
      assert.deepEqual(resultados.map((resultado) => resultado.status).sort(), [200, 409]);
      assert.equal(resultados.find((resultado) => resultado.status === 409).data.code, 'SECTOR_AGOTADO');
    });

    await t.test('vence una venta confirmada e inutiliza sus entradas', async () => {
      const creada = await request('/ventas', {
        method: 'POST',
        auth: tokenSegundo,
        body: ventaBody(sectorCancelable, 1),
      });
      assert.equal(creada.status, 201);
      ventas.push(creada.data.id);
      const confirmada = await request(`/ventas/${creada.data.id}/confirmar`, {
        method: 'POST',
        auth: tokenSegundo,
      });
      assert.equal(confirmada.status, 200);
      await pool.query(
        'UPDATE venta SET fecha_confirmacion = DATE_SUB(NOW(), INTERVAL 31 MINUTE) WHERE id = ?',
        [creada.data.id]
      );

      const pago = await request(`/ventas/${creada.data.id}/pagar`, {
        method: 'POST',
        auth: tokenSegundo,
      });
      assert.equal(pago.status, 409);
      assert.equal(pago.data.code, 'ESTADO_INVALIDO');
      const [[entrada]] = await pool.query(
        'SELECT estado FROM entrada WHERE id_venta = ?',
        [creada.data.id]
      );
      assert.equal(entrada.estado, 'cancelada');
    });

    await t.test('cancelar conserva historial y libera cupo', async () => {
      const creada = await request('/ventas', {
        method: 'POST',
        auth: tokenSegundo,
        body: ventaBody(sectorCancelable, 1),
      });
      assert.equal(creada.status, 201);
      ventas.push(creada.data.id);
      const confirmada = await request(`/ventas/${creada.data.id}/confirmar`, {
        method: 'POST',
        auth: tokenSegundo,
      });
      assert.equal(confirmada.status, 200);

      const cancelada = await request(`/ventas/${creada.data.id}/cancelar`, {
        method: 'POST',
        auth: tokenSegundo,
      });
      assert.equal(cancelada.status, 200);
      assert.equal(cancelada.data.estado, 'cancelada');

      const [[entrada]] = await pool.query(
        'SELECT estado FROM entrada WHERE id_venta = ?',
        [creada.data.id]
      );
      assert.equal(entrada.estado, 'cancelada');
    });

    await t.test('lista solo datos propios y arma ranking con ventas pagas', async () => {
      const mias = await request('/ventas/mias', { auth: tokenComprador });
      assert.equal(mias.status, 200);
      assert.ok(mias.data.some((venta) => Number(venta.id) === ventaPaga));

      const ajena = await request(`/ventas/${ventaPaga}`, { auth: tokenSegundo });
      assert.equal(ajena.status, 403);
      assert.equal(ajena.data.code, 'VENTA_AJENA');

      for (const auth of [tokenComprador, tokenAdmin]) {
        const ranking = await request('/ventas/ranking/compradores', { auth });
        assert.equal(ranking.status, 200);
        const comprador = ranking.data.find((fila) => fila.email_usuario === compradorEmail);
        assert.equal(Number(comprador.entradas_compradas), 2);
      }
    });

    await t.test('completa pago y emision en una unica operacion atomica', async () => {
      const creada = await request('/ventas', {
        method: 'POST',
        auth: tokenSegundo,
        body: {
          id_evento: eventoTorneoId,
          items: [{ id_sector: sectorCancelable, cantidad: 1 }],
        },
      });
      assert.equal(creada.status, 201);
      ventas.push(creada.data.id);
      const [[antes]] = await pool.query(
        'SELECT estado, fecha_confirmacion, fecha_pago FROM venta WHERE id = ?',
        [creada.data.id]
      );
      assert.equal(antes.estado, 'pendiente');
      assert.equal(antes.fecha_confirmacion, null);
      assert.equal(antes.fecha_pago, null);
      const [[sinEntradas]] = await pool.query(
        'SELECT COUNT(*) AS cantidad FROM entrada WHERE id_venta = ?',
        [creada.data.id]
      );
      assert.equal(Number(sinEntradas.cantidad), 0);

      const completada = await request(`/ventas/${creada.data.id}/completar`, {
        method: 'POST', auth: tokenSegundo,
      });
      assert.equal(completada.status, 200);
      assert.equal(completada.data.estado, 'paga');
      const [[despues]] = await pool.query(
        'SELECT estado, fecha_confirmacion, fecha_pago FROM venta WHERE id = ?',
        [creada.data.id]
      );
      assert.equal(despues.estado, 'paga');
      assert.ok(despues.fecha_confirmacion);
      assert.ok(despues.fecha_pago);
      const [[conEntradas]] = await pool.query(
        "SELECT COUNT(*) AS cantidad FROM entrada WHERE id_venta = ? AND estado = 'emitida'",
        [creada.data.id]
      );
      assert.equal(Number(conEntradas.cantidad), 1);

      const repetida = await request(`/ventas/${creada.data.id}/completar`, {
        method: 'POST', auth: tokenSegundo,
      });
      assert.equal(repetida.status, 409);
      assert.equal(repetida.data.code, 'ESTADO_INVALIDO');
    });
  } finally {
    console.error = originalConsoleError;
    if (estadioId) {
      await pool.query(
        'DELETE FROM transferencia WHERE id_entrada IN (SELECT id FROM entrada WHERE id_venta IN (?))',
        [ventas.length ? ventas : [0]]
      );
      await pool.query('DELETE FROM entrada WHERE id_venta IN (?)', [ventas.length ? ventas : [0]]);
      await pool.query('DELETE FROM venta WHERE id IN (?)', [ventas.length ? ventas : [0]]);
      await pool.query(
        'DELETE FROM evento_sector WHERE id_evento IN (?, ?, ?)',
        [eventoId, eventoAlternativoId, eventoTorneoId]
      );
      await pool.query(
        'DELETE FROM evento WHERE id IN (?, ?, ?)',
        [eventoId, eventoAlternativoId, eventoTorneoId]
      );
      await pool.query('DELETE FROM sector WHERE id_estadio = ?', [estadioId]);
      await pool.query('DELETE FROM estadio WHERE id = ?', [estadioId]);
    }
    await pool.query('DELETE FROM usuariogen WHERE email_usuario IN (?, ?)', [compradorEmail, segundoEmail]);
    await pool.query('DELETE FROM usuario WHERE email IN (?, ?)', [compradorEmail, segundoEmail]);
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
  }

  async function prepararDatos() {
    await pool.query(
      `INSERT INTO usuario (email, password_hash, nombre, apellido, rol) VALUES
       (?, 'test', 'Venta', 'Uno', 'UsuarioGen'),
       (?, 'test', 'Venta', 'Dos', 'UsuarioGen')`,
      [compradorEmail, segundoEmail]
    );
    await pool.query(
      `INSERT INTO usuariogen (email_usuario, fecha_registro, estado_verificacion) VALUES
       (?, CURDATE(), TRUE), (?, CURDATE(), TRUE)`,
      [compradorEmail, segundoEmail]
    );
    const [estadio] = await pool.query(
      "INSERT INTO estadio (nombre, pais, ciudad) VALUES (?, 'USA', 'Test City')",
      [`VENTAS_${SUFIJO}`]
    );
    estadioId = estadio.insertId;
    const [sectores] = await pool.query(
      `INSERT INTO sector (codigo, capacidad_maxima, costo_entrada, id_estadio) VALUES
       ('LIMITADO', 2, 20.00, ?), ('CANCELABLE', 10, 30.00, ?),
       ('CONCUR', 1, 15.00, ?)`,
      [estadioId, estadioId, estadioId]
    );
    sectorAgotable = sectores.insertId;
    sectorCancelable = sectores.insertId + 1;
    sectorConcurrente = sectores.insertId + 2;
    const [evento] = await pool.query(
      `INSERT INTO evento
         (fecha, hora, id_estadio, email_admin, id_equipo_local, id_equipo_visitante)
       VALUES ('2026-07-18', '18:00:00', ?, 'admin.usa@mundial.com', 3, 4)`,
      [estadioId]
    );
    eventoId = evento.insertId;
    const [eventoAlternativo] = await pool.query(
      `INSERT INTO evento
         (fecha, hora, id_estadio, email_admin, id_equipo_local, id_equipo_visitante)
       VALUES ('2026-07-18', '22:30:00', ?, 'admin.usa@mundial.com', 1, 2)`,
      [estadioId]
    );
    eventoAlternativoId = eventoAlternativo.insertId;
    const [eventoTorneo] = await pool.query(
      `INSERT INTO evento
         (fecha, hora, id_estadio, email_admin, id_equipo_local, id_equipo_visitante)
       VALUES ('2026-07-19', '18:00:00', ?, 'admin.usa@mundial.com', 1, 3)`,
      [estadioId]
    );
    eventoTorneoId = eventoTorneo.insertId;
    await pool.query(
      `INSERT INTO evento_sector (id_evento, id_sector)
       VALUES (?, ?), (?, ?), (?, ?), (?, ?), (?, ?)`,
      [
        eventoId, sectorAgotable,
        eventoId, sectorCancelable,
        eventoId, sectorConcurrente,
        eventoAlternativoId, sectorCancelable,
        eventoTorneoId, sectorCancelable,
      ]
    );
  }

  function ventaBody(idSector, cantidad) {
    return { id_evento: eventoId, items: [{ id_sector: idSector, cantidad }] };
  }
});

function token(email, rol) {
  return Buffer.from(JSON.stringify({ email, rol, iat: Date.now() })).toString('base64url');
}
