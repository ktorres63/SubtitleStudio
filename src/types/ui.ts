export type TranscriptionStage =
  | 'idle'
  | 'extracting'
  | 'loading-model'
  | 'transcribing'
  | 'done'
  | 'error';

export interface TranscriptionState {
  status: TranscriptionStage;
  progress: number;
  message: string;
  device?: 'webgpu' | 'wasm';
  error?: string;
}

export type ExportStage = 'idle' | 'preparing' | 'rendering' | 'done' | 'error';

export interface ExportState {
  status: ExportStage;
  progress: number;
  message: string;
  outputPath?: string;
  error?: string;
}

/** Limpia el prefijo que Electron añade a los errores de `ipcRenderer.invoke`. */
export const getErrorMessage = (error: unknown): string => {
  const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : 'Error desconocido.';
  return raw.replace(/^Error invoking remote method '[^']+':\s*(Error:\s*)?/, '');
};
