import type { SubtitleStudioBridge } from '../../shared/ipc';

/**
 * Tipado del puente expuesto por el preload (`window.subtitleStudio`).
 */
declare global {
  interface Window {
    readonly subtitleStudio: SubtitleStudioBridge;
  }
}

export {};
