import { useMemo, useRef } from 'react';
import {
  buildSubtitleGroups,
  type SubtitleWord,
} from '../../shared/subtitles';
import { formatTime } from '../features/video/format';

interface TimelineProps {
  duration: number;
  currentTime: number;
  words: readonly SubtitleWord[];
  wordsPerGroup: number;
  onSeek: (time: number) => void;
}

/** Línea de tiempo con marcadores de grupos de subtítulos y cabezal de reproducción. */
export function Timeline({ duration, currentTime, words, wordsPerGroup, onSeek }: TimelineProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);

  const groups = useMemo(
    () => buildSubtitleGroups(words, wordsPerGroup),
    [words, wordsPerGroup],
  );

  const safeDuration = Math.max(duration, 0.001);
  const progress = Math.min(1, Math.max(0, currentTime / safeDuration));

  const seekFromClientX = (clientX: number): void => {
    const track = trackRef.current;
    if (!track || duration <= 0) {
      return;
    }
    const rect = track.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    onSeek(ratio * duration);
  };

  return (
    <section className="shrink-0 border-t border-neutral-800 bg-neutral-950/60 px-4 py-3">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
          Línea de tiempo
        </h2>
        <span className="font-mono text-[11px] tabular-nums text-neutral-500">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
      </div>

      <div
        ref={trackRef}
        role="slider"
        aria-label="Posición del video"
        aria-valuemin={0}
        aria-valuemax={Math.max(0, duration)}
        aria-valuenow={currentTime}
        tabIndex={0}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          seekFromClientX(event.clientX);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            seekFromClientX(event.clientX);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') {
            onSeek(Math.min(duration, currentTime + 1));
          } else if (event.key === 'ArrowLeft') {
            onSeek(Math.max(0, currentTime - 1));
          }
        }}
        className="relative h-14 cursor-pointer touch-none select-none overflow-hidden rounded-md border border-neutral-800 bg-neutral-900/80"
      >
        {[0.25, 0.5, 0.75].map((tick) => (
          <span
            key={tick}
            className="absolute bottom-0 top-0 w-px bg-neutral-800"
            style={{ left: `${tick * 100}%` }}
            aria-hidden="true"
          />
        ))}

        {groups.map((group, index) => {
          const left = (group.start / safeDuration) * 100;
          const width = Math.max(0.4, ((group.end - group.start) / safeDuration) * 100);
          const active = currentTime >= group.start && currentTime <= group.end;
          return (
            <div
              key={group.id}
              className={`pointer-events-none absolute top-2 z-10 flex h-6 items-center overflow-hidden rounded px-1.5 text-[10px] font-medium ${
                active
                  ? 'bg-[#B8944E] text-neutral-950'
                  : 'bg-[#B8944E]/25 text-[#e3c98f]'
              }`}
              style={{ left: `${left}%`, width: `${width}%` }}
              title={`Grupo ${index + 1}: ${formatTime(group.start)} – ${formatTime(group.end)}`}
            >
              <span className="truncate">{group.words.map((word) => word.text).join(' ')}</span>
            </div>
          );
        })}

        <div
          className="pointer-events-none absolute bottom-0 top-0 z-20 w-0.5 bg-white"
          style={{ left: `${progress * 100}%` }}
          aria-hidden="true"
        />

        {words.length === 0 && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] text-neutral-600">
            Los grupos de subtítulos sincronizados aparecerán aquí
          </span>
        )}
      </div>
    </section>
  );
}
