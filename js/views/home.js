import { h, bar, ar, pct, nomenForm, dayKey } from '../ui.js';
import { store } from '../storage.js';
import { ladeIndex, ladeNiveau } from '../content.js';
import { BEREICHE } from '../exercise.js';
import { speak } from '../audio.js';

const HELD_SVG = '<svg viewBox="0 0 360 260" xmlns="http://www.w3.org/2000/svg" fill="none"><circle cx="262" cy="74" r="118" stroke="currentColor" stroke-opacity=".10"/><circle cx="262" cy="74" r="82" stroke="currentColor" stroke-opacity=".14"/><circle cx="262" cy="74" r="46" stroke="currentColor" stroke-opacity=".18"/><g stroke="currentColor" stroke-opacity=".55" stroke-width="1.5"><path d="M20 236h56v-34h60v-34h60v-34h60v-34h64"/></g><g fill="currentColor" fill-opacity=".07"><path d="M20 236h56v-34h60v-34h60v-34h60v-34h64v170H20z"/></g><g class="held-gold" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M34 222c30-2 34-32 72-34s34-32 62-34 32-32 60-34 34-30 62-34"/><path d="M276 78l14 8-16 6"/></g><g class="held-punkt"><circle cx="48" cy="220" r="5"/><circle cx="106" cy="188" r="5"/><circle cx="166" cy="154" r="5"/><circle cx="226" cy="120" r="5"/><circle cx="288" cy="86" r="6.5"/></g><g fill="currentColor" font-family="ui-serif,Georgia,serif" font-size="15" font-weight="600" fill-opacity=".9"><text x="36" y="254">A1</text><text x="96" y="222">A2</text><text x="156" y="188">B1</text><text x="216" y="154">B2</text><text x="278" y="120">C1</text></g></svg>';

export const SPIELE = [['hive', '🍯', 'Hive', 'Wortschatz-Waben mit Honig füllen'], ['artikel', '🎯', 'Der, die oder das?', 'Alle Artikel fehlerfrei schaffen'], ['falling', '🌧', 'Falling Words', 'Das richtige Wort fangen'], ['connect', '🔗', 'Word Connection', 'Buchstaben zum Wort verbinden'], ['stack', '🧱', 'Word Stack', 'Wörter im 5×4-Raster finden']];

export async function home(seite) {
  const idx = await ladeIndex(), s = store.s, std = new Date().getHours();
  const gruss = std < 5 ? 'Gute Nacht' : std < 11 ? 'Guten Morgen' : std < 18 ? 'Guten Tag' : 'Guten Abend';
  const motiv = std < 11 ? 'Ein guter Start in den Tag: 5 Minuten Deutsch!' : std < 18 ? 'Eine kleine Übung zwischendurch bringt dich weiter.' : 'Noch eine kurze Runde vor dem Schlafen?';
  const heute = store.tag(), min = Math.floor(heute.sek / 60), ziel = s.profile.tagesziel, faellig = store.srsDue().length;
  seite.append(h('section', { class: 'held' },
    h('div', { class: 'held-bild', 'aria-hidden': 'true', html: HELD_SVG }),
    h('p', { class: 'held-zeile' }, 'Deutsch · A1 bis C1'),
    h('h1', {}, `${gruss}${s.profile.name ? ', ' + s.profile.name : ''}!`),
    h('p', {}, 'Deutsch Schritt für Schritt: Lerne Deutsch von A1 bis C1 – mit echten Übungen, sofortiger Antwortkontrolle, fünf Lernspielen und Arabisch als Hilfssprache.'),
    h('p', { class: 'klein' }, motiv),
    h('div', { class: 'knopfreihe' }, h('a', { class: 'btn gross', href: Object.values(s.grundlagen || {}).filter((x) => x.best >= 0.8).length < 24 && !s.profile.eingestuft ? '#/grundlagen' : '#/lernen' }, 'Jetzt Deutsch lernen'), !s.profile.eingestuft ? h('a', { class: 'btn sek gross', href: '#/einstufung' }, 'Einstufungstest machen') : null)));

  seite.append(h('a', { class: 'karte-box gl-start', href: '#/grundlagen' }, h('span', { class: 'gl-gratis' }, 'Kostenlos starten'), h('h2', {}, '🌱 Grundkurs: Deutsch von null (A1)'),
    h('p', {}, 'Der erste Schritt für alle: Alphabet, Zahlen, Aussprache, erste Wörter, wichtige Sätze und Grundgrammatik – mit Ton, Karteikarten, Übungen und Mini-Tests.'),
    h('span', { class: 'btn' }, Object.keys(s.grundlagen || {}).length ? 'Grundkurs fortsetzen →' : 'Hier beginnen →')));

  seite.append(h('section', { 'aria-label': 'Mein Tag' }, h('div', { class: 'gitter klein-gitter' },
    h('a', { class: 'kachel', href: '#/fortschritt' }, h('span', { class: 'icon', 'aria-hidden': 'true' }, '🔥'), h('h3', {}, `${store.streakAktuell()} ${store.streakAktuell() === 1 ? 'Tag' : 'Tage'} Lernserie`), h('p', { class: 'klein' }, `${s.xp} Punkte gesamt`)),
    h('a', { class: 'kachel', href: '#/profil' }, h('span', { class: 'icon', 'aria-hidden': 'true' }, '🎯'), h('h3', {}, `Tagesziel: ${Math.min(min, ziel)} / ${ziel} Min.`), bar(Math.min(1, min / ziel), 'Tagesziel')),
    h('a', { class: 'kachel', href: '#/wiederholen' }, h('span', { class: 'icon', 'aria-hidden': 'true' }, '🗂️'), h('h3', {}, `Heute fällig: ${faellig} ${faellig === 1 ? 'Wort' : 'Wörter'}`), h('p', { class: 'klein' }, 'Intelligente Wiederholung (Karteikasten)')),
    h('a', { class: 'kachel', href: '#/mix' }, h('span', { class: 'icon', 'aria-hidden': 'true' }, '⏱️'), h('h3', {}, '5-Minuten-Mischung'), h('p', { class: 'klein' }, heute.mix ? '✔ Heute schon gemacht' : 'Wörter, Grammatik und Hören')),
    h('a', { class: 'kachel', href: '#/fehlerheft' }, h('span', { class: 'icon', 'aria-hidden': 'true' }, '📓'), h('h3', {}, `Mein Fehlerheft (${s.fehler.length})`), h('p', { class: 'klein' }, 'Fehler gezielt üben')))));

  seite.append(h('section', {}, h('h2', {}, 'Die Niveaus A1–C1'), h('div', { class: 'gitter' }, idx.niveaus.map((n) => {
    const da = n.lektionen.filter((l) => l.datei), q = da.length ? da.reduce((a, l) => a + store.lektionQuote(l.id), 0) / da.length : 0;
    return h('a', { class: 'kachel niveau-kachel', href: `#/lernen/${n.id}`, style: { '--nf': n.farbe } }, h('span', { class: 'icon', 'aria-hidden': 'true' }, n.symbol), h('h3', {}, `${n.id} · ${n.titel}`), h('p', { class: 'klein' }, n.beschreibung), bar(q, `Fortschritt ${n.id}`),
      h('p', { class: 'klein' }, da.length ? `${da.length} von ${n.lektionen.length} Lektionen verfügbar · ${pct(q)} %` : 'Material folgt'));
  }))));

  seite.append(h('section', {}, h('h2', {}, 'Lernbereiche'), h('div', { class: 'gitter klein-gitter' }, Object.entries(BEREICHE).map(([b, [name, icon]]) => h('a', { class: 'kachel', href: `#/bereich/${b}` }, h('span', { class: 'icon', 'aria-hidden': 'true' }, icon), h('h3', {}, name))))));
  seite.append(h('section', {}, h('h2', {}, 'Lernspiele'), h('div', { class: 'gitter klein-gitter' }, SPIELE.map(([k, icon, name, text]) => h('a', { class: 'kachel spiel-' + k, href: `#/spiel/${k}` }, h('span', { class: 'icon', 'aria-hidden': 'true' }, icon), h('h3', {}, name), h('p', { class: 'klein' }, text))))));

  const beliebt = idx.niveaus.flatMap((n) => n.lektionen.filter((l) => l.datei).map((l) => ({ ...l, n }))).slice(0, 3);
  if (beliebt.length) seite.append(h('section', {}, h('h2', {}, 'Beliebte Lektionen'), h('div', { class: 'gitter' }, beliebt.map((l) => h('a', { class: 'kachel', href: `#/lektion/${l.id}`, style: { '--nf': l.n.farbe } }, h('span', { class: 'nummer' }, `${l.n.id} · Lektion ${l.nummer}`), h('h3', {}, l.titel), h('p', { class: 'klein' }, l.themen || ''), bar(store.lektionQuote(l.id), 'Fortschritt'))))));

  // Wort des Tages + Landeskunde (aus den Lektionsdaten, wechselt täglich)
  const ls = await ladeNiveau(s.profile.niveau || 'A1').catch(() => []);
  const ws = ls.flatMap((l) => l.wortschatz), tagNr = Math.floor(Date.now() / 864e5);
  if (ws.length) {
    const w = ws[tagNr % ws.length], lk = ls.filter((l) => l.landeskunde)[tagNr % Math.max(1, ls.filter((l) => l.landeskunde).length)]?.landeskunde;
    seite.append(h('section', { class: 'gitter' },
      h('div', { class: 'karte-box' }, h('h2', {}, '☀️ Wort des Tages'), h('p', { class: 'gross-wort', lang: 'de' }, nomenForm(w), ' ', h('button', { type: 'button', class: 'chip', 'aria-label': 'Vorlesen', onclick: () => speak(w.wort) }, '🔊')), s.profile.hilfssprache && w.ar ? h('p', {}, ar(w.ar, 'gross')) : null, w.beispiel ? h('p', { lang: 'de' }, w.beispiel) : null),
      lk ? h('div', { class: 'karte-box landeskunde' }, h('h2', {}, `🗺️ ${lk.titel}`), h('p', {}, lk.text)) : null));
  }
  seite.append(h('section', { class: 'knopfreihe' }, h('a', { class: 'btn sek', href: '#/diktat' }, '🎧 Diktat-Modus'), h('a', { class: 'btn sek', href: '#/detektiv' }, '🔎 Artikel-Detektiv'), h('a', { class: 'btn sek', href: '#/stolpersteine' }, '⚠ Typische Fehler (Arabisch → Deutsch)')));
}
