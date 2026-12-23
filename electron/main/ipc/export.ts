import { app, BrowserWindow, dialog, ipcMain } from 'electron';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { IpcChannels } from '../../../shared/ipc';
import type {
  RenderProgress,
  RenderRequest,
  RenderResult,
  SubtitleVideoProps,
} from '../../../shared/subtitles';
import {
  DEFAULT_SUBTITLE_STYLE,
  sanitizeSubtitleStyle,
} from '../../../shared/subtitles';
import { getMediaUrl } from '../services/media-server';

const RENDER_VIDEO_CHANNEL: IpcChannels['renderVideo'] = 'export:render';
const RENDER_PROGRESS_CHANNEL: IpcChannels['renderProgress'] = 'export:progress';

let devBundlePromise: Promise<string> | null = null;

const getServeUrl = async (): Promise<string> => {
  if (app.isPackaged) {
    const packaged = join(process.resourcesPath, 'remotion-bundle');
    if (!existsSync(join(packaged, 'index.html'))) {
      throw new Error('No se encontró el paquete de render de Remotion.');
    }
    return packaged;
  }

  const projectRoot = app.getAppPath();
  const entryPoint = join(projectRoot, 'src', 'remotion', 'index.ts');
  const publicDir = join(projectRoot, 'public');

  if (!devBundlePromise) {
    devBundlePromise = import('@remotion/bundler')
      .then(({ bundle }) => bundle({ entryPoint, publicDir }))
      .catch((error: unknown) => {
        devBundlePromise = null;
        throw error;
      });
  }
  return devBundlePromise;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const clampNumber = (value: unknown, min: number, max: number, label: string): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Parámetro inválido: ${label}.`);
  }
  return Math.min(max, Math.max(min, value));
};

const sanitizeWords = (value: unknown): RenderRequest['words'] => {
  if (!Array.isArray(value)) {
    throw new Error('Los subtítulos tienen un formato inválido.');
  }
  if (value.length > 50000) {
    throw new Error('Demasiadas palabras para exportar.');
  }

  const words: RenderRequest['words'] = [];
  value.forEach((item, index) => {
    if (!isRecord(item)) {
      return;
    }
    const text = typeof item['text'] === 'string' ? item['text'].trim().slice(0, 200) : '';
    if (!text) {
      return;
    }
    const startRaw = typeof item['start'] === 'number' && Number.isFinite(item['start']) ? item['start'] : null;
    const endRaw = typeof item['end'] === 'number' && Number.isFinite(item['end']) ? item['end'] : null;
    if (startRaw === null || endRaw === null) {
      return;
    }
    const start = Math.min(24 * 3600, Math.max(0, startRaw));
    const end = Math.min(24 * 3600, Math.max(start, endRaw));
    const id = typeof item['id'] === 'string' && item['id'].length <= 100 ? item['id'] : `word-${index}`;
    words.push({ id, text, start, end });
  });

  return words;
};

const sanitizeSuggestedName = (value: unknown): string => {
  if (typeof value !== 'string') {
    return 'video';
  }
  const withoutExtension = value.replace(/\.[^.]+$/, '');
  const cleaned = withoutExtension.replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^-+|-+$/g, '');
  return cleaned.slice(0, 80) || 'video';
};

const validateRenderRequest = (payload: unknown): RenderRequest => {
  if (!isRecord(payload)) {
    throw new Error('Petición de exportación inválida.');
  }

  const videoId = payload['videoId'];
  if (typeof videoId !== 'string' || !getMediaUrl(videoId)) {
    throw new Error('El video ya no está disponible. Vuelve a importarlo.');
  }

  const width = Math.round(clampNumber(payload['width'], 64, 7680, 'ancho'));
  const height = Math.round(clampNumber(payload['height'], 64, 7680, 'alto'));
  const fps = Math.round(clampNumber(payload['fps'], 1, 60, 'fps'));
  const durationInFrames = Math.round(
    clampNumber(payload['durationInFrames'], 1, 24 * 3600 * fps, 'duración'),
  );

  return {
    videoId,
    words: sanitizeWords(payload['words']),
    style: payload['style'] === undefined
      ? DEFAULT_SUBTITLE_STYLE
      : sanitizeSubtitleStyle(payload['style']),
    // H.264 requiere dimensiones pares.
    width: width % 2 === 0 ? width : width - 1,
    height: height % 2 === 0 ? height : height - 1,
    fps,
    durationInFrames,
    suggestedName: sanitizeSuggestedName(payload['suggestedName']),
  };
};

export const registerExportIpc = (): void => {
  ipcMain.handle(RENDER_VIDEO_CHANNEL, async (event, payload: unknown): Promise<RenderResult> => {
    const request = validateRenderRequest(payload);
    const win = BrowserWindow.fromWebContents(event.sender) ?? undefined;

    const videosDir = app.getPath('videos');
    const defaultDir = existsSync(videosDir) ? videosDir : app.getPath('downloads');
    const defaultPath = join(defaultDir, `${request.suggestedName}-subtitulado.mp4`);

    const saveOptions: Electron.SaveDialogOptions = {
      title: 'Exportar video con subtítulos',
      defaultPath,
      filters: [{ name: 'Video MP4', extensions: ['mp4'] }],
    };
    const save = win ? await dialog.showSaveDialog(win, saveOptions) : await dialog.showSaveDialog(saveOptions);
    if (save.canceled || !save.filePath) {
      return { canceled: true };
    }

    const outputPath = save.filePath.toLowerCase().endsWith('.mp4')
      ? save.filePath
      : `${save.filePath}.mp4`;

    const emit = (progress: RenderProgress): void => {
      if (!event.sender.isDestroyed()) {
        event.sender.send(RENDER_PROGRESS_CHANNEL, progress);
      }
    };

    emit({ phase: 'preparing', progress: 0, message: 'Preparando el render…' });

    try {
      const videoUrl = getMediaUrl(request.videoId);
      if (!videoUrl) {
        throw new Error('El video ya no está disponible.');
      }

      const inputProps: SubtitleVideoProps = {
        videoUrl,
        words: request.words,
        style: request.style,
        width: request.width,
        height: request.height,
        fps: request.fps,
        durationInFrames: request.durationInFrames,
      };

      const serveUrl = await getServeUrl();
      const composition = await selectComposition({
        serveUrl,
        id: 'SubtitleVideo',
        inputProps,
      });

      let lastReported = 0;
      await renderMedia({
        composition,
        serveUrl,
        codec: 'h264',
        pixelFormat: 'yuv420p',
        outputLocation: outputPath,
        inputProps,
        onProgress: ({ progress }) => {
          const rounded = Math.round(progress * 100) / 100;
          if (rounded !== lastReported) {
            lastReported = rounded;
            emit({ phase: 'rendering', progress, message: 'Renderizando video…' });
          }
        },
      });

      emit({ phase: 'done', progress: 1, message: 'Video exportado correctamente.' });
      return { canceled: false, outputPath };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error desconocido al exportar.';
      emit({ phase: 'error', progress: 0, message });
      throw new Error(`No se pudo exportar el video: ${message}`);
    }
  });
};
