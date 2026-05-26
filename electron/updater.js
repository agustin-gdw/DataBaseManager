const { autoUpdater } = require('electron-updater');
const { ipcMain }     = require('electron');

let mainWindow = null;

function send(event, data) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(event, data);
  }
}

function initUpdater(win) {
  mainWindow = win;

  autoUpdater.autoDownload    = true;   // descarga en segundo plano
  autoUpdater.autoInstallOnAppQuit = true; // instala al cerrar

  // ── Eventos ───────────────────────────────────────────────────────────────
  autoUpdater.on('checking-for-update', () => {
    send('update-status', { state: 'checking' });
  });

  autoUpdater.on('update-available', (info) => {
    send('update-status', { state: 'available', version: info.version });
  });

  autoUpdater.on('update-not-available', () => {
    send('update-status', { state: 'up-to-date' });
  });

  autoUpdater.on('download-progress', (p) => {
    send('update-status', {
      state: 'downloading',
      percent: Math.round(p.percent),
      speed: p.bytesPerSecond,
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    send('update-status', { state: 'ready', version: info.version });
  });

  autoUpdater.on('error', (err) => {
    // No molestar al usuario por errores de update (red, etc.)
    console.error('[updater] error:', err.message);
    send('update-status', { state: 'error', message: err.message });
  });

  // ── IPC: el frontend pide instalar ahora ──────────────────────────────────
  ipcMain.handle('update-install-now', () => {
    autoUpdater.quitAndInstall(false, true);
  });

  // ── Chequear al arrancar (solo en producción) ─────────────────────────────
  const isDev = !require('electron').app.isPackaged;
  if (!isDev) {
    // Esperar 5 segundos para no enlentecer el arranque
    setTimeout(() => {
      autoUpdater.checkForUpdates().catch(() => {});
    }, 5000);
  }
}

module.exports = { initUpdater };
