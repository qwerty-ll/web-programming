import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const root = new URL('../dist/kostroma-afisha/browser/', import.meta.url);
const index = new URL('index.html', root);
const port = Number(process.env.PORT ?? 4300);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.webp': 'image/webp'
};

createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  try {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const extension = extname(path);
    const headers = { 'Cache-Control': 'no-store' };
    let file = index;
    if (extension) {
      file = new URL(path.slice(1), root);
      if (!file.href.startsWith(root.href)) {
        response.writeHead(404).end();
        return;
      }
    }

    const contents = await readFile(file);
    headers['Content-Type'] = types[extension || '.html'] ?? 'application/octet-stream';
    response.writeHead(200, headers).end(request.method === 'HEAD' ? undefined : contents);
  } catch (error) {
    const missing = error.code === 'ENOENT' || error.code === 'EISDIR';
    response.writeHead(missing ? 404 : 400).end();
  }
}).listen(port, 'localhost', () => console.log('http://localhost:' + port));
