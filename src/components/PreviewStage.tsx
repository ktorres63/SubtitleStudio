import type { RefObject } from 'react';
import { useMemo } from 'react';
import type { VideoAsset } from '../../shared/ipc';
import type { SubtitleStyle, SubtitleWord } from '../../shared/subtitles';
import { formatFps, formatResolution, formatTime } from '../features/video/format';
import { useElementSize } from '../hooks/useElementSize';
import { EmptyState } from './EmptyState';
import { SubtitleOverlay } from './SubtitleOverlay';

interface PreviewStageProps {
  video: VideoAsset | null;
  videoRef: RefObject<HTMLVideoElement | null>;
  currentTime: number;
  isPlaying: boolean;
  words: readonly SubtitleWord[];
  style: SubtitleStyle;
  onTogglePlay: () => void;
  onPlayingChange: (playing: boolean) => void;
  onTimeUpdate: (time: number) => void;
  onError: (message: string) => void;
}

/** Área central: video real con subtítulos animados superpuestos y transporte. */
export function PreviewStage({
  video,
  videoRef,
  currentTime,
  isPlaying,
  words,
  style,
  onTogglePlay,
  onPlayingChange,
  onTimeUpdate,
  onError,
}: PreviewStageProps) {
  const { ref: stageRef, size: stageSize } = useElementSize<HTMLDivElement>();

  const fit = useMemo(() => {
    if (!video || stageSize.width <= 0 || stageSize.height <= 0) {
      return { width: 0, height: 0 };
    }
    const availableWidth = Math.max(80, stageSize.width - 48);
    const availableHeight = Math.max(80, stageSize.height - 40);
    const ratio = video.width / video.height;
    let width = availableWidth;
    let height = width / ratio;
    if (height > availableHeight) {
      height = availableHeight;
      width = height * ratio;
    }
    return { width: Math.round(width), height: Math.round(height) };
  }, [video, stageSize.width, stageSize.height]);

  return (
    <>
      <div
        ref={stageRef}
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_center,#171717_0%,#0a0a0a_70%)] p-5"
      >
        {video ? (
          <div
            className="relative overflow-hidden rounded-lg border border-neutral-800 bg-black shadow-2xl"
            style={
              fit.width > 0 && fit.height > 0
                ? { width: fit.width, height: fit.height }
                : {
                    aspectRatio: `${video.width} / ${video.height}`,
                    maxWidth: '100%',
                    maxHeight: '100%',
                    width: '100%',
                  }
            }
          >
            <video
              ref={videoRef}
              src={video.url}
              className="h-full w-full bg-black object-contain"
              playsInline
              preload="auto"
              onPlay={() => onPlayingChange(true)}
              onPause={() => onPlayingChange(false)}
              onEnded={() => onPlayingChange(false)}
              onTimeUpdate={(event) => onTimeUpdate(event.currentTarget.currentTime)}
              onError={() =>
                onError('No se pudo reproducir el video. Comprueba que el códec sea compatible.')
              }
            />
            {fit.width > 0 && fit.height > 0 && (
              <SubtitleOverlay
                width={fit.width}
                height={fit.height}
                currentTime={currentTime}
                words={words}
                style={style}
              />
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-6">
            <EmptyState
              title="Importa un video para comenzar"
              description="Importa un archivo MP4, MOV o WebM. Podrás transcribirlo localmente con Whisper, ajustar los subtítulos y exportar el resultado."
            />
            <ol className="flex items-center gap-2 text-[11px] text-neutral-600">
              {['Importar video', 'Transcribir', 'Estilizar', 'Exportar MP4'].map((step, index) => (
                <li key={step} className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full border border-neutral-700 text-[10px] text-neutral-400">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                  {index < 3 && (
                    <span className="text-neutral-700" aria-hidden="true">
                      ·
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      <div className="flex h-12 shrink-0 items-center justify-between border-t border-neutral-800 px-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onTogglePlay}
            disabled={!video}
            aria-label={isPlaying ? 'Pausar video' : 'Reproducir video'}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-100 text-neutral-950 transition hover:bg-white disabled:cursor-not-allowed disabled:bg-neutral-800 disabled:text-neutral-500"
          >
            {isPlaying ? (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="ml-0.5 h-4 w-4" fill="currentColor" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </button>
          <span className="font-mono text-xs tabular-nums text-neutral-300">
            {formatTime(currentTime)} <span className="text-neutral-600">/</span>{' '}
            {video ? formatTime(video.duration) : '0:00'}
          </span>
        </div>

        {video && (
          <div className="flex items-center gap-3 text-[11px] text-neutral-500">
            <span>{formatResolution(video)}</span>
            <span aria-hidden="true">·</span>
            <span>{formatFps(video.fps)}</span>
            {words.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{words.length} palabras</span>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
