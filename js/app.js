import { kursbuchTeil, lektionPruefung, niveauPruefung } from './views/kursbuch.js';
import { grundlagen, grundlagenLektion, grundlagenTest, premium } from './views/grundlagen.js';
import { besitzer } from './views/besitzer.js';
// App-Start, Navigation, Router (Hash-Routing: läuft auf jedem statischen Hoster ohne Server-Regeln)
import { wendeThemaAn, themaWahl } from './themes.js';
import { avatarBild } from './avatars.js';
import { icon } from './icons.js';
import { h, clear, toast } from './ui.js';
import { store, ABZEICHEN } from './storage.js';
import { starteFeiern } from './feier.js';
import { stufe } from './storage.js';
import { rahmenId } from './views/motiv.js';
import { ladeIndex } from './content.js';
import { stopSpeak } from './audio.js';
import { home } from './views/home.js';
import { lernen, lektion, lektionBereich, lektionTest } from './views/lernen.js';
import { bereich } from './views/bereich.js';
import { tests, niveautest, einstufung, zertifikat } from './views/tests.js';
import { fortschritt, profil } from './views/ich.js';
import { fehlerheft, wiederholen, mix, diktat, detektiv, stolpersteine } from './views/extras.js';
import { spiele, spiel } from './games/index.js';
import { admin } from './views/admin.js';
import { auth } from './auth.js';
import { landing, anmelden, registrieren, passwortNeu, bestaetigen, verbinden } from './views/landing.js';
import { startI18n, sprachDialog, sprache, istGewaehlt, SPRACHEN, neuBewerten } from './i18n.js';

const NAV = [
  ['#/', '🏠', 'Startseite'], ['#/grundlagen', '🌱', 'Grundkurs'], ['#/lernen', '🎓', 'Deutsch lernen'], ['#/bereich/grammatik', '🧩', 'Grammatik'], ['#/bereich/wortschatz', '📚', 'Wortschatz'],
  ['#/bereich/lesen', '📖', 'Lesen'], ['#/bereich/hoeren', '🎧', 'Hören'], ['#/bereich/schreiben', '✍️', 'Schreiben'], ['#/bereich/sprechen', '🗣️', 'Sprechen'],
  ['#/spiele', '🎮', 'Lernspiele'], ['#/tests', '📝', 'Prüfungen & Tests'], ['#/pfad', '🗺️', 'Mein Lernpfad'], ['#/fortschritt', '📈', 'Mein Lernfortschritt'], ['#/profil', '👤', 'Mein Profil'],
];
const ROUTEN = [
  ['', home], ['besitzer', besitzer], ['studio', async (...a) => (await import('./views/studio.js')).studio(...a)], ['grundlagen', grundlagen], ['grundlagen/test', grundlagenTest], ['grundlagen/:id', grundlagenLektion], ['lernen', lernen], ['lernen/:niveau', lernen], ['lektion/:id', lektion], ['lektion/:id/test', lektionTest], ['lektion/:id/pruefung', lektionPruefung], ['lektion/:id/teil/:teil', kursbuchTeil], ['pruefung/:niveau', niveauPruefung], ['lektion/:id/:bereich', lektionBereich],
  ['bereich/:bereich', bereich], ['spiele', spiele], ['spiel/:name', spiel], ['tests', tests], ['niveautest/:niveau', niveautest], ['einstufung', einstufung],
  ['zertifikat/:niveau', zertifikat], ['fortschritt', fortschritt], ['profil', profil], ['fehlerheft', fehlerheft], ['wiederholen', wiederholen], ['mix', mix],
  ['pfad', async (...a) => (await import('./views/motiv.js')).pfad(...a)], ['tagesaufgabe', async (...a) => (await import('./views/motiv.js')).tagesaufgabe(...a)], ['aussprache', async (...a) => (await import('./views/motiv.js')).aussprache(...a)],
  ['urkunde', async (...a) => (await import('./views/motiv.js')).urkunde(...a)], ['freunde', async (...a) => (await import('./views/motiv.js')).freunde(...a)],
  ['premium', async (...a) => (await import('./views/premium.js')).premiumSeite(...a)],
  ['simulation', async (...a) => (await import('./views/simulation.js')).simulationen(...a)], ['simulation/vergleich', async (...a) => (await import('./views/simulation.js')).simVergleich(...a)], ['simulation/:exam', async (...a) => (await import('./views/simulation.js')).simPruefung(...a)], ['simulation/:exam/:satz', async (...a) => (await import('./views/simulation.js')).simLauf(...a)],
  ['admin', admin], ['diktat', diktat], ['detektiv', detektiv], ['stolpersteine', stolpersteine],
];
// Kostenlos für alle: Startseite, kostenloser Grundkurs (Premium-Module sperrt die Grundkurs-Seite selbst), Konto & Profil.
// Alles andere gehört zu Premium. Die Sperre hier ist nur die Oberfläche – Premium-Inhalte liefert allein der Bezahldienst.
const FREI = new Set(['', 'grundlagen', 'grundlagen/test', 'premium', 'profil', 'fortschritt', 'freunde', 'besitzer']);
const istFreiePfad = (pfad) => FREI.has(pfad) || pfad.startsWith('grundlagen/');
const NUR_BESITZER = new Set(['admin', 'studio']);
const sperre = async (seite) => (await import('./views/premium.js')).premiumSperre(seite);
const main = document.getElementById('main'), nav = document.getElementById('nav'), menuKnopf = document.getElementById('menu-knopf');
let aufraeumen = null, lauf = 0;

function finde(pfad) {
  const teile = pfad.split('/').filter(Boolean);
  for (const [muster, view] of ROUTEN) {
    const m = muster.split('/').filter(Boolean);
    if (m.length !== teile.length) continue;
    const p = {}; let ok = true;
    m.forEach((x, i) => { if (x.startsWith(':')) p[x.slice(1)] = decodeURIComponent(teile[i]); else if (x !== teile[i]) ok = false; });
    if (ok) return { view, p };
  }
  return null;
}
async function route() {
  const meinLauf = ++lauf;
  const [pfad, qs] = (location.hash.replace(/^#\/?/, '') || '').split('?');
  const konto = auth.aktuell();
  document.body.classList.toggle('aussen', !konto || konto.offen || pfad === 'passwort-neu' || pfad === 'verbinden');
  // Niveau der Seite: bestimmt, wie viel Übersetzungshilfe unter dem deutschen Text steht (siehe i18n.js)
  { const m = /(?:^|[\/=-])([abc][12])(?=$|[-\/&])/i.exec(pfad + (qs ? '?' + qs : ''));
    const st = (m ? m[1] : pfad.startsWith('grundlagen') || !konto ? 'a1' : store.s.profile.niveau || 'a1').toLowerCase();
    if (document.documentElement.dataset.stufe !== st) { document.documentElement.dataset.stufe = st; neuBewerten(document.querySelector('.kopf')); neuBewerten(nav); } }
  let treffer;
  if (!konto) {
    if (pfad === '') treffer = { view: landing, p: {} };
    else if (pfad === 'anmelden') treffer = { view: anmelden, p: {} };
    else if (pfad === 'registrieren') treffer = { view: registrieren, p: {} };
    else if (pfad === 'passwort-neu') treffer = { view: passwortNeu, p: {} };
    // Kostenloser Grundkurs und Preise: ohne Konto direkt als Gast öffnen
    else if (pfad === 'grundlagen' || pfad.startsWith('grundlagen/') || pfad === 'premium') { auth.alsGast(); return route(); }
    else { location.replace('#/anmelden?weiter=' + encodeURIComponent(pfad)); return; }
  } else if (pfad === 'passwort-neu') treffer = { view: passwortNeu, p: {} };
  else if (pfad === 'anmelden' || pfad === 'registrieren') { location.replace(konto.gast ? '#/konto-' + pfad + (qs ? '?' + qs : '') : '#/'); return; }
  // Neues Konto mit unbestätigter E-Mail-Adresse: zuerst bestätigen (die Inhalte sperrt zusätzlich der Bezahldienst)
  else if (konto.offen) {
    if (pfad !== 'bestaetigen') { location.replace('#/bestaetigen' + (pfad ? '?weiter=' + encodeURIComponent(pfad) : '')); return; }
    treffer = { view: bestaetigen, p: {} };
  } else if (pfad === 'bestaetigen') { const w = new URLSearchParams(qs || '').get('weiter') || ''; location.replace('#/' + (/^(anmelden|registrieren|bestaetigen)/.test(w) ? '' : w)); return; }
  else if (pfad === 'verbinden' && !konto.gast) treffer = { view: verbinden, p: {} };
  else if (pfad === 'konto-anmelden' || pfad === 'konto-registrieren') { auth.abmelden(); location.replace('#/' + pfad.slice(6) + (qs ? '?' + qs : '')); return; }
  else {
    treffer = finde(pfad) || { view: home, p: {} };
    if (NUR_BESITZER.has(pfad.split('/')[0]) && !store.s.profile.besitzer) treffer = { view: besitzer, p: {} };
    else if (finde(pfad) && !istFreiePfad(pfad) && !premium()) treffer = { view: sperre, p: {} };
  }
  try { aufraeumen?.(); } catch { /* egal */ }
  aufraeumen = null; stopSpeak(); schliesseMenu();
  const seite = h('div', { class: 'seite' });
  try {
    const r = await treffer.view(seite, treffer.p, Object.fromEntries(new URLSearchParams(qs || '')));
    if (meinLauf !== lauf) { try { r?.(); } catch { /* egal */ } return; }
    if (typeof r === 'function') aufraeumen = r;
  } catch (e) {
    if (e?.premium) { clear(seite); await sperre(seite); if (meinLauf !== lauf) return; clear(main).append(seite); return; }
    console.error(e);
    clear(seite).append(h('div', { class: 'karte-box' }, h('h1', {}, 'Ups, das hat nicht geklappt'), h('p', {}, 'Die Seite konnte nicht geladen werden. Prüfe deine Internetverbindung und versuche es noch einmal.'), h('a', { class: 'btn', href: '#/' }, 'Zur Startseite')));
  }
  if (meinLauf !== lauf) return;
  clear(main).append(seite);
  window.scrollTo(0, 0);
  const basis = '#/' + pfad.split('/').slice(0, pfad.startsWith('bereich') ? 2 : 1).join('/');
  nav.querySelectorAll('a').forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === basis || (basis === '#/lektion' && a.getAttribute('href') === '#/lernen')));
  main.focus({ preventScroll: true });
}
function schliesseMenu() { document.body.classList.remove('menu-offen'); menuKnopf.setAttribute('aria-expanded', 'false'); }
let themaOffen = false;
function zeichneKopf() {
  const s = store.s, konto = auth.aktuell();
  wendeThemaAn();
  const menue = h('div', { class: 'thema-menue', hidden: !themaOffen }, h('strong', {}, 'Design'), themaWahl(() => zeichneKopf()));
  const knopf = h('button', { type: 'button', class: 'thema-ausloeser', 'aria-label': 'Design wechseln', 'aria-expanded': 'false', title: 'Design wechseln',
    onclick: (e) => { e.stopPropagation(); menue.hidden = !menue.hidden; themaOffen = !menue.hidden; knopf.setAttribute('aria-expanded', String(themaOffen)); } }, icon('palette'));
  menue.addEventListener('click', (e) => e.stopPropagation());
  clear(document.getElementById('kopf-status')).append(
    h('a', { href: '#/fortschritt', title: 'Lernserie', 'aria-label': `Lernserie: ${store.streakAktuell()} Tage` }, `🔥 ${store.streakAktuell()}`),
    h('a', { href: '#/pfad', title: 'Punkte', 'aria-label': `Stufe ${stufe(s.xp).nr}, ${s.xp} Punkte` }, `⭐ ${s.xp}`),
    knopf, menue,
    h('button', { type: 'button', class: 'thema-ausloeser sprach-ausloeser', 'aria-label': 'Sprache wählen', title: 'Sprache wählen', onclick: (e) => { e.stopPropagation(); sprachDialog(false); } }, h('span', { 'data-kein-i18n': '', 'aria-hidden': 'true' }, { de: 'DE', ar: 'ع', en: 'EN' }[sprache])),
    h('a', { href: '#/profil', class: 'avatar rahmen-' + rahmenId(), 'aria-label': 'Mein Profil', title: konto?.gast ? 'Gast' : konto?.name }, avatarBild(s.profile.avatar)),
    konto?.gast ? h('a', { href: '#/registrieren', class: 'btn kopf-konto' }, 'Konto erstellen')
      : h('button', { type: 'button', class: 'thema-ausloeser', 'aria-label': 'Abmelden', title: 'Abmelden', onclick: () => { auth.abmelden(); location.hash = '#/'; } }, icon('logout')));
}
document.addEventListener('click', () => document.querySelectorAll('.thema-menue:not([hidden])').forEach((m) => { m.hidden = true; themaOffen = false; }));

async function start() {
  // Link aus einer Konto-E-Mail (Firebase: ?mode=resetPassword&oobCode=…): merken, Adresse aufräumen, eigene Seite zeigen
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('mode') && q.get('oobCode')) {
      sessionStorage.setItem('dl-aktion', JSON.stringify({ mode: q.get('mode'), code: q.get('oobCode') }));
      history.replaceState(null, '', location.pathname + '#/passwort-neu');
    } else if (q.has('sprache')) history.replaceState(null, '', location.pathname + location.hash);
  } catch { /* egal */ }
  // Rückkehr von der Kasse (Stripe ?paid=…, PayPal ?paypal=…) → Premium-Seite bestätigt die Zahlung
  if (/[?&](paid|paypal)=/.test(location.search)) { try { (await import('./views/premium.js')).rueckkehrVonKasse(); } catch (e) { console.warn(e); } }
  startI18n();
  if (!istGewaehlt()) sprachDialog(true);
  nav.append(h('ul', {}, NAV.map(([href, icon, text]) => h('li', {}, h('a', { href }, h('span', { 'aria-hidden': 'true' }, icon), ' ', text)))));
  menuKnopf.addEventListener('click', () => { const o = document.body.classList.toggle('menu-offen'); menuKnopf.setAttribute('aria-expanded', String(o)); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') schliesseMenu(); });
  auth.start();
  store.onChange(zeichneKopf); zeichneKopf();
  window.addEventListener('konto', () => { zeichneKopf(); route(); });
  starteFeiern();
  // Hinweis des Besitzers oben auf der Seite
  import('./cloud.js').then((c) => c.seitenHinweis()).then((t) => { if (t) main.before(h('div', { class: 'seiten-hinweis', role: 'status' }, t)); }).catch(() => {});
  // Lernzeit zählen, solange die Seite sichtbar ist
  setInterval(() => { if (document.visibilityState === 'visible' && auth.aktuell()) store.addZeit(15); }, 15000);
  try { await ladeIndex(); } catch (e) { console.error(e); clear(main).append(h('p', { class: 'karte-box' }, 'Die Inhalte konnten nicht geladen werden.')); return; }
  window.addEventListener('hashchange', route);
  route();
  if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') {
    // Neue Version veröffentlicht → sobald der neue Service Worker übernimmt, einmal neu laden
    const hatteAlten = !!navigator.serviceWorker?.controller;
    let neu = false;
    navigator.serviceWorker?.addEventListener('controllerchange', () => { if (hatteAlten && !neu) { neu = true; location.reload(); } });
    navigator.serviceWorker?.register('sw.js', { updateViaCache: 'none' }).then((r) => r.update()).catch(() => {});
  }
}
start();
