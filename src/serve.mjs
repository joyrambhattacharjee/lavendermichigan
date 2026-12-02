// Tiny zero-dependency static server for previewing dist/ locally.
// Run: node src/serve.mjs   then open http://localhost:8080
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, resolve, dirname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const PORT = process.env.PORT || 8080;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

async function resolveFile(urlPath) {
  let p = decodeURIComponent(urlPath.split('?')[0]);
  // prevent path traversal
  let rel = normalize(p).replace(/^(\.\.(\/|\\|$))+/, '');
  let file = join(ROOT, rel);
  try {
    const s = await stat(file);
    if (s.isDirectory()) file = join(file, 'index.html');
  } catch {
    // directory-style clean URL without trailing slash
    try {
      const s2 = await stat(join(ROOT, rel, 'index.html'));
      if (s2.isFile()) file = join(ROOT, rel, 'index.html');
    } catch {}
  }
  return file;
}

createServer(async (req, res) => {
  try {
    const file = await resolveFile(req.url);
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
    res.end('<h1>404</h1><p>Not found. Did you run <code>node src/build.mjs</code> first?</p>');
  }
}).listen(PORT, () => {
  console.log(`Serving dist/ at http://localhost:${PORT}`);
});
