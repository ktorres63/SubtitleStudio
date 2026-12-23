import { BrowserWindow, dialog, ipcMain } from 'electron';
import { existsSync, statSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { basename, extname, resolve } from 'node:path';
import type { IpcChannels, SrtFile, VideoAsset } from '../../../shared/ipc';
import { probeVideo } from '../services/ffmpeg';
import { registerMediaFile } from '../services/media-server';

const IMPORT_VIDEO_CHANNEL: IpcChannels['importVideo'] = 'media:import-video';
const INITIAL_VIDEO_CHANNEL: IpcChannels['initialVideo'] = 'media:open-initial-video';
const IMPORT_SRT_CHANNEL: IpcChannels['importSrt'] = 'media:import-srt';

const SUPPORTED_VIDEO_EXTENSIONS = ['.mp4', '.mov', '.webm', '.m4v'];
const MAX_SRT_BYTES = 5 * 1024 * 1024;

let initialVideoPath: string | null = null;

/** Detecta un video local pasado por argumento al iniciar la aplicación. */
export const detectInitialVideoArg = (argv: readonly string[]): string | null => {
  for (const arg of argv) {
    if (!arg || arg.startsWith('-')) {
      continue;
    }
    const candidate = resolve(arg);
    const extension = extname(candidate).toLowerCase();
    if (!SUPPORTED_VIDEO_EXTENSIONS.includes(extension)) {
      continue;
    }
    try {
      if (statSync(candidate).isFile()) {
        return candidate;
      }
    } catch {
      // El argumento no es una ruta existente; se ignora.
    }
  }
  return null;
};

const buildVideoAsset = async (filePath: string): Promise<VideoAsset> => {
  const extension = extname(filePath).toLowerCase();
  if (!SUPPORTED_VIDEO_EXTENSIONS.includes(extension)) {
    throw new Error('Formato no soportado. Usa MP4, MOV o WebM.');
  }

  let sizeBytes: number;
  try {
    const stats = await stat(filePath);
    if (!stats.isFile() || stats.size === 0) {
      throw new Error('El archivo no es un video válido.');
    }
    sizeBytes = stats.size;
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'No se pudo leer el archivo.');
  }

  const probe = await probeVideo(filePath);
  const media = registerMediaFile(filePath);

  return {
    id: media.id,
    name: basename(filePath),
    url: media.url,
    sizeBytes,
    duration: probe.duration,
    width: probe.width,
    height: probe.height,
    fps: probe.fps,
    hasAudio: probe.hasAudio,
  };
};

export const registerMediaIpc = (argv: readonly string[]): void => {
  initialVideoPath = detectInitialVideoArg(argv);

  ipcMain.handle(INITIAL_VIDEO_CHANNEL, async (): Promise<VideoAsset | null> => {
    const filePath = initialVideoPath;
    initialVideoPath = null;
    if (!filePath || !existsSync(filePath)) {
      return null;
    }
    try {
      return await buildVideoAsset(filePath);
    } catch {
      return null;
    }
  });

  ipcMain.handle(IMPORT_VIDEO_CHANNEL, async (event): Promise<VideoAsset | null> => {
    const win = BrowserWindow.fromWebContents(event.sender) ?? undefined;
    const options: Electron.OpenDialogOptions = {
      title: 'Importar video',
      properties: ['openFile'],
      filters: [
        { name: 'Videos', extensions: ['mp4', 'mov', 'webm', 'm4v'] },
        { name: 'Todos los archivos', extensions: ['*'] },
      ],
    };

    const result = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options);
    const filePath = result.filePaths[0];
    if (result.canceled || !filePath) {
      return null;
    }

    return buildVideoAsset(filePath);
  });

  ipcMain.handle(IMPORT_SRT_CHANNEL, async (event): Promise<SrtFile | null> => {
    const win = BrowserWindow.fromWebContents(event.sender) ?? undefined;
    const options: Electron.OpenDialogOptions = {
      title: 'Importar subtítulos SRT',
      properties: ['openFile'],
      filters: [{ name: 'Subtítulos SRT', extensions: ['srt'] }],
    };

    const result = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options);
    const filePath = result.filePaths[0];
    if (result.canceled || !filePath) {
      return null;
    }

    const stats = await stat(filePath);
    if (!stats.isFile() || stats.size > MAX_SRT_BYTES) {
      throw new Error('El archivo SRT no es válido o supera los 5 MB.');
    }

    const content = await readFile(filePath, 'utf8');
    return { name: basename(filePath), content };
  });
};
