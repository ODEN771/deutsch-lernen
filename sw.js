// Service Worker: App-Hülle vorab speichern, Inhalte laut content/index.json automatisch mitnehmen.
const VERSION = 'dsfs-v84';
const HUELLE = ['./', 'index.html', 'css/app.css', 'css/oeffentlich.css', 'js/oeffentlich.js', 'js/messung.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'bilder/held.webp', 'bilder/bibliothek.webp', 'bilder/treppe.webp', 'bilder/altstadt.webp', 'bilder/schreibtisch.webp',
  'js/app.js', 'js/tresor.js', 'js/i18n.js', 'js/locales.js', 'js/ui.js', 'js/logo.js', 'js/icons.js', 'js/themes.js', 'js/avatars.js', 'js/storage.js', 'js/auth.js', 'js/views/landing.js', 'js/content.js', 'js/check.js', 'js/audio.js', 'js/bilder.js', 'js/titelbilder.js', 'js/bilddaten.js', 'js/neuro.js', 'js/neuro-worker.js', 'js/stimme-kern.js', 'js/sprechtext.js', 'js/sprechplan.js', 'js/konserve.js', 'js/views/studio.js', 'js/exercise.js', 'js/teilung.js', 'js/arabisch.js', 'js/regelbild.js', 'js/fotos.js', 'js/textbilder.js', 'js/bildwelt.js', 'js/bilduebung.js', 'js/gen.js',
  'js/views/home.js', 'js/views/premium.js', 'js/views/lernen.js', 'js/views/bereich.js', 'js/views/tests.js', 'js/views/kursbuch.js', 'js/pruefung.js', 'js/simulation.js', 'js/views/simulation.js', 'js/sim/index.js', 'js/sim/goethe-a1.js', 'js/sim/goethe-a2.js', 'js/sim/goethe-b1.js', 'js/sim/telc-a1.js', 'js/sim/telc-a2.js', 'js/sim/telc-b1.js', 'js/sim/oesd-a1.js', 'js/sim/oesd-a2.js', 'js/sim/oesd-b1.js', 'js/views/grundlagen.js', 'js/steuerung.js', 'js/hoerleiste.js', 'js/cloud.js', 'js/views/besitzer.js', 'js/views/ich.js', 'js/views/extras.js', 'js/views/admin.js',
  'js/games/index.js', 'js/games/common.js', 'js/games/hive.js', 'js/games/artikel.js', 'js/games/falling.js', 'js/games/connect.js', 'js/games/stack.js', 'js/games/memory.js', 'js/games/wisch.js', 'js/games/rennen.js', 'js/feier.js', 'js/views/motiv.js',
  'content/index.json'];
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(HUELLE);
    try {
      const dateien = await (await fetch('content/dateien.json')).json();
      await Promise.all(dateien.map((d) => c.add(d).catch(() => {})));
    } catch { /* Lektionen werden beim ersten Öffnen gespeichert */ }
    try {
      // Bilder der Bild-Übungen (bilder/liste.json): für den Offline-Betrieb mitnehmen
      const bilder = await (await fetch('bilder/liste.json')).json();
      await Promise.all(bilder.map((d) => c.add(d).catch(() => {})));
    } catch { /* Bilder werden beim ersten Ansehen gespeichert */ }
    self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k); await self.clients.claim(); })());
});
// „Cross-Origin Isolation“: erlaubt der KI-Stimme mehrere Prozessorkerne (ca. doppelt so schnell).
// GitHub Pages kann keine eigenen Kopfzeilen senden, deshalb ergänzt sie der Service Worker.
// „credentialless“: fremde Dateien (Schrift, Modell, Firebase) laden weiter wie gewohnt, nur ohne Cookies.
function isoliert(r) {
  if (!r || r.status === 0 || r.type === 'opaque' || r.type === 'opaqueredirect') return r;
  const k = new Headers(r.headers);
  k.set('Cross-Origin-Opener-Policy', 'same-origin'); k.set('Cross-Origin-Embedder-Policy', 'credentialless'); k.set('Cross-Origin-Resource-Policy', 'same-origin');
  return new Response(r.status === 204 || r.status === 304 ? null : r.body, { status: r.status, statusText: r.statusText, headers: k });
}
// Vorab erzeugte Aufnahmen ändern sich nie (der Dateiname hängt am Text): zuerst Cache, damit der Ton sofort startet.
const istAufnahme = (url) => /\/content\/audio\/[0-9a-f]{2}\//.test(url.pathname);
// Sonst: erst Netz (frische Inhalte), dann Cache (offline).
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    if (istAufnahme(url)) {
      const da = await c.match(e.request);
      if (da) return isoliert(da);
    }
    try {
      // no-cache: immer beim Server nachfragen (GitHub erlaubt sonst 10 Min. alte Kopien); unverändert = schnelle 304-Antwort
      const r = await fetch(e.request, { cache: 'no-cache' });
      // Seitenaufrufe mit Zusätzen (?mode=…&oobCode=…, ?login) nicht speichern: Links aus E-Mails gehören nicht in den Speicher
      if (r.ok && !(e.request.mode === 'navigate' && url.search)) c.put(e.request, r.clone());
      // ?login: ohne Isolation, sonst kann das Fenster von Google/Apple nicht mit der Seite sprechen
      return e.request.mode === 'navigate' && url.searchParams.has('login') ? r : isoliert(r);
    } catch {
      return isoliert(await c.match(e.request, { ignoreSearch: true })) || (e.request.mode !== 'navigate' ? Response.error() : url.href.startsWith(self.registration.scope) && url.pathname !== new URL(self.registration.scope).pathname ? Response.redirect(self.registration.scope) : isoliert(await c.match('index.html')));
    }
  })());
});
