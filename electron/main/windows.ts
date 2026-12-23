import { BrowserWindow, shell } from 'electron';
import { join } from 'node:path';
import { APP_ORIGIN } from './app-protocol';

const DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL;

/**
 * Crea la ventana principal con la configuración de seguridad del proyecto:
 * contextIsolation activado, nodeIntegration desactivado y preload
 * sandboxeado que solo expone el puente tipado del contrato IPC.
 */
export const createMainWindow = (): BrowserWindow => {
  const win = new BrowserWindow({
    width: 1520,
    height: 940,
    minWidth: 1180,
    minHeight: 720,
    show: false,
    backgroundColor: '#0a0a0a',
    title: 'Subtitle Studio',
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.once('ready-to-show', () => {
    win.show();
  });

  // Los enlaces externos se abren en el navegador del sistema, nunca en la app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url);
    return { action: 'deny' };
  });

  // En desarrollo, reenvía la consola del renderer a la terminal.
  if (DEV_SERVER_URL) {
    win.webContents.on('console-message', (event) => {
      console.log(`[renderer] ${event.message}`);
    });
    void win.loadURL(DEV_SERVER_URL);
  } else {
    // Producción: origen seguro propio (Cache API, WebGPU y fetch disponibles).
    void win.loadURL(`${APP_ORIGIN}/index.html`);
  }

  return win;
};
