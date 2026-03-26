// src/preload.cjs
const { contextBridge, ipcRenderer } = require("electron");

// UI Controls
contextBridge.exposeInMainWorld("electronAPI", {
  toggleMini: () => ipcRenderer.invoke("toggle-mini"),
  showMain: () => ipcRenderer.invoke("show-main"),
  quitApp: () => ipcRenderer.invoke("quit-app"),
  openExternal: (url) => ipcRenderer.invoke("open-external", url),
});

// Logging bridge (renderer → main)
contextBridge.exposeInMainWorld("logger", {
  info: (msg, ...args) => ipcRenderer.send("log-info", msg, ...args),
  warn: (msg, ...args) => ipcRenderer.send("log-warn", msg, ...args),
  error: (msg, ...args) => ipcRenderer.send("log-error", msg, ...args),
});
