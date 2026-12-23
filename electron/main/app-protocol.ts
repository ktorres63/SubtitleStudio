import { net, protocol } from 'electron';
import { statSync } from 'node:fs';
import { normalize, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

export const APP_SCHEME = 'app';
export const APP_HOST = 'subtitle-studio';
export const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;

/** Debe llamarse antes de `app.whenReady()` para registrar el esquema seguro. */
export const registerAppScheme = (): void => {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: APP_SCHEME,
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        corsEnabled: true,
        stream: true,
      },
    },
  ]);
};

/** Sirve el renderer compilado desde `app://subtitle-studio` (origen seguro). */
export const handleAppProtocol = (rendererDir: string): void => {
  const root = resolve(rendererDir);

  protocol.handle(APP_SCHEME, async (request) => {
    const url = new URL(request.url);
    if (url.host !== APP_HOST) {
      return new Response('No encontrado', { status: 404 });
    }

    let relativePath: string;
    try {
      relativePath = decodeURIComponent(url.pathname);
    } catch {
      return new Response('Petición inválida', { status: 400 });
    }

    const cleaned = relativePath.replace(/^\/+/, '');
    const candidate = relativePath === '/' || cleaned === ''
      ? resolve(root, 'index.html')
      : resolve(root, cleaned);

    if (normalize(candidate) !== candidate || (candidate !== root && !candidate.startsWith(root + sep))) {
      return new Response('No encontrado', { status: 404 });
    }

    try {
      if (!statSync(candidate).isFile()) {
        return new Response('No encontrado', { status: 404 });
      }
    } catch {
      return new Response('No encontrado', { status: 404 });
    }

    return net.fetch(pathToFileURL(candidate).toString());
  });
};
