// Tiny static server for previewing the site: node scripts/serve.mjs [port]
// Serves the repository root, so /docs/ is the site and /assets/ the brand files.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const port = Number(process.argv[2] || process.env.PORT || 4173);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
};

createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/') path = '/docs/';
    // The site is published from /docs, so /envyak/... maps there too.
    path = path.replace(/^\/envyak\//, '/docs/');
    let file = normalize(join(root, path));
    if (!file.startsWith(root.replace(/[\\/]$/, '') + sep) && file !== root) throw Object.assign(new Error('forbidden'), { code: 403 });
    if ((await stat(file).catch(() => null))?.isDirectory()) file = join(file, 'index.html');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch (e) {
    const notFound = await readFile(join(root, 'docs', '404.html')).catch(() => 'Not found');
    res.writeHead(e.code === 403 ? 403 : 404, { 'content-type': 'text/html; charset=utf-8' });
    res.end(notFound);
  }
}).listen(port, () => console.log(`envyak site: http://localhost:${port}/docs/`));
