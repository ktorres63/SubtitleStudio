import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// Copia los binarios WASM de onnxruntime-web a public/ort para que
// Whisper funcione sin depender de un CDN (y siga operativo offline).
const pnpmDir = join(process.cwd(), 'node_modules', '.pnpm');
const ortDirName = existsSync(pnpmDir)
  ? readdirSync(pnpmDir).find((name) => name.startsWith('onnxruntime-web@'))
  : undefined;

if (!ortDirName) {
  console.error('No se encontró onnxruntime-web en node_modules. Ejecuta pnpm install.');
  process.exit(1);
}

const sourceDir = join(pnpmDir, ortDirName, 'node_modules', 'onnxruntime-web', 'dist');
const targetDir = join(process.cwd(), 'public', 'ort');
mkdirSync(targetDir, { recursive: true });

const files = [
  'ort-wasm-simd-threaded.asyncify.mjs',
  'ort-wasm-simd-threaded.asyncify.wasm',
];

for (const file of files) {
  const source = join(sourceDir, file);
  if (!existsSync(source)) {
    console.error(`No se encontró ${source}`);
    process.exit(1);
  }
  copyFileSync(source, join(targetDir, file));
}

console.log(`ORT WASM copiado a public/ort (${files.length} archivos).`);
