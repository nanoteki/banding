const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

// Create main window
const createWindow = () => {
  const mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  mainWindow.loadFile('src/index.html');
  
  // Open DevTools in development mode
  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }
};

// App lifecycle
app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC handlers
ipcMain.handle('dialog:openFile', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [
      { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'] }
    ]
  });

  if (result.canceled || result.filePaths.length === 0) {
    return { canceled: true };
  }

  const filePath = result.filePaths[0];
  const data = fs.readFileSync(filePath, { encoding: 'base64' });

  return { canceled: false, data, filePath };
});

ipcMain.handle('dialog:openDirectory', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory']
  });

  if (result.canceled || result.filePaths.length === 0) {
    return { canceled: true };
  }

  const dirPath = result.filePaths[0];
  const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp'];

  // Read all files in directory
  const allFiles = fs.readdirSync(dirPath);

  // Filter for image files only
  const imageFiles = allFiles
    .filter(file => {
      const ext = path.extname(file).toLowerCase();
      return imageExtensions.includes(ext);
    })
    .map(file => path.join(dirPath, file))
    .sort(); // Sort alphabetically

  return {
    canceled: false,
    dirPath,
    imageFiles
  };
});

// Load a specific image file
ipcMain.handle('file:loadImage', async (event, filePath) => {
  try {
    const data = fs.readFileSync(filePath, { encoding: 'base64' });
    return { success: true, data, filePath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('dialog:saveFile', async (event, imageData) => {
  const result = await dialog.showSaveDialog({
    filters: [
      { name: 'PNG Image', extensions: ['png'] }
    ],
    defaultPath: 'banded-image.png'
  });

  if (!result.canceled && result.filePath) {
    // imageData is expected to be a base64 string
    const base64Data = imageData.replace(/^data:image\/png;base64,/, '');
    fs.writeFileSync(result.filePath, Buffer.from(base64Data, 'base64'));
    return { success: true, path: result.filePath };
  }

  return { success: false };
});

// Delete a specific image file
ipcMain.handle('file:deleteImage', async (event, filePath) => {
  try {
    fs.unlinkSync(filePath);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

