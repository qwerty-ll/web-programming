import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const browser = new URL('../dist/kostroma-afisha/browser/', import.meta.url);
const browserDirectory = fileURLToPath(browser);
const index = new URL('index.html', browser);
const html = await readFile(index, 'utf8');
await writeFile(index, html.replace('</body>', '  <script src="/register-pwa.js" defer></script>\n</body>'));

const worker = await readFile(new URL('service-worker.js', import.meta.url), 'utf8');
const files = (await readdir(browser, { recursive: true, withFileTypes: true }))
  .filter(entry => entry.isFile())
  .map(entry => relative(browserDirectory, join(entry.parentPath, entry.name)).split(sep).join('/'))
  .filter(path => path !== 'sw.js' && !path.endsWith('.map'))
  .sort();

const hash = createHash('sha256').update(worker);
for (const path of files) {
  const contents = await readFile(new URL(path, browser));
  hash.update(JSON.stringify([path, createHash('sha256').update(contents).digest('hex')]));
}

const cachePrefix = 'kostroma-afisha-';
const version = hash.digest('hex').slice(0, 16);
const settings = [
  'const cachePrefix = ' + JSON.stringify(cachePrefix),
  'const cacheName = ' + JSON.stringify(cachePrefix + version),
  'const assetPaths = ' + JSON.stringify(files.map(path => '/' + path))
].join('\n');

await writeFile(new URL('sw.js', browser), settings + '\n\n' + worker);
