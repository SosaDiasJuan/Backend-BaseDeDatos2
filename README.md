# Backend-BaseDeDatos2

Repositorio con el backend del obligatorio de Base de Datos 2.

## Tecnologias usadas

- Backend: Express.js
- Base de datos: MySQL
- Frontend: React
- Testing de endpoints: Postman
- Entorno de ejecucion: Node.js
- Desarrollo local: Nodemon

## Requisitos previos

Antes de levantar el proyecto por primera vez, tener instalado:

- Node.js
- npm
- Docker Desktop, para levantar MySQL local sin instalar MySQL Server
- Postman, para probar los endpoints
- DBeaver, opcional para inspeccionar y editar la base local

## Instalacion inicial

Clonar el repositorio y entrar a la carpeta del proyecto:

```bash
git clone <url-del-repositorio>
cd Backend-BaseDeDatos2
```

Instalar las dependencias:

```bash
npm install
```

Esto crea la carpeta `node_modules` a partir de las dependencias definidas en `package.json`.


## Base de datos local con Docker

La forma recomendada para desarrollo es levantar MySQL con Docker Compose. Cada integrante del equipo levanta su propia base local en su PC, con datos temporales que puede editar y borrar sin afectar a nadie mas.

Lo que se comparte en el repo es la configuracion para crear la base: version de MySQL, nombre de la base, usuario local y scripts iniciales. La base en si no se comparte.

Crear el archivo `.env` local a partir del ejemplo:

```bash
cp .env.example .env
```

Levantar MySQL:

```bash
docker compose up -d mysql
```

La primera vez que se crea el volumen, Docker ejecuta automaticamente estos scripts:

```sql
database/01_schema.sql
database/02_data.sql
```

`01_schema.sql` crea la base `bd_mundial_2026` y sus tablas. `02_data.sql` queda para datos de prueba iniciales. Cada persona puede modificar sus datos locales desde DBeaver o desde la app sin afectar las bases locales de los demas.

Para comprobar que MySQL esta saludable:

```bash
docker compose ps
```

Para apagar la base sin borrar datos:

```bash
docker compose down
```

Para reiniciar la base desde cero y volver a ejecutar `01_schema.sql` y `02_data.sql`:

```bash
docker compose down -v
docker compose up -d mysql
```

Usar `down -v` solo cuando se quiera borrar la base local completa.

## Credenciales locales

Estas credenciales son solo para desarrollo local. Cada integrante las usa contra su propio contenedor local:

```text
Host: 127.0.0.1
Puerto: 3307
Base de datos: bd_mundial_2026
Usuario: mundial_user
Password: mundial_password
```

El backend lee esos valores desde `.env`:

```env
DB_HOST=127.0.0.1
DB_PORT=3307
DB_USER=mundial_user
DB_PASSWORD=mundial_password
DB_NAME=bd_mundial_2026
PORT=3000
```

## Levantar el backend

Para iniciar el servidor en modo desarrollo:

```bash
npm run dev
```

El servidor queda escuchando en:

```text
http://localhost:3000
```

## Probar con Postman

Endpoint de prueba del servidor:

```http
GET http://localhost:3000/
```

Endpoint de prueba de conexion a MySQL:

```http
GET http://localhost:3000/test-db
```

Si la conexion funciona, debe responder un JSON con el resultado de la consulta `SELECT 1`.

## Conectar DBeaver

Crear una conexion nueva:

1. Abrir DBeaver.
2. Click en `New Database Connection`.
3. Elegir `MySQL`.
4. Completar:

```text
Server Host: localhost
Port: 3307
Database: bd_mundial_2026
Username: mundial_user
Password: mundial_password
```

5. Click en `Test Connection`.
6. Si DBeaver pide descargar el driver de MySQL, aceptar.
7. Click en `Finish`.

Desde DBeaver se pueden editar datos locales sin afectar ninguna base real ni la base local de otro integrante. Si se necesita volver a un estado limpio, ejecutar `docker compose down -v` y luego `docker compose up -d mysql`.

## Scripts disponibles

```bash
npm start
```

Inicia el servidor con Node.

```bash
npm run dev
```

Inicia el servidor con Nodemon y reinicia automaticamente ante cambios en el codigo.
