import assert from 'node:assert/strict';
import { test } from 'node:test';
import app from '../src/app.js';
import pool from '../src/config/db.js';

const TEST_PREFIX = `RF08_TEST_${Date.now()}`;

test('RF-08 - gestion completa de estadios por AdminPais', async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;
  const originalConsoleError = console.error;
  console.error = () => {};

  async function request(path, { method = 'GET', token, body } = {}) {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const data = await response.json();
    return { status: response.status, data };
  }

  async function login(email, password) {
    const response = await request('/usuarios/login', {
      method: 'POST',
      body: { email, password },
    });
    assert.equal(response.status, 200);
    return response.data;
  }

  let estadioId;
  let usa;
  let canada;
  let usuarioGeneral;

  try {
    await t.test('el schema define la jurisdiccion y su FK a pais', async () => {
      const [columns] = await pool.query(`
        SELECT COLUMN_NAME, IS_NULLABLE
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'adminpais'
          AND COLUMN_NAME = 'nombre_pais'
      `);
      assert.equal(columns.length, 1);
      assert.equal(columns[0].IS_NULLABLE, 'NO');

      const [constraints] = await pool.query(`
        SELECT CONSTRAINT_NAME
        FROM information_schema.TABLE_CONSTRAINTS
        WHERE CONSTRAINT_SCHEMA = DATABASE()
          AND TABLE_NAME = 'adminpais'
          AND CONSTRAINT_NAME = 'fk_adminpais_pais'
      `);
      assert.equal(constraints.length, 1);
    });

    await t.test('existe un AdminPais para cada sede y la sesion expone su pais', async () => {
      usa = await login('admin.usa@mundial.com', 'admin123');
      canada = await login('admin.canada@mundial.com', 'admin123');
      const mexico = await login('admin.mexico@mundial.com', 'admin123');
      usuarioGeneral = await login('ana@mail.com', 'ana123');

      assert.equal(usa.usuario.nombre_pais, 'USA');
      assert.equal(canada.usuario.nombre_pais, 'Canada');
      assert.equal(mexico.usuario.nombre_pais, 'Mexico');
      assert.equal(usuarioGeneral.usuario.rol, 'UsuarioGen');
    });

    await t.test('rechaza el alta sin autenticacion', async () => {
      const response = await request('/estadios', {
        method: 'POST',
        body: estadioValido(),
      });
      assert.equal(response.status, 401);
    });

    await t.test('rechaza el alta de un rol que no es Administrador', async () => {
      const response = await request('/estadios', {
        method: 'POST',
        token: usuarioGeneral.token,
        body: estadioValido(),
      });
      assert.equal(response.status, 403);
    });

    await t.test('rechaza un estadio fuera de la jurisdiccion', async () => {
      const response = await request('/estadios', {
        method: 'POST',
        token: usa.token,
        body: { ...estadioValido(), pais: 'Canada' },
      });
      assert.equal(response.status, 403);
      assert.match(response.data.error, /USA/);
    });

    await t.test('valida datos principales y exige al menos un sector', async () => {
      const sinNombre = await request('/estadios', {
        method: 'POST',
        token: usa.token,
        body: { ...estadioValido(), nombre: '' },
      });
      assert.equal(sinNombre.status, 400);

      const sinSectores = await request('/estadios', {
        method: 'POST',
        token: usa.token,
        body: { ...estadioValido(), sectores: [] },
      });
      assert.equal(sinSectores.status, 400);
    });

    await t.test('valida codigo, capacidad, costo y codigos duplicados', async () => {
      const casos = [
        [{ codigo: '', capacidad_maxima: 10, costo_entrada: 20 }],
        [{ codigo: 'A', capacidad_maxima: 0, costo_entrada: 20 }],
        [{ codigo: 'A', capacidad_maxima: 10.5, costo_entrada: 20 }],
        [{ codigo: 'A', capacidad_maxima: 10, costo_entrada: -1 }],
        [
          { codigo: 'A', capacidad_maxima: 10, costo_entrada: 20 },
          { codigo: 'a', capacidad_maxima: 20, costo_entrada: 30 },
        ],
      ];

      for (const sectores of casos) {
        const response = await request('/estadios', {
          method: 'POST',
          token: usa.token,
          body: { ...estadioValido(), sectores },
        });
        assert.equal(response.status, 400);
      }

      const [rows] = await pool.query(
        'SELECT id FROM estadio WHERE nombre LIKE ?',
        [`${TEST_PREFIX}%`]
      );
      assert.equal(rows.length, 0, 'una validacion fallida no debe insertar el estadio');
    });

    await t.test('crea estadio y sectores juntos, normalizando codigos', async () => {
      const response = await request('/estadios', {
        method: 'POST',
        token: usa.token,
        body: estadioValido(),
      });
      assert.equal(response.status, 201);
      assert.equal(response.data.pais, 'USA');
      assert.equal(response.data.cantidad_sectores, 2);
      assert.equal(response.data.capacidad_total, 300);
      estadioId = response.data.id;

      const sectores = await request(`/estadios/${estadioId}/sectores`);
      assert.equal(sectores.status, 200);
      assert.deepEqual(sectores.data.map((sector) => sector.codigo), ['A', 'B']);
    });

    await t.test('el listado calcula cantidad de sectores y capacidad total', async () => {
      const response = await request('/estadios');
      assert.equal(response.status, 200);
      const estadio = response.data.find((item) => item.id === estadioId);
      assert.ok(estadio);
      assert.equal(Number(estadio.cantidad_sectores), 2);
      assert.equal(Number(estadio.capacidad_total), 300);
    });

    await t.test('edita datos, actualiza un sector, elimina otro y agrega uno nuevo', async () => {
      const actuales = await request(`/estadios/${estadioId}/sectores`);
      const sectorA = actuales.data.find((sector) => sector.codigo === 'A');
      const response = await request(`/estadios/${estadioId}`, {
        method: 'PUT',
        token: usa.token,
        body: {
          nombre: `${TEST_PREFIX}_EDITADO`,
          pais: 'USA',
          ciudad: 'Test City Editada',
          sectores: [
            { id: sectorA.id, codigo: 'VIP', capacidad_maxima: 150, costo_entrada: 99.99 },
            { codigo: 'NUEVO', capacidad_maxima: 250, costo_entrada: 45.5 },
          ],
        },
      });
      assert.equal(response.status, 200);
      assert.equal(response.data.cantidad_sectores, 2);
      assert.equal(response.data.capacidad_total, 400);

      const guardados = await request(`/estadios/${estadioId}/sectores`);
      assert.deepEqual(guardados.data.map((sector) => sector.codigo), ['NUEVO', 'VIP']);
      assert.equal(guardados.data.some((sector) => sector.codigo === 'B'), false);
    });

    await t.test('otro AdminPais no puede editar el estadio', async () => {
      const sectores = await request(`/estadios/${estadioId}/sectores`);
      const response = await request(`/estadios/${estadioId}`, {
        method: 'PUT',
        token: canada.token,
        body: {
          nombre: 'No autorizado',
          pais: 'Canada',
          ciudad: 'Toronto',
          sectores: sectores.data,
        },
      });
      assert.equal(response.status, 403);
    });

    await t.test('un id de sector ajeno provoca rollback completo', async () => {
      const antes = await request('/estadios');
      const estadioAntes = antes.data.find((item) => item.id === estadioId);
      const sectoresAntes = await request(`/estadios/${estadioId}/sectores`);

      const response = await request(`/estadios/${estadioId}`, {
        method: 'PUT',
        token: usa.token,
        body: {
          nombre: 'Nombre que no debe persistir',
          pais: 'USA',
          ciudad: 'Ciudad que no debe persistir',
          sectores: [
            ...sectoresAntes.data,
            { id: 2147483647, codigo: 'AJENO', capacidad_maxima: 1, costo_entrada: 1 },
          ],
        },
      });
      assert.equal(response.status, 400);

      const despues = await request('/estadios');
      const estadioDespues = despues.data.find((item) => item.id === estadioId);
      assert.equal(estadioDespues.nombre, estadioAntes.nombre);
      assert.equal(estadioDespues.ciudad, estadioAntes.ciudad);
    });

    await t.test('no elimina sectores referenciados por un evento', async () => {
      const sectores = await request('/estadios/1/sectores');
      assert.equal(sectores.data.length, 4);
      const response = await request('/estadios/1', {
        method: 'PUT',
        token: usa.token,
        body: {
          nombre: 'New York New Jersey Stadium',
          pais: 'USA',
          ciudad: 'New York / New Jersey',
          sectores: sectores.data.slice(1),
        },
      });
      assert.equal(response.status, 409);

      const despues = await request('/estadios/1/sectores');
      assert.equal(despues.data.length, 4, 'el rollback debe conservar todos los sectores');
    });
  } finally {
    await pool.query(
      'DELETE FROM sector WHERE id_estadio IN (SELECT id FROM estadio WHERE nombre LIKE ?)',
      [`${TEST_PREFIX}%`]
    );
    await pool.query('DELETE FROM estadio WHERE nombre LIKE ?', [`${TEST_PREFIX}%`]);
    console.error = originalConsoleError;
    await new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve()));
    await pool.end();
  }
});

function estadioValido() {
  return {
    nombre: `${TEST_PREFIX}_ESTADIO`,
    pais: 'USA',
    ciudad: 'Test City',
    sectores: [
      { codigo: ' a ', capacidad_maxima: 100, costo_entrada: 50 },
      { codigo: 'b', capacidad_maxima: 200, costo_entrada: 35.5 },
    ],
  };
}
