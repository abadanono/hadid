/* Puts the whole app on the phone at first open. After that it never needs the network.
   Change VERSION with every release: the phone fetches the new files and drops the old ones. */
const VERSION = 'hadid-8';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/charts.js', 'js/coach.js', 'js/engine.js', 'js/i18n.js', 'js/program.js', 'js/store.js',
  'fonts/archivo.woff2', 'fonts/alexandria-arabic.woff2',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
];
self.addEventListener('install', (e) => e.waitUntil((async () => {
  const c = await caches.open(VERSION);
  await c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const old = (await caches.keys()).filter((k) => k.startsWith('hadid-') && k !== VERSION);
  for (const k of old) await caches.delete(k);
  await self.clients.claim();
  /* Versions 1 to 3 cannot reload themselves after an update, so it is done for them. Not awaited: the new page waits for this event. */
  if (old.some((k) => /^hadid-[123]$/.test(k))) for (const c of await self.clients.matchAll({ type: 'window' })) { const u = new URL(c.url); u.searchParams.set('v', VERSION); c.navigate(u.href).catch(() => {}); }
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
