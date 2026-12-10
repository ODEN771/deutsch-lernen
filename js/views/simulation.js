// Prüfungssimulationen (Goethe, telc, ÖSD): Übersicht, Vergleich, Seite einer Prüfung, Start eines Modellsatzes.
import { ladeJson } from '../tresor.js';
import { szeneBild } from '../bilder.js';
import { seitenKopf, themaBild } from '../titelbilder.js';
// Prüfungs-Kacheln: Szene passend zum Niveau (Kurs, Einkaufen, Arbeit)
const SIM_BILD = { A1: 'szene1', A2: 'szene3', B1: 'szene4' };
import { h, pct } from '../ui.js';
import { store } from '../storage.js';
import { PRUEFUNGEN, pruefung } from '../sim/index.js';
import { runSimulation, verlaufGrafik, modulMax, HINWEIS } from '../simulation.js';
import { premium } from './grundlagen.js';

const SPRECHEN = 'Sprechen: Du sprichst mit einer Computerstimme, nimmst dich auf und bewertest dich selbst mit dem Raster.';
const zahl = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
const kruemel = (...t) => h('nav', { class: 'kruemel' }, t.map(([name, href], i) => [i ? ' › ' : '', href ? h('a', { href }, name) : name]));
// Der erste Modellsatz jeder Prüfung ist kostenlos, die weiteren gehören zu Premium.
const offen = (K, satz) => satz <= (K.frei || 1) || premium();
const stand = (K) => { const v = store.s.sim?.[K.id]?.versuche || []; return { n: v.length, best: v.filter((x) => x.voll !== false).reduce((a, x) => Math.max(a, x.q), 0), ok: v.some((x) => x.ok) }; };

export function simKarten(niveau) {
  const liste = PRUEFUNGEN.filter((K) => !niveau || K.niveau === niveau); if (!liste.length) return null;
  return h('div', { class: 'gitter' }, liste.map((K) => { const s = stand(K);
    return h('a', { class: 'kachel sim-kachel mit-bild', href: `#/simulation/${K.id}` }, themaBild('sim-' + (PRUEFUNGEN.indexOf(K) + 1)) || szeneBild(SIM_BILD[K.niveau] || 'szene1', 'kachel-bild'), h('span', { class: 'nummer' }, h('span', { 'data-kein-i18n': '' }, K.niveau), ' · ', h('span', {}, 'im Format von')), h('h3', { 'data-kein-i18n': '' }, K.pruefung), h('p', { class: 'klein' }, `${K.module.length} Teile · ${K.module.reduce((a, m) => a + m.minuten, 0)} Minuten · ${K.saetze} Modellsätze`),
      h('p', { class: s.ok ? 'bestanden' : 'offen' }, s.n ? (s.ok ? `✔ Bestanden · Bestwert ${pct(s.best)} %` : `Bestwert ${pct(s.best)} %`) : 'Noch nicht versucht')); }));
}

export async function simulationen(seite) {
  seite.append(kruemel(['Prüfungen & Tests', '#/tests'], ['Prüfungssimulationen']), seitenKopf('pruefung', h('h1', {}, '🎓 Prüfungssimulationen'),
    h('p', {}, 'Übe mit kompletten Modellsätzen im Format der bekannten Deutschprüfungen – mit Übungsmodus und Prüfungsmodus, Antwortbogen, Punkten wie in der Prüfung, Musterlösungen und einem Bericht mit deinem Verlauf.')),
    h('p', { class: 'sim-hinweis' }, 'Alle Texte und Aufgaben sind neu geschrieben. Das sind Übungssimulationen – keine offiziellen Prüfungen und keine Originalaufgaben der Prüfungsanbieter.'),
    h('div', { class: 'knopfreihe' }, h('a', { class: 'btn sek', href: '#/simulation/vergleich' }, '⚖ Prüfungen vergleichen')));
  for (const n of [...new Set(PRUEFUNGEN.map((K) => K.niveau))]) seite.append(h('h2', {}, `Niveau ${n}`), simKarten(n));
}

export async function simVergleich(seite) {
  seite.append(kruemel(['Prüfungen & Tests', '#/tests'], ['Prüfungssimulationen', '#/simulation'], ['Vergleich']), h('h1', {}, '⚖ Prüfungen vergleichen'), h('p', {}, 'Welche Prüfung passt zu dir? Die Tabelle zeigt Aufbau, Zeit, Punkte und Bestehensgrenze der Formate, die du hier üben kannst.'));
  for (const n of [...new Set(PRUEFUNGEN.map((K) => K.niveau))]) {
    const liste = PRUEFUNGEN.filter((K) => K.niveau === n), zeile = (name, f) => h('tr', {}, h('th', { scope: 'row' }, name), liste.map((K) => h('td', {}, f(K))));
    seite.append(h('h2', {}, `Niveau ${n}`), h('div', { class: 'tabelle-rahmen' }, h('table', { class: 'sim-tabelle' }, h('thead', {}, h('tr', {}, h('th', {}, ''), liste.map((K) => h('th', { scope: 'col', 'data-kein-i18n': '' }, h('a', { href: `#/simulation/${K.id}` }, K.kurz))))),
      h('tbody', {}, zeile('Anbieter', (K) => h('span', { 'data-kein-i18n': '' }, K.anbieter)), zeile('Teile und Zeit', (K) => h('ul', {}, K.module.map((m) => h('li', {}, h('strong', {}, m.titel), ` ${m.minuten} Min.`)))), zeile('Zeit gesamt', (K) => `${K.module.reduce((a, m) => a + m.minuten, 0)} Min.`),
        zeile('Aufgaben', (K) => h('ul', {}, K.module.map((m) => h('li', {}, h('strong', {}, m.titel), `: ${m.teile.length} Teile, ${m.teile.reduce((a, t) => a + (t.items || 1), 0)} Aufgaben`)))), zeile('Punkte', (K) => h('ul', {}, K.module.map((m) => h('li', {}, h('strong', {}, m.titel), ` ${zahl(modulMax(m))}`)))),
        zeile('Bestehen', (K) => K.wertung.text), zeile('Prädikate', (K) => (K.wertung.noten ? h('ul', {}, K.wertung.noten.map(([ab, name]) => h('li', {}, K.wertung.notenInPunkten ? `${name}: ab ${ab} Punkten` : `${name}: ab ${ab} %`))) : '–')), zeile('Besonderheiten', (K) => K.besonders || '–')))));
  }
  seite.append(h('p', { class: 'sim-hinweis' }, 'Angaben nach den öffentlich zugänglichen Informationen der Prüfungsanbieter. Bitte prüfe vor einer Anmeldung die aktuellen Bedingungen beim Anbieter oder Prüfungszentrum.'));
}

export async function simPruefung(seite, p) {
  const K = pruefung(p.exam);
  if (!K) { seite.append(h('p', { class: 'karte-box' }, 'Diese Prüfung gibt es hier nicht.')); return; }
  const s = stand(K), versuche = store.s.sim?.[K.id]?.versuche || [];
  seite.append(kruemel(['Prüfungen & Tests', '#/tests'], ['Prüfungssimulationen', '#/simulation'], [K.kurz]), h('p', { class: 'sim-hinweis' }, HINWEIS(K)), h('h1', { 'data-kein-i18n': '' }, K.pruefung),
    h('div', { class: 'karte-box' }, h('h2', {}, 'Aufbau'), h('div', { class: 'tabelle-rahmen' }, h('table', { class: 'sim-tabelle' }, h('thead', {}, h('tr', {}, h('th', {}, 'Teil'), h('th', {}, 'Zeit'), h('th', {}, 'Aufgaben'), h('th', {}, 'Punkte'))),
      h('tbody', {}, K.module.map((m) => h('tr', {}, h('th', { scope: 'row' }, m.titel), h('td', {}, `${m.minuten} Min.`), h('td', {}, h('ul', {}, m.teile.map((t) => h('li', { lang: 'de' }, h('strong', {}, t.titel), t.kurz ? `: ${t.kurz}` : '')))), h('td', {}, zahl(modulMax(m)))))))),
    h('p', {}, h('strong', {}, 'Bestehen: '), K.wertung.text), K.besonders ? h('p', { class: 'klein' }, K.besonders) : null, h('p', { class: 'klein' }, SPRECHEN)),
    h('h2', {}, 'Modellsätze'), h('div', { class: 'gitter' }, [...Array(K.saetze)].map((_, i) => { const nr = i + 1, frei = offen(K, nr), v = versuche.filter((x) => x.satz === nr && x.voll !== false), best = v.reduce((a, x) => Math.max(a, x.q), 0);
      return h('div', { class: 'kachel' + (frei ? '' : ' gesperrt') }, h('span', { class: nr <= (K.frei || 1) ? 'gl-gratis' : 'gl-premium' }, nr <= (K.frei || 1) ? 'Kostenlos' : '🔒 Premium'), h('h3', {}, `Modellsatz ${nr}`), h('p', { class: v.some((x) => x.ok) ? 'bestanden' : 'offen' }, v.length ? `Bestwert ${pct(best)} % · ${v.length} Versuche` : 'Noch nicht versucht'),
        frei ? h('div', { class: 'knopfreihe' }, h('a', { class: 'btn', href: `#/simulation/${K.id}/${nr}?modus=pruefung` }, 'Prüfungsmodus'), h('a', { class: 'btn sek', href: `#/simulation/${K.id}/${nr}?modus=uebung` }, 'Übungsmodus'))
          : h('p', { class: 'klein' }, 'Dieser Modellsatz gehört zu Premium. Der erste Modellsatz ist kostenlos. ', h('a', { href: '#/premium' }, 'Premium ansehen')),
        frei ? h('details', {}, h('summary', {}, 'Nur einen Teil üben'), h('div', { class: 'knopfreihe' }, K.module.map((m) => h('a', { class: 'btn sek', href: `#/simulation/${K.id}/${nr}?modus=uebung&modul=${m.id}` }, m.titel)))) : null); })),
    s.n ? h('div', { class: 'karte-box' }, h('h2', {}, 'Mein Verlauf'), verlaufGrafik(K), h('ul', { class: 'sim-versuche' }, versuche.slice(-8).reverse().map((x) => h('li', {}, `${x.d} · Modellsatz ${x.satz} · `, x.modus === 'u' ? 'Übungsmodus' : 'Prüfungsmodus', x.voll === false ? ' (einzelne Teile)' : '', ' · ', h('strong', {}, `${pct(x.q)} %`), x.voll !== false ? (x.ok ? ' · ✔ bestanden' : ' · nicht bestanden') : '')))) : null,
    h('div', { class: 'knopfreihe' }, h('a', { class: 'btn sek', href: '#/simulation/vergleich' }, '⚖ Prüfungen vergleichen')));
}

export async function simLauf(seite, p, q) {
  const K = pruefung(p.exam), nr = +p.satz;
  if (!K || !(nr >= 1 && nr <= K.saetze)) { seite.append(h('p', { class: 'karte-box' }, 'Diesen Modellsatz gibt es nicht.')); return; }
  seite.append(kruemel(['Prüfungssimulationen', '#/simulation'], [K.kurz, `#/simulation/${K.id}`], [`Modellsatz ${nr}`]));
  if (!offen(K, nr)) { seite.append(h('div', { class: 'karte-box' }, h('h1', {}, '🔒 Premium'), h('p', {}, 'Dieser Modellsatz gehört zu Premium. Der erste Modellsatz jeder Prüfung ist kostenlos.'), h('div', { class: 'knopfreihe' }, h('a', { class: 'btn', href: '#/premium' }, 'Premium ansehen'), h('a', { class: 'btn sek', href: `#/simulation/${K.id}/1?modus=pruefung` }, 'Zum kostenlosen Modellsatz')))); return; }
  let S = null;
  try { S = await ladeJson(`content/pruefungen/${K.id}-${nr}.json`); } catch { /* fehlt */ }
  if (!S) { seite.append(h('p', { class: 'karte-box' }, 'Dieser Modellsatz ist noch nicht verfügbar.')); return; }
  const root = h('div', {}); seite.append(root);
  return runSimulation(root, K, S, { modus: q.modus === 'uebung' ? 'uebung' : 'pruefung', module: q.modul ? [q.modul] : null, zurueck: `#/simulation/${K.id}` });
}
