import type { SubtitleWord } from '../../../shared/subtitles';
import { parseSrtTimestamp } from './srt-time';

interface SrtCue {
  start: number;
  end: number;
  text: string;
}

const parseCueBlock = (block: string): SrtCue | null => {
  const lines = block
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    return null;
  }

  const timeLineIndex = lines.findIndex((line) => line.includes('-->'));
  if (timeLineIndex === -1) {
    return null;
  }

  const timeLine = lines[timeLineIndex] ?? '';
  const [startRaw = '', endRaw = ''] = timeLine.split('-->');
  const start = parseSrtTimestamp(startRaw.trim());
  const end = parseSrtTimestamp(endRaw.trim().split(/\s+/)[0] ?? '');
  if (start === null || end === null) {
    return null;
  }

  const text = lines
    .slice(timeLineIndex + 1)
    .join(' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\{\\[^}]+\}/g, '')
    .trim();

  if (!text) {
    return null;
  }

  return { start, end: Math.max(start, end), text };
};

/**
 * Convierte un archivo SRT en palabras con timestamps distribuidos
 * uniformemente dentro de cada cue (Whisper no interviene en este caso).
 */
export const parseSrtToWords = (content: string): SubtitleWord[] => {
  const normalized = content.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const blocks = normalized.split(/\n{2,}/);
  const words: SubtitleWord[] = [];

  for (const block of blocks) {
    const cue = parseCueBlock(block);
    if (!cue) {
      continue;
    }

    const tokens = cue.text.split(/\s+/).filter((token) => token.length > 0);
    if (tokens.length === 0) {
      continue;
    }

    const duration = Math.max(cue.end - cue.start, 0.05);
    const step = duration / tokens.length;

    tokens.forEach((token, index) => {
      const start = cue.start + step * index;
      const end = cue.start + step * (index + 1);
      words.push({
        id: crypto.randomUUID(),
        text: token,
        start: Number(start.toFixed(3)),
        end: Number(end.toFixed(3)),
      });
    });
  }

  if (words.length === 0) {
    throw new Error('El archivo SRT no contiene subtítulos válidos.');
  }

  return words;
};
