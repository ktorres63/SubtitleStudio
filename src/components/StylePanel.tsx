import {
  ANIMATION_STYLES,
  FONT_FAMILIES,
  TEXT_ALIGNMENTS,
  VERTICAL_POSITIONS,
  type AnimationStyle,
  type FontFamily,
  type SubtitleStyle,
  type TextAlign,
  type VerticalPosition,
} from '../../shared/subtitles';

interface StylePanelProps {
  style: SubtitleStyle;
  onChange: (patch: Partial<SubtitleStyle>) => void;
  onReset: () => void;
}

const ANIMATION_LABELS: Record<AnimationStyle, string> = {
  karaoke: 'Karaoke (resaltado)',
  'word-by-word': 'Palabra por palabra',
  'pop-in': 'Pop-in',
  'fade-in': 'Fade-in',
  'scale-in': 'Scale-in',
  static: 'Estático',
};

const FONT_LABELS: Record<FontFamily, string> = {
  Montserrat: 'Montserrat ExtraBold',
  'sans-serif': 'Sistema (sans-serif)',
  serif: 'Serif',
};

const ALIGN_LABELS: Record<TextAlign, string> = {
  left: 'Izquierda',
  center: 'Centro',
  right: 'Derecha',
};

const POSITION_LABELS: Record<VerticalPosition, string> = {
  top: 'Arriba',
  middle: 'Medio',
  bottom: 'Abajo',
};

function RangeField({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="flex items-center justify-between text-[11px]">
        <span className="text-neutral-400">{label}</span>
        <span className="font-mono text-neutral-500">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1 w-full accent-[#B8944E]"
      />
    </label>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-2">
      <span className="text-[11px] text-neutral-400">{label}</span>
      <span className="flex items-center gap-2">
        <span className="font-mono text-[10px] uppercase text-neutral-500">{value}</span>
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          className="h-6 w-8 cursor-pointer rounded border border-neutral-700 bg-transparent p-0"
        />
      </span>
    </label>
  );
}

function SelectField<T extends string>({
  label,
  value,
  options,
  labels,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  labels: Record<T, string>;
  onChange: (value: T) => void;
}) {
  return (
    <label className="block text-[11px] text-neutral-400">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="mt-1 w-full rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1.5 text-xs text-neutral-200 outline-none focus:border-neutral-600"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {labels[option]}
          </option>
        ))}
      </select>
    </label>
  );
}

function Segmented<T extends string>({
  label,
  value,
  options,
  labels,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  labels: Record<T, string>;
  onChange: (value: T) => void;
}) {
  return (
    <div>
      <span className="mb-1 block text-[11px] text-neutral-400">{label}</span>
      <div className="flex overflow-hidden rounded-md border border-neutral-800">
        {options.map((option) => {
          const active = option === value;
          return (
            <button
              key={option}
              type="button"
              onClick={() => onChange(option)}
              className={`flex-1 px-2 py-1.5 text-[11px] transition ${
                active
                  ? 'bg-neutral-700 text-neutral-100'
                  : 'bg-neutral-900 text-neutral-500 hover:bg-neutral-800 hover:text-neutral-300'
              }`}
            >
              {labels[option]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Panel derecho (pestaña Estilo): personalización visual de los subtítulos. */
export function StylePanel({ style, onChange, onReset }: StylePanelProps) {
  return (
    <div className="space-y-4 p-3">
      <section className="space-y-2.5">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
          Tipografía
        </h3>
        <SelectField
          label="Fuente"
          value={style.fontFamily}
          options={FONT_FAMILIES}
          labels={FONT_LABELS}
          onChange={(fontFamily) => onChange({ fontFamily })}
        />
        <label className="block text-[11px] text-neutral-400">
          Grosor
          <select
            value={style.fontWeight}
            onChange={(event) => onChange({ fontWeight: Number(event.target.value) })}
            className="mt-1 w-full rounded-md border border-neutral-800 bg-neutral-900 px-2 py-1.5 text-xs text-neutral-200 outline-none focus:border-neutral-600"
          >
            {[400, 600, 700, 800, 900].map((weight) => (
              <option key={weight} value={weight}>
                {weight}
              </option>
            ))}
          </select>
        </label>
        <RangeField
          label="Tamaño"
          value={style.fontSize}
          display={`${style.fontSize} px`}
          min={24}
          max={140}
          step={2}
          onChange={(fontSize) => onChange({ fontSize })}
        />
      </section>

      <section className="space-y-2.5 border-t border-neutral-800 pt-4">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
          Colores
        </h3>
        <ColorField
          label="Texto"
          value={style.textColor}
          onChange={(textColor) => onChange({ textColor })}
        />
        <ColorField
          label="Resaltado"
          value={style.highlightColor}
          onChange={(highlightColor) => onChange({ highlightColor })}
        />
        <ColorField
          label="Contorno"
          value={style.outlineColor}
          onChange={(outlineColor) => onChange({ outlineColor })}
        />
        <RangeField
          label="Grosor del contorno"
          value={style.outlineWidth}
          display={`${style.outlineWidth} px`}
          min={0}
          max={20}
          step={1}
          onChange={(outlineWidth) => onChange({ outlineWidth })}
        />
      </section>

      <section className="space-y-2.5 border-t border-neutral-800 pt-4">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
          Sombra
        </h3>
        <ColorField
          label="Color"
          value={style.shadowColor}
          onChange={(shadowColor) => onChange({ shadowColor })}
        />
        <RangeField
          label="Opacidad"
          value={style.shadowOpacity}
          display={style.shadowOpacity.toFixed(2)}
          min={0}
          max={1}
          step={0.05}
          onChange={(shadowOpacity) => onChange({ shadowOpacity })}
        />
        <RangeField
          label="Difuminado"
          value={style.shadowBlur}
          display={`${style.shadowBlur} px`}
          min={0}
          max={40}
          step={1}
          onChange={(shadowBlur) => onChange({ shadowBlur })}
        />
        <RangeField
          label="Desplazamiento"
          value={style.shadowOffset}
          display={`${style.shadowOffset} px`}
          min={0}
          max={20}
          step={1}
          onChange={(shadowOffset) => onChange({ shadowOffset })}
        />
      </section>

      <section className="space-y-2.5 border-t border-neutral-800 pt-4">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
          Fondo y posición
        </h3>
        <ColorField
          label="Color de fondo"
          value={style.backgroundColor}
          onChange={(backgroundColor) => onChange({ backgroundColor })}
        />
        <RangeField
          label="Opacidad del fondo"
          value={style.backgroundOpacity}
          display={style.backgroundOpacity.toFixed(2)}
          min={0}
          max={1}
          step={0.05}
          onChange={(backgroundOpacity) => onChange({ backgroundOpacity })}
        />
        <Segmented
          label="Alineación horizontal"
          value={style.textAlign}
          options={TEXT_ALIGNMENTS}
          labels={ALIGN_LABELS}
          onChange={(textAlign) => onChange({ textAlign })}
        />
        <Segmented
          label="Posición vertical"
          value={style.verticalPosition}
          options={VERTICAL_POSITIONS}
          labels={POSITION_LABELS}
          onChange={(verticalPosition) => onChange({ verticalPosition })}
        />
      </section>

      <section className="space-y-2.5 border-t border-neutral-800 pt-4">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
          Animación y agrupación
        </h3>
        <SelectField
          label="Estilo de animación"
          value={style.animationStyle}
          options={ANIMATION_STYLES}
          labels={ANIMATION_LABELS}
          onChange={(animationStyle) => onChange({ animationStyle })}
        />
        <RangeField
          label="Duración de la animación"
          value={style.animationDurationMs}
          display={`${style.animationDurationMs} ms`}
          min={0}
          max={1000}
          step={20}
          onChange={(animationDurationMs) => onChange({ animationDurationMs })}
        />
        <RangeField
          label="Palabras por grupo"
          value={style.wordsPerGroup}
          display={`${style.wordsPerGroup}`}
          min={1}
          max={8}
          step={1}
          onChange={(wordsPerGroup) => onChange({ wordsPerGroup })}
        />
      </section>

      <button
        type="button"
        onClick={onReset}
        className="w-full rounded-md border border-neutral-800 px-3 py-1.5 text-[11px] text-neutral-400 transition hover:border-neutral-700 hover:bg-neutral-900 hover:text-neutral-200"
      >
        Restablecer estilo predeterminado
      </button>
    </div>
  );
}
