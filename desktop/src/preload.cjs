const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  getConfig: () => ipcRenderer.invoke('config:get'),
  saveConfig: (config) => ipcRenderer.invoke('config:save', config),
  testConfig: (config) => ipcRenderer.invoke('config:test', config),
  onStatus: (callback) => ipcRenderer.on('status', (_event, status) => callback(status)),
});
