import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

/**
 * Busca los binarios ffmpeg/ffprobe empaquetados con el compositor de Remotion
 * (funcionan sin depender de FFmpeg instalado en el sistema).
 */
const resolveBundledTool = (tool: 'ffmpeg' | 'ffprobe'): string | null => {
  if (process.platform !== 'linux') {
    return null;
  }
  try {
    const localRequire = createRequire(__filename);
    const rendererPkg = localRequire.resolve('@remotion/renderer/package.json');
    const rendererRequire = createRequire(rendererPkg);
    const arch = process.arch === 'arm64' ? 'arm64' : 'x64';
    const compositorPkgPath = rendererRequire.resolve(
      `@remotion/compositor-linux-${arch}-gnu/package.json`,
    );
    // Dentro del paquete, los binarios nativos viven fuera del asar.
    const compositorDir = dirname(compositorPkgPath).replace('app.asar', 'app.asar.unpacked');
    const candidate = join(compositorDir, tool);
    return existsSync(candidate) ? candidate : null;
  } catch {
    return null;
  }
};

const FFMPEG_BIN = process.env.FFMPEG_PATH ?? resolveBundledTool('ffmpeg') ?? 'ffmpeg';
const FFPROBE_BIN = process.env.FFPROBE_PATH ?? resolveBundledTool('ffprobe') ?? 'ffprobe';

const runTool = async (binary: string, args: string[]): Promise<string> => {
  try {
    const { stdout } = await execFileAsync(binary, args, { maxBuffer: 16 * 1024 * 1024 });
    return stdout;
  } catch (error) {
    const err = error as NodeJS.ErrnoException & { stderr?: string };
    if (err.code === 'ENOENT') {
      throw new Error(
        `No se encontró "${binary}". Instala FFmpeg en el sistema para poder analizar y procesar videos.`,
      );
    }
    const stderr = (err.stderr ?? '').trim().split('\n').slice(-3).join(' ');
    throw new Error(stderr || `El comando ${binary} falló.`);
  }
};

export interface VideoProbe {
  duration: number;
  width: number;
  height: number;
  fps: number;
  hasAudio: boolean;
}

interface ProbeStream {
  codec_type?: string;
  width?: number;
  height?: number;
  avg_frame_rate?: string;
  r_frame_rate?: string;
  duration?: string;
}

interface ProbeOutput {
  format?: { duration?: string };
  streams?: ProbeStream[];
}

const parseRational = (value: string | undefined): number => {
  if (!value) {
    return 0;
  }
  const [numRaw = '0', denRaw = '1'] = value.split('/');
  const num = Number(numRaw);
  const den = Number(denRaw);
  if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) {
    return 0;
  }
  return num / den;
};

/** Analiza un video local con ffprobe y devuelve sus metadatos básicos. */
export const probeVideo = async (filePath: string): Promise<VideoProbe> => {
  const stdout = await runTool(FFPROBE_BIN, [
    '-v',
    'error',
    '-print_format',
    'json',
    '-show_format',
    '-show_streams',
    filePath,
  ]);

  let parsed: ProbeOutput;
  try {
    parsed = JSON.parse(stdout) as ProbeOutput;
  } catch {
    throw new Error('No se pudieron leer los metadatos del video.');
  }

  const streams = parsed.streams ?? [];
  const videoStream = streams.find((stream) => stream.codec_type === 'video');
  if (!videoStream || !videoStream.width || !videoStream.height) {
    throw new Error('El archivo seleccionado no contiene una pista de video válida.');
  }

  const formatDuration = Number(parsed.format?.duration);
  const streamDuration = Number(videoStream.duration);
  const duration = Number.isFinite(formatDuration) && formatDuration > 0
    ? formatDuration
    : Number.isFinite(streamDuration) && streamDuration > 0
      ? streamDuration
      : 0;

  if (duration <= 0) {
    throw new Error('No se pudo determinar la duración del video.');
  }

  const avgFps = parseRational(videoStream.avg_frame_rate);
  const rawFps = parseRational(videoStream.r_frame_rate);
  const fpsValue = avgFps > 0 ? avgFps : rawFps > 0 ? rawFps : 30;
  const fps = Math.min(60, Math.max(1, Math.round(fpsValue * 1000) / 1000));

  return {
    duration,
    width: videoStream.width,
    height: videoStream.height,
    fps,
    hasAudio: streams.some((stream) => stream.codec_type === 'audio'),
  };
};

/** Extrae el audio del video como WAV 16 kHz mono (entrada de Whisper). */
export const extractAudioToWav = async (videoPath: string, outputPath: string): Promise<void> => {
  await mkdir(dirname(outputPath), { recursive: true });
  await runTool(FFMPEG_BIN, [
    '-y',
    '-hide_banner',
    '-loglevel',
    'error',
    '-i',
    videoPath,
    '-vn',
    '-ac',
    '1',
    '-ar',
    '16000',
    '-c:a',
    'pcm_s16le',
    outputPath,
  ]);
};
