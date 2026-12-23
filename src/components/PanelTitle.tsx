interface PanelTitleProps {
  children: string;
}

/** Encabezado pequeño y consistente para los paneles de la interfaz. */
export function PanelTitle({ children }: PanelTitleProps) {
  return (
    <h2 className="px-3 pb-2 pt-3 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
      {children}
    </h2>
  );
}
