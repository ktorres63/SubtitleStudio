# Subtitle Studio

Aplicación de escritorio local-first para crear subtítulos dinámicos
sincronizados palabra por palabra con videos. Electron + React + TypeScript +
Vite + Tailwind CSS, con Remotion preparado para el motor de subtítulos y la
exportación.

## Comandos

```bash
pnpm dev             # Vite (HMR) + Electron en desarrollo
pnpm build           # Compila main/preload + renderer a producción
pnpm start           # Ejecuta el build de producción con Electron
pnpm typecheck       # Verifica tipos del renderer, main/preload y configs
pnpm studio          # Remotion Studio sobre src/remotion/index.ts
pnpm package         # App desempaquetada en release/
pnpm package:linux   # Instaladores .deb y AppImage en release/
```

## Arquitectura

```text
electron/
  main/       Proceso principal: ciclo de vida, ventanas, IPC y servicios
  preload/    Puente seguro (sandbox) que expone window.subtitleStudio
shared/       Contrato IPC compartido (solo tipos)
src/          Renderer React: UI, hooks, tipos y composiciones Remotion
scripts/      Orquestación de desarrollo (Vite + Electron)
resources/    Recursos de empaquetado (icono de la app)
```

### Seguridad

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`.
- El preload solo expone las funciones declaradas en `shared/ipc.ts`; no
  expone `ipcRenderer` ni acceso al sistema de archivos.
- El renderer nunca ejecuta comandos del sistema.
- Los enlaces externos se abren en el navegador del sistema.
- `shared/ipc.ts` contiene solo tipos: el preload sandboxeado no puede
  requerir módulos locales y cada proceso define su constante de canal local
  validada por el compilador.

## Preparación para Remotion y FFmpeg

La integración todavía **no está implementada**; solo están fijados los
puntos de entrada previstos:

- `src/remotion/index.ts` + `remotion.config.ts`: entrada de composiciones.
- `src/remotion/compositions/`: composiciones React (hoy solo una de prueba).
- `src/remotion/captions/types.ts`: modelo de palabras y grupos sincronizados.
- `src/remotion/animations/presets.ts`: catálogo de estilos de animación.
- El render y la ejecución de FFmpeg irán en `electron/main/services/`,
  invocados desde el proceso principal (no en el renderer).
# SubtitleStudio
# SubtitleStudio
# SubtitleStudio
