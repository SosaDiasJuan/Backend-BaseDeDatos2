const form = document.querySelector('#form');
const status = document.querySelector('#status');
const testButton = document.querySelector('#test');
const saveButton = document.querySelector('#save');

function values() {
  return Object.fromEntries(new FormData(form).entries());
}

function show(message, type = '') {
  status.textContent = message;
  status.className = type;
}

function busy(active) {
  testButton.disabled = active;
  saveButton.disabled = active;
}

async function load() {
  const config = await window.desktop.getConfig();
  for (const [name, value] of Object.entries(config)) {
    if (form.elements[name] && name !== 'hasPassword') form.elements[name].value = value;
  }
  if (config.hasPassword) document.querySelector('#passwordHint').textContent = 'Dejala vacía para conservar la contraseña guardada.';
}

testButton.addEventListener('click', async () => {
  busy(true);
  show('Probando conexión…');
  const result = await window.desktop.testConfig(values());
  show(result.message, result.ok ? 'success' : 'error');
  busy(false);
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  busy(true);
  show('Verificando, guardando e iniciando…');
  const result = await window.desktop.saveConfig(values());
  if (result.ok) {
    show('Configuración guardada. Reiniciando la aplicación…', 'success');
    return;
  }
  if (!result.ok) {
    show(result.message, 'error');
    busy(false);
  }
});

window.desktop.onStatus(({ message, type }) => show(message, type));
load();
