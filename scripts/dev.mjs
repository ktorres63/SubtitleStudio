import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'vite';

// `electron` exportado como CJS devuelve la ruta al binario cuando se
// requiere desde Node puro, por eso se usa createRequire en vez de import.
const require = createRequire(import.meta.url);
const electronPath = require('electron');

const server = await createServer({});
await server.listen();

const devUrl = server.resolvedUrls?.local?.[0];
if (!devUrl) {
  console.error('No se pudo determinar la URL del servidor de desarrollo de Vite.');
  process.exit(1);
}

console.log(`\nVite listo en ${devUrl}\nIniciando Electron…\n`);

const electronProcess = spawn(electronPath, ['.'], {
  stdio: 'inherit',
  env: { ...process.env, VITE_DEV_SERVER_URL: devUrl },
});

const stopElectron = () => {
  electronProcess.kill('SIGTERM');
};
process.on('SIGINT', stopElectron);
process.on('SIGTERM', stopElectron);

electronProcess.on('error', (error) => {
  console.error('No se pudo iniciar Electron:', error);
  void server.close().then(() => process.exit(1));
});

electronProcess.on('exit', (code) => {
  console.log(`\nElectron terminó (código ${code ?? 0}). Cerrando Vite…`);
  void server.close().then(() => process.exit(code ?? 0));
});
