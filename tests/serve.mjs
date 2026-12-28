/* A tiny static server for trying the app on a computer: npm start */
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', webmanifest: 'application/manifest+json', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2' };
/* Served under a sub-path, the way GitHub Pages does it. */
export const serve = (port, base = '/hadid/') => new Promise((ok) => {
  const s = http.createServer(async (q, r) => {
    let p = decodeURIComponent(q.url.split('?')[0]);
    if (!p.startsWith(base) || p.includes('..')) { r.writeHead(404); return r.end(); }
    p = p.slice(base.length) || 'index.html';
    try { const b = await readFile(ROOT + p); r.writeHead(200, { 'content-type': T[p.split('.').pop()] ?? 'text/plain', 'cache-control': 'no-store' }); r.end(b); } catch { r.writeHead(404); r.end(); }
  }).listen(port, () => ok(s));
});
if (process.argv[1] === fileURLToPath(import.meta.url)) { await serve(8080); console.log('http://localhost:8080/hadid/'); }
