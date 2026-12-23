import { useAppInfo } from '../hooks/useAppInfo';

/**
 * Barra de estado inferior con información real del entorno,
 * obtenida vía IPC tipado desde el proceso principal.
 */
export function StatusBar() {
  const appInfo = useAppInfo();

  return (
    <footer className="flex h-7 shrink-0 items-center justify-between border-t border-neutral-800 px-4 text-[11px] text-neutral-500">
      <span>Listo</span>
      {appInfo ? (
        <span className="flex items-center gap-4">
          <span>v{appInfo.appVersion}</span>
          <span>Electron {appInfo.electronVersion}</span>
          <span>Chromium {appInfo.chromeVersion}</span>
          <span className="capitalize">{appInfo.platform}</span>
        </span>
      ) : (
        <span>Cargando entorno…</span>
      )}
    </footer>
  );
}
