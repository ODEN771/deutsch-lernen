import { h, bar, ar, pct, nomenForm, dayKey } from '../ui.js';
import { store } from '../storage.js';
import { ladeIndex, ladeNiveau } from '../content.js';
import { BEREICHE } from '../exercise.js';
import { tagKarte, tagesWort } from './motiv.js';
import { szeneBild, bildKontext, mitBild, textVon } from '../bilder.js';
import { lektionBild, themaBild } from '../titelbilder.js';
import { premium } from './grundlagen.js';
const NIVEAU_BILD = { A1: 'szene1', A2: 'szene3', B1: 'szene4', B2: 'szene8', C1: 'szene2' };

const HELD_SVG = '<svg viewBox="0 0 360 260" xmlns="http://www.w3.org/2000/svg" fill="none"><circle cx="262" cy="74" r="118" stroke="currentColor" stroke-opacity=".10"/><circle cx="262" cy="74" r="82" stroke="currentColor" stroke-opacity=".14"/><circle cx="262" cy="74" r="46" stroke="currentColor" stroke-opacity=".18"/><g stroke="currentColor" stroke-opacity=".55" stroke-width="1.5"><path d="M20 236h56v-34h60v-34h60v-34h60v-34h64"/></g><g fill="currentColor" fill-opacity=".07"><path d="M20 236h56v-34h60v-34h60v-34h60v-34h64v170H20z"/></g><g class="held-gold" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M34 222c30-2 34-32 72-34s34-32 62-34 32-32 60-34 34-30 62-34"/><path d="M276 78l14 8-16 6"/></g><g class="held-punkt"><circle cx="48" cy="220" r="5"/><circle cx="106" cy="188" r="5"/><circle cx="166" cy="154" r="5"/><circle cx="226" cy="120" r="5"/><circle cx="288" cy="86" r="6.5"/></g><g fill="currentColor" font-family="ui-serif,Georgia,serif" font-size="15" font-weight="600" fill-opacity=".9"><text x="36" y="254">A1</text><text x="96" y="222">A2</text><text x="156" y="188">B1</text><text x="216" y="154">B2</text><text x="278" y="120">C1</text></g></svg>';

export const SPIELE = [['hive', '🍯', 'Hive', 'Wortschatz-Waben mit Honig füllen'], ['artikel', '🎯', 'Der, die oder das?', 'Alle Artikel fehlerfrei schaffen'], ['falling', '🌧', 'Falling Words', 'Das richtige Wort fangen'], ['connect', '🔗', 'Word Connection', 'Buchstaben zum Wort verbinden'], ['stack', '🧱', 'Word Stack', 'Wörter im 5×4-Raster finden'],
  ['memory', '🧠', 'Memory', 'Bild und Wort als Paar finden'], ['wisch', '👆', 'Artikel-Wischen', 'der, die, das – 60 Sekunden wischen'], ['rennen', '🏁', 'Satz-Rennen', 'Sätze bauen gegen die Uhr']];

// Nächster Schritt für zahlende Lernende: die erste noch nicht bestandene Lektion des eigenen Niveaus
function weiterKarte(idx) {
  if (!premium()) return null;
  const s = store.s, n = idx.niveaus.find((x) => x.id === (s.profile.niveau || 'A1')) || idx.niveaus[0];
  const l = n.lektionen.filter((x) => x.datei).find((x) => !s.lektionen[x.id]?.test?.bestanden); if (!l) return null;
  const q = store.lektionQuote(l.id);
  return h('a', { class: 'karte-box weiter-karte', href: `#/lektion/${l.id}`, style: { '--nf': n.farbe } }, mitBild({ art: 'szene', el: lektionBild(l.id, 'neben') || szeneBild('szene1') }, [
    h('span', { class: 'weiter-marke' }, q > 0 ? 'Hier geht es weiter' : 'Dein nächster Schritt'),
    h('p', { class: 'nummer' }, `${n.id} · Lektion ${l.nummer}`), h('h2', {}, l.titel), h('p', { class: 'klein' }, l.themen || ''),
    bar(q, 'Fortschritt'), h('p', { class: 'klein' }, `${pct(q)} % geübt · `, 'Test offen'),
    h('span', { class: 'btn' }, q > 0 ? 'Lektion fortsetzen →' : 'Lektion starten →')]));
}

export async function home(seite) {
  const idx = await ladeIndex(), s = store.s, std = new Date().getHours();
  const gruss = std < 5 ? 'Gute Nacht' : std < 11 ? 'Guten Morgen' : std < 18 ? 'Guten Tag' : 'Guten Abend';
  const motiv = std < 11 ? 'Ein guter Start in den Tag: 5 Minuten Deutsch!' : std < 18 ? 'Eine kleine Übung zwischendurch bringt dich weiter.' : 'Noch eine kurze Runde vor dem Schlafen?';
  const heute = store.tag(), min = Math.floor(heute.sek / 60), ziel = s.profile.tagesziel, faellig = store.srsDue().length;
  seite.append(h('section', { class: 'held' },
    h('div', { class: 'held-bild', 'aria-hidden': 'true', html: HELD_SVG }),
    h('p', { class: 'held-zeile' }, 'Deutsch · A1 bis C1'),
    h('h1', {}, `${gruss}${s.profile.name ? ', ' + s.profile.name : ''}!`),
    h('p', {}, 'Deutsch Schritt für Schritt: Lerne Deutsch von A1 bis C1 – mit echten Übungen, sofortiger Antwortkontrolle, acht Lernspielen und Arabisch als Hilfssprache.'),
    h('p', { class: 'klein' }, motiv),
    h('div', { class: 'knopfreihe' }, h('a', { class: 'btn gross', href: Object.values(s.grundlagen || {}).filter((x) => x.best >= 0.8).length < 24 && !s.profile.eingestuft ? '#/grundlagen' : '#/lernen' }, 'Jetzt Deutsch lernen'), !s.profile.eingestuft ? h('a', { class: 'btn sek gross', href: '#/einstufung' }, 'Einstufungstest machen') : null)));

  seite.append(h('a', { class: 'karte-box gl-start', href: '#/grundlagen' }, mitBild({ art: 'szene', el: themaBild('grundkurs', 'neben') }, [h('span', { class: 'gl-gratis' }, 'Kostenlos starten'), h('h2', {}, '🌱 Grundkurs: Deutsch von null (A1)'),
    h('p', {}, 'Der erste Schritt für alle: Alphabet, Zahlen, Aussprache, erste Wörter, wichtige Sätze und Grundgrammatik – mit Ton, Karteikarten, Übungen und Mini-Tests.'),
    h('span', { class: 'btn' }, Object.keys(s.grundlagen || {}).length ? 'Grundkurs fortsetzen →' : 'Hier beginnen →')])));

  const weiter = weiterKarte(idx); if (weiter) seite.append(weiter);

  seite.append(await tagKarte());

  seite.append(h('section', {}, h('h2', {}, 'Die Niveaus A1–C1'), h('div', { class: 'gitter' }, idx.niveaus.map((n) => {
    const da = n.lektionen.filter((l) => l.datei), q = da.length ? da.reduce((a, l) => a + store.lektionQuote(l.id), 0) / da.length : 0;
    return h('a', { class: 'kachel niveau-kachel mit-bild', href: `#/lernen/${n.id}`, style: { '--nf': n.farbe } }, themaBild('niveau-' + n.id.toLowerCase()) || szeneBild(NIVEAU_BILD[n.id] || 'szene1', 'kachel-bild'), h('span', { class: 'icon', 'aria-hidden': 'true' }, n.symbol), h('h3', {}, `${n.id} · ${n.titel}`), h('p', { class: 'klein' }, n.beschreibung), bar(q, `Fortschritt ${n.id}`),
      h('p', { class: 'klein' }, da.length ? `${da.length} von ${n.lektionen.length} Lektionen verfügbar · ${pct(q)} %` : 'Material folgt'));
  }))));

  seite.append(h('section', {}, h('h2', {}, 'Lernbereiche'), h('div', { class: 'gitter klein-gitter' }, Object.entries(BEREICHE).map(([b, [name, icon]]) => h('a', { class: 'kachel mit-bild bereich-kachel', href: `#/bereich/${b}` }, themaBild(b), h('h3', {}, h('span', { 'aria-hidden': 'true' }, icon + ' '), h('span', {}, name)))))));
  seite.append(h('section', {}, h('h2', {}, 'Lernspiele'), h('div', { class: 'gitter klein-gitter' }, SPIELE.map(([k, icon, name, text]) => h('a', { class: 'kachel spiel-' + k, href: `#/spiel/${k}` }, h('span', { class: 'icon', 'aria-hidden': 'true' }, icon), h('h3', {}, name), h('p', { class: 'klein' }, text))))));

  const beliebt = idx.niveaus.flatMap((n) => n.lektionen.filter((l) => l.datei).map((l) => ({ ...l, n }))).slice(0, 3);
  const bx = bildKontext('start');
  if (beliebt.length) seite.append(h('section', {}, h('h2', {}, 'Beliebte Lektionen'), h('div', { class: 'gitter' }, beliebt.map((l) => h('a', { class: 'kachel mit-bild', href: `#/lektion/${l.id}`, style: { '--nf': l.n.farbe } }, lektionBild(l.id) || szeneBild(bx.szene(`${l.titel} ${l.themen || ''}`), 'kachel-bild'), h('span', { class: 'nummer' }, `${l.n.id} · Lektion ${l.nummer}`), h('h3', {}, l.titel), h('p', { class: 'klein' }, l.themen || ''), bar(store.lektionQuote(l.id), 'Fortschritt'))))));

  // Wort des Tages + Landeskunde (aus den Lektionsdaten, wechselt täglich)
  const ls = await ladeNiveau(s.profile.niveau || 'A1').catch(() => []);
  const lks = ls.filter((l) => l.landeskunde), lkL = lks[Math.floor(Date.now() / 864e5) % Math.max(1, lks.length)], lk = lkL?.landeskunde, tw = tagesWort(ls);
  if (tw) seite.append(h('section', { class: 'gitter' }, tw, lk ? h('div', { class: 'karte-box landeskunde' }, mitBild((() => { const k = themaBild('k-' + lkL.id, 'neben'); return k ? { art: 'szene', el: k } : bx.hauptbild(textVon(lk.titel, lk.text)); })(), [h('h2', {}, `🗺️ ${lk.titel}`), h('p', {}, lk.text)])) : null));
  seite.append(h('section', { class: 'knopfreihe' }, h('a', { class: 'btn sek', href: '#/diktat' }, '🎧 Diktat-Modus'), h('a', { class: 'btn sek', href: '#/detektiv' }, '🔎 Artikel-Detektiv'), h('a', { class: 'btn sek', href: '#/stolpersteine' }, '⚠ Typische Fehler (Arabisch → Deutsch)')));
}
