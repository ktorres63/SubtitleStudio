import type { SubtitleWord } from '../../../shared/subtitles';

export const WHISPER_MODELS = [
  {
    id: 'onnx-community/whisper-tiny_timestamped',
    label: 'Whisper Tiny · rápido (~45–80 MB)',
  },
  {
    id: 'onnx-community/whisper-base_timestamped',
    label: 'Whisper Base · más preciso (~80–150 MB)',
  },
] as const;

export type WhisperModelId = (typeof WHISPER_MODELS)[number]['id'];

export interface TranscribeProgressUpdate {
  stage: 'model' | 'transcribing' | 'post';
  progress: number;
  message: string;
}

export interface TranscribeOptions {
  audioUrl: string;
  modelId: WhisperModelId;
  language: 'auto' | 'es' | 'en';
  onProgress?: (update: TranscribeProgressUpdate) => void;
}

export interface TranscribeResult {
  words: SubtitleWord[];
  device: 'webgpu' | 'wasm';
}

interface RawChunk {
  text?: string;
  timestamp?: [number | null, number | null];
}

interface AsrOutput {
  text?: string;
  chunks?: RawChunk[];
}

type AsrPipeline = (
  audio: string,
  options?: Record<string, unknown>,
) => Promise<AsrOutput>;

interface TransformersModule {
  pipeline: (
    task: string,
    model: string,
    options?: Record<string, unknown>,
  ) => Promise<unknown>;
  env: {
    allowLocalModels: boolean;
    useBrowserCache: boolean;
    backends: {
      onnx: {
        wasm: {
          numThreads?: number;
          wasmPaths?: unknown;
        };
      };
    };
  };
}

const pipelines = new Map<string, { transcriber: AsrPipeline; device: 'webgpu' | 'wasm' }>();
let transformersPromise: Promise<TransformersModule> | null = null;

const loadTransformers = async (): Promise<TransformersModule> => {
  if (!transformersPromise) {
    transformersPromise = (import('@huggingface/transformers') as unknown as Promise<TransformersModule>)
      .catch((error: unknown) => {
        transformersPromise = null;
        throw error;
      });
  }
  return transformersPromise;
};

interface GpuCapabilities {
  available: boolean;
  shaderF16: boolean;
}

const detectWebGpuCapabilities = async (): Promise<GpuCapabilities> => {
  const gpu = (navigator as Navigator & {
    gpu?: { requestAdapter: () => Promise<(GPUAdapter & { features?: Set<string> }) | null> };
  }).gpu;
  if (!gpu) {
    return { available: false, shaderF16: false };
  }
  try {
    const adapter = await gpu.requestAdapter();
    if (!adapter) {
      return { available: false, shaderF16: false };
    }
    const features = adapter.features;
    const shaderF16 = typeof features?.has === 'function' ? features.has('shader-f16') : false;
    return { available: true, shaderF16 };
  } catch {
    return { available: false, shaderF16: false };
  }
};

const detectWebGpu = async (): Promise<boolean> => (await detectWebGpuCapabilities()).available;

const configureEnv = (mod: TransformersModule): void => {
  const { env } = mod;
  env.allowLocalModels = false;
  env.useBrowserCache = true;

  const ortBase = new URL('/ort/', window.location.origin).href;
  env.backends.onnx.wasm.numThreads = 1;
  env.backends.onnx.wasm.wasmPaths = {
    mjs: `${ortBase}ort-wasm-simd-threaded.asyncify.mjs`,
    wasm: `${ortBase}ort-wasm-simd-threaded.asyncify.wasm`,
  };
};

const createTranscriber = async (
  mod: TransformersModule,
  modelId: WhisperModelId,
  device: 'webgpu' | 'wasm',
  dtype: string,
  onProgress?: (update: TranscribeProgressUpdate) => void,
): Promise<AsrPipeline> => {
  const options: Record<string, unknown> = {
    device,
    dtype,
    progress_callback: (event: unknown) => {
      if (typeof event !== 'object' || event === null) {
        return;
      }
      const data = event as { status?: string; file?: string; name?: string; progress?: number };
      if (data.status === 'progress' && typeof data.progress === 'number') {
        const percent = Math.max(0, Math.min(100, data.progress));
        onProgress?.({
          stage: 'model',
          progress: percent / 100,
          message: `Descargando/cargando modelo local… ${Math.round(percent)}%`,
        });
      } else if (data.status === 'done') {
        onProgress?.({
          stage: 'model',
          progress: 1,
          message: 'Modelo cargado.',
        });
      }
    },
  };

  const pipelineFn = mod.pipeline as unknown as (
    task: string,
    model: string,
    pipelineOptions?: Record<string, unknown>,
  ) => Promise<AsrPipeline>;

  return pipelineFn('automatic-speech-recognition', modelId, options);
};

const normalizeChunks = (output: AsrOutput): SubtitleWord[] => {
  const rawChunks = output.chunks ?? [];
  const words: SubtitleWord[] = [];
  let cursor = 0;

  for (const chunk of rawChunks) {
    const text = (chunk.text ?? '').replace(/\s+/g, ' ').trim();
    if (!text) {
      continue;
    }

    const rawStart = chunk.timestamp?.[0];
    const rawEnd = chunk.timestamp?.[1];
    const hasStart = typeof rawStart === 'number' && Number.isFinite(rawStart);
    const hasEnd = typeof rawEnd === 'number' && Number.isFinite(rawEnd);

    let start = hasStart ? Math.max(0, rawStart) : cursor;
    // Evita solapamientos entre palabras consecutivas.
    start = Math.max(start, cursor);
    let end = hasEnd ? Math.max(start, rawEnd) : start + 0.25;
    end = Math.max(end, start + 0.05);

    words.push({
      id: crypto.randomUUID(),
      text,
      start: Number(start.toFixed(3)),
      end: Number(end.toFixed(3)),
    });
    cursor = Number(end.toFixed(3));
  }

  return words;
};

/**
 * Transcribe un WAV local con Whisper usando Transformers.js.
 * Prefiere WebGPU y cae a WASM (CPU) si no está disponible.
 */
export const transcribeAudio = async ({
  audioUrl,
  modelId,
  language,
  onProgress,
}: TranscribeOptions): Promise<TranscribeResult> => {
  const mod = await loadTransformers();
  configureEnv(mod);

  const gpu = await detectWebGpuCapabilities();
  const attempts: Array<{ device: 'webgpu' | 'wasm'; dtype: string }> = gpu.available
    ? [
        { device: 'webgpu', dtype: gpu.shaderF16 ? 'fp16' : 'fp32' },
        { device: 'wasm', dtype: 'q8' },
      ]
    : [{ device: 'wasm', dtype: 'q8' }];
  let lastError: unknown = null;

  for (const { device, dtype } of attempts) {
    const cacheKey = `${modelId}:${device}:${dtype}`;
    try {
      let entry = pipelines.get(cacheKey);
      if (!entry) {
        onProgress?.({
          stage: 'model',
          progress: 0,
          message: device === 'webgpu'
            ? 'Cargando Whisper en WebGPU (la primera vez descarga el modelo)…'
            : 'Cargando Whisper en CPU/WASM (la primera vez descarga el modelo)…',
        });
        const transcriber = await createTranscriber(mod, modelId, device, dtype, onProgress);
        entry = { transcriber, device };
        pipelines.set(cacheKey, entry);
      }

      onProgress?.({
        stage: 'transcribing',
        progress: 0,
        message: 'Transcribiendo audio localmente…',
      });

      const output = await entry.transcriber(audioUrl, {
        language: language === 'auto' ? undefined : language,
        task: 'transcribe',
        return_timestamps: 'word',
        chunk_length_s: 30,
        stride_length_s: 5,
      });

      const words = normalizeChunks(output);
      if (words.length === 0) {
        throw new Error('No se detectó voz en el audio del video.');
      }

      onProgress?.({ stage: 'post', progress: 1, message: 'Transcripción completada.' });
      return { words, device: entry.device };
    } catch (error) {
      lastError = error;
      console.warn(`Whisper falló en ${device}, probando siguiente backend:`, error);
      // Si WebGPU falla, se reintenta automáticamente con WASM.
      if (device === 'webgpu') {
        onProgress?.({
          stage: 'model',
          progress: 0,
          message: 'WebGPU falló; reintentando en CPU/WASM…',
        });
        continue;
      }
      break;
    }
  }

  const message = lastError instanceof Error ? lastError.message : 'Error desconocido al transcribir.';
  throw new Error(message);
};

/** Comprueba si hay WebGPU disponible para mostrar el estado en la UI. */
export const hasWebGpu = detectWebGpu;
