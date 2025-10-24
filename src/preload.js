const { ipcRenderer } = require('electron');

// With nodeIntegration enabled, we can expose the API directly to window
window.electronAPI = {
  openFile: () => ipcRenderer.invoke('dialog:openFile'),
  openDirectory: () => ipcRenderer.invoke('dialog:openDirectory'),
  loadImage: (filePath) => ipcRenderer.invoke('file:loadImage', filePath),
  saveFile: (imageData) => ipcRenderer.invoke('dialog:saveFile', imageData),
  deleteImage: (filePath) => ipcRenderer.invoke('file:deleteImage', filePath)
};

