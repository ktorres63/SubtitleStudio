# Subtitle Studio

Aplicación de escritorio local-first para crear subtítulos dinámicos
sincronizados palabra por palabra con videos. Todo el procesamiento
(transcripción, subtítulos y exportación) ocurre en el equipo del usuario.

## Funcionalidades

- **Importar video** local en MP4, MOV, WebM o M4V, con metadatos (duración,
  resolución, fps, tamaño y presencia de audio) analizados con `ffprobe`.
  También abre un video pasado como argumento: `subtitle-studio video.mp4`.
- **Preview sincronizado** con controles de reproducción, línea de tiempo
  interactiva y subtítulos animados en tiempo real.
- **Transcripción local con Whisper** mediante Transformers.js:
  - Modelos `onnx-community/whisper-tiny_timestamped` y
    `whisper-base_timestamped`, con timestamps a nivel de palabra.
  - Aceleración por **WebGPU** cuando está disponible; fallback automático a
    **CPU/WASM** (ONNX Runtime local, sin CDN).
  - Detección de idioma o selección manual de español/inglés.
  - El modelo se descarga una sola vez y queda en caché local para uso offline.
- **Importar subtítulos SRT**, distribuyendo los tiempos de cada palabra dentro
  de su cue.
- **Motor de subtítulos dinámicos** con animaciones: karaoke, palabra por
  palabra, pop-in, fade-in, scale-in y estático. El mismo componente
  (`SubtitleOverlay`) se usa en el preview y en la exportación.
- **Personalización visual**: fuente (Montserrat ExtraBold local o fuentes del
  sistema), grosor, tamaño, colores de texto/resaltado/contorno/fondo, contorno,
  sombra, alineación, posición vertical, animación, duración y palabras por grupo.
- **Editor de palabras**: corrige texto y tiempos de inicio/fin de cada palabra;
  los grupos se recalculan automáticamente.
- **Exportar MP4** con Remotion: conserva la resolución, fps y audio original,
  incrusta los subtítulos animados y no modifica el archivo fuente.

## Requisitos

- Linux (probado en Linux Mint/Ubuntu x64).
- Para desarrollo: Node.js 24 y pnpm 12.
- Conexión a Internet **solo la primera vez** que se transcribe (descarga del
  modelo Whisper, ~45–150 MB según modelo/backend) y la primera vez que se
  exporta (Remotion descarga Chrome Headless Shell, ~100 MB, en caché global).
  Después el flujo de trabajo funciona sin conexión.
- Los paquetes incluyen FFmpeg/ffprobe (vía compositor de Remotion). En
  desarrollo se usan esos mismos binarios; si faltan, se recurre a `ffmpeg` /
  `ffprobe` del sistema (`FFMPEG_PATH` / `FFPROBE_PATH` permiten forzarlos).

## Comandos

```bash
pnpm dev             # Vite (HMR) + Electron en desarrollo
pnpm build           # main/preload + renderer + bundle de Remotion
pnpm start           # Ejecuta el build de producción con Electron
pnpm typecheck       # Verifica tipos del renderer, main/preload y configs
pnpm studio          # Remotion Studio sobre src/remotion/index.ts
pnpm package         # App desempaquetada en release/
pnpm package:linux   # Instaladores .deb y AppImage en release/
```

## Uso

1. Pulsa **Importar video** (o arrastra un archivo admitido como argumento).
2. En el panel izquierdo elige modelo e idioma y pulsa **Transcribir con Whisper**.
   También puedes **Importar subtítulos SRT**.
3. Revisa la línea de tiempo, edita palabras/tiempos en la pestaña **Palabras**
   y ajusta el aspecto en **Estilo**.
4. Pulsa **Exportar MP4**, elige la ruta y espera al progreso de render.

## Arquitectura

```text
electron/
  main/       Proceso principal: ventana, protocolo app://, IPC y servicios
    ipc/      Handlers validados (app-info, media, transcripción, export)
    services/ Servidor local de medios (Range), FFmpeg/ffprobe, Remotion
  preload/    Puente seguro (sandbox) que expone window.subtitleStudio
shared/       Contrato IPC y modelo de subtítulos (solo tipos + helpers)
src/          Renderer React: UI, hooks, features y composiciones Remotion
scripts/      Orquestación de desarrollo y copia de assets WASM de ORT
resources/    Recursos de empaquetado (icono de la app)
public/       Fuente Montserrat local y binarios WASM de ONNX Runtime
```

### Seguridad

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`.
- El preload solo expone las funciones declaradas en `shared/ipc.ts`; no
  expone `ipcRenderer` ni acceso al sistema de archivos.
- Los videos importados se sirven por HTTP en `127.0.0.1` (puerto aleatorio)
  mediante IDs opacos de solo lectura con soporte de `Range`.
- Los envíos a otros equipos no existen: sin APIs externas ni subida de medios.
- El renderer de producción se sirve desde el esquema seguro `app://subtitle-studio`.
- El proceso principal valida todas las entradas IPC (palabras, estilo,
  dimensiones, fps, duración y nombres de archivo).

### Notas de empaquetado

- `electron-builder.yml` genera `.deb` y AppImage en `release/`.
- El paquete se distribuye sin `asar` porque Remotion ejecuta binarios nativos
  del compositor y necesita rutas reales del sistema de archivos.
- El bundle de Remotion se genera en `pnpm build` y se incluye como recurso
  (`resources/remotion-bundle`), por lo que la app empaquetada no compila código
  en tiempo de ejecución.
- `author`, `maintainer` y `homepage` son datos de ejemplo; sustitúyelos antes
  de distribuir.
