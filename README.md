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

### Para probar los paquetes generados (más fácil)

No hace falta instalar Node.js, pnpm ni FFmpeg.

- Linux x64 (probado en Linux Mint). Los paquetes disponibles son `.deb` y
  AppImage.
- ~500 MB libres para la instalación, más espacio para la caché del modelo
  Whisper y de Chrome Headless Shell.
- Conexión a Internet **la primera vez** que se transcribe (descarga del modelo
  Whisper, ~45–150 MB según modelo/backend) y la primera vez que se exporta
  (Remotion descarga Chrome Headless Shell, ~100 MB en caché global). Después,
  el flujo completo funciona sin conexión.
- Un video local corto (10–30 s) con voz clara en MP4, MOV o WebM para probar
  la transcripción. Si el video no tiene audio también puedes probar importando
  un archivo SRT.

### Para ejecutar desde el código fuente

- Linux x64 (probado en Linux Mint/Ubuntu).
- Git.
- Node.js 24 (probado con 24.21) y pnpm 12 (probado con 12.23). Si no tienes
  pnpm: `npm install -g pnpm@12`.
- ~1 GB libre para `node_modules` y descargas de `pnpm install`.
- Mismos requisitos de Internet para la primera transcripción/exportación.
- Los paquetes incluyen FFmpeg/ffprobe (vía compositor de Remotion). En
  desarrollo se usan esos mismos binarios; si faltan, se recurre a `ffmpeg` /
  `ffprobe` del sistema (`FFMPEG_PATH` / `FFPROBE_PATH` permiten forzarlos).

## Cómo probar la app

### Opción A: usar los paquetes ya generados

Desde la raíz del repositorio:

```bash
# Instalar el .deb (aparece "Subtitle Studio" en el menú de Linux Mint)
sudo apt install ./release/subtitle-studio-0.1.0.deb
subtitle-studio

# O ejecutar directamente el AppImage
chmod +x release/subtitle-studio-0.1.0.AppImage
./release/subtitle-studio-0.1.0.AppImage

# O usar la versión desempaquetada
./release/linux-unpacked/subtitle-studio
```

Si el AppImage no arranca por falta de FUSE, usa
`./release/subtitle-studio-0.1.0.AppImage --appimage-extract-and-run` o instala
el `.deb`.

### Opción B: ejecutar desde el código fuente

```bash
git clone https://github.com/ktorres63/SubtitleStudio.git
cd SubtitleStudio
pnpm install
pnpm dev
```

`pnpm dev` levanta Vite y abre Electron automáticamente. Para probar el build de
producción:

```bash
pnpm build
pnpm start
```

También puedes abrir un video directamente al arrancar:

```bash
pnpm exec electron . /ruta/a/tu/video.mp4
```

Para regenerar los instaladores:

```bash
pnpm package:linux   # deja .deb y AppImage en release/
```

### Prueba manual recomendada (5–10 minutos)

1. **Abrir la app**: debe aparecer una ventana independiente de Electron con la
   interfaz oscura de Subtitle Studio (no se abre ningún navegador).
2. **Importar un video**: pulsa **Importar video**, elige un MP4/MOV/WebM corto
   con voz. En el panel izquierdo (Medios) deben aparecer nombre, duración,
   resolución, fps, tamaño y “Pista de audio presente”.
3. **Reproducir**: pulsa el botón de play bajo la vista previa. El video debe
   reproducirse con audio y la línea de tiempo debe avanzar.
4. **Transcribir**: elige modelo (para una prueba rápida, *Whisper Tiny*) e
   idioma (*Detectar automáticamente*, *Español* o *Inglés*) y pulsa
   **Transcribir con Whisper**. La primera vez verás el progreso de descarga
   del modelo; al terminar debe indicar `N palabras transcritas con WebGPU` o
   `en CPU (WASM)` y aparecer los grupos en la línea de tiempo.
5. **Ver el resultado**: en la pestaña **Palabras** revisa texto e instantes de
   cada palabra; en **Estilo** cambia animación, colores o tamaño y comprueba
   que el preview se actualiza al reproducir. La palabra activa debe
   resaltarse en dorado.
6. **Probar edición**: modifica el texto o los tiempos de una palabra y verifica
   que el preview y la línea de tiempo lo reflejan. Opcionalmente pulsa
   **Importar subtítulos SRT** para cargar un `.srt` de prueba.
7. **Exportar**: pulsa **Exportar MP4**, elige dónde guardarlo y espera. La
   primera vez se descarga Chrome Headless Shell; después verás el progreso y
   el mensaje con la ruta final. Abre el MP4 resultante: debe conservar
   resolución, fps y audio originales, con los subtítulos animados incrustados.
   El video original no se modifica.

### Señales de que algo falla

- **“No se encontró ffmpeg/ffprobe”**: vuelve a ejecutar `pnpm install` sin
  omitir dependencias opcionales o define `FFMPEG_PATH`/`FFPROBE_PATH` con la
  ruta de los binarios del sistema.
- **No aparece WebGPU**: la app sigue funcionando con CPU/WASM, solo más lenta.
- **Error de descarga del modelo**: se necesita Internet la primera vez;
  compruébala y pulsa **Transcribir con Whisper** de nuevo (el modelo queda en
  caché local).
- **La primera exportación tarda**: es normal si aún está descargando Chrome
  Headless Shell (~100 MB); las siguientes usan la caché.
- **Falta alguna librería del .deb**: ejecuta `sudo apt -f install`.

> Nota: los paquetes actuales no están firmados y los metadatos
> (`author`/`maintainer`/`homepage`) son de ejemplo; sustitúyelos y firma los
> artefactos antes de una distribución pública.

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
