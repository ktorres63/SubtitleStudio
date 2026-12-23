import { useEffect, useState } from 'react';
import type { AppInfo } from '../../shared/ipc';

/**
 * Obtiene la información del entorno a través del puente tipado del preload.
 * Devuelve null mientras la respuesta del proceso principal está en camino.
 */
export const useAppInfo = (): AppInfo | null => {
  const [info, setInfo] = useState<AppInfo | null>(null);

  useEffect(() => {
    let cancelled = false;

    // El puente solo existe dentro de Electron (expuesto por el preload).
    const bridge = window.subtitleStudio;
    if (!bridge) {
      console.error('Puente de preload no disponible; ejecuta la app con Electron.');
      return;
    }

    void bridge
      .getAppInfo()
      .then((value) => {
        if (!cancelled) {
          setInfo(value);
        }
      })
      .catch((error: unknown) => {
        console.error('No se pudo obtener la información de la app:', error);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return info;
};
