import { useState } from 'react';
import type { VideoAsset } from '../../shared/ipc';
import {
  WHISPER_MODELS,
  type WhisperModelId,
} from '../features/transcription/transcribe';
import {
  formatBytes,
  formatFps,
  formatResolution,
  formatTime,
} from '../features/video/format';
import type { TranscriptionState } from '../types/ui';

interface LeftPanelProps {
  video: VideoAsset | null;
  importing: boolean;
  hasWords: boolean;
  webgpuAvailable: boolean | null;
  transcription: TranscriptionState;
  onImportVideo: () => void;
  onImportSrt: () => void;
  onClearSubtitles: () => void;
  onTranscribe: (options: { modelId: WhisperModelId; language: 'auto' | 'es' | 'en' }) => void;
}

const isBusy = (transcription: TranscriptionState): boolean =>
  transcription.status === 'extracting' ||
  transcription.status === 'loading-model' ||
  transcription.status === 'transcribing';

/** Panel izquierdo: video importado y controles de transcripción local. */
export function LeftPanel({
  video,
  importing,
  hasWords,
  webgpuAvailable,
  transcription,
  onImportVideo,
  onImportSrt,
  onClearSubtitles,
  onTranscribe,
}: LeftPanelProps) {
  const [modelId, setModelId] = useState<WhisperModelId>(WHISPER_MODELS[0].id);
  const [language, setLanguage] = useState<'auto' | 'es' | 'en'>('auto');
  const busy = isBusy(transcription);
  const canTranscribe = video !== null && video.hasAudio && !busy && !importing;

  return (
    <aside className="flex w-72 shrink-0 flex-col overflow-y-auto border-r border-neutral-800">
      <section className="border-b border-neutral-800 p-3">
        <h2 className="pb-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
          Medios
        </h2>

        {video ? (
          <div className="rounded-md border border-neutral-800 bg-neutral-900/60 p-3">
            <p className="truncate text-xs font-medium text-neutral-100" title={video.name}>
              {video.name}
            </p>
            <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
              <div>
                <dt className="text-neutral-500">Duración</dt>
                <dd className="text-neutral-300">{formatTime(video.duration)}</dd>
              </div>
              <div>
                <dt className="text-neutral-500">Resolución</dt>
                <dd className="text-neutral-300">{formatResolution(video)}</dd>
              </div>
              <div>
                <dt className="text-neutral-500">Fotogramas</dt>
                <dd className="text-neutral-300">{formatFps(video.fps)}</dd>
              </div>
              <div>
                <dt className="text-neutral-500">Tamaño</dt>
                <dd className="text-neutral-300">{formatBytes(video.sizeBytes)}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-neutral-500">Audio</dt>
                <dd className={video.hasAudio ? 'text-neutral-300' : 'text-amber-400'}>
                  {video.hasAudio ? 'Pista de audio presente' : 'Sin pista de audio'}
                </dd>
              </div>
            </dl>
          </div>
        ) : (
          <div className="rounded-md border border-dashed border-neutral-800 p-4 text-center">
            <p className="text-xs text-neutral-400">Ningún video importado</p>
            <p className="mt-1 text-[11px] leading-relaxed text-neutral-600">
              Formatos admitidos: MP4, MOV y WebM.
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onImportVideo}
          disabled={importing}
          className="mt-3 w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-200 transition hover:border-neutral-600 hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {video ? 'Cambiar video…' : 'Importar video…'}
        </button>
      </section>

      <section className="p-3">
        <div className="flex items-center justify-between pb-2">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
            Transcripción IA
          </h2>
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
              webgpuAvailable === true
                ? 'bg-emerald-950/70 text-emerald-300'
                : webgpuAvailable === false
                  ? 'bg-neutral-800 text-neutral-400'
                  : 'bg-neutral-900 text-neutral-500'
            }`}
          >
            {webgpuAvailable === true
              ? 'WebGPU'
              : webgpuAvailable === false
                ? 'CPU / WASM'
                : 'Detectando…'}
          </span>
        </div>

        <label className="block text-[11px] text-neutral-400">
          Modelo local
          <select
            value={modelId}
            onChange={(event) => setModelId(event.target.value as WhisperModelId)}
            disabled={busy}
            className="mt-1 w-full rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1.5 text-xs text-neutral-200 outline-none focus:border-neutral-600 disabled:opacity-50"
          >
            {WHISPER_MODELS.map((model) => (
              <option key={model.id} value={model.id}>
                {model.label}
              </option>
            ))}
          </select>
        </label>

        <label className="mt-2.5 block text-[11px] text-neutral-400">
          Idioma
          <select
            value={language}
            onChange={(event) => setLanguage(event.target.value as 'auto' | 'es' | 'en')}
            disabled={busy}
            className="mt-1 w-full rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1.5 text-xs text-neutral-200 outline-none focus:border-neutral-600 disabled:opacity-50"
          >
            <option value="auto">Detectar automáticamente</option>
            <option value="es">Español</option>
            <option value="en">Inglés</option>
          </select>
        </label>

        <button
          type="button"
          onClick={() => onTranscribe({ modelId, language })}
          disabled={!canTranscribe}
          className="mt-3 w-full rounded-md bg-neutral-100 px-3 py-1.5 text-xs font-semibold text-neutral-950 transition hover:bg-white disabled:cursor-not-allowed disabled:bg-neutral-800 disabled:text-neutral-500"
        >
          {busy ? 'Transcribiendo…' : 'Transcribir con Whisper'}
        </button>

        {video && !video.hasAudio && (
          <p className="mt-2 text-[11px] leading-relaxed text-amber-400">
            Este video no tiene audio; importa un archivo SRT para añadir subtítulos.
          </p>
        )}

        {transcription.message && (
          <div className="mt-3">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span
                className={
                  transcription.status === 'error'
                    ? 'text-red-300'
                    : transcription.status === 'done'
                      ? 'text-emerald-300'
                      : 'text-neutral-400'
                }
              >
                {transcription.status === 'done' ? 'Listo' : textForStage(transcription.status)}
              </span>
              {busy && (
                <span className="text-neutral-500">
                  {Math.round(Math.max(0, Math.min(1, transcription.progress)) * 100)}%
                </span>
              )}
            </div>
            {busy && (
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-neutral-800">
                <div
                  className="h-full bg-[#B8944E] transition-all"
                  style={{ width: `${Math.round(Math.max(0.03, transcription.progress) * 100)}%` }}
                />
              </div>
            )}
            <p className="mt-1.5 break-words text-[11px] leading-relaxed text-neutral-500">
              {transcription.message}
            </p>
          </div>
        )}

        <div className="mt-4 border-t border-neutral-800 pt-3">
          <button
            type="button"
            onClick={onImportSrt}
            disabled={busy || importing}
            className="w-full rounded-md border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-200 transition hover:border-neutral-600 hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Importar subtítulos SRT…
          </button>
          {hasWords && (
            <button
              type="button"
              onClick={onClearSubtitles}
              disabled={busy}
              className="mt-2 w-full rounded-md px-3 py-1.5 text-xs text-neutral-500 transition hover:bg-neutral-900 hover:text-neutral-300 disabled:opacity-50"
            >
              Quitar subtítulos
            </button>
          )}
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-neutral-600">
          Todo el procesamiento ocurre en este equipo. La primera vez se descarga el
          modelo Whisper y queda en caché local para usarlo sin conexión.
        </p>
      </section>
    </aside>
  );
}

function textForStage(status: TranscriptionState['status']): string {
  switch (status) {
    case 'extracting':
      return 'Extrayendo audio';
    case 'loading-model':
      return 'Cargando modelo';
    case 'transcribing':
      return 'Transcribiendo';
    case 'error':
      return 'Error';
    default:
      return '';
  }
}
