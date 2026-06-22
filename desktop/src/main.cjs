const { app, BrowserWindow, dialog, ipcMain, Menu, safeStorage, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const mysql = require('mysql2/promise');

const APP_PORT = 3210;
let mainWindow;
let serverModule;

function configPath() {
  return path.join(app.getPath('userData'), 'database.json');
}

function publicConfig(config = {}) {
  return {
    host: config.host || 'mysql.reto-ucu.net',
    port: config.port || 50006,
    database: config.database || 'XR_Grupo1',
    user: config.user || 'xr_g1_admin',
    hasPassword: Boolean(config.password),
  };
}

function readConfig() {
  try {
    const stored = JSON.parse(fs.readFileSync(configPath(), 'utf8'));
    if (stored.passwordEncrypted && safeStorage.isEncryptionAvailable()) {
      stored.password = safeStorage.decryptString(Buffer.from(stored.passwordEncrypted, 'base64'));
    }
    if (stored.jwtSecretEncrypted && safeStorage.isEncryptionAvailable()) {
      stored.jwtSecret = safeStorage.decryptString(Buffer.from(stored.jwtSecretEncrypted, 'base64'));
    }
    return stored;
  } catch {
    return null;
  }
}

function writeConfig(input) {
  const existing = readConfig() || {};
  const password = input.password || existing.password;
  const jwtSecret = existing.jwtSecret || require('node:crypto').randomBytes(32).toString('hex');
  if (!password) throw new Error('La contraseña es obligatoria.');
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Windows no permitió cifrar la contraseña.');
  }
  const stored = {
    host: input.host.trim(),
    port: Number(input.port),
    database: input.database.trim(),
    user: input.user.trim(),
    passwordEncrypted: safeStorage.encryptString(password).toString('base64'),
    jwtSecretEncrypted: safeStorage.encryptString(jwtSecret).toString('base64'),
  };
  fs.mkdirSync(path.dirname(configPath()), { recursive: true });
  fs.writeFileSync(configPath(), JSON.stringify(stored, null, 2), { mode: 0o600 });
  return { ...stored, password, jwtSecret };
}

function connectionOptions(input) {
  const existing = readConfig() || {};
  return {
    host: String(input.host || '').trim(),
    port: Number(input.port),
    database: String(input.database || '').trim(),
    user: String(input.user || '').trim(),
    password: input.password || existing.password,
    connectTimeout: 12000,
  };
}

async function testDatabase(input) {
  const options = connectionOptions(input);
  if (!options.host || !options.port || !options.database || !options.user || !options.password) {
    throw new Error('Completá todos los datos de conexión.');
  }
  let connection;
  try {
    connection = await mysql.createConnection(options);
    if (input.newPassword) {
      await connection.query('ALTER USER USER() IDENTIFIED BY ?', [input.newPassword]);
      options.password = input.newPassword;
    }
    await connection.query('SELECT 1');
    return options;
  } finally {
    if (connection) await connection.end();
  }
}

function applyEnvironment(config) {
  process.env.DB_HOST = config.host;
  process.env.DB_PORT = String(config.port);
  process.env.DB_NAME = config.database;
  process.env.DB_USER = config.user;
  process.env.DB_PASSWORD = config.password;
  process.env.PORT = String(APP_PORT);
  process.env.JWT_SECRET = config.jwtSecret;
}

function frontendPath() {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'frontend')
    : path.join(__dirname, '../generated/frontend');
}

function serverPath() {
  return path.join(__dirname, '../generated/server.cjs');
}

async function startApplication(config) {
  applyEnvironment(config);
  serverModule ||= require(serverPath());
  await serverModule.startServer({ port: APP_PORT, frontendPath: frontendPath() });
  await mainWindow.loadURL(`http://127.0.0.1:${APP_PORT}`);
}

async function showSettings() {
  await mainWindow.loadFile(path.join(__dirname, 'settings.html'));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 650,
    show: false,
    title: 'BaseDeDatos2',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

function installMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {
      label: 'Aplicación',
      submenu: [
        { label: 'Configuración de base de datos', click: showSettings },
        { type: 'separator' },
        { role: 'quit', label: 'Salir' },
      ],
    },
    { label: 'Ver', submenu: [{ role: 'reload' }, { role: 'togglefullscreen' }] },
  ]));
}

ipcMain.handle('config:get', () => publicConfig(readConfig()));
ipcMain.handle('config:test', async (_event, input) => {
  try {
    await testDatabase(input);
    return { ok: true, message: 'Conexión correcta.' };
  } catch (error) {
    return { ok: false, message: error.message, code: error.code };
  }
});
ipcMain.handle('config:save', async (_event, input) => {
  try {
    const tested = await testDatabase(input);
    writeConfig({ ...input, password: tested.password });
    setTimeout(() => {
      app.relaunch();
      app.exit(0);
    }, 250);
    return { ok: true, restarting: true };
  } catch (error) {
    return { ok: false, message: error.message, code: error.code };
  }
});

app.whenReady().then(async () => {
  createWindow();
  installMenu();
  let config = readConfig();
  if (!config?.password) {
    await showSettings();
    return;
  }
  if (!config.jwtSecret) config = writeConfig(config);
  try {
    await testDatabase(config);
    await startApplication(config);
  } catch (error) {
    await showSettings();
    mainWindow.webContents.once('did-finish-load', () => {
      mainWindow.webContents.send('status', { type: 'error', message: `No se pudo conectar: ${error.message}` });
    });
  }
}).catch((error) => dialog.showErrorBox('No se pudo iniciar BaseDeDatos2', error.stack || error.message));

app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => serverModule?.stopServer());
