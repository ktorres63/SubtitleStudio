import { app, BrowserWindow } from 'electron';
import { join } from 'node:path';
import { handleAppProtocol, registerAppScheme } from './app-protocol';
import { registerIpcHandlers } from './ipc';
import { startMediaServer, stopMediaServer } from './services/media-server';
import { createMainWindow } from './windows';

// Debe registrarse antes de app.whenReady(): esquema app:// seguro.
registerAppScheme();
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// Habilita WebGPU en Electron/Linux para Whisper (fallback a CPU/WASM si falla).
app.commandLine.appendSwitch('enable-unsafe-webgpu');
app.commandLine.appendSwitch('enable-features', 'Vulkan,WebGPU');

// Una sola instancia de la aplicación a la vez.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win) {
      if (win.isMinimized()) {
        win.restore();
      }
      win.focus();
    }
  });

  void app.whenReady().then(async () => {
    const rendererDir = join(__dirname, '../../../dist/renderer');
    handleAppProtocol(rendererDir);
    await startMediaServer();
    registerIpcHandlers(process.argv);
    createMainWindow();

    app.on('activate', () => {
      // En macOS, reabrir la app sin ventanas vuelve a crear la principal.
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
      }
    });
  }).catch((error: unknown) => {
    console.error('No se pudo iniciar la aplicación:', error);
    app.quit();
  });

  app.on('window-all-closed', () => {
    // En macOS es habitual conservar la app activa sin ventanas.
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  app.on('will-quit', () => {
    stopMediaServer();
  });
}
