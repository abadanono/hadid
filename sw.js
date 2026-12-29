/* Puts the whole app on the phone at first open. After that it never needs the network.
   Change VERSION with every release: the phone fetches the new files and drops the old ones. */
const VERSION = 'hadid-3';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/charts.js', 'js/engine.js', 'js/i18n.js', 'js/program.js', 'js/store.js',
  'fonts/archivo.woff2', 'fonts/alexandria-arabic.woff2',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
];
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(VERSION);
  await c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('hadid-') && k !== VERSION) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    const hit = await c.match(e.request, { ignoreSearch: true }) ?? (e.request.mode === 'navigate' ? await c.match('./') : null);
    return hit ?? fetch(e.request);
  })());
});
