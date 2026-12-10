// Kursbuch-Simulation: Jede Lektion hat die Teile A, B und C mit nummerierten Aufgaben (wie im Kursbuch),
// dazu einen Lektionstest und eine Prüfungssimulation pro Niveau.
import { h, clear, btn, bar, pct } from '../ui.js';
import { store } from '../storage.js';
import { niveauInfo } from '../content.js';
import { ladeJson } from '../tresor.js';
import { runExercises, BEREICHE } from '../exercise.js';
import { stopSpeak } from '../audio.js';
import { kruemel, lesetext, hoerPlayer, fehlt, lektionLaden } from './lernen.js';
import { runPruefung, material } from '../pruefung.js';
import { bildKontext, mitBild, bannerBild, textVon, szeneBild } from '../bilder.js';
import { teilBild } from '../titelbilder.js';

const ART = { lesen: ['Lesen', '📖'], hoeren: ['Hören', '🎧'], grammatik: ['Grammatik kompakt', '🧩'], wortschatz: ['Wortschatz', '📚'], sprechen: ['Sprechen', '🗣️'], schreiben: ['Schreiben', '✍️'] };
const kb = (T) => 'kb-' + T;
export const teilQuote = (l, T) => store.s.lektionen[l.id]?.bereiche[kb(T.id)]?.best || 0;

// Karten für die Lektionsseite
export function kursbuchBereich(l) {
  if (!l.kursbuch?.teile?.length) return null;
  const n = niveauInfo(l.niveau), t = store.s.pruefung[`${l.id}-test`];
  const bx = bildKontext(l.id + 'teile', textVon(l.titel, l.kursbuch.teile.map((T) => [T.titel, T.ziele])));
  return h('section', { class: 'kb-bereich' },
    h('h2', {}, '📘 Kursbuch: Teile A · B · C'),
    h('p', { class: 'klein' }, 'Die Lektion ist wie im Kursbuch aufgebaut. Arbeite die Teile der Reihe nach durch. Alle Texte und Aufgaben sind neu geschrieben.'),
    h('div', { class: 'gitter kb-gitter' }, l.kursbuch.teile.map((T) => {
      const q = teilQuote(l, T);
      return h('a', { class: 'kachel kb-kachel mit-bild', href: `#/lektion/${l.id}/teil/${T.id}`, style: { '--nf': n.farbe } },
        teilBild(l.id, T.id) || szeneBild(bx.szene(textVon(T.titel, T.ziele, T.aufgaben.map((a) => [a.titel, a.einleitung]))), 'kachel-bild'),
        h('span', { class: 'kb-buchstabe', 'aria-hidden': 'true' }, T.id),
        h('h3', {}, `Teil ${T.id}`, ': ', h('span', {}, T.titel)),
        h('p', { class: 'klein' }, (T.ziele || []).slice(0, 3).join(' · ')),
        bar(q, `Teil ${T.id}`), h('p', { class: 'klein' }, q >= 0.8 ? '✔ geschafft' : q > 0 ? `${pct(q)} %` : `${T.aufgaben.length} Aufgaben`));
    })),
    l.kursbuch.test ? h('div', { class: 'karte-box kb-test' },
      h('h3', {}, '⏱ Lektionstest – Prüfungssimulation'),
      h('p', {}, `${l.kursbuch.test.teile.length} Prüfungsteile · ${l.kursbuch.test.minuten} Minuten · Lösungen und Korrektur nach der Abgabe.`),
      t ? h('p', { class: t.bestanden ? 'bestanden' : 'offen' }, t.bestanden ? `✔ Bestanden – Bestwert ${pct(t.best)} %` : `Noch offen – Bestwert ${pct(t.best)} %`) : null,
      h('a', { class: 'btn', href: `#/lektion/${l.id}/pruefung` }, 'Lektionstest starten')) : null);
}

function aufgabeKarte(l, T, a, gesamt, bx, nr) {
  const [artName, icon] = ART[a.art] || ['Aufgabe', '•'];
  const fertig = store.teil(l.id, kb(T.id), a.nr);
  const box = h('article', { class: 'karte-box kb-aufgabe', id: `aufgabe-${a.nr}` });
  box.append(h('header', { class: 'kb-kopf' },
    h('span', { class: 'kb-nr' }, a.nr), h('h2', { lang: 'de' }, a.titel),
    h('span', { class: 'chip still' }, h('span', { 'aria-hidden': 'true' }, icon + ' '), artName),
    fertig != null ? h('span', { class: fertig >= 0.8 ? 'bestanden' : 'offen' }, fertig >= 0.8 ? ` ✔ ${pct(fertig)} %` : ` ${pct(fertig)} %`) : null));
  // Text und passendes Bild nebeneinander – sofort sichtbar
  const m = a.material, koerper = [];
  const text = textVon(a.titel, a.einleitung, a.merke, m?.titel, m?.situation, m?.art === 'hoeren' ? null : m?.text, m?.art === 'hoeren' ? m.skript : null);
  // Hörtexte: kein Bild aus dem Hörtext selbst (würde Lösungen verraten) – nur Situation und Titel
  const bild = bx.hauptbild(m?.art === 'hoeren' ? textVon(a.titel, a.einleitung, m.situation) : text, { bevorzugt: m?.art === 'text' ? 'szene' : undefined });
  if (a.einleitung) koerper.push(h('p', { class: 'anweisung', lang: 'de' }, a.einleitung));
  let transkript = null;
  if (m?.art === 'hoeren') {
    koerper.push(m.situation ? h('p', { class: 'klein', lang: 'de' }, m.situation) : '', hoerPlayer({ skript: m.skript, maxWiederholungen: m.maxWiederholungen || 3 }));
    transkript = h('details', { class: 'kb-transkript', hidden: true }, h('summary', {}, 'Transkript anzeigen'), h('div', { lang: 'de' }, m.skript.map((z) => h('p', {}, h('strong', {}, z.rolle + ': '), z.text))));
  } else if (m?.art === 'text') {
    koerper.push(h('div', { class: 'kb-text' }, m.textsorte ? h('p', { class: 'pr-textsorte', lang: 'de' }, m.textsorte) : null, m.titel ? h('h3', { lang: 'de' }, m.titel) : null, lesetext(m)));
  } else if (m) koerper.push(material(m));
  if (a.merke) koerper.push(h('div', { class: 'merkkasten' }, h('strong', {}, '📐 Merke: '), h('span', { lang: 'de' }, a.merke)));
  box.append(mitBild(bild, koerper, nr % 2 ? 'links' : 'rechts'));
  if (m?.art !== 'hoeren') { const w = bx.woerter(text, 4); if (w) box.append(w); }
  if (transkript) box.append(transkript);
  if (a.tabelle) box.append(h('details', { class: 'kb-tabelle' }, h('summary', {}, 'Lösungstabelle anzeigen'), h('div', { class: 'tabelle-scroll' }, h('table', { lang: 'de' },
    h('thead', {}, h('tr', {}, a.tabelle.kopf.map((k) => h('th', {}, k)))), h('tbody', {}, a.tabelle.zeilen.map((z) => h('tr', {}, z.map((c) => h('td', {}, c)))))))));
  const lauf = h('div', { class: 'kb-lauf' });
  box.append(lauf, h('div', { class: 'knopfreihe' }, btn(`▶ Aufgabe bearbeiten (${a.uebungen.length})`, (e) => {
    e.currentTarget.parentElement.remove();
    runExercises(lauf, { titel: `${T.id} ${a.nr} · ${a.titel}`, titelDe: true, uebungen: a.uebungen, onFertig: (r) => {
      store.setTeil(l.id, kb(T.id), a.nr, r.quote, gesamt);
      if (transkript) transkript.hidden = false;
    } });
  }, 'gross')));
  return box;
}

export async function kursbuchTeil(seite, p) {
  const l = await lektionLaden(seite, p.id); if (!l) return;
  const teile = l.kursbuch?.teile || [], i = teile.findIndex((T) => T.id === p.teil), T = teile[i];
  if (!T) { seite.append(fehlt('Diesen Teil gibt es in dieser Lektion noch nicht.')); return; }
  const n = niveauInfo(l.niveau), bx = bildKontext(l.id + T.id, textVon(l.titel, T.titel, T.ziele, T.aufgaben.map((a) => [a.titel, a.einleitung, a.material?.titel, a.material?.situation])));
  seite.append(kruemel(['Deutsch lernen', '#/lernen'], [`Lektion ${l.nummer}`, `#/lektion/${l.id}`], [`Teil ${T.id}`]),
    h('h1', { class: 'kb-titel' }, h('span', { class: 'kb-buchstabe gross', style: { '--nf': n.farbe }, 'aria-hidden': 'true' }, T.id), h('span', {}, h('small', {}, `Lektion ${l.nummer} · ${l.titel}`), T.titel)),
    (() => { const box = h('div', { class: 'karte-box kb-ziele mit-banner' }, teilBild(l.id, T.id, 'banner') || bannerBild(bx.szene(textVon(T.titel, T.ziele, T.aufgaben.map((a) => [a.titel, a.einleitung, a.material?.titel])))));
      if (T.ziele?.length) box.append(h('div', { class: 'kb-ziele-text' }, h('strong', {}, 'Das lernst du hier: '), h('ul', {}, T.ziele.map((z) => h('li', {}, z)))));
      return box; })(),
    h('nav', { class: 'kb-inhalt', 'aria-label': 'Aufgaben' }, T.aufgaben.map((a) => h('a', { class: 'chip', href: `#/lektion/${l.id}/teil/${T.id}`, onclick: (e) => { e.preventDefault(); document.getElementById(`aufgabe-${a.nr}`)?.scrollIntoView({ behavior: 'smooth' }); } }, `${a.nr} `, h('span', { lang: 'de' }, a.titel)))));
  T.aufgaben.forEach((a, k) => seite.append(aufgabeKarte(l, T, a, T.aufgaben.length, bx, k)));
  const naechster = teile[i + 1];
  seite.append(h('div', { class: 'knopfreihe kb-weiter' },
    i > 0 ? h('a', { class: 'btn sek', href: `#/lektion/${l.id}/teil/${teile[i - 1].id}` }, `← Teil ${teile[i - 1].id}`) : null,
    naechster ? h('a', { class: 'btn', href: `#/lektion/${l.id}/teil/${naechster.id}` }, `Weiter zu Teil ${naechster.id} →`)
      : l.kursbuch.test ? h('a', { class: 'btn', href: `#/lektion/${l.id}/pruefung` }, 'Zum Lektionstest →') : h('a', { class: 'btn', href: `#/lektion/${l.id}` }, 'Zur Lektion')));
  return () => stopSpeak();
}

export async function lektionPruefung(seite, p) {
  const l = await lektionLaden(seite, p.id); if (!l) return;
  if (!l.kursbuch?.test) { seite.append(fehlt('Für diese Lektion gibt es noch keinen Lektionstest.')); return; }
  seite.append(kruemel(['Deutsch lernen', '#/lernen'], [`Lektion ${l.nummer}`, `#/lektion/${l.id}`], ['Lektionstest']));
  const root = h('div', {}); seite.append(root);
  return runPruefung(root, { id: `${l.id}-test`, titel: `Lektionstest ${l.nummer}: ${l.titel}`, bestehen: 0.6, ...l.kursbuch.test }, { zurueck: `#/lektion/${l.id}` });
}

export async function niveauPruefung(seite, p) {
  let P = null;
  try { P = await ladeJson(`content/pruefungen/${p.niveau.toLowerCase()}.json`); } catch { /* fehlt */ }
  seite.append(kruemel(['Prüfungen & Tests', '#/tests'], [`Prüfungssimulation ${p.niveau}`]));
  if (!P) { seite.append(fehlt(`Für ${p.niveau} gibt es noch keine Prüfungssimulation.`)); return; }
  P.teile.forEach((t) => t.abschnitte.forEach((a, ai) => a.uebungen.forEach((ex, i) => { ex.id ||= `pr-${p.niveau}:${t.id}:${ai}:${i}`; ex.bereich ||= t.id; ex.thema ||= t.titel; })));
  const root = h('div', {}); seite.append(root);
  return runPruefung(root, P, { zurueck: '#/tests' });
}
export { BEREICHE };
