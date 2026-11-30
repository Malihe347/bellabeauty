/**
 * Zero-dependency dev/preview server.
 *   npm run dev      → serves ./src  (+ runs ./api handlers locally)
 *   npm run preview  → serves ./dist (production build) the same way
 * Mirrors vercel.json: clean URLs (/book → book.html) and /api/* serverless functions.
 */
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const web = path.join(root, process.argv.includes('--dist') ? 'dist' : 'src');
const port = Number(process.env.PORT) || 5173;

// minimal .env.local loader (RESEND_API_KEY, NOTIFY_EMAIL, …)
for (const file of ['.env', '.env.local']) {
  const p = path.join(root, file);
  if (!existsSync(p)) continue;
  for (const line of readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpg', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.avif': 'image/avif',
  '.gif': 'image/gif', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.txt': 'text/plain',
};

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString('utf8');
  try { return raw ? JSON.parse(raw) : {}; } catch { return {}; }
}

async function runApi(name, req, res) {
  const file = path.join(root, 'api', `${name}.js`);
  if (!/^[a-z0-9-]+$/.test(name) || !existsSync(file)) { res.writeHead(404, { 'Content-Type': 'application/json' }); return res.end('{"error":"Not found."}'); }
  const handler = (await import(`${pathToFileURL(file).href}?t=${Date.now()}`)).default;
  const shim = {
    setHeader: (k, v) => res.setHeader(k, v),
    status(code) { res.statusCode = code; return this; },
    json(obj) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(obj)); return this; },
  };
  try { await handler({ method: req.method, headers: req.headers, body: await readBody(req) }, shim); }
  catch (err) { console.error(err); if (!res.writableEnded) { res.statusCode = 500; res.setHeader('Content-Type', 'application/json'); res.end('{"error":"Server error."}'); } }
}

async function resolveFile(pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  let file = path.join(web, rel);
  if (!file.startsWith(web)) return null;                       // path traversal guard
  if (!path.extname(file) && existsSync(`${file}.html`)) file += '.html'; // clean URLs
  try { return (await stat(file)).isFile() ? file : null; } catch { return null; }
}

http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (pathname.startsWith('/api/')) return runApi(pathname.slice(5), req, res);
  if (pathname.endsWith('.html') && pathname !== '/') { // mirror Vercel cleanUrls redirect
    res.writeHead(308, { Location: pathname.replace(/(\/index)?\.html$/, '') || '/' }); return res.end();
  }
  const file = await resolveFile(pathname);
  if (!file) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('404 – Not found'); }
  const ext = path.extname(file).toLowerCase();
  let body = await readFile(file);
  if (ext === '.html') body = Buffer.from(body.toString('utf8').replaceAll('%SITE_URL%', process.env.SITE_URL || ''));
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  res.end(body);
}).listen(port, () => console.log(`\n  Bella Beauty Salon\n  → http://localhost:${port}  (${path.relative(root, web)}/)\n`));
