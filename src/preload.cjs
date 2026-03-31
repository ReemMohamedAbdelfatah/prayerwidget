// src/preload.cjs
const { contextBridge, ipcRenderer } = require("electron");

// UI Controls
contextBridge.exposeInMainWorld("electronAPI", {
  toggleMini: () => ipcRenderer.invoke("toggle-mini"),
  showMini: () => ipcRenderer.invoke("show-mini"),
  showMain: () => ipcRenderer.invoke("show-main"),
  showMainAndCloseMini: () => ipcRenderer.invoke("show-main-and-close-mini"),
  quitApp: () => ipcRenderer.invoke("quit-app"),
  openExternal: (url) => ipcRenderer.invoke("open-external", url),
});

// Logging bridge (renderer → main)
contextBridge.exposeInMainWorld("logger", {
  info: (msg, ...args) => ipcRenderer.send("log-info", msg, ...args),
  warn: (msg, ...args) => ipcRenderer.send("log-warn", msg, ...args),
  error: (msg, ...args) => ipcRenderer.send("log-error", msg, ...args),
});
