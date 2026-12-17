const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('taskStorage', {
  load: () => ipcRenderer.invoke('task-storage:load'),
  save: (data) => ipcRenderer.invoke('task-storage:save', data)
});
