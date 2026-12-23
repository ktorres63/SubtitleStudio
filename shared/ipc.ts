/**
 * Contrato IPC compartido entre el proceso principal y el renderer.
 *
 * Los nombres de canal se declaran como tipos string-literal y cada proceso
 * define su constante local: el preload corre sandboxeado y no puede
 * requerir módulos locales, y el compilador garantiza que ambos coincidan.
 */

import type {
  RenderProgress,
  RenderRequest,
  RenderResult,
  SubtitleStyle,
  SubtitleWord,
} from './subtitles';

export type {
  RenderProgress,
  RenderRequest,
  RenderResult,
  SubtitleStyle,
  SubtitleWord,
};

export interface IpcChannels {
  /** Información del entorno de ejecución de la app. */
  readonly appInfo: 'app:get-info';
  /** Abre el diálogo nativo y registra un video local. */
  readonly importVideo: 'media:import-video';
  /** Devuelve el video pasado como argumento al iniciar la app (si existe). */
  readonly initialVideo: 'media:open-initial-video';
  /** Abre el diálogo nativo y devuelve el contenido de un archivo SRT. */
  readonly importSrt: 'media:import-srt';
  /** Extrae el audio del video importado a WAV 16 kHz mono. */
  readonly extractAudio: 'transcription:extract-audio';
  /** Inicia la exportación a MP4 con Remotion. */
  readonly renderVideo: 'export:render';
  /** Evento del proceso principal con el progreso de exportación. */
  readonly renderProgress: 'export:progress';
}

export interface AppInfo {
  appName: string;
  appVersion: string;
  electronVersion: string;
  chromeVersion: string;
  nodeVersion: string;
  platform: string;
  isPackaged: boolean;
}

export interface VideoAsset {
  id: string;
  name: string;
  /** URL local (loopback) para el elemento <video>. */
  url: string;
  sizeBytes: number;
  duration: number;
  width: number;
  height: number;
  fps: number;
  hasAudio: boolean;
}

export interface SrtFile {
  name: string;
  content: string;
}

export interface AudioExtractResult {
  /** URL local del WAV 16 kHz mono listo para Whisper. */
  audioUrl: string;
}

/** Contrato de la API expuesta por el preload en `window.subtitleStudio`. */
export interface SubtitleStudioBridge {
  getAppInfo: () => Promise<AppInfo>;
  importVideo: () => Promise<VideoAsset | null>;
  openInitialVideo: () => Promise<VideoAsset | null>;
  importSrt: () => Promise<SrtFile | null>;
  extractAudio: (videoId: string) => Promise<AudioExtractResult>;
  renderVideo: (request: RenderRequest) => Promise<RenderResult>;
  onRenderProgress: (callback: (progress: RenderProgress) => void) => void;
}
