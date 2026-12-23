import { useCallback, useEffect, useRef, useState } from 'react';
import type { VideoAsset } from '../shared/ipc';
import {
  DEFAULT_SUBTITLE_STYLE,
  type SubtitleStyle,
  type SubtitleWord,
} from '../shared/subtitles';
import { LeftPanel } from './components/LeftPanel';
import { PreviewStage } from './components/PreviewStage';
import { RightPanel } from './components/RightPanel';
import { StatusBar } from './components/StatusBar';
import { Timeline } from './components/Timeline';
import { TopBar } from './components/TopBar';
import { parseSrtToWords } from './features/subtitles/srt';
import {
  hasWebGpu,
  transcribeAudio,
  type WhisperModelId,
} from './features/transcription/transcribe';
import {
  getErrorMessage,
  type ExportState,
  type TranscriptionState,
} from './types/ui';

const IDLE_TRANSCRIPTION: TranscriptionState = { status: 'idle', progress: 0, message: '' };
const IDLE_EXPORT: ExportState = { status: 'idle', progress: 0, message: '' };

export function App() {
  const [video, setVideo] = useState<VideoAsset | null>(null);
  const [words, setWords] = useState<SubtitleWord[]>([]);
  const [style, setStyle] = useState<SubtitleStyle>(DEFAULT_SUBTITLE_STYLE);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [importing, setImporting] = useState(false);
  const [transcription, setTranscription] = useState<TranscriptionState>(IDLE_TRANSCRIPTION);
  const [exportState, setExportState] = useState<ExportState>(IDLE_EXPORT);
  const [error, setError] = useState<string | null>(null);
  const [webgpuAvailable, setWebgpuAvailable] = useState<boolean | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    void hasWebGpu()
      .then((available) => {
        if (!cancelled) {
          setWebgpuAvailable(available);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setWebgpuAvailable(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const bridge = window.subtitleStudio;
    if (!bridge) {
      return;
    }
    bridge.onRenderProgress((progress) => {
      setExportState((previous) => {
        if (progress.phase === 'done') {
          return {
            status: 'done',
            progress: 1,
            message: progress.message ?? 'Video exportado correctamente.',
            outputPath: previous.outputPath,
          };
        }
        if (progress.phase === 'error') {
          return {
            status: 'error',
            progress: 0,
            message: progress.message ?? 'Error al exportar el video.',
            error: progress.message,
          };
        }
        return {
          status: progress.phase === 'preparing' ? 'preparing' : 'rendering',
          progress: progress.progress,
          message: progress.message ?? previous.message,
        };
      });
    });
  }, []);

  // Mientras se reproduce, sincroniza el tiempo a 60 fps para animar palabras.
  useEffect(() => {
    if (!isPlaying) {
      return;
    }
    let frame = 0;
    const tick = (): void => {
      const videoEl = videoRef.current;
      if (videoEl) {
        setCurrentTime(videoEl.currentTime);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isPlaying]);

  const handleTogglePlay = useCallback(() => {
    const videoEl = videoRef.current;
    if (!videoEl) {
      return;
    }
    if (videoEl.paused) {
      if (videoEl.ended) {
        videoEl.currentTime = 0;
      }
      void videoEl.play().catch((playError: unknown) => {
        setError(getErrorMessage(playError));
      });
    } else {
      videoEl.pause();
    }
  }, []);

  const handleSeek = useCallback(
    (time: number) => {
      const videoEl = videoRef.current;
      const duration = video?.duration ?? 0;
      const clamped = Math.min(Math.max(0, duration), Math.max(0, time));
      if (videoEl) {
        videoEl.currentTime = clamped;
      }
      setCurrentTime(clamped);
    },
    [video],
  );

  const applyVideoAsset = useCallback((asset: VideoAsset) => {
    setVideo(asset);
    setWords([]);
    setCurrentTime(0);
    setIsPlaying(false);
    setTranscription(IDLE_TRANSCRIPTION);
    setExportState(IDLE_EXPORT);
    setError(null);
  }, []);

  // Si la app se abrió con un video como argumento (o desde el gestor de archivos).
  useEffect(() => {
    let cancelled = false;
    const bridge = window.subtitleStudio;
    if (!bridge) {
      return;
    }
    void bridge.openInitialVideo()
      .then((asset) => {
        if (!cancelled && asset) {
          applyVideoAsset(asset);
        }
      })
      .catch(() => {
        // Sin video inicial: se muestra el estado vacío.
      });
    return () => {
      cancelled = true;
    };
  }, [applyVideoAsset]);

  const handleImportVideo = useCallback(async () => {
    setError(null);
    setImporting(true);
    try {
      const asset = await window.subtitleStudio.importVideo();
      if (!asset) {
        return;
      }
      applyVideoAsset(asset);
    } catch (importError) {
      setError(getErrorMessage(importError));
    } finally {
      setImporting(false);
    }
  }, [applyVideoAsset]);

  const handleTranscribe = useCallback(
    async (options: { modelId: WhisperModelId; language: 'auto' | 'es' | 'en' }) => {
      if (!video) {
        return;
      }
      if (!video.hasAudio) {
        setError('El video no tiene pista de audio para transcribir.');
        return;
      }

      setError(null);
      setTranscription({
        status: 'extracting',
        progress: 0.02,
        message: 'Extrayendo audio del video…',
      });

      try {
        const { audioUrl } = await window.subtitleStudio.extractAudio(video.id);
        setTranscription({
          status: 'loading-model',
          progress: 0.05,
          message: 'Preparando Whisper…',
        });

        const result = await transcribeAudio({
          audioUrl,
          modelId: options.modelId,
          language: options.language,
          onProgress: (update) => {
            setTranscription((previous) => ({
              status: update.stage === 'transcribing' ? 'transcribing' : 'loading-model',
              progress: update.progress,
              message: update.message,
              device: previous.device,
            }));
          },
        });

        setWords(result.words);
        setCurrentTime(0);
        setTranscription({
          status: 'done',
          progress: 1,
          message: `${result.words.length} palabras transcritas ${
            result.device === 'webgpu' ? 'con WebGPU' : 'en CPU (WASM)'
          }. Revisa el texto y los tiempos en la pestaña «Palabras».`,
          device: result.device,
        });
      } catch (transcribeError) {
        const message = getErrorMessage(transcribeError);
        setTranscription({ status: 'error', progress: 0, message, error: message });
      }
    },
    [video],
  );

  const handleImportSrt = useCallback(async () => {
    setError(null);
    try {
      const file = await window.subtitleStudio.importSrt();
      if (!file) {
        return;
      }
      const parsed = parseSrtToWords(file.content);
      setWords(parsed);
      setCurrentTime(0);
      setTranscription({
        status: 'done',
        progress: 1,
        message: `SRT importado (${file.name}): ${parsed.length} palabras.`,
      });
    } catch (srtError) {
      setError(getErrorMessage(srtError));
    }
  }, []);

  const handleClearSubtitles = useCallback(() => {
    setWords([]);
    setTranscription(IDLE_TRANSCRIPTION);
  }, []);

  const handleExport = useCallback(async () => {
    if (!video || exportState.status === 'preparing' || exportState.status === 'rendering') {
      return;
    }

    setError(null);
    setExportState({ status: 'preparing', progress: 0, message: 'Preparando la exportación…' });

    try {
      const fps = Math.min(60, Math.max(1, Math.round(video.fps)));
      const width = video.width % 2 === 0 ? video.width : video.width - 1;
      const height = video.height % 2 === 0 ? video.height : video.height - 1;
      const result = await window.subtitleStudio.renderVideo({
        videoId: video.id,
        words,
        style,
        width,
        height,
        fps,
        durationInFrames: Math.max(1, Math.ceil(video.duration * fps)),
        suggestedName: video.name,
      });

      if (result.canceled) {
        setExportState(IDLE_EXPORT);
        return;
      }

      setExportState({
        status: 'done',
        progress: 1,
        message: 'Video exportado correctamente.',
        outputPath: result.outputPath,
      });
    } catch (exportError) {
      const message = getErrorMessage(exportError);
      setExportState({ status: 'error', progress: 0, message, error: message });
    }
  }, [video, words, style, exportState.status]);

  const handleUpdateWord = useCallback(
    (id: string, patch: Partial<Pick<SubtitleWord, 'text' | 'start' | 'end'>>) => {
      setWords((previous) =>
        previous.map((word) => {
          if (word.id !== id) {
            return word;
          }
          const nextText = patch.text !== undefined ? patch.text.slice(0, 120) : word.text;
          const nextStart = patch.start !== undefined && Number.isFinite(patch.start)
            ? Math.max(0, patch.start)
            : word.start;
          const rawEnd = patch.end !== undefined && Number.isFinite(patch.end)
            ? Math.max(0, patch.end)
            : word.end;
          return {
            ...word,
            text: nextText,
            start: Number(nextStart.toFixed(3)),
            end: Number(Math.max(nextStart + 0.02, rawEnd).toFixed(3)),
          };
        }),
      );
    },
    [],
  );

  const handleDeleteWord = useCallback((id: string) => {
    setWords((previous) => previous.filter((word) => word.id !== id));
  }, []);

  const handleStyleChange = useCallback((patch: Partial<SubtitleStyle>) => {
    setStyle((previous) => ({ ...previous, ...patch }));
  }, []);

  const exportInProgress =
    exportState.status === 'preparing' || exportState.status === 'rendering';

  return (
    <div className="flex h-full flex-col bg-neutral-950 text-neutral-100">
      <TopBar
        videoName={video?.name ?? null}
        importing={importing}
        canExport={video !== null}
        exportInProgress={exportInProgress}
        exportProgress={exportState.progress}
        onImport={() => void handleImportVideo()}
        onExport={() => void handleExport()}
      />

      {error && (
        <div className="flex items-start justify-between gap-4 border-b border-red-900/60 bg-red-950/40 px-4 py-2 text-xs text-red-200">
          <span className="break-words">{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="shrink-0 text-red-300/70 transition hover:text-red-100"
          >
            Cerrar
          </button>
        </div>
      )}

      {exportState.status !== 'idle' && (
        <ExportBanner state={exportState} onDismiss={() => setExportState(IDLE_EXPORT)} />
      )}

      <div className="flex min-h-0 flex-1">
        <LeftPanel
          video={video}
          importing={importing}
          hasWords={words.length > 0}
          webgpuAvailable={webgpuAvailable}
          transcription={transcription}
          onImportVideo={() => void handleImportVideo()}
          onImportSrt={() => void handleImportSrt()}
          onClearSubtitles={handleClearSubtitles}
          onTranscribe={(options) => void handleTranscribe(options)}
        />

        <main className="flex min-w-0 flex-1 flex-col">
          <PreviewStage
            video={video}
            videoRef={videoRef}
            currentTime={currentTime}
            isPlaying={isPlaying}
            words={words}
            style={style}
            onTogglePlay={handleTogglePlay}
            onPlayingChange={setIsPlaying}
            onTimeUpdate={(time) => setCurrentTime(time)}
            onError={setError}
          />
          <Timeline
            duration={video?.duration ?? 0}
            currentTime={currentTime}
            words={words}
            wordsPerGroup={style.wordsPerGroup}
            onSeek={handleSeek}
          />
        </main>

        <RightPanel
          style={style}
          onStyleChange={handleStyleChange}
          onResetStyle={() => setStyle(DEFAULT_SUBTITLE_STYLE)}
          words={words}
          onUpdateWord={handleUpdateWord}
          onDeleteWord={handleDeleteWord}
          onSeek={handleSeek}
        />
      </div>

      <StatusBar />
    </div>
  );
}

function ExportBanner({
  state,
  onDismiss,
}: {
  state: ExportState;
  onDismiss: () => void;
}) {
  if (state.status === 'preparing' || state.status === 'rendering') {
    const percent = Math.round(Math.max(0, Math.min(1, state.progress)) * 100);
    return (
      <div className="flex items-center justify-between gap-4 border-b border-[#B8944E]/30 bg-[#B8944E]/10 px-4 py-2 text-xs text-[#e3c98f]">
        <div className="flex min-w-0 items-center gap-3">
          <span className="truncate">{state.message || 'Renderizando video…'}</span>
          <span className="h-1.5 w-40 shrink-0 overflow-hidden rounded-full bg-neutral-800">
            <span
              className="block h-full bg-[#B8944E] transition-all"
              style={{ width: `${Math.max(3, percent)}%` }}
            />
          </span>
        </div>
        <span className="font-mono text-[11px] tabular-nums">{percent}%</span>
      </div>
    );
  }

  if (state.status === 'done') {
    return (
      <div className="flex items-center justify-between gap-4 border-b border-emerald-900/60 bg-emerald-950/40 px-4 py-2 text-xs text-emerald-200">
        <span className="break-all">
          Video exportado: <span className="font-mono">{state.outputPath}</span>
        </span>
        <button
          type="button"
          onClick={onDismiss}
          className="shrink-0 text-emerald-300/70 transition hover:text-emerald-100"
        >
          Cerrar
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-start justify-between gap-4 border-b border-red-900/60 bg-red-950/40 px-4 py-2 text-xs text-red-200">
      <span className="break-words">{state.message || state.error || 'Error al exportar.'}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 text-red-300/70 transition hover:text-red-100"
      >
        Cerrar
      </button>
    </div>
  );
}
