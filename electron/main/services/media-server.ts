import { createReadStream, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname } from 'node:path';
import { randomUUID } from 'node:crypto';

interface MediaEntry {
  filePath: string;
  contentType: string;
}

const CONTENT_TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.mov': 'video/quicktime',
  '.webm': 'video/webm',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
};

const entries = new Map<string, MediaEntry>();
let server: Server | null = null;
let baseUrl = '';

const contentTypeFor = (filePath: string): string =>
  CONTENT_TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream';

const sendText = (res: ServerResponse, status: number, text: string): void => {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(text);
};

const handleRequest = (req: IncomingMessage, res: ServerResponse): void => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    sendText(res, 405, 'Método no permitido');
    return;
  }

  let pathname: string;
  try {
    pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://127.0.0.1').pathname);
  } catch {
    sendText(res, 400, 'Petición inválida');
    return;
  }

  if (!pathname.startsWith('/media/')) {
    sendText(res, 404, 'No encontrado');
    return;
  }

  const id = pathname.slice('/media/'.length);
  const entry = entries.get(id);
  if (!entry) {
    sendText(res, 404, 'No encontrado');
    return;
  }

  let size: number;
  try {
    const stats = statSync(entry.filePath);
    if (!stats.isFile()) {
      sendText(res, 404, 'No encontrado');
      return;
    }
    size = stats.size;
  } catch {
    sendText(res, 404, 'No encontrado');
    return;
  }

  const headers: Record<string, string | number> = {
    'Content-Type': entry.contentType,
    'Accept-Ranges': 'bytes',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-store',
  };

  const range = req.headers.range;
  let start = 0;
  let end = size - 1;
  let status = 200;

  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!match || (match[1] === '' && match[2] === '')) {
      res.writeHead(416, { 'Content-Range': `bytes */${size}` });
      res.end();
      return;
    }

    const [, startRaw = '', endRaw = ''] = match;
    if (startRaw === '') {
      const suffixLength = Number(endRaw);
      start = Math.max(0, size - suffixLength);
      end = size - 1;
    } else {
      start = Number(startRaw);
      end = endRaw === '' ? size - 1 : Math.min(Number(endRaw), size - 1);
    }

    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start > end || start >= size) {
      res.writeHead(416, { 'Content-Range': `bytes */${size}` });
      res.end();
      return;
    }

    status = 206;
    headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
  }

  headers['Content-Length'] = end - start + 1;

  if (req.method === 'HEAD') {
    res.writeHead(status, headers);
    res.end();
    return;
  }

  res.writeHead(status, headers);
  const stream = createReadStream(entry.filePath, { start, end });
  stream.on('error', () => {
    res.destroy();
  });
  stream.pipe(res);
};

/** Inicia el servidor HTTP local que sirve los medios importados con soporte Range. */
export const startMediaServer = async (): Promise<void> => {
  if (server) {
    return;
  }

  server = createServer(handleRequest);
  await new Promise<void>((resolve, reject) => {
    server!.once('error', reject);
    server!.listen(0, '127.0.0.1', () => resolve());
  });

  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
};

export const stopMediaServer = (): void => {
  if (!server) {
    return;
  }
  server.close();
  server = null;
  baseUrl = '';
  entries.clear();
};

/** Registra un archivo local y devuelve un id opaco con URLs de solo lectura. */
export const registerMediaFile = (
  filePath: string,
  contentType?: string,
): { id: string; url: string } => {
  const id = randomUUID();
  entries.set(id, { filePath, contentType: contentType ?? contentTypeFor(filePath) });
  return { id, url: `${baseUrl}/media/${id}` };
};

export const getMediaUrl = (id: string): string | null => {
  const entry = entries.get(id);
  return entry ? `${baseUrl}/media/${id}` : null;
};

export const getMediaPath = (id: string): string | null => entries.get(id)?.filePath ?? null;
