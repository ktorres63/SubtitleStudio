import { useState } from 'react';
import type { SubtitleStyle, SubtitleWord } from '../../shared/subtitles';
import { StylePanel } from './StylePanel';
import { TranscriptEditor } from './TranscriptEditor';

interface RightPanelProps {
  style: SubtitleStyle;
  onStyleChange: (patch: Partial<SubtitleStyle>) => void;
  onResetStyle: () => void;
  words: readonly SubtitleWord[];
  onUpdateWord: (
    id: string,
    patch: Partial<Pick<SubtitleWord, 'text' | 'start' | 'end'>>,
  ) => void;
  onDeleteWord: (id: string) => void;
  onSeek: (time: number) => void;
}

type Tab = 'style' | 'words';

/** Panel derecho con pestañas de estilo y edición de palabras. */
export function RightPanel({
  style,
  onStyleChange,
  onResetStyle,
  words,
  onUpdateWord,
  onDeleteWord,
  onSeek,
}: RightPanelProps) {
  const [tab, setTab] = useState<Tab>('style');

  const tabClass = (value: Tab): string =>
    `flex-1 border-b-2 px-3 py-2.5 text-[11px] font-medium transition ${
      tab === value
        ? 'border-[#B8944E] text-neutral-100'
        : 'border-transparent text-neutral-500 hover:text-neutral-300'
    }`;

  return (
    <aside className="flex w-[340px] shrink-0 flex-col border-l border-neutral-800">
      <div className="flex shrink-0 border-b border-neutral-800">
        <button type="button" onClick={() => setTab('style')} className={tabClass('style')}>
          Estilo
        </button>
        <button type="button" onClick={() => setTab('words')} className={tabClass('words')}>
          Palabras
          {words.length > 0 && (
            <span className="ml-1.5 rounded bg-neutral-800 px-1.5 py-0.5 text-[10px] text-neutral-400">
              {words.length}
            </span>
          )}
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === 'style' ? (
          <StylePanel style={style} onChange={onStyleChange} onReset={onResetStyle} />
        ) : (
          <TranscriptEditor
            words={words}
            style={style}
            onUpdateWord={onUpdateWord}
            onDeleteWord={onDeleteWord}
            onSeek={onSeek}
          />
        )}
      </div>
    </aside>
  );
}
