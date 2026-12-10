// Minimal static server for dist/ used by Playwright (foreground, exits with the tests).
// Mirrors GitHub Pages: /path -> /path.html or /path/index.html, 404.html for misses.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const ROOT = join(process.cwd(), 'dist');
const PORT = Number(process.env.PORT || 4322);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.xml': 'application/xml', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp4': 'video/mp4',
  '.vtt': 'text/vtt', '.pdf': 'application/pdf', '.stl': 'model/stl', '.glb': 'model/gltf-binary',
};

async function resolve(pathname) {
  const base = normalize(join(ROOT, decodeURIComponent(pathname)));
  if (!base.startsWith(ROOT)) return null;
  for (const candidate of [base, join(base, 'index.html'), `${base}.html`]) {
    try {
      if ((await stat(candidate)).isFile()) return candidate;
    } catch { /* next */ }
  }
  return null;
}

createServer(async (req, res) => {
  const file = await resolve(new URL(req.url, 'http://x').pathname);
  const target = file ?? join(ROOT, '404.html');
  res.writeHead(file ? 200 : 404, { 'content-type': TYPES[extname(target)] || 'application/octet-stream' });
  res.end(await readFile(target));
}).listen(PORT, '127.0.0.1', () => console.log(`dist/ on http://127.0.0.1:${PORT}`));
