import { contextBridge, ipcRenderer } from 'electron';
import type {
  IpcChannels,
  RenderProgress,
  SubtitleStudioBridge,
} from '../../shared/ipc';

// Canales tipados por el contrato compartido. Solo importa tipos: el preload
// sandboxeado no puede requerir módulos locales en tiempo de ejecución.
const APP_INFO_CHANNEL: IpcChannels['appInfo'] = 'app:get-info';
const IMPORT_VIDEO_CHANNEL: IpcChannels['importVideo'] = 'media:import-video';
const INITIAL_VIDEO_CHANNEL: IpcChannels['initialVideo'] = 'media:open-initial-video';
const IMPORT_SRT_CHANNEL: IpcChannels['importSrt'] = 'media:import-srt';
const EXTRACT_AUDIO_CHANNEL: IpcChannels['extractAudio'] = 'transcription:extract-audio';
const RENDER_VIDEO_CHANNEL: IpcChannels['renderVideo'] = 'export:render';
const RENDER_PROGRESS_CHANNEL: IpcChannels['renderProgress'] = 'export:progress';

const bridge: SubtitleStudioBridge = {
  getAppInfo: () => ipcRenderer.invoke(APP_INFO_CHANNEL),
  importVideo: () => ipcRenderer.invoke(IMPORT_VIDEO_CHANNEL),
  openInitialVideo: () => ipcRenderer.invoke(INITIAL_VIDEO_CHANNEL),
  importSrt: () => ipcRenderer.invoke(IMPORT_SRT_CHANNEL),
  extractAudio: (videoId) => ipcRenderer.invoke(EXTRACT_AUDIO_CHANNEL, videoId),
  renderVideo: (request) => ipcRenderer.invoke(RENDER_VIDEO_CHANNEL, request),
  onRenderProgress: (callback) => {
    ipcRenderer.on(RENDER_PROGRESS_CHANNEL, (_event, progress: RenderProgress) => {
      callback(progress);
    });
  },
};

/**
 * Puente seguro y restringido entre el proceso principal y el renderer.
 * Toda capacidad nueva se declara aquí de forma explícita y tipada; el
 * renderer no obtiene acceso directo a ipcRenderer ni al sistema de archivos.
 */
contextBridge.exposeInMainWorld('subtitleStudio', bridge);
