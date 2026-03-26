// See the Electron documentation for details on how to use preload scripts:
// https://www.electronjs.org/docs/latest/tutorial/process-model#preload-scripts
// src/preload.js
import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  toggleMini: () => ipcRenderer.invoke('toggle-mini'),
  showMain: () => ipcRenderer.invoke('show-main')
});
