// Service Worker: App-Hülle vorab speichern, Inhalte laut content/index.json automatisch mitnehmen.
const VERSION = 'dsfs-v30';
const HUELLE = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'bilder/held.jpg', 'bilder/bibliothek.jpg', 'bilder/treppe.jpg', 'bilder/altstadt.jpg', 'bilder/schreibtisch.jpg',
  'js/app.js', 'js/tresor.js', 'js/i18n.js', 'js/locales.js', 'js/ui.js', 'js/icons.js', 'js/themes.js', 'js/avatars.js', 'js/storage.js', 'js/auth.js', 'js/views/landing.js', 'js/content.js', 'js/check.js', 'js/audio.js', 'js/neuro.js', 'js/neuro-worker.js', 'js/exercise.js', 'js/gen.js',
  'js/views/home.js', 'js/views/lernen.js', 'js/views/bereich.js', 'js/views/tests.js', 'js/views/kursbuch.js', 'js/pruefung.js', 'js/views/grundlagen.js', 'js/steuerung.js', 'js/cloud.js', 'js/views/besitzer.js', 'js/views/ich.js', 'js/views/extras.js', 'js/views/admin.js',
  'js/games/index.js', 'js/games/common.js', 'js/games/hive.js', 'js/games/artikel.js', 'js/games/falling.js', 'js/games/connect.js', 'js/games/stack.js',
  'content/index.json', 'content/tresor.json', 'content/einstufung.json', 'content/stolpersteine.json'];
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(HUELLE);
    try {
      const dateien = await (await fetch('content/dateien.json')).json();
      await Promise.all(dateien.map((d) => c.add(d).catch(() => {})));
    } catch { /* Lektionen werden beim ersten Öffnen gespeichert */ }
    self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k); await self.clients.claim(); })());
});
// Erst Netz (frische Inhalte), sonst Cache (offline).
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    try {
      // no-cache: immer beim Server nachfragen (GitHub erlaubt sonst 10 Min. alte Kopien); unverändert = schnelle 304-Antwort
      const r = await fetch(e.request, { cache: 'no-cache' });
      if (r.ok) c.put(e.request, r.clone());
      return r;
    } catch {
      return (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? c.match('index.html') : Response.error());
    }
  })());
});
