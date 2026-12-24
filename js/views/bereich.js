// Niveauweites Training: sammelt die Inhalte ALLER Lektionen eines Niveaus. Für neue Niveaus ist kein Code nötig.
import { h, clear, btn, shuffle, sample, pct, WORTARTEN } from '../ui.js';
import { store } from '../storage.js';
import { ladeNiveau } from '../content.js';
import { runExercises, BEREICHE } from '../exercise.js';
import { vokabelUebungen, grammatikUebungen, nachStufe, nomen } from '../gen.js';
import { niveauTabs, fehlt, vokabelKarte } from './lernen.js';
import { bildKontext, szeneBild, textVon } from '../bilder.js';
import { seitenKopf, lektionBild } from '../titelbilder.js';
import { foto } from '../fotos.js';
import { regelBild } from '../regelbild.js';

const STUFEN = [[1, 'Leicht'], [2, 'Mittel'], [3, 'Schwer']];
export async function bereich(seite, p, q) {
  const b = p.bereich; if (!BEREICHE[b]) { seite.append(h('p', {}, 'Diesen Bereich gibt es nicht.')); return; }
  const niveau = q.n || store.s.profile.niveau || 'A1';
  const ls = await ladeNiveau(niveau);
  seite.append(seitenKopf(foto('bereich', b, 'banner', 'sk-bild'), h('h1', {}, `${BEREICHE[b][1]} ${niveau} – ${BEREICHE[b][0]}training`), h('p', {}, `Hier trainierst du ${BEREICHE[b][0]} mit den Inhalten aller Lektionen von ${niveau}.`)), await niveauTabs(niveau, (x) => `#/bereich/${b}?n=${x}`));
  if (!ls.length) { seite.append(fehlt(`Für ${niveau} gibt es noch kein Material. Das Training entsteht automatisch, sobald Lektionen da sind.`)); return; }
  const inhalt = h('div', {}); seite.append(inhalt);
  const zurueck = `#/bereich/${b}?n=${niveau}`, bx = bildKontext(niveau + b);
  const starte = (titel, uebungen) => { const lauf = h('div', {}); clear(inhalt).append(lauf); runExercises(lauf, { titel, uebungen, zurueck }); };
  let stufe = 1;
  const stufenWahl = () => h('div', { class: 'tabs', role: 'group', 'aria-label': 'Schwierigkeit' }, STUFEN.map(([n, t]) => h('button', { type: 'button', class: 'tab', 'aria-pressed': String(n === stufe), onclick: (e) => { stufe = n; e.currentTarget.parentNode.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === e.currentTarget))); } }, `${'★'.repeat(n)} ${t}`)));

  if (b === 'grammatik') {
    const alle = grammatikUebungen(ls);
    inhalt.append(h('div', { class: 'karte-box' }, h('h2', {}, 'Gemischtes Grammatiktraining'), h('p', {}, `${alle.length} Übungen aus ${ls.length} Lektionen. Wähle eine Schwierigkeit:`), stufenWahl(),
      h('div', { class: 'knopfreihe' }, btn('12 gemischte Aufgaben', () => starte(`${niveau} – Grammatiktraining`, sample(nachStufe(alle, stufe), 12))), btn('Wiederholung früherer Lektionen', () => starte(`${niveau} – Wiederholung`, sample(nachStufe(grammatikUebungen(ls.slice(0, Math.max(1, ls.length - 1))), stufe), 12)), 'sek'))),
      h('h2', {}, 'Alle Grammatikthemen'), h('div', { class: 'gitter' }, ls.flatMap((l) => l.grammatik.map((g) => h('div', { class: 'kachel regel-kachel' }, h('span', { class: 'nummer' }, `Lektion ${l.nummer}`), h('h3', {}, g.thema), regelBild(g.skizze)?.el || null,
        h('div', { class: 'knopfreihe' }, h('a', { class: 'btn sek', href: `#/lektion/${l.id}/grammatik` }, 'Erklärung'), btn(`Üben (${g.uebungen.length})`, () => starte(g.thema, shuffle(g.uebungen)))))))));
  } else if (b === 'wortschatz') {
    const ws = ls.flatMap((l) => l.wortschatz), themen = [...new Set(ws.map((w) => w.thema).filter(Boolean))];
    const los = (titel, woerter, arten) => starte(`${niveau} – ${titel}`, vokabelUebungen(woerter, { arten, stufe, anzahl: 15, pool: ws }));
    const liste = h('div', { class: 'vokabelliste' });
    const suche = h('input', { type: 'search', class: 'eingabe', placeholder: 'Wort suchen …', 'aria-label': 'Wortschatz durchsuchen', oninput: () => zeichne() });
    const zeichne = () => { const t = suche.value.trim().toLowerCase(); clear(liste); ws.filter((w) => !t || w.wort.toLowerCase().includes(t) || (w.ar || '').includes(t)).slice(0, 60).forEach((w) => liste.append(vokabelKarte(w))); };
    inhalt.append(h('div', { class: 'karte-box' }, h('h2', {}, 'Wortschatztraining'), h('p', {}, `${ws.length} Wörter aus ${ls.length} Lektionen, davon ${nomen(ws).length} Nomen.`), stufenWahl(),
      h('div', { class: 'knopfreihe' }, btn('Gemischt', () => los('Wortschatztraining', ws)), btn('Bedeutung', () => los('Bedeutungen', ws, ['bedeutung']), 'sek'), btn('Artikeltraining', () => los('Artikeltraining', nomen(ws), ['artikel']), 'sek'), btn('Pluraltraining', () => los('Pluraltraining', nomen(ws), ['plural']), 'sek'),
        btn('Verben', () => los('Verben', ws.filter((w) => w.wortart === 'verb'), ['verben', 'bedeutung']), 'sek'), btn('Adjektive & Adverbien', () => los('Adjektive & Adverbien', ws.filter((w) => ['adjektiv', 'adverb'].includes(w.wortart)), ['bedeutung', 'luecke']), 'sek')),
      h('h3', {}, 'Wiederholung nach Thema'), h('div', { class: 'knopfreihe' }, themen.map((t) => btn(`${t} (${ws.filter((w) => w.thema === t).length})`, () => los(t, ws.filter((w) => w.thema === t)), 'sek')))),
      h('h2', {}, 'Alle Wörter'), suche, liste);
    zeichne();
  } else {
    const anzahl = (l) => l[b].length;
    inhalt.append(h('div', { class: 'gitter' }, ls.filter(anzahl).map((l) => {
      const q2 = store.s.lektionen[l.id]?.bereiche[b]?.best || 0;
      return h('a', { class: 'kachel mit-bild', href: `#/lektion/${l.id}/${b}` }, lektionBild(l.id) || kachelBild(bx, textVon(l.titel, l[b].map((t) => [t.titel, t.situation]))), h('span', { class: 'nummer' }, `Lektion ${l.nummer}`), h('h3', {}, l.titel),
        h('ul', { class: 'klein' }, l[b].map((t) => h('li', {}, t.titel || t.aufgabe || t.frage || BEREICHE[b][0]))), h('p', { class: 'klein' }, q2 ? `${pct(q2)} % geschafft` : 'offen'));
    })));
    if (b === 'schreiben') inhalt.prepend(h('div', { class: 'karte-box' }, h('h2', {}, 'Gemischtes Schreibtraining'), stufenWahl(), btn('10 Aufgaben aus allen Lektionen', () => starte(`${niveau} – Schreibtraining`, sample(stufe === 1 ? ls.flatMap((l) => l.schreiben).filter((e) => e.typ !== 'freiesSchreiben') : stufe === 3 ? ls.flatMap((l) => l.schreiben).filter((e) => ['freiesSchreiben', 'kurzantwort', 'lueckentext'].includes(e.typ)) : ls.flatMap((l) => l.schreiben), 10)))));
    if (b === 'hoeren') inhalt.prepend(h('div', { class: 'karte-box' }, h('h2', {}, 'Diktat-Modus'), h('p', {}, 'Höre einen Satz und schreibe ihn. Fehler werden buchstabengenau markiert.'), h('a', { class: 'btn', href: `#/diktat?s=${niveau}` }, 'Diktat starten')));
  }
}

// Kachelbild: passende Szene (oder ein passendes Ding), immer sichtbar
function kachelBild(bx, text) {
  const b = bx.hauptbild(text);
  if (!b) return null;
  b.el.classList.add('kachel-bild'); return b.el;
}
