// Motivation: Tagesübersicht (Flamme, Tagesziel, Erinnerung), Lernpfad mit Stufen, Tagesaufgabe, Aussprache-Sterne,
// Lernurkunde, Freunde-Rangliste und Rahmen für den Avatar. Baut auf storage.js (Punkte, Serie, Abzeichen) auf.
import { seitenKopf } from '../titelbilder.js';
import { h, clear, btn, bar, ar, pct, shuffle, nomenForm, dayKey, toast } from '../ui.js';
import { MARKE } from '../logo.js';
import { store, stufe, ABZEICHEN } from '../storage.js';
import { ladeIndex, ladeNiveau } from '../content.js';
import { speak, ton, erkennungVerfuegbar, erkenne, aehnlichkeit, aufnahmeVerfuegbar } from '../audio.js';
import { recorderWidget } from '../exercise.js';
import { hilfeSprache } from '../i18n.js';
import { auth } from '../auth.js';
import { avatarBild } from '../avatars.js';
import { bildIndex, bildPfad } from '../bildwelt.js';
import { konfetti, bewegung } from '../feier.js';

const tagNr = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
// Zufall mit festem Startwert: am selben Tag bekommen alle dieselbe Tagesaufgabe
function zufall(start) { let a = start >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const misch = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sinn = (w) => w[hilfeSprache] || w.en || w.ar || '';
const niveau = () => store.s.profile.niveau || 'A1';

// ---------- Rahmen für den Avatar (Belohnungen) ----------
export const RAHMEN = {
  kein: ['Ohne Rahmen', 'immer frei', () => true],
  bronze: ['Bronze', 'ab Stufe 3', (s) => stufe(s.xp).nr >= 3],
  silber: ['Silber', 'ab Stufe 6', (s) => stufe(s.xp).nr >= 6],
  gold: ['Gold', 'ab Stufe 10', (s) => stufe(s.xp).nr >= 10],
  flamme: ['Flamme', '7 Tage Lernserie', (s) => (s.streak.best || s.streak.count) >= 7],
  blitz: ['Blitz', '7 Tagesaufgaben', (s) => (s.zaehler.challenges || 0) >= 7],
  lorbeer: ['Lorbeer', 'eine Lektion bestanden', (s) => Object.values(s.lektionen).some((l) => l.test?.bestanden)],
};
export const rahmenId = () => { const r = store.s.profile.rahmen; return RAHMEN[r]?.[2](store.s) ? r : 'kein'; };
export function rahmenWahl(neu) {
  const s = store.s;
  return h('div', { class: 'avatar-raster rahmen-raster', role: 'group', 'aria-label': 'Rahmen wählen' }, Object.entries(RAHMEN).map(([id, [name, wie, frei]]) => { const ok = frei(s);
    return h('button', { type: 'button', class: 'rahmen-wahl', disabled: !ok, 'aria-pressed': String(rahmenId() === id), title: wie, onclick: () => { s.profile.rahmen = id; store.save(); neu(); } }, h('span', { class: 'avatar-rahmen rahmen-' + id }, avatarBild(s.profile.avatar)), h('span', { class: 'klein' }, ok ? name : '🔒 ', ok ? null : h('span', {}, wie))); }));
}

// ---------- Flamme: wächst mit der Lernserie ----------
export function flamme(tage, cls = '') {
  const g = tage >= 30 ? 5 : tage >= 14 ? 4 : tage >= 7 ? 3 : tage >= 3 ? 2 : tage >= 1 ? 1 : 0;
  return h('span', { class: `flamme flamme-${g} ${cls}` + (bewegung() && g ? ' lodert' : ''), 'aria-hidden': 'true', html: '<svg viewBox="0 0 48 60"><path class="f-aussen" d="M24 2c3 10 15 15 15 31a15 15 0 0 1-30 0c0-7 3-11 6-15 1 5 3 7 5 8 1-9 2-16 4-24z"/><path class="f-innen" d="M24 30c2 5 7 7 7 13a7 7 0 0 1-14 0c0-4 2-6 4-8 0 2 1 3 2 4 0-4 0-6 1-9z"/></svg>' });
}

// ---------- Startseite: „Mein Tag“ ----------
export async function tagKarte() {
  const s = store.s, heute = store.tag(), min = Math.floor(heute.sek / 60), ziel = s.profile.tagesziel, serie = store.streakAktuell(), lage = store.streakLage(), st = stufe(s.xp), faellig = store.srsDue().length, std = new Date().getHours();
  const tage = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); const k = dayKey(d); return { d, an: (s.tage[k]?.xp || 0) > 0, eis: s.streak.gerettet === k, heute: i === 6 }; });
  const erinnerung = lage === 'heute' ? null
    : lage === 'gefahr' ? ['🧊', 'Deine Lernserie hängt am Serienschutz!', `Gestern hast du nicht gelernt. Lerne heute, dann bleibt deine Serie von ${serie} Tagen erhalten.`]
      : serie > 0 ? [std >= 18 ? '⏰' : '🔥', std >= 18 ? 'Heute noch nicht gelernt' : 'Halte deine Lernserie!', `Eine kurze Übung reicht, damit deine Serie von ${serie} Tagen weiterläuft.`]
        : ['👋', 'Schön, dass du da bist!', 'Starte heute eine neue Lernserie – schon eine Übung zählt.'];
  const ring = Math.min(1, min / ziel);
  return h('section', { class: 'mein-tag', 'aria-label': 'Mein Tag' },
    erinnerung ? h('div', { class: 'karte-box erinnerung' + (lage === 'gefahr' ? ' dringend' : ''), role: 'status' }, h('span', { class: 'erinnerung-icon', 'aria-hidden': 'true' }, erinnerung[0]), h('div', {}, h('strong', {}, erinnerung[1]), h('p', { class: 'klein' }, erinnerung[2])), h('a', { class: 'btn', href: '#/tagesaufgabe' }, 'Jetzt 2 Minuten lernen')) : null,
    h('div', { class: 'tag-gitter' },
      h('a', { class: 'karte-box tag-serie', href: '#/fortschritt', 'aria-label': `Lernserie: ${serie} Tage` }, flamme(serie), h('div', {}, h('p', { class: 'gross-zahl' }, String(serie)), h('p', {}, serie === 1 ? 'Tag Lernserie' : 'Tage Lernserie'),
        h('div', { class: 'woche-punkte', role: 'img', 'aria-label': 'Die letzten 7 Tage: ' + tage.map((t) => `${t.d.toLocaleDateString('de-DE', { weekday: 'long' })} ${t.an ? 'gelernt' : t.eis ? 'Serienschutz' : 'nicht gelernt'}`).join(', ') }, tage.map((t) => h('span', { class: 'wp' + (t.an ? ' an' : t.eis ? ' eis' : '') + (t.heute ? ' heute' : '') }, h('span', { class: 'klein', 'data-kein-i18n': '' }, t.d.toLocaleDateString(document.documentElement.lang || 'de', { weekday: 'narrow' })), h('i', {}, t.an ? '✓' : t.eis ? '❄' : '')))),
        h('p', { class: 'klein' }, `🧊 Serienschutz: ${store.schutz()} von 2`))),
      h('a', { class: 'karte-box tag-ziel', href: '#/profil' }, h('div', { class: 'ziel-ring', style: { '--q': ring }, role: 'progressbar', 'aria-valuenow': pct(ring), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': 'Tagesziel' }, h('span', {}, ring >= 1 ? '✔' : `${pct(ring)} %`)),
        h('div', {}, h('h3', {}, `Tagesziel: ${Math.min(min, ziel)} / ${ziel} Min.`), h('p', { class: 'klein' }, ring >= 1 ? 'Geschafft! Morgen geht es weiter.' : `Noch ${ziel - min} Minuten bis zum Ziel.`), h('p', { class: 'klein' }, `Heute: ${heute.xp || 0} Punkte`))),
      h('a', { class: 'karte-box tag-stufe', href: '#/pfad' }, h('span', { class: 'stufe-marke' }, String(st.nr)), h('div', {}, h('h3', {}, `Stufe ${st.nr}`), bar(st.anteil, 'Fortschritt zur nächsten Stufe'), h('p', { class: 'klein' }, `${s.xp} Punkte · noch ${st.bis - s.xp} bis Stufe ${st.nr + 1}`), h('p', { class: 'klein' }, 'Zum Lernpfad →')))),
    h('div', { class: 'gitter klein-gitter' },
      h('a', { class: 'kachel' + (heute.challenge ? '' : ' betont'), href: '#/tagesaufgabe' }, h('span', { class: 'icon', 'aria-hidden': 'true' }, '⚡'), h('h3', {}, 'Tagesaufgabe'), h('p', { class: 'klein' }, heute.challenge ? `✔ Heute geschafft: ${heute.challenge.richtig} von 5` : '5 Aufgaben in 2 Minuten')),
      h('a', { class: 'kachel', href: '#/wiederholen' }, h('span', { class: 'icon', 'aria-hidden': 'true' }, '🗂️'), h('h3', {}, `Heute fällig: ${faellig} ${faellig === 1 ? 'Wort' : 'Wörter'}`), h('p', { class: 'klein' }, 'Karteikasten mit Bildern')),
      h('a', { class: 'kachel', href: '#/mix' }, h('span', { class: 'icon', 'aria-hidden': 'true' }, '⏱️'), h('h3', {}, '5-Minuten-Mischung'), h('p', { class: 'klein' }, heute.mix ? '✔ Heute schon gemacht' : 'Wörter, Grammatik und Hören')),
      h('a', { class: 'kachel', href: '#/aussprache' }, h('span', { class: 'icon', 'aria-hidden': 'true' }, '🎤'), h('h3', {}, 'Aussprache-Sterne'), h('p', { class: 'klein' }, 'Nachsprechen und Sterne sammeln')),
      h('a', { class: 'kachel', href: '#/fehlerheft' }, h('span', { class: 'icon', 'aria-hidden': 'true' }, '📓'), h('h3', {}, `Mein Fehlerheft (${s.fehler.length})`), h('p', { class: 'klein' }, 'Fehler gezielt üben')),
      h('a', { class: 'kachel', href: '#/freunde' }, h('span', { class: 'icon', 'aria-hidden': 'true' }, '👥'), h('h3', {}, 'Freunde'), h('p', { class: 'klein' }, 'Rangliste mit Freunden (freiwillig)'))));
}

// ---------- Wort und Satz des Tages (mit Bild und Ton) ----------
export function tagesWort(ls) {
  const bild = bildIndex(ls), ws = ls.flatMap((l) => l.wortschatz), nr = tagNr(); if (!ws.length) return null;
  const mitBild = ws.filter((w) => bild(w.wort)), w = (mitBild.length >= 20 ? mitBild : ws)[nr % (mitBild.length >= 20 ? mitBild.length : ws.length)];
  const saetze = [...new Set(ls.flatMap((l) => (l.bildwelt?.geschichten || []).flatMap((g) => g.saetze)))], satz = saetze.length ? saetze[nr % saetze.length] : null;
  const hoer = (t, name) => h('button', { type: 'button', class: 'chip', 'aria-label': name, onclick: () => speak(t) }, '🔊');
  return [h('div', { class: 'karte-box tageswort' }, h('h2', {}, '☀️ Wort des Tages'), h('div', { class: 'tw-zeile' }, bild(w.wort) ? h('img', { class: 'tw-bild', src: bildPfad(bild(w.wort)), alt: sinn(w), width: 224, height: 224, loading: 'lazy', 'data-kein-i18n': '' }) : null,
    h('div', {}, h('p', { class: 'gross-wort' }, h('span', { lang: 'de' }, nomenForm(w)), ' ', hoer((w.artikel ? w.artikel + ' ' : '') + w.wort, 'Vorlesen')), store.s.profile.hilfssprache && sinn(w) ? h('p', {}, ar(sinn(w), 'gross')) : null, w.beispiel ? h('p', {}, h('span', { lang: 'de' }, w.beispiel), ' ', hoer(w.beispiel, 'Beispielsatz anhören')) : null,
      w.id ? btn('＋ In den Karteikasten', () => toast(store.srsAdd([w.id]) ? 'Das Wort ist jetzt im Karteikasten.' : 'Das Wort ist schon im Karteikasten.'), 'sek') : null))),
  satz ? h('div', { class: 'karte-box tagessatz' }, h('h2', {}, '💬 Satz des Tages'), h('p', { class: 'gross-wort', lang: 'de' }, satz), h('div', { class: 'knopfreihe' }, btn('🔊 Anhören', () => speak(satz)), btn('🐢 Langsam', () => speak(satz, { rate: 0.65 }), 'sek'), h('a', { class: 'btn sek', href: '#/aussprache' }, '🎤 Nachsprechen'))) : null];
}

// ---------- Lernpfad: Stufen und Lektionen als Weg ----------
export async function pfad(seite) {
  const idx = await ladeIndex(), s = store.s, st = stufe(s.xp);
  seite.append(seitenKopf('pfad', h('h1', {}, '🗺️ Mein Lernpfad')), h('div', { class: 'karte-box pfad-kopf' }, h('span', { class: 'stufe-marke gross' }, String(st.nr)), h('div', {}, h('h2', {}, `Stufe ${st.nr}`), bar(st.anteil, 'Fortschritt zur nächsten Stufe'), h('p', { class: 'klein' }, `${s.xp} Punkte · noch ${st.bis - s.xp} bis Stufe ${st.nr + 1}`), h('p', { class: 'klein' }, 'Punkte bekommst du für jede richtige Antwort, für Spiele, die Tagesaufgabe und die Wiederholung.'))));
  let aktuellGesetzt = false;
  for (const n of idx.niveaus.filter((x) => x.lektionen.some((l) => l.datei))) {
    const knoten = n.lektionen.filter((l) => l.datei).map((l, i) => {
      const q = store.lektionQuote(l.id), test = s.lektionen[l.id]?.test?.bestanden, sterne = test ? 3 : q >= 0.6 ? 2 : q >= 0.2 ? 1 : 0, aktuell = !aktuellGesetzt && !test; if (aktuell) aktuellGesetzt = true;
      return h('li', { class: 'pfad-knoten' + (i % 2 ? ' rechts' : '') + (test ? ' fertig' : aktuell ? ' aktuell' : '') }, h('a', { href: `#/lektion/${l.id}`, 'aria-label': `Lektion ${l.nummer}: ${l.titel}`, 'aria-current': aktuell ? 'step' : null }, h('span', { class: 'pfad-kreis', style: { '--q': q } }, h('span', {}, test ? '✔' : String(l.nummer))),
        h('span', { class: 'pfad-text' }, h('strong', {}, l.titel), h('span', { class: 'pfad-sterne', role: 'img', 'aria-label': `${sterne} von 3 Sternen` }, '★'.repeat(sterne), h('span', { class: 'leer' }, '★'.repeat(3 - sterne))), h('span', { class: 'klein' }, aktuell ? 'Hier geht es weiter →' : `${pct(q)} %`))));
    });
    const nt = s.niveaus[n.id];
    seite.append(h('section', { class: 'pfad', style: { '--nf': n.farbe } }, h('h2', {}, `${n.symbol} ${n.id} · ${n.titel}`), h('ol', { class: 'pfad-liste' }, knoten,
      h('li', { class: 'pfad-knoten ziel' + (nt?.bestanden ? ' fertig' : '') }, h('a', { href: nt?.bestanden ? `#/zertifikat/${n.id}` : `#/niveautest/${n.id}` }, h('span', { class: 'pfad-kreis' }, h('span', {}, '🏆')), h('span', { class: 'pfad-text' }, h('strong', {}, `Niveautest ${n.id}`), h('span', { class: 'klein' }, nt?.bestanden ? 'Bestanden – Zertifikat ansehen' : 'Am Ende des Weges wartet das Zertifikat.')))))));
  }
  seite.append(h('div', { class: 'knopfreihe' }, h('a', { class: 'btn sek', href: '#/urkunde' }, '📜 Meine Lernurkunde'), h('a', { class: 'btn sek', href: '#/fortschritt' }, '🏅 Abzeichen ansehen')));
}

// ---------- Tagesaufgabe: 5 Aufgaben in 2 Minuten ----------
function tagesAufgaben(ls, r) {
  const ws = ls.flatMap((l) => l.wortschatz), bild = bildIndex(ls), mitSinn = ws.filter(sinn), nomen = ws.filter((w) => w.wortart === 'nomen' && ['der', 'die', 'das'].includes(w.artikel) && !w.nurPlural), mitBild = ws.filter((w) => bild(w.wort));
  const andere = (w, pool, n) => { const gesehen = new Set([w.wort]); return misch(pool, r).filter((x) => !gesehen.has(x.wort) && gesehen.add(x.wort) && sinn(x) !== sinn(w)).slice(0, n); };
  const nimm = (pool) => pool[Math.floor(r() * pool.length)];
  const arten = [
    () => { const w = nimm(mitSinn); return { art: 'Was bedeutet das Wort?', frage: h('span', { lang: 'de' }, nomenForm(w)), optionen: misch([w, ...andere(w, mitSinn, 2)], r).map((x) => ({ el: ar(sinn(x)), ok: x === w })), loesung: sinn(w) }; },
    () => { const w = nimm(nomen); return { art: 'Der, die oder das?', frage: h('span', { lang: 'de' }, '___ ' + w.wort), optionen: ['der', 'die', 'das'].map((a) => ({ el: h('span', { lang: 'de' }, a), ok: a === w.artikel })), loesung: `${w.artikel} ${w.wort}` }; },
    () => { const w = nimm(mitBild.length >= 4 ? mitBild : mitSinn), b = bild(w.wort); return { art: b ? 'Was siehst du?' : 'Welches Wort passt?', frage: b ? h('img', { class: 'ta-bild', src: bildPfad(b), alt: 'Bild', width: 224, height: 224 }) : ar(sinn(w), 'gross'), optionen: misch([w, ...andere(w, b ? mitBild : mitSinn, 2)], r).map((x) => ({ el: h('span', { lang: 'de' }, x.wort), ok: x === w })), loesung: w.wort }; },
    () => { const pool = ws.filter((w) => w.beispiel && w.beispiel.includes(w.wort) && w.beispiel.split(' ').length <= 9), w = nimm(pool); return { art: 'Welches Wort fehlt?', frage: h('span', { lang: 'de' }, w.beispiel.replace(w.wort, '_____')), optionen: misch([w, ...andere(w, ws.filter((x) => x.wortart === w.wortart), 2)], r).map((x) => ({ el: h('span', { lang: 'de' }, x.wort), ok: x === w })), loesung: w.beispiel }; },
    () => { const w = nimm(mitSinn); return { art: 'Höre zu. Welches Wort hörst du?', hoeren: w.wort, frage: null, optionen: misch([w, ...andere(w, mitSinn, 2)], r).map((x) => ({ el: h('span', { lang: 'de' }, x.wort), ok: x === w })), loesung: w.wort }; },
  ];
  return arten.map((a) => a());
}
export async function tagesaufgabe(seite) {
  const ls = await ladeNiveau(niveau()), heute = store.tag();
  seite.append(seitenKopf('tagesaufgabe', h('h1', {}, '⚡ Tagesaufgabe')));
  if (ls.flatMap((l) => l.wortschatz).length < 12) { seite.append(h('p', { class: 'karte-box' }, 'Für dein Niveau gibt es noch kein Material.')); return; }
  const buehne = h('div', {}); seite.append(buehne); let uhr = null;
  const vorspann = () => clear(buehne).append(h('div', { class: 'karte-box' }, h('p', {}, 'Fünf kurze Aufgaben, zwei Minuten Zeit. Jeden Tag gibt es eine neue Tagesaufgabe – für alle dieselbe.'),
    heute.challenge ? h('p', { class: 'bestanden' }, `✔ Heute geschafft: ${heute.challenge.richtig} von 5 in ${heute.challenge.sek} Sekunden. Du kannst noch einmal üben (ohne neue Punkte).`) : h('p', { class: 'klein' }, 'Belohnung: 10 Punkte pro richtiger Antwort und 20 Punkte extra, wenn alles stimmt.'),
    h('p', { class: 'klein' }, `Geschaffte Tagesaufgaben: ${store.s.zaehler.challenges || 0}`), btn('▶ Los geht’s', lauf, 'gross')));
  const lauf = () => {
    const aufgaben = tagesAufgaben(ls, zufall(tagNr() * 7919 + niveau().charCodeAt(1))); let i = 0, richtig = 0, rest = 120, warte = null;
    const zeit = h('span', { role: 'timer' }), balken = h('div', { class: 'zeit-balken' }, h('div', {})), feld = h('div', {});
    const ende = () => {
      clearInterval(uhr); clearTimeout(warte); const sek = 120 - Math.max(0, rest), erste = !heute.challenge;
      if (erste) { heute.challenge = { richtig, sek }; store.s.zaehler.challenges = (store.s.zaehler.challenges || 0) + 1; store.addXP(richtig * 10 + (richtig === 5 ? 20 : 0) || 1); } else if (richtig > heute.challenge.richtig) { heute.challenge = { richtig, sek }; store.save(); }
      if (richtig >= 4) konfetti(); ton(richtig >= 3 ? 'sieg' : 'gut');
      clear(buehne).append(h('div', { class: 'karte-box ergebnis' }, h('h2', {}, richtig === 5 ? 'Perfekt!' : richtig >= 3 ? 'Gut gemacht!' : 'Morgen klappt es besser!'), h('p', { class: 'gross-zahl' }, `${richtig} / 5`), h('p', {}, `in ${sek} Sekunden`), erste ? h('p', { class: 'bestanden' }, `+${richtig * 10 + (richtig === 5 ? 20 : 0)} Punkte`) : null,
        h('div', { class: 'knopfreihe' }, h('a', { class: 'btn', href: '#/' }, 'Zur Startseite'), btn('Noch einmal üben', lauf, 'sek'))));
    };
    const zeige = () => {
      if (i >= aufgaben.length) return ende();
      const a = aufgaben[i], melde = h('p', { 'aria-live': 'assertive', class: 'ta-meldung' });
      const ks = a.optionen.map((o) => h('button', { type: 'button', class: 'option', onclick: () => { ks.forEach((k, n) => { k.disabled = true; if (a.optionen[n].ok) k.classList.add('ist-richtig'); }); if (o.ok) { richtig++; ton('gut'); melde.textContent = '✔ Richtig!'; } else { ks[a.optionen.indexOf(o)].classList.add('ist-falsch'); ton('schlecht'); clear(melde).append('✘ ', h('span', { lang: 'de' }, a.loesung)); } warte = setTimeout(() => { i++; zeige(); }, o.ok ? 600 : 1500); } }, o.el));
      clear(feld).append(h('div', { class: 'uebung' }, h('div', { class: 'uebung-typ' }, `Aufgabe ${i + 1} von 5`), h('p', { class: 'frage' }, a.art), a.hoeren ? h('div', { class: 'knopfreihe' }, btn('🔊 Anhören', () => speak(a.hoeren))) : h('p', { class: 'ta-frage gross-wort' }, a.frage), h('div', { class: 'optionen', role: 'group', 'aria-label': 'Antwortmöglichkeiten' }, ks), melde));
      if (a.hoeren) speak(a.hoeren); ks[0].focus({ preventScroll: true });
    };
    const tick = () => { zeit.textContent = `⏱ ${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')}`; balken.firstChild.style.width = (rest / 120) * 100 + '%'; if (rest-- <= 0) ende(); };
    clear(buehne).append(h('div', { class: 'spiel-leiste' }, zeit, h('span', {}, 'Tagesaufgabe')), balken, feld); tick(); uhr = setInterval(tick, 1000); zeige();
  };
  vorspann();
  return () => clearInterval(uhr);
}

// ---------- Aussprache-Sterne ----------
const sterneAus = (q) => (q >= 0.88 ? 3 : q >= 0.68 ? 2 : q >= 0.45 ? 1 : 0);
const sterneEl = (n) => h('span', { class: 'sterne', role: 'img', 'aria-label': `${n} von 3 Sternen` }, [1, 2, 3].map((i) => h('span', { class: i <= n ? 'an' : '' }, '★')));
export async function aussprache(seite) {
  const ls = await ladeNiveau(niveau()), ws = ls.flatMap((l) => l.wortschatz), mitErkennung = erkennungVerfuegbar();
  seite.append(h('h1', {}, '🎤 Aussprache-Sterne'));
  const pool = [...new Set([...ws.filter((w) => w.beispiel && w.beispiel.split(' ').length <= 7).map((w) => w.beispiel), ...ls.flatMap((l) => (l.bildwelt?.geschichten || []).flatMap((g) => g.saetze))])];
  if (pool.length < 5) { seite.append(h('p', { class: 'karte-box' }, 'Für dein Niveau gibt es noch kein Material.')); return; }
  const z = (store.s.aussprache ||= {});
  seite.append(h('p', {}, mitErkennung ? 'Höre den Satz, sprich ihn nach und bekomme 1 bis 3 Sterne. Die Spracherkennung deines Browsers vergleicht, was sie verstanden hat – das ist eine Orientierung, kein Urteil.' : 'Höre den Satz, nimm dich auf und vergleiche deine Aufnahme mit dem Vorbild. Dein Browser hat keine Spracherkennung – gib dir die Sterne deshalb selbst.'),
    h('p', { class: 'klein' }, `Gesammelte Sterne: ${Object.values(z).reduce((a, b) => a + b, 0)} · Sätze mit 3 Sternen: ${Object.values(z).filter((x) => x === 3).length}`));
  const buehne = h('div', {}); seite.append(buehne);
  const runde = () => {
    const saetze = shuffle(pool).slice(0, 5); let i = 0, summe = 0;
    const zeige = () => {
      if (i >= saetze.length) { if (summe >= 12) konfetti(); ton('sieg'); store.addXP(summe * 2 || 1); clear(buehne).append(h('div', { class: 'karte-box ergebnis' }, h('h2', {}, 'Runde fertig!'), h('p', { class: 'gross-zahl' }, `${summe} / 15`), h('p', {}, 'Sterne in dieser Runde'), h('div', { class: 'knopfreihe' }, btn('Neue Runde', runde), h('a', { class: 'btn sek', href: '#/' }, 'Zur Startseite')))); return; }
      const satz = saetze[i], erg = h('div', { 'aria-live': 'polite', class: 'as-ergebnis' }); let beste = 0, laeuft = false;
      const weiter = btn('Weiter →', () => { summe += beste; i++; zeige(); }, 'gross'); weiter.disabled = true;
      const gib = (n, gehoert) => {
        beste = Math.max(beste, n); weiter.disabled = false; ton(n >= 2 ? 'gut' : 'klick');
        const schluessel = satz.slice(0, 60); if (n > (z[schluessel] || 0)) { if (n === 3) store.s.zaehler.sterne3 = (store.s.zaehler.sterne3 || 0) + 1; z[schluessel] = n; store.badges(); store.save(); }
        clear(erg).append(sterneEl(n), h('p', {}, n === 3 ? 'Ausgezeichnet!' : n === 2 ? 'Gut! Noch etwas deutlicher, dann sind es drei Sterne.' : n === 1 ? 'Ein Anfang. Höre noch einmal langsam zu und versuche es wieder.' : 'Das war noch nicht zu verstehen. Höre langsam zu und sprich Wort für Wort.'), gehoert != null ? h('p', { class: 'klein' }, 'Verstanden wurde: ', h('q', { lang: 'de' }, gehoert || '–')) : null);
      };
      const sprich = btn('🎤 Jetzt sprechen', async () => {
        if (laeuft) return; laeuft = true; sprich.disabled = true; clear(erg).append(h('p', {}, 'Ich höre zu … sprich jetzt.'));
        try { const t = await erkenne(); gib(sterneAus(aehnlichkeit(t, satz)), t); } catch { clear(erg).append(h('p', { class: 'warum' }, 'Das Mikrofon oder die Spracherkennung ist gerade nicht verfügbar. Nimm dich unten auf und bewerte dich selbst.'), selbst()); }
        laeuft = false; sprich.disabled = false;
      }, 'gross');
      const selbst = () => h('div', { class: 'knopfreihe', role: 'group', 'aria-label': 'Selbst bewerten' }, h('span', {}, 'Wie nah war es am Vorbild?'), [1, 2, 3].map((n) => btn('★'.repeat(n), () => gib(n, null), 'sek')));
      clear(buehne).append(h('p', { class: 'klein' }, `Satz ${i + 1} von 5`), bar(i / 5, 'Fortschritt'), h('div', { class: 'karte-box aussprache-karte' }, h('p', { class: 'gross-wort', lang: 'de' }, satz),
        h('div', { class: 'knopfreihe' }, btn('🔊 Anhören', () => speak(satz)), btn('🐢 Langsam', () => speak(satz, { rate: 0.65 }), 'sek')),
        mitErkennung ? h('div', { class: 'knopfreihe' }, sprich) : null, aufnahmeVerfuegbar() ? h('details', { open: !mitErkennung }, h('summary', {}, 'Aufnehmen und mit dem Vorbild vergleichen'), recorderWidget(satz), mitErkennung ? null : selbst()) : mitErkennung ? null : h('p', { class: 'warum' }, 'Dieser Browser kann nicht aufnehmen. Sprich den Satz laut nach.'), erg, h('div', { class: 'knopfreihe' }, weiter, btn('Überspringen', () => { i++; zeige(); }, 'sek'))));
    };
    zeige();
  };
  runde();
}

// ---------- Lernurkunde zum Ausdrucken ----------
export async function urkunde(seite) {
  const idx = await ladeIndex(), s = store.s, st = stufe(s.xp);
  const tests = Object.values(s.lektionen).filter((l) => l.test?.bestanden).length, abz = Object.keys(s.abzeichen), std = Math.round(store.lernzeit() / 360) / 10;
  const hoechstes = idx.niveaus.filter((n) => s.niveaus[n.id]?.bestanden).pop();
  const datum = new Date().toLocaleDateString(document.documentElement.lang || 'de', { day: 'numeric', month: 'long', year: 'numeric' });
  seite.append(h('div', { class: 'zertifikat urkunde', style: { '--nf': '#a8843f' } }, h('div', { class: 'z-logo', 'aria-hidden': 'true', html: MARKE }), h('p', { class: 'z-klein' }, 'Deutsch Schritt für Schritt'), h('h1', {}, 'Lernurkunde'),
    h('p', {}, 'Diese Urkunde zeigt den Lernstand von'), h('p', { class: 'z-name', 'data-kein-i18n': '' }, s.profile.name || '—'),
    h('dl', { class: 'urkunde-werte' }, [['Stufe', st.nr], ['Punkte', s.xp], ['Längste Lernserie (Tage)', s.streak.best || s.streak.count || 0], ['Lernzeit (Stunden)', String(std).replace('.', ',')], ['Bestandene Lektionstests', tests], ['Wörter im Karteikasten', Object.keys(s.srs).length], ['Abzeichen', abz.length]].map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, String(v))))),
    hoechstes ? h('p', { class: 'z-niveau' }, `${hoechstes.symbol} Niveautest ${hoechstes.id} bestanden`) : null,
    abz.length ? h('p', { class: 'urkunde-abzeichen', 'aria-label': 'Abzeichen' }, abz.map((id) => h('span', { title: ABZEICHEN[id]?.[1] }, ABZEICHEN[id]?.[0] || ''))) : null,
    h('p', { class: 'z-klein' }, datum), h('p', { class: 'z-klein' }, 'Lernurkunde dieser Plattform – kein offizielles Sprachzertifikat.')),
  h('div', { class: 'knopfreihe nicht-drucken' }, btn('🖨 Drucken oder als PDF speichern', () => window.print()), h('a', { class: 'btn sek', href: '#/profil' }, 'Namen im Profil ändern'), h('a', { class: 'btn sek', href: '#/pfad' }, 'Zum Lernpfad')));
}

// ---------- Freunde-Rangliste (freiwillig) ----------
const wochenXP = (s) => [...Array(7)].reduce((a, _, i) => { const d = new Date(); d.setDate(d.getDate() - i); return a + (s.tage[dayKey(d)]?.xp || 0); }, 0);
const neuerCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
export async function freunde(seite) {
  const konto = auth.aktuell(), s = store.s, p = s.profile;
  seite.append(h('h1', {}, '👥 Freunde-Rangliste'), h('p', {}, 'Lerne zusammen mit Freunden: Wer hat diese Woche die meisten Punkte? Die Rangliste ist freiwillig und privat. Nur wer deinen Freundescode kennt, sieht deinen Namen, deine Punkte und deine Lernserie – sonst niemand.'));
  if (!konto || konto.gast) { seite.append(h('div', { class: 'karte-box' }, h('p', {}, 'Für die Rangliste brauchst du ein Konto, damit deine Punkte sicher gespeichert sind.'), h('div', { class: 'knopfreihe' }, h('a', { class: 'btn', href: '#/registrieren' }, 'Konto erstellen'), h('a', { class: 'btn sek', href: '#/anmelden' }, 'Anmelden')))); return; }
  const C = await import('../cloud.js'), buehne = h('div', {}); seite.append(buehne);
  const ich = () => ({ name: (p.name || konto.name || '').slice(0, 30), code: p.freundecode, xp: s.xp, woche: wochenXP(s), serie: store.streakAktuell(), stufe: stufe(s.xp).nr });
  const zeichne = async () => {
    clear(buehne);
    if (!p.rangliste) { buehne.append(h('div', { class: 'karte-box' }, h('h2', {}, 'Die Rangliste ist ausgeschaltet'), h('p', {}, 'Wenn du sie einschaltest, werden dein Name, deine Punkte, deine Stufe und deine Lernserie in der Datenbank gespeichert. Du kannst sie jederzeit wieder ausschalten – dann wird der Eintrag gelöscht.'),
      btn('Rangliste einschalten', async () => { p.freundecode ||= neuerCode(); p.freunde ||= []; try { await C.ranglisteSetzen(konto.id, ich()); p.rangliste = true; store.save(); } catch { toast('Die Rangliste ist gerade nicht erreichbar. Bitte später noch einmal versuchen.'); } zeichne(); }))); return; }
    const feld = h('input', { class: 'eingabe', type: 'text', maxlength: 6, autocapitalize: 'characters', 'aria-label': 'Freundescode', placeholder: 'Freundescode (6 Zeichen)' }), liste = h('div', { class: 'karte-box' }, h('p', {}, 'Rangliste wird geladen …'));
    buehne.append(h('div', { class: 'karte-box' }, h('h2', {}, 'Mein Freundescode'), h('p', { class: 'freundecode', 'data-kein-i18n': '' }, p.freundecode), h('p', { class: 'klein' }, 'Gib diesen Code deinen Freunden. Sie tragen ihn bei sich ein – und du ihren Code bei dir.'),
      h('div', { class: 'knopfreihe' }, btn('Code kopieren', async () => { try { await navigator.clipboard.writeText(p.freundecode); toast('Code kopiert.'); } catch { toast('Kopieren hat nicht geklappt. Bitte den Code abschreiben.'); } }, 'sek')),
      h('form', { class: 'knopfreihe', onsubmit: (e) => { e.preventDefault(); const c = feld.value.trim().toUpperCase(); if (!/^[A-Z2-9]{6}$/.test(c)) return toast('Ein Freundescode hat 6 Zeichen.'); if (c === p.freundecode) return toast('Das ist dein eigener Code.'); p.freunde = [...new Set([...(p.freunde || []), c])].slice(0, 30); store.save(); zeichne(); } }, feld, h('button', { class: 'btn', type: 'submit' }, 'Freund hinzufügen'))), liste,
    h('div', { class: 'knopfreihe' }, btn('Rangliste ausschalten und meinen Eintrag löschen', async () => { try { await C.ranglisteLoeschen(konto.id); } catch { return toast('Der Eintrag konnte gerade nicht gelöscht werden. Bitte später noch einmal versuchen.'); } p.rangliste = false; store.save(); zeichne(); }, 'sek')));
    try {
      await C.ranglisteSetzen(konto.id, ich());
      const alle = [ich(), ...(p.freunde?.length ? await C.ranglisteHolen(p.freunde) : [])].sort((a, b) => b.woche - a.woche || b.xp - a.xp), gefunden = new Set(alle.map((x) => x.code));
      clear(liste).append(h('h2', {}, 'Diese Woche'), h('ol', { class: 'rangliste' }, alle.map((x, i) => h('li', { class: x.code === p.freundecode ? 'ich' : '' }, h('span', { class: 'rang' }, ['🥇', '🥈', '🥉'][i] || String(i + 1)), h('span', { class: 'rang-name', 'data-kein-i18n': '' }, x.name || '—'), h('span', { class: 'klein' }, `Stufe ${x.stufe || 1} · 🔥 ${x.serie || 0}`), h('strong', {}, `${x.woche || 0} Punkte`),
        x.code !== p.freundecode ? h('button', { type: 'button', class: 'chip', 'aria-label': 'Freund entfernen', onclick: () => { p.freunde = p.freunde.filter((c) => c !== x.code); store.save(); zeichne(); } }, '🗑') : null))),
      (p.freunde || []).filter((c) => !gefunden.has(c)).length ? h('p', { class: 'klein' }, 'Noch nicht gefunden (Code falsch oder Rangliste dort ausgeschaltet): ', h('span', { 'data-kein-i18n': '' }, (p.freunde || []).filter((c) => !gefunden.has(c)).join(', '))) : null,
      alle.length === 1 ? h('p', {}, 'Noch keine Freunde eingetragen. Teile deinen Code!') : null);
    } catch { clear(liste).append(h('p', { class: 'warum' }, 'Die Rangliste ist gerade nicht erreichbar (kein Internet oder die Datenbank-Regeln fehlen noch).')); }
  };
  zeichne();
}
