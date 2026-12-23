/**
 * Modelo de subtítulos y estilo visual compartido entre el renderer,
 * el proceso principal (validación) y las composiciones de Remotion.
 */

export const ANIMATION_STYLES = [
  'karaoke',
  'word-by-word',
  'pop-in',
  'fade-in',
  'scale-in',
  'static',
] as const;

export type AnimationStyle = (typeof ANIMATION_STYLES)[number];

export const TEXT_ALIGNMENTS = ['left', 'center', 'right'] as const;
export type TextAlign = (typeof TEXT_ALIGNMENTS)[number];

export const VERTICAL_POSITIONS = ['top', 'middle', 'bottom'] as const;
export type VerticalPosition = (typeof VERTICAL_POSITIONS)[number];

export const FONT_FAMILIES = ['Montserrat', 'sans-serif', 'serif'] as const;
export type FontFamily = (typeof FONT_FAMILIES)[number];

export interface SubtitleWord {
  id: string;
  /** Texto de la palabra, sin espacios. */
  text: string;
  /** Segundo de inicio relativo al inicio del video. */
  start: number;
  /** Segundo de fin relativo al inicio del video. */
  end: number;
}

export interface SubtitleGroup {
  id: string;
  words: SubtitleWord[];
  start: number;
  end: number;
}

export interface SubtitleTrack {
  language: string;
  words: SubtitleWord[];
  groups: SubtitleGroup[];
}

export interface SubtitleStyle {
  fontFamily: FontFamily;
  fontWeight: number;
  /** Tamaño en píxeles tomando como referencia una altura de 1920 px. */
  fontSize: number;
  textColor: string;
  highlightColor: string;
  outlineColor: string;
  outlineWidth: number;
  shadowColor: string;
  shadowOpacity: number;
  shadowBlur: number;
  shadowOffset: number;
  backgroundColor: string;
  backgroundOpacity: number;
  textAlign: TextAlign;
  verticalPosition: VerticalPosition;
  animationStyle: AnimationStyle;
  animationDurationMs: number;
  wordsPerGroup: number;
}

export const DEFAULT_SUBTITLE_STYLE: SubtitleStyle = {
  fontFamily: 'Montserrat',
  fontWeight: 800,
  fontSize: 76,
  textColor: '#FFFFFF',
  highlightColor: '#B8944E',
  outlineColor: '#000000',
  outlineWidth: 7,
  shadowColor: '#000000',
  shadowOpacity: 0.65,
  shadowBlur: 10,
  shadowOffset: 5,
  backgroundColor: '#000000',
  backgroundOpacity: 0,
  textAlign: 'center',
  verticalPosition: 'bottom',
  animationStyle: 'pop-in',
  animationDurationMs: 200,
  wordsPerGroup: 4,
};

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const numberOr = (value: unknown, fallback: number, min: number, max: number): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? clamp(value, min, max)
    : fallback;

const colorOr = (value: unknown, fallback: string): string =>
  typeof value === 'string' && HEX_COLOR.test(value) ? value : fallback;

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;

/**
 * Valida y normaliza un estilo recibido por IPC o por props de Remotion.
 * Cualquier campo inválido cae a su valor por defecto.
 */
export const sanitizeSubtitleStyle = (input: unknown): SubtitleStyle => {
  const raw = isRecord(input) ? input : {};
  const d = DEFAULT_SUBTITLE_STYLE;

  return {
    fontFamily: oneOf(raw['fontFamily'], FONT_FAMILIES, d.fontFamily),
    fontWeight: Math.round(numberOr(raw['fontWeight'], d.fontWeight, 100, 900)),
    fontSize: numberOr(raw['fontSize'], d.fontSize, 16, 220),
    textColor: colorOr(raw['textColor'], d.textColor),
    highlightColor: colorOr(raw['highlightColor'], d.highlightColor),
    outlineColor: colorOr(raw['outlineColor'], d.outlineColor),
    outlineWidth: numberOr(raw['outlineWidth'], d.outlineWidth, 0, 24),
    shadowColor: colorOr(raw['shadowColor'], d.shadowColor),
    shadowOpacity: numberOr(raw['shadowOpacity'], d.shadowOpacity, 0, 1),
    shadowBlur: numberOr(raw['shadowBlur'], d.shadowBlur, 0, 60),
    shadowOffset: numberOr(raw['shadowOffset'], d.shadowOffset, 0, 40),
    backgroundColor: colorOr(raw['backgroundColor'], d.backgroundColor),
    backgroundOpacity: numberOr(raw['backgroundOpacity'], d.backgroundOpacity, 0, 1),
    textAlign: oneOf(raw['textAlign'], TEXT_ALIGNMENTS, d.textAlign),
    verticalPosition: oneOf(raw['verticalPosition'], VERTICAL_POSITIONS, d.verticalPosition),
    animationStyle: oneOf(raw['animationStyle'], ANIMATION_STYLES, d.animationStyle),
    animationDurationMs: numberOr(raw['animationDurationMs'], d.animationDurationMs, 0, 2000),
    wordsPerGroup: Math.round(numberOr(raw['wordsPerGroup'], d.wordsPerGroup, 1, 8)),
  };
};

/**
 * Agrupa palabras en bloques visibles de `wordsPerGroup` sin solapamientos.
 * Los grupos se ordenan por tiempo de inicio.
 */
export const buildSubtitleGroups = (
  words: readonly SubtitleWord[],
  wordsPerGroupInput: number,
): SubtitleGroup[] => {
  const wordsPerGroup = Math.round(clamp(wordsPerGroupInput, 1, 8));
  const sorted = words
    .filter((word) => word.text.trim().length > 0)
    .slice()
    .sort((a, b) => a.start - b.start);

  const groups: SubtitleGroup[] = [];

  for (let index = 0; index < sorted.length; index += wordsPerGroup) {
    const chunk = sorted.slice(index, index + wordsPerGroup);
    const first = chunk[0];
    const last = chunk[chunk.length - 1];
    if (!first || !last) {
      continue;
    }

    const end = Math.max(
      last.end,
      last.start + 0.12,
      ...chunk.map((word) => word.end),
    );

    groups.push({
      id: `group-${first.id}`,
      words: chunk,
      start: first.start,
      end,
    });
  }

  for (let index = 0; index < groups.length - 1; index += 1) {
    const current = groups[index];
    const next = groups[index + 1];
    if (current && next && current.end > next.start) {
      current.end = Math.max(current.start + 0.05, next.start);
    }
  }

  return groups;
};

export interface RenderRequest {
  videoId: string;
  words: SubtitleWord[];
  style: SubtitleStyle;
  width: number;
  height: number;
  fps: number;
  durationInFrames: number;
  suggestedName: string;
}

export interface RenderResult {
  canceled: boolean;
  outputPath?: string;
}

export interface RenderProgress {
  phase: 'preparing' | 'rendering' | 'done' | 'error';
  /** 0..1 */
  progress: number;
  message?: string;
}

/** Props de la composición de Remotion para renderizar subtítulos sobre video. */
export type SubtitleVideoProps = {
  videoUrl: string;
  words: SubtitleWord[];
  style: SubtitleStyle;
  width: number;
  height: number;
  fps: number;
  durationInFrames: number;
} & Record<string, unknown>;
