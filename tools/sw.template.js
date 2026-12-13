/* Service Worker der Lernwelt. Wird von tools/build.mjs erzeugt: VERSION und FILES werden eingesetzt.
   - Installiert eine Version immer vollständig. Fehlt eine Datei, bleibt die alte Version aktiv.
   - Übernimmt eine neue Version nicht von selbst, sondern erst, wenn die Seite es erlaubt (js/pwa.js).
   - Liefert alle Dateien aus dem eigenen Speicher, also auch ohne Internet.
   - Berührt nie den localStorage mit den Lernständen. */
const VERSION = '__VERSION__';
const FILES = __FILES__;
const PREFIX = 'lernwelt@' + self.registration.scope + '@';
const CACHE = PREFIX + VERSION;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('message', event => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (url.pathname.endsWith('/version.json')) return; // immer frisch vom Server
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    let key = url.origin + url.pathname;
    if (key.endsWith('/')) key += 'index.html';
    const hit = await cache.match(key);
    if (hit) return hit;
    try { return await fetch(req); }
    catch (e) {
      if (req.mode === 'navigate') { const home = await cache.match(self.registration.scope + 'index.html'); if (home) return home; }
      throw e;
    }
  })());
});
