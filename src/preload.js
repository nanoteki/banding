const { ipcRenderer } = require('electron');

// With nodeIntegration enabled, we can expose the API directly to window
window.electronAPI = {
  openFile: () => ipcRenderer.invoke('dialog:openFile'),
  saveFile: (imageData) => ipcRenderer.invoke('dialog:saveFile', imageData)
};

