import { useMemo } from 'react';
import {
  buildSubtitleGroups,
  type SubtitleStyle,
  type SubtitleWord,
} from '../../shared/subtitles';
import { formatPreciseTime, formatTime } from '../features/video/format';
import { EmptyState } from './EmptyState';

interface TranscriptEditorProps {
  words: readonly SubtitleWord[];
  style: SubtitleStyle;
  onUpdateWord: (
    id: string,
    patch: Partial<Pick<SubtitleWord, 'text' | 'start' | 'end'>>,
  ) => void;
  onDeleteWord: (id: string) => void;
  onSeek: (time: number) => void;
}

/** Editor de palabras: texto y tiempos editables agrupados como se verán. */
export function TranscriptEditor({
  words,
  style,
  onUpdateWord,
  onDeleteWord,
  onSeek,
}: TranscriptEditorProps) {
  const groups = useMemo(
    () => buildSubtitleGroups(words, style.wordsPerGroup),
    [words, style.wordsPerGroup],
  );

  if (words.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <EmptyState
          title="Sin subtítulos"
          description="Transcribe el audio con Whisper o importa un archivo SRT. Después podrás corregir el texto y los tiempos de cada palabra aquí."
        />
      </div>
    );
  }

  return (
    <div className="space-y-3 p-3">
      <p className="text-[11px] leading-relaxed text-neutral-500">
        Edita el texto o los tiempos de cada palabra. Los grupos se recalculan
        automáticamente según «Palabras por grupo».
      </p>

      {groups.map((group, groupIndex) => (
        <section
          key={group.id}
          className="overflow-hidden rounded-md border border-neutral-800 bg-neutral-900/40"
        >
          <button
            type="button"
            onClick={() => onSeek(group.start)}
            className="flex w-full items-center justify-between border-b border-neutral-800 bg-neutral-900 px-2.5 py-1.5 text-left text-[11px] text-neutral-400 transition hover:bg-neutral-800 hover:text-neutral-200"
            title="Ir a este grupo"
          >
            <span className="font-medium text-neutral-300">Grupo {groupIndex + 1}</span>
            <span className="font-mono text-[10px] tabular-nums text-neutral-500">
              {formatTime(group.start)} – {formatTime(group.end)}
            </span>
          </button>

          <ul className="divide-y divide-neutral-800/70">
            {group.words.map((word) => (
              <li key={word.id} className="flex items-center gap-1.5 px-2 py-1.5">
                <input
                  type="text"
                  value={word.text}
                  aria-label={`Texto de la palabra ${word.text}`}
                  onChange={(event) => onUpdateWord(word.id, { text: event.target.value })}
                  className="min-w-0 flex-1 rounded border border-neutral-800 bg-neutral-900 px-1.5 py-1 text-[11px] text-neutral-200 outline-none focus:border-neutral-600"
                />
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={Number(word.start.toFixed(2))}
                  aria-label={`Inicio de ${word.text}`}
                  title="Inicio (segundos)"
                  onChange={(event) => {
                    const value = event.target.valueAsNumber;
                    if (Number.isFinite(value)) {
                      onUpdateWord(word.id, { start: Math.max(0, value) });
                    }
                  }}
                  className="w-[58px] rounded border border-neutral-800 bg-neutral-900 px-1.5 py-1 font-mono text-[10px] text-neutral-300 outline-none focus:border-neutral-600"
                />
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={Number(word.end.toFixed(2))}
                  aria-label={`Fin de ${word.text}`}
                  title="Fin (segundos)"
                  onChange={(event) => {
                    const value = event.target.valueAsNumber;
                    if (Number.isFinite(value)) {
                      onUpdateWord(word.id, { end: Math.max(0, value) });
                    }
                  }}
                  className="w-[58px] rounded border border-neutral-800 bg-neutral-900 px-1.5 py-1 font-mono text-[10px] text-neutral-300 outline-none focus:border-neutral-600"
                />
                <button
                  type="button"
                  onClick={() => onDeleteWord(word.id)}
                  aria-label={`Eliminar ${word.text}`}
                  title="Eliminar palabra"
                  className="shrink-0 rounded px-1.5 py-1 text-xs leading-none text-neutral-600 transition hover:bg-red-950/50 hover:text-red-300"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className="pb-2 text-center text-[10px] text-neutral-600">
        {words.length} palabras · referencia {formatPreciseTime(wordSeconds(words))} s
      </p>
    </div>
  );
}

const wordSeconds = (words: readonly SubtitleWord[]): number =>
  words.reduce((max, word) => Math.max(max, word.end), 0);
