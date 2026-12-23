interface TopBarProps {
  videoName: string | null;
  importing: boolean;
  canExport: boolean;
  exportInProgress: boolean;
  exportProgress: number;
  onImport: () => void;
  onExport: () => void;
}

/** Barra superior: identidad de la app, proyecto y acciones principales. */
export function TopBar({
  videoName,
  importing,
  canExport,
  exportInProgress,
  exportProgress,
  onImport,
  onExport,
}: TopBarProps) {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-neutral-800 px-4">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex shrink-0 items-center gap-2.5">
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
            <rect width="24" height="24" rx="6" fill="#18181b" />
            <rect x="7" y="10" width="10" height="2" rx="1" fill="#fafafa" />
            <rect x="5" y="14" width="6" height="2" rx="1" fill="#B8944E" />
            <rect x="12" y="14" width="7" height="2" rx="1" fill="#3f3f46" />
          </svg>
          <h1 className="text-sm font-semibold tracking-wide">Subtitle Studio</h1>
        </div>
        <span className="h-4 w-px bg-neutral-800" aria-hidden="true" />
        <span className="truncate text-xs text-neutral-400">
          {videoName ?? 'Proyecto sin título'}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onImport}
          disabled={importing}
          className="rounded-md border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-200 transition hover:border-neutral-600 hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {importing ? 'Importando…' : 'Importar video'}
        </button>
        <button
          type="button"
          onClick={onExport}
          disabled={!canExport || exportInProgress}
          className="flex items-center gap-2 rounded-md bg-[#B8944E] px-3 py-1.5 text-xs font-semibold text-neutral-950 transition hover:bg-[#c9a55f] disabled:cursor-not-allowed disabled:bg-neutral-800 disabled:text-neutral-500"
        >
          {exportInProgress ? (
            <>
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-neutral-950" />
              Exportando {Math.round(exportProgress * 100)}%
            </>
          ) : (
            'Exportar MP4'
          )}
        </button>
      </div>
    </header>
  );
}
