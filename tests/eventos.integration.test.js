import assert from 'node:assert/strict';
import { test } from 'node:test';
import app from '../src/app.js';
import pool from '../src/config/db.js';

const PREFIJO = `EVENTOS_TEST_${Date.now()}`;

test('RF-EV01 a RF-EV05 - gestion de eventos', async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;
  const originalConsoleError = console.error;
  console.error = () => {};

  let estadioUsa;
  let estadioCanada;
  let sectoresUsa = [];
  let sectoresCanada = [];
  const eventosCreados = [];

  async function request(path, { method = 'GET', token, body } = {}) {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    return { status: response.status, data: await response.json() };
  }

  async function login(email, password) {
    const response = await request('/usuarios/login', {
      method: 'POST',
      body: { email, password },
    });
    assert.equal(response.status, 200);
    return response.data;
  }

  try {
    const [usaResult] = await pool.query(
      'INSERT INTO estadio (nombre, pais, ciudad) VALUES (?, ?, ?)',
      [`${PREFIJO}_USA`, 'USA', 'Test City']
    );
    estadioUsa = usaResult.insertId;
    const [canadaResult] = await pool.query(
      'INSERT INTO estadio (nombre, pais, ciudad) VALUES (?, ?, ?)',
      [`${PREFIJO}_CANADA`, 'Canada', 'Test City']
    );
    estadioCanada = canadaResult.insertId;

    const sectores = [
      ['A', 100, 10, estadioUsa],
      ['B', 200, 20, estadioUsa],
      ['C', 300, 30, estadioUsa],
      ['D', 400, 40, estadioUsa],
      ['CA', 150, 15, estadioCanada],
    ];
    const [sectoresResult] = await pool.query(
      'INSERT INTO sector (codigo, capacidad_maxima, costo_entrada, id_estadio) VALUES ?',
      [sectores]
    );
    sectoresUsa = [0, 1, 2, 3].map((offset) => sectoresResult.insertId + offset);
    sectoresCanada = [sectoresResult.insertId + 4];

    const adminUsa = await login('admin.usa@mundial.com', 'admin123');
    const adminCanada = await login('admin.canada@mundial.com', 'admin123');
    const usuarioGeneral = await login('ana@mail.com', 'ana123');

    const eventoValido = (cambios = {}) => ({
      id_estadio: estadioUsa,
      id_equipo_local: 1,
      id_equipo_visitante: 2,
      fecha: '2042-08-15',
      hora: '17:00',
      ids_sectores: sectoresUsa.slice(0, 2),
      ...cambios,
    });

    await t.test('lista equipos para completar los selectores del formulario', async () => {
      const response = await request('/equipos');
      assert.equal(response.status, 200);
      assert.ok(response.data.length >= 2);
      assert.deepEqual(Object.keys(response.data[0]).sort(), ['id', 'nombre', 'pais']);
      for (let i = 1; i < response.data.length; i += 1) {
        assert.ok(response.data[i - 1].nombre.localeCompare(response.data[i].nombre) <= 0);
      }
    });

    await t.test('protege las operaciones de AdminPais', async () => {
      const sinToken = await request('/eventos', { method: 'POST', body: eventoValido() });
      assert.equal(sinToken.status, 401);

      const rolIncorrecto = await request('/eventos', {
        method: 'POST',
        token: usuarioGeneral.token,
        body: eventoValido(),
      });
      assert.equal(rolIncorrecto.status, 403);
    });

    await t.test('valida campos, equipos distintos y al menos un sector', async () => {
      const casos = [
        eventoValido({ id_equipo_local: 2, id_equipo_visitante: 2 }),
        eventoValido({ ids_sectores: [] }),
        eventoValido({ fecha: '2042-02-30' }),
        eventoValido({ hora: '25:00' }),
      ];
      for (const body of casos) {
        const response = await request('/eventos', {
          method: 'POST',
          token: adminUsa.token,
          body,
        });
        assert.equal(response.status, 400);
      }
    });

    await t.test('rechaza estadios fuera de la jurisdiccion', async () => {
      const response = await request('/eventos', {
        method: 'POST',
        token: adminUsa.token,
        body: eventoValido({
          id_estadio: estadioCanada,
          ids_sectores: sectoresCanada,
        }),
      });
      assert.equal(response.status, 403);

      const [[conteo]] = await pool.query(
        'SELECT COUNT(*) AS total FROM evento WHERE id_estadio = ?',
        [estadioCanada]
      );
      assert.equal(Number(conteo.total), 0);
    });

    await t.test('un sector ajeno rechaza toda el alta sin dejar un evento parcial', async () => {
      const response = await request('/eventos', {
        method: 'POST',
        token: adminUsa.token,
        body: eventoValido({ ids_sectores: [sectoresUsa[0], sectoresCanada[0]] }),
      });
      assert.equal(response.status, 400);
      assert.match(response.data.error, /pertenecer al estadio/i);

      const [[conteo]] = await pool.query(
        'SELECT COUNT(*) AS total FROM evento WHERE id_estadio = ?',
        [estadioUsa]
      );
      assert.equal(Number(conteo.total), 0);
    });

    await t.test('crea evento y varios sectores atomicamente usando el admin autenticado', async () => {
      const response = await request('/eventos', {
        method: 'POST',
        token: adminUsa.token,
        body: eventoValido({ email_admin: 'admin.canada@mundial.com' }),
      });
      assert.equal(response.status, 201);
      eventosCreados.push(response.data.id);
      assert.deepEqual(response.data.sectores_habilitados, sectoresUsa.slice(0, 2));

      const [[evento]] = await pool.query('SELECT email_admin FROM evento WHERE id = ?', [response.data.id]);
      assert.equal(evento.email_admin, 'admin.usa@mundial.com');
      const [[conteo]] = await pool.query(
        'SELECT COUNT(*) AS total FROM evento_sector WHERE id_evento = ?',
        [response.data.id]
      );
      assert.equal(Number(conteo.total), 2);
    });

    await t.test('un equipo no puede jugar otro evento el mismo dia aunque sea en otro pais', async () => {
      const response = await request('/eventos', {
        method: 'POST',
        token: adminCanada.token,
        body: eventoValido({
          id_estadio: estadioCanada,
          id_equipo_local: 2,
          id_equipo_visitante: 3,
          hora: '23:30',
          ids_sectores: sectoresCanada,
        }),
      });
      assert.equal(response.status, 409);
      assert.match(response.data.error, /equipo.*evento.*fecha/i);

      const [[conteo]] = await pool.query(
        'SELECT COUNT(*) AS total FROM evento WHERE id_estadio = ?',
        [estadioCanada]
      );
      assert.equal(Number(conteo.total), 0);
    });

    await t.test('impide solapes dentro de la reserva de 240 minutos', async () => {
      const response = await request('/eventos', {
        method: 'POST',
        token: adminUsa.token,
        body: eventoValido({
          hora: '20:59',
          id_equipo_local: 3,
          id_equipo_visitante: 4,
          ids_sectores: [sectoresUsa[0]],
        }),
      });
      assert.equal(response.status, 409);
      assert.match(response.data.error, /solapado/i);

      const [[conteo]] = await pool.query(
        'SELECT COUNT(*) AS total FROM evento WHERE id_estadio = ?',
        [estadioUsa]
      );
      assert.equal(Number(conteo.total), 1);
    });

    await t.test('permite otro evento exactamente al terminar la reserva', async () => {
      const response = await request('/eventos', {
        method: 'POST',
        token: adminUsa.token,
        body: eventoValido({
          hora: '21:00',
          id_equipo_local: 3,
          id_equipo_visitante: 4,
          ids_sectores: [sectoresUsa[0]],
        }),
      });
      assert.equal(response.status, 201);
      eventosCreados.push(response.data.id);
    });

    await t.test('habilita varios sectores y rechaza sectores o jurisdicciones ajenas', async () => {
      const idEvento = eventosCreados[0];
      const sectorAjeno = await request(`/eventos/${idEvento}/sectores`, {
        method: 'POST',
        token: adminUsa.token,
        body: { ids_sectores: sectoresCanada },
      });
      assert.equal(sectorAjeno.status, 400);

      const otraJurisdiccion = await request(`/eventos/${idEvento}/sectores`, {
        method: 'POST',
        token: adminCanada.token,
        body: { ids_sectores: [sectoresUsa[2]] },
      });
      assert.equal(otraJurisdiccion.status, 403);

      const habilitados = await request(`/eventos/${idEvento}/sectores`, {
        method: 'POST',
        token: adminUsa.token,
        body: { ids_sectores: sectoresUsa.slice(2) },
      });
      assert.equal(habilitados.status, 200);

      const [[conteo]] = await pool.query(
        'SELECT COUNT(*) AS total FROM evento_sector WHERE id_evento = ?',
        [idEvento]
      );
      assert.equal(Number(conteo.total), 4);
    });

    await t.test('lista publicamente sectores, precios y disponibilidad', async () => {
      const response = await request('/eventos');
      assert.equal(response.status, 200);
      const filas = response.data.filter((fila) => Number(fila.id) === eventosCreados[0]);
      assert.equal(filas.length, 4);
      assert.ok(filas.every((fila) => Number(fila.id_estadio) === estadioUsa));
      assert.ok(filas.every((fila) => fila.pais === 'USA'));
      assert.deepEqual(filas.map((fila) => fila.sector), ['A', 'B', 'C', 'D']);
      assert.deepEqual(filas.map((fila) => Number(fila.precio)), [10, 20, 30, 40]);
      assert.deepEqual(filas.map((fila) => Number(fila.disponibilidad)), [100, 200, 300, 400]);
    });

    await t.test('edita un evento completo, respeta jurisdiccion y excluye el propio horario', async () => {
      const idEvento = eventosCreados[0];
      const actualizacion = eventoValido({
        id_equipo_local: 2,
        id_equipo_visitante: 1,
        ids_sectores: sectoresUsa,
      });

      const sinToken = await request(`/eventos/${idEvento}`, {
        method: 'PUT',
        body: actualizacion,
      });
      assert.equal(sinToken.status, 401);

      const rolIncorrecto = await request(`/eventos/${idEvento}`, {
        method: 'PUT',
        token: usuarioGeneral.token,
        body: actualizacion,
      });
      assert.equal(rolIncorrecto.status, 403);

      const otraJurisdiccion = await request(`/eventos/${idEvento}`, {
        method: 'PUT',
        token: adminCanada.token,
        body: actualizacion,
      });
      assert.equal(otraJurisdiccion.status, 403);

      const response = await request(`/eventos/${idEvento}`, {
        method: 'PUT',
        token: adminUsa.token,
        body: actualizacion,
      });
      assert.equal(response.status, 200);
      assert.equal(response.data.id, idEvento);

      const listado = await request('/eventos');
      const filas = listado.data.filter((fila) => Number(fila.id) === idEvento);
      assert.ok(filas.every((fila) => Number(fila.id_equipo_local) === 2));
      assert.ok(filas.every((fila) => Number(fila.id_equipo_visitante) === 1));
      assert.equal(filas.length, 4);
    });

    await t.test('un solapamiento al editar provoca rollback', async () => {
      const idEvento = eventosCreados[0];
      const response = await request(`/eventos/${idEvento}`, {
        method: 'PUT',
        token: adminUsa.token,
        body: eventoValido({
          hora: '20:00',
          id_equipo_local: 2,
          id_equipo_visitante: 1,
          ids_sectores: sectoresUsa,
        }),
      });
      assert.equal(response.status, 409);

      const [[guardado]] = await pool.query(
        'SELECT TIME_FORMAT(hora, ?) AS hora, id_equipo_local, id_equipo_visitante FROM evento WHERE id = ?',
        ['%H:%i', idEvento]
      );
      assert.equal(guardado.hora, '17:00');
      assert.equal(Number(guardado.id_equipo_local), 2);
      assert.equal(Number(guardado.id_equipo_visitante), 1);
    });

    await t.test('restringe y ordena el ranking por entradas vendidas', async () => {
      const sinToken = await request('/eventos/ranking/ventas');
      assert.equal(sinToken.status, 401);

      for (const sesion of [adminUsa, usuarioGeneral]) {
        const response = await request('/eventos/ranking/ventas', { token: sesion.token });
        assert.equal(response.status, 200);
        for (let i = 1; i < response.data.length; i += 1) {
          assert.ok(
            Number(response.data[i - 1].entradas_vendidas) >=
              Number(response.data[i].entradas_vendidas)
          );
        }
      }
    });
  } finally {
    console.error = originalConsoleError;
    if (estadioUsa || estadioCanada) {
      await pool.query('DELETE FROM evento WHERE id_estadio IN (?, ?)', [estadioUsa || 0, estadioCanada || 0]);
      await pool.query('DELETE FROM sector WHERE id_estadio IN (?, ?)', [estadioUsa || 0, estadioCanada || 0]);
      await pool.query('DELETE FROM estadio WHERE id IN (?, ?)', [estadioUsa || 0, estadioCanada || 0]);
    }
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
  }
});
