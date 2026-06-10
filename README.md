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
- MySQL Server
- Postman, para probar los endpoints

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


## Crear la base de datos

Abrir MySQL y ejecutar el script:

```sql
database/01_schema.sql
```

Ese archivo crea la base de datos `bd_mundial_2026` y sus tablas.

Si se agregan datos de prueba, se deben colocar en:

```sql
database/02_data.sql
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

## Scripts disponibles

```bash
npm start
```

Inicia el servidor con Node.

```bash
npm run dev
```

Inicia el servidor con Nodemon y reinicia automaticamente ante cambios en el codigo.
