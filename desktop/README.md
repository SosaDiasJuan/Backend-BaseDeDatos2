# Ejecutable BaseDeDatos2

Empaqueta el backend Express y el frontend React en una sola aplicación de Windows. La PC que ejecuta el resultado no necesita Node.js, npm ni Docker.

## Primera ejecución

El programa solicita la conexión MySQL. Incluye como sugerencias los datos del Grupo 1:

- Host: `mysql.reto-ucu.net`
- Puerto: `50006`
- Base: `XR_Grupo1`
- Usuario: `xr_g1_admin`

La contraseña no está incluida en el código ni en el ejecutable. Windows la guarda cifrada para los siguientes inicios. Si UCU obliga a cambiar la contraseña inicial, se puede ingresar la nueva contraseña en la misma pantalla.

Después del primer inicio, un doble clic levanta el backend y abre el frontend automáticamente. La conexión se puede modificar desde **Aplicación > Configuración de base de datos**.

## Generar los ejecutables

Los repositorios deben ser hermanos y el proyecto del ejecutable ya vive dentro del backend:

```text
Backend-BaseDeDatos2/
  desktop/
Frontend-BaseDeDatos2/
```

En Windows, dentro de `Backend-BaseDeDatos2/desktop`:

```powershell
npm install
npm run build:win
```

Los resultados quedan en `dist/`:

- `BaseDeDatos2-Instalador-1.0.0.exe`: instala accesos directos.
- `BaseDeDatos2-Portable-1.0.0.exe`: funciona directamente, sin instalación.

GitHub también lo compila automáticamente mediante `.github/workflows/build-ejecutable-windows.yml`. El resultado se descarga desde la ejecución correspondiente en la pestaña **Actions**, dentro del artefacto `BaseDeDatos2-Windows`.

Para probar la aplicación durante el desarrollo:

```powershell
npm run dev
```

## Importante sobre el esquema remoto

El ejecutable se conecta a la base indicada, pero no ejecuta automáticamente `database/01_schema.sql` porque actualmente ese archivo borra y crea `bd_mundial_2026`. Antes de usar la base de UCU hay que adaptar el script para `XR_Grupo1` y ejecutarlo una única vez con las autorizaciones correspondientes.
