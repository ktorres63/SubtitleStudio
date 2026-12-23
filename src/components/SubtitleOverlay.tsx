import type { CSSProperties } from 'react';
import { useMemo } from 'react';
import {
  buildSubtitleGroups,
  type SubtitleStyle,
  type SubtitleWord,
} from '../../shared/subtitles';

interface SubtitleOverlayProps {
  /** Dimensiones reales del lienzo de video (preview o composición Remotion). */
  width: number;
  height: number;
  currentTime: number;
  words: readonly SubtitleWord[];
  style: SubtitleStyle;
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

const easeOutCubic = (t: number): number => 1 - (1 - t) ** 3;

const easeOutBack = (t: number): number => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
};

const hexToRgba = (hex: string, alpha: number): string => {
  const normalized = hex.replace('#', '');
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${clamp01(alpha)})`;
};

const resolveFontFamily = (family: SubtitleStyle['fontFamily']): string =>
  family === 'Montserrat' ? "'Montserrat', sans-serif" : family;

/**
 * Renderiza los subtítulos animados en tiempo real.
 * No depende de APIs de Remotion ni del DOM del video, por lo que se usa
 * tanto sobre el <video> del preview como dentro de la composición al exportar.
 */
export function SubtitleOverlay({ width, height, currentTime, words, style }: SubtitleOverlayProps) {
  const groups = useMemo(
    () => buildSubtitleGroups(words, style.wordsPerGroup),
    [words, style.wordsPerGroup],
  );

  const group = groups.find((item) => currentTime >= item.start && currentTime <= item.end);
  if (!group || width <= 0 || height <= 0) {
    return null;
  }

  const scale = height / 1920;
  const fontSize = style.fontSize * scale;
  const outlineWidth = style.outlineWidth * scale;
  const shadowOffset = style.shadowOffset * scale;
  const shadowBlur = style.shadowBlur * scale;
  const durationSec = Math.max(0.001, style.animationDurationMs / 1000);
  const groupProgress = clamp01((currentTime - group.start) / durationSec);

  let groupOpacity = 1;
  let groupScale = 1;

  switch (style.animationStyle) {
    case 'pop-in':
      groupOpacity = clamp01(groupProgress * 2.5);
      groupScale = 0.72 + 0.28 * easeOutBack(groupProgress);
      break;
    case 'fade-in':
      groupOpacity = easeOutCubic(groupProgress);
      break;
    case 'scale-in':
      groupOpacity = easeOutCubic(groupProgress);
      groupScale = 0.8 + 0.2 * easeOutCubic(groupProgress);
      break;
    default:
      break;
  }

  const justifyContent =
    style.textAlign === 'left' ? 'flex-start' : style.textAlign === 'right' ? 'flex-end' : 'center';

  const stageStyle: CSSProperties = {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    flexDirection: 'column',
    justifyContent:
      style.verticalPosition === 'top'
        ? 'flex-start'
        : style.verticalPosition === 'middle'
          ? 'center'
          : 'flex-end',
    paddingLeft: width * 0.045,
    paddingRight: width * 0.045,
    paddingTop: height * 0.065,
    paddingBottom: height * 0.085,
    pointerEvents: 'none',
    overflow: 'hidden',
  };

  const boxStyle: CSSProperties = {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent,
    alignItems: 'baseline',
    columnGap: fontSize * 0.26,
    rowGap: fontSize * 0.1,
    width: '100%',
    textAlign: style.textAlign,
    opacity: groupOpacity,
    transform: `scale(${groupScale})`,
    transformOrigin:
      style.verticalPosition === 'top'
        ? 'center top'
        : style.verticalPosition === 'middle'
          ? 'center center'
          : 'center bottom',
    padding:
      style.backgroundOpacity > 0
        ? `${fontSize * 0.12}px ${fontSize * 0.24}px`
        : undefined,
    borderRadius: style.backgroundOpacity > 0 ? fontSize * 0.22 : undefined,
    backgroundColor:
      style.backgroundOpacity > 0
        ? hexToRgba(style.backgroundColor, style.backgroundOpacity)
        : 'transparent',
  };

  const baseWordStyle: CSSProperties = {
    fontFamily: resolveFontFamily(style.fontFamily),
    fontWeight: style.fontWeight,
    fontSize,
    lineHeight: 1.15,
    letterSpacing: fontSize * 0.005,
    WebkitTextStrokeWidth: outlineWidth > 0 ? outlineWidth : undefined,
    WebkitTextStrokeColor: outlineWidth > 0 ? style.outlineColor : undefined,
    paintOrder: 'stroke fill',
    textShadow:
      style.shadowOpacity > 0
        ? `0px ${shadowOffset}px ${shadowBlur}px ${hexToRgba(style.shadowColor, style.shadowOpacity)}`
        : undefined,
  };

  return (
    <div style={stageStyle} data-subtitle-overlay aria-hidden="true">
      <div
        style={boxStyle}
        data-subtitle-group
        data-group-start={group.start}
        data-group-end={group.end}
      >
        {group.words.map((word) => {
          const isActive =
            style.animationStyle !== 'static' &&
            currentTime >= word.start &&
            currentTime <= Math.max(word.end, word.start + 0.001);

          let wordOpacity = 1;
          let wordScale = 1;

          if (style.animationStyle === 'word-by-word') {
            const wordProgress = clamp01((currentTime - word.start) / durationSec);
            const revealed = currentTime >= word.start;
            wordOpacity = revealed ? clamp01(wordProgress * 2.5) : 0;
            wordScale = revealed ? 0.7 + 0.3 * easeOutBack(wordProgress) : 0.65;
          }

          const wordStyle: CSSProperties = {
            ...baseWordStyle,
            display: 'inline-block',
            whiteSpace: 'nowrap',
            color: isActive ? style.highlightColor : style.textColor,
            opacity: wordOpacity,
            transform: `scale(${wordScale})`,
            transformOrigin: 'center bottom',
          };

          return (
            <span key={word.id} style={wordStyle} data-word={word.text} data-active={isActive}>
              {word.text}
            </span>
          );
        })}
      </div>
    </div>
  );
}
