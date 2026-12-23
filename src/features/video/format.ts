import type { VideoAsset } from '../../../shared/ipc';

/** Formatea segundos como mm:ss o h:mm:ss. */
export const formatTime = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '0:00';
  }
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const paddedSecs = String(secs).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${paddedSecs}`;
  }
  return `${minutes}:${paddedSecs}`;
};

/** Formatea segundos con centésimas (para el editor de palabras). */
export const formatPreciseTime = (seconds: number): string =>
  Number.isFinite(seconds) ? seconds.toFixed(2) : '0.00';

export const formatBytes = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }
  const units = ['B', 'KB', 'MB', 'GB'];
  const exponent = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** exponent;
  return `${value.toFixed(exponent === 0 ? 0 : 1)} ${units[exponent]}`;
};

export const formatResolution = (video: Pick<VideoAsset, 'width' | 'height'>): string =>
  `${video.width} × ${video.height}`;

export const formatFps = (fps: number): string =>
  Number.isFinite(fps) ? `${Number(fps.toFixed(2))} fps` : '—';
