# Bitacora de estructura del proyecto

Este archivo documenta como esta organizado el backend y que debe ir en cada carpeta. La idea es mantener una separacion clara entre conexion a la base, SQL, reglas de negocio, endpoints y middlewares.

El proyecto usa una **arquitectura por modulos**: en vez de agrupar por tipo de archivo (todos los controllers juntos, todos los repositories juntos), se agrupa por **dominio del negocio**. Cada modulo es autocontenido y tiene adentro sus propias capas (controller, service, repository, routes).

## Estructura general

```
src/
├── app.js                  # Configura Express y monta los routers de cada modulo
├── server.js               # Entry point: levanta el servidor
├── config/
│   └── db.js               # Pool de conexion a MySQL (unico)
├── middlewares/
│   └── errorHandler.js     # Middlewares transversales (auth, roles, errores)
└── modules/
    ├── usuarios/
    ├── estadios/
    ├── eventos/
    ├── ventas/
    ├── entradas/
    ├── transferencias/
    └── validacion/
```

Y a nivel raiz:

```
database/                   # Scripts SQL (schema, seed, procedures, triggers)
docker-compose.yml          # Levanta MySQL local en el puerto 3307
```

## `src/config/`

Aca vive el archivo de conexion a la base de datos.

El archivo es `src/config/db.js`. Crea un pool de conexiones MySQL usando las credenciales configuradas en variables de entorno:

- `DB_HOST`
- `DB_PORT`
- `DB_USER`
- `DB_PASSWORD`
- `DB_NAME`

Este archivo exporta el pool para que cualquier repository lo pueda usar via `import pool from '../../config/db.js'`.

**Regla:** este es el unico lugar donde se configura como conectarse a la base de datos.

## `src/middlewares/`

Aca van funciones transversales que se ejecutan antes o despues de los controllers, y que sirven para todos los modulos por igual.

Ejemplos:

- Autenticacion: verificar token JWT.
- Autorizacion por rol: Administrador, Funcionario o Usuario General.
- Manejo centralizado de errores (`errorHandler.js`, ya existe).
- Logging de requests.

Los middlewares ayudan a evitar repetir codigo en cada controller. Se aplican desde el archivo de rutas de cada modulo cuando son especificos de un endpoint, o desde `app.js` cuando son globales.

## `src/modules/`

Aca vive la logica de negocio del backend, organizada por dominio.

Cada subcarpeta es un modulo autocontenido y tiene exactamente cuatro archivos:

```
modules/<modulo>/
├── <modulo>.repository.js   # SQL
├── <modulo>.service.js      # Reglas de negocio
├── <modulo>.controller.js   # Request / response
└── <modulo>.routes.js       # URLs y middlewares por endpoint
```

### `<modulo>.repository.js` — capa de datos

Aca van **todas las llamadas SQL** del modulo. Es la UNICA capa que toca la base de datos.

Cada funcion ejecuta una query y devuelve datos crudos o mapeados. Ejemplos:

- Buscar por id.
- Listar registros con filtros.
- Insertar.
- Actualizar.
- Borrar.
- Obtener las entradas activas de un usuario.
- Contar entradas vendidas por evento.

Los repositories no tienen logica de negocio. Solo contienen SQL, parametros y mapeo de resultados.

Se importa el pool con `import pool from '../../config/db.js'` y se usa `pool.query(sql, params)`.

### `<modulo>.service.js` — capa de logica de negocio

Aca van las **reglas del dominio** del obligatorio. Ejemplos:

- Un usuario no puede comprar mas de 5 entradas por transaccion.
- Una entrada no puede transferirse mas de 3 veces.
- Calcular el monto total con 5% de comision (tasa variable en el tiempo).
- Validar que no haya superposicion de eventos en el mismo estadio.
- Verificar que el QR este vigente antes de aceptar una validacion.

El service llama a uno o varios repositories (del mismo modulo o de otros) para leer o escribir datos.

**Regla:** un service nunca escribe SQL directamente.

### `<modulo>.controller.js` — capa HTTP

Aca viven las funciones que atienden los endpoints. Cada controller recibe el request, saca parametros del body o de la URL, llama al service correspondiente y devuelve la respuesta JSON.

Si el service lanza un error, el controller lo pasa al middleware de errores con `next(err)` o lo traduce a un codigo HTTP adecuado:

- `400` para datos invalidos.
- `401` para no autenticado.
- `403` para sin permisos.
- `404` cuando no se encuentra un recurso.
- `409` para conflicto (ej: evento superpuesto).
- `500` para errores inesperados.

**Regla:** un controller no tiene SQL ni reglas de negocio.

### `<modulo>.routes.js` — capa de rutas

Aca se definen las URLs de la API del modulo y se conectan con las funciones del controller. Tambien es el lugar donde se aplican los middlewares (auth, roles) que correspondan a cada endpoint.

Ejemplos:

```
router.get('/usuario/:email', authMiddleware, ctrl.listarEntradas);
router.post('/', authMiddleware, requireRole('Administrador'), ctrl.crearEvento);
```

Sirve como "indice" del modulo: abriendo este archivo se ve de un vistazo todos los endpoints que expone.

## Comunicacion entre modulos

Cuando un modulo necesita datos de otro (ej: `ventas` necesita el costo de un sector que vive en `estadios`), **no** llama al repository del otro modulo directamente. Llama al **service** del otro modulo.

Mal:
```
// venta.service.js
import * as estadioRepo from '../estadios/estadio.repository.js';
const costo = await estadioRepo.getCostoSector(sectorId);
```

Bien:
```
// venta.service.js
import * as estadioService from '../estadios/estadio.service.js';
const costo = await estadioService.getCostoSector(sectorId);
```

Esto mantiene encapsulado el acceso a datos. Si manana `estadios` cambia como guarda los precios, solo se actualiza adentro de ese modulo.

## Que modulo se encarga de cada regla del enunciado

| Regla / requisito | Modulo |
|---|---|
| Registro, login, perfil, control por roles | `usuarios` |
| Gestion de estadios, sectores, capacidades, costos | `estadios` |
| Alta de eventos, no superposicion, habilitacion de sectores | `eventos` |
| Compra, limite de 5 entradas, comision 5% variable | `ventas` |
| Estado de entradas (emitida/consumida), titularidad | `entradas` |
| Transferencia con aceptacion, log historico, limite de 3 | `transferencias` |
| QR dinamico cada 30s, dispositivos autorizados, registro de ingreso | `validacion` |

## `database/`

Aca van los scripts SQL que se entregan con el obligatorio y que Docker usa para crear la base local al levantar el contenedor.

Archivos actuales:

- `01_schema.sql`: todos los `CREATE DATABASE`, `CREATE TABLE`, claves primarias, claves foraneas, restricciones (`CHECK`, `UNIQUE`) y triggers.
- `02_data.sql`: datos de prueba (seed) coherentes con los casos de uso del informe.

Opcionalmente se pueden agregar:

- `03_procedures.sql`: stored procedures.
- `04_triggers.sql`: triggers adicionales (si se separan del schema).
- `05_views.sql`: vistas.

El `docker-compose.yml` monta estos archivos en `/docker-entrypoint-initdb.d/`, asi que MySQL los ejecuta automaticamente cuando se crea el volumen por primera vez.

## Flujo concreto: comprar una entrada

1. El cliente hace `POST /api/ventas`.
2. `app.js` envia el request al router de ventas (`venta.routes.js`).
3. El router aplica middlewares (auth, rol Usuario General) y llama al controller (`venta.controller.js`).
4. El controller saca los datos del body y llama a `venta.service.js`.
5. El service valida que sean maximo 5 entradas.
6. El service consulta costos llamando a `estadio.service.js` (no al repository directo).
7. El service calcula el total con la comision del 5%.
8. El service abre una transaccion contra el pool.
9. Dentro de la transaccion llama a `venta.repository.js` para insertar la venta.
10. Luego llama a `entrada.repository.js` para insertar cada boleto.
11. Si algo falla, se hace rollback.
12. Si todo sale bien, se confirma la transaccion y el controller devuelve la venta creada como JSON.

## Como agregar un endpoint nuevo

Supongamos que hay que agregar `GET /api/eventos/:id/sectores` (sectores habilitados para un evento):

1. En `evento.repository.js`: agregar una funcion `sectoresHabilitadosDeEvento(idEvento)` que ejecute el SQL contra `evento_sector`.
2. En `evento.service.js`: agregar una funcion que llame al repository y, si es necesario, aplique alguna regla de negocio.
3. En `evento.controller.js`: agregar la funcion `listarSectores(req, res, next)` que tome `req.params.id`, llame al service y devuelva JSON.
4. En `evento.routes.js`: agregar `router.get('/:id/sectores', ctrl.listarSectores)`.

No hace falta tocar `app.js` ni nada fuera del modulo.

## Como agregar un modulo nuevo

1. Crear la carpeta `src/modules/<nombre>/`.
2. Crear los cuatro archivos: `<nombre>.repository.js`, `<nombre>.service.js`, `<nombre>.controller.js`, `<nombre>.routes.js`.
3. En `app.js`, importar el router del modulo y montarlo con `app.use('/api/<nombre>', <nombre>Routes)`.

## Regla de oro

- Si ves un `SELECT`, `INSERT`, `UPDATE` o `DELETE` fuera de un `*.repository.js`, esta mal ubicado.
- Si ves una regla como `if (entradas.length > 5)` dentro de un repository, tambien esta mal ubicada.
- Si un modulo importa el repository de otro modulo, esta mal: tiene que importar el service.

Cada capa hace una sola cosa:

- **Repository:** SQL.
- **Service:** reglas de negocio.
- **Controller:** request y response.
- **Routes:** URLs y middlewares.
- **Middlewares (`src/middlewares/`):** funciones transversales.
- **Config (`src/config/`):** conexion a la base.
- **Database (`database/`):** scripts SQL.
