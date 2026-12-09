// Besitzer-Bereich (#/besitzer): mit dem Besitzer-Passwort öffnet sich das Kontrollzentrum der Seite
// (voller Zugang zu allen Inhalten, Übersicht, Nutzer & Premium, Werkzeuge, Links).
// Im Code steht nur ein gesalzener PBKDF2-Hash, nicht das Passwort selbst.
import { h, btn, toast, clear } from '../ui.js';
import { store } from '../storage.js';
import { ladeIndex } from '../content.js';
import { ladeJson, sperren } from '../tresor.js';
import { auth } from '../auth.js';
import { verbinden } from '../cloud.js';

const SALZ = 'e19b17b83fb1b5661dbd410a50163072';
const HASH = '86eeb5a46c593a84d978c8398c092fc57502b2923015e476219aee40f3dc9dce';
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
async function pruefe(pw) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(SALZ), iterations: 200000, hash: 'SHA-256' }, key, 256)) === HASH;
}
export const istBesitzer = () => !!store.s.profile.besitzer;

const FB = 'https://console.firebase.google.com/project/deutsch-lernen-4ee0c';
const LINKS = [
  ['🌐', 'Website', 'https://oden771.github.io/deutsch-lernen/'],
  ['💻', 'Code auf GitHub', 'https://github.com/ODEN771/deutsch-lernen'],
  ['🚀', 'Veröffentlichungen (GitHub Actions)', 'https://github.com/ODEN771/deutsch-lernen/actions'],
  ['🔥', 'Firebase-Konsole', FB + '/overview'],
  ['👥', 'Nutzerkonten (Firebase)', FB + '/authentication/users'],
  ['🗄️', 'Datenbank (Firestore)', FB + '/firestore/databases/-default-/data'],
];
const kachel = (zahl, text) => h('div', { class: 'bs-zahl' }, h('strong', {}, String(zahl)), h('span', {}, text));

function anmeldeForm() {
  const eingabe = h('input', { class: 'eingabe', type: 'password', autocomplete: 'off', 'aria-label': 'Besitzer-Passwort', placeholder: 'Besitzer-Passwort' });
  const meldung = h('p', { class: 'auth-fehler', role: 'alert', hidden: true });
  const form = h('form', { class: 'konto-form', onsubmit: async (e) => {
    e.preventDefault(); meldung.hidden = true;
    if (await pruefe(eingabe.value.trim())) { store.s.profile.besitzer = true; store.save(); toast('Voller Zugang freigeschaltet.'); location.reload(); }
    else { meldung.textContent = 'Das Passwort stimmt nicht.'; meldung.hidden = false; eingabe.select(); }
  } }, eingabe, meldung, h('div', { class: 'knopfreihe' }, h('button', { class: 'btn', type: 'submit' }, 'Freischalten')));
  setTimeout(() => eingabe.focus(), 0);
  return h('section', { class: 'karte-box gl-sperre' }, h('h1', {}, '🔑 Besitzer-Bereich'),
    h('p', {}, 'Gib das Besitzer-Passwort ein. Danach öffnet sich das Kontrollzentrum und du hast auf diesem Gerät vollen Zugang zu allen Inhalten.'), form);
}

export async function besitzer(seite) {
  if (!istBesitzer()) { seite.append(anmeldeForm()); return; }
  const k = auth.aktuell(), s = store.s;
  seite.append(h('header', { class: 'bs-kopf' }, h('h1', {}, '🛠️ Kontrollzentrum'),
    h('p', {}, '✔ Besitzer-Zugang aktiv: Auf diesem Gerät sind alle Inhalte frei – ohne Premium.')));

  // 1) Inhalte
  const inhalt = h('div', { class: 'bs-zahlen' }, h('p', { class: 'klein' }, 'Lade Übersicht …'));
  seite.append(h('section', { class: 'karte-box' }, h('h2', {}, '📚 Inhalte'), inhalt,
    h('div', { class: 'knopfreihe' }, h('a', { class: 'btn sek', href: '#/admin' }, 'Inhaltsprüfung öffnen'), h('a', { class: 'btn sek', href: '#/grundlagen' }, 'Grundkurs'), h('a', { class: 'btn sek', href: '#/lernen' }, 'Alle Niveaus'), h('a', { class: 'btn sek', href: '#/pruefung/A1' }, 'Prüfung A1'))));
  try {
    const [idx, gk] = await Promise.all([ladeIndex(), ladeJson('content/grundlagen.json')]);
    const niv = idx.niveaus.map((n) => [n.id, n.lektionen.filter((l) => l.datei).length]);
    const gl = gk.module.flatMap((m) => m.lektionen), frei = gk.module.filter((m) => m.kostenlos).flatMap((m) => m.lektionen).length;
    clear(inhalt).append(kachel(gl.length, 'Lektionen im Grundkurs'), kachel(frei, 'davon kostenlos'),
      ...niv.map(([id, n]) => kachel(n, `Lektionen ${id}`)), kachel(niv.reduce((a, [, n]) => a + n, 0), 'Lektionen A1–C1 gesamt'));
  } catch { clear(inhalt).append(h('p', { class: 'warnung' }, 'Übersicht konnte nicht geladen werden.')); }

  // 2) Nutzer & Premium
  const fbStatus = h('span', { class: 'klein' }, 'prüfe …');
  verbinden().then(() => { fbStatus.textContent = '🟢 Firebase verbunden'; }).catch(() => { fbStatus.textContent = '🔴 Firebase nicht erreichbar (Internet?)'; });
  seite.append(h('section', { class: 'karte-box' }, h('h2', {}, '👥 Nutzer & Premium'), h('p', {}, fbStatus),
    k && !k.gast ? h('p', {}, 'Angemeldet als ', h('strong', {}, k.name), ` (${k.email}) · Konto-ID: `, h('code', {}, k.id)) : h('p', { class: 'klein' }, 'Auf diesem Gerät ist kein Konto angemeldet (Gast).'),
    h('p', { class: 'klein' }, 'Premium für jemanden freischalten: In der Firebase-Datenbank Sammlung „premium“ öffnen → Dokument hinzufügen → Dokument-ID = Konto-ID der Person (steht unter „Nutzerkonten“ als User UID) → Feld „aktiv“ (boolean) = true. Wegnehmen: Dokument löschen.'),
    h('div', { class: 'knopfreihe' }, h('a', { class: 'btn', href: FB + '/authentication/users', target: '_blank', rel: 'noopener' }, 'Nutzerkonten ansehen'),
      h('a', { class: 'btn sek', href: FB + '/firestore/databases/-default-/data/~2Fpremium', target: '_blank', rel: 'noopener' }, 'Premium verwalten'))));

  // 3) Dieses Gerät
  const lekt = Object.keys(s.lektionen || {}).length, gkf = Object.values(s.grundlagen || {}).filter((x) => x.best >= 0.8).length;
  seite.append(h('section', { class: 'karte-box' }, h('h2', {}, '📱 Dieses Gerät'),
    h('div', { class: 'bs-zahlen' }, kachel(s.xp || 0, 'Punkte'), kachel(lekt, 'Lektionen begonnen'), kachel(gkf, 'Grundkurs-Lektionen geschafft'), kachel((s.fehler || []).length, 'Einträge im Fehlerheft')),
    h('div', { class: 'knopfreihe' },
      btn('🔄 App aktualisieren', async () => { try { for (const r of await navigator.serviceWorker?.getRegistrations?.() || []) await r.unregister(); for (const c of await caches.keys()) if (!c.startsWith('ki-')) await caches.delete(c); } catch { /* egal */ } location.reload(); }, 'sek'),
      btn('🔒 Seite auf diesem Gerät sperren', () => { sperren(); location.reload(); }, 'sek'),
      btn('🗑️ Lernstand dieses Geräts zurücksetzen', () => { if (confirm('Den ganzen Lernstand auf diesem Gerät löschen? Das kann man nicht rückgängig machen.')) { const b = s.profile.besitzer; store.reset(); store.s.profile.besitzer = b; store.save(); toast('Zurückgesetzt.'); location.reload(); } }, 'gefahr'),
      btn('Besitzer-Zugang auf diesem Gerät beenden', () => { store.s.profile.besitzer = false; store.save(); location.hash = '#/'; location.reload(); }, 'sek'))));

  // Audio-Studio
  seite.append(h('section', { class: 'karte-box' }, h('h2', {}, '🎚 Audio-Studio'),
    h('p', {}, 'Fertige Aufnahmen aller Kurstexte mit den KI-Stimmen erzeugen: kleine Dateien, die auf jedem Gerät sofort abspielen.'),
    h('div', { class: 'knopfreihe' }, h('a', { class: 'btn', href: '#/studio' }, 'Audio-Studio öffnen'))));

  // 4) Links
  seite.append(h('section', { class: 'karte-box' }, h('h2', {}, '🔗 Links'),
    h('ul', { class: 'bs-links' }, LINKS.map(([i, t, u]) => h('li', {}, h('span', { 'aria-hidden': 'true' }, i + ' '), h('a', { href: u, target: '_blank', rel: 'noopener' }, t), h('span', { class: 'klein' }, ' ' + u))))));
}
