import { app, ipcMain } from 'electron';
import type { AppInfo, IpcChannels } from '../../../shared/ipc';

// Constante local tipada por el contrato compartido (sin imports de runtime,
// requisito para que el preload sandboxeado y el main compartan el mismo canal).
const APP_INFO_CHANNEL: IpcChannels['appInfo'] = 'app:get-info';

/** Expone información del entorno de ejecución de la aplicación. */
export const registerAppInfoIpc = (): void => {
  ipcMain.handle(APP_INFO_CHANNEL, (): AppInfo => ({
    appName: app.getName(),
    appVersion: app.getVersion(),
    electronVersion: process.versions.electron,
    chromeVersion: process.versions.chrome,
    nodeVersion: process.versions.node,
    platform: process.platform,
    isPackaged: app.isPackaged,
  }));
};
