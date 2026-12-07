// Entwickler-/Prüfansicht (#/admin): nicht in der Navigation, für Lernende unsichtbar.
// Zeigt jeden Inhalt mit seiner Quelle ("material" | "generiert"); generierte Inhalte können gefiltert und als geprüft markiert werden.
import { h, clear, btn, ar, nomenForm } from '../ui.js';
import { store } from '../storage.js';
import { ladeIndex, ladeLektion } from '../content.js';
import { loesungText } from '../check.js';
import { TYPNAMEN } from '../exercise.js';

const ex = (e) => `${e.frage || e.text || e.aufgabe || e.loesung || ''} → ${loesungText(e)}`;
function sammle(l) {
  const z = [], add = (id, bereich, art, text, o, lang) => z.push({ id, lektion: l.id, nummer: l.nummer, niveau: l.niveau, bereich, art, text, lang, quelle: o.quelle || 'ohne Kennzeichnung', hinweis: o.quelleHinweis || '' });
  if (l.story) add(`${l.id}:story`, 'Story', 'Text', `${l.story.kapitel}: ${l.story.text}`, l.story);
  if (l.landeskunde) add(`${l.id}:landeskunde`, 'Landeskunde', 'Text', `${l.landeskunde.titel}: ${l.landeskunde.text}`, l.landeskunde);
  l.wortschatz.forEach((w) => add(w.id, 'Wortschatz', w.wortart, `${nomenForm(w)} · ${w.ar || '–'} · ${w.beispiel || ''}`, w));
  l.grammatik.forEach((g) => { add(g.id, 'Grammatik', 'Thema', `${g.thema}: ${g.erklaerung}`, g); g.uebungen.forEach((e) => add(e.id, 'Grammatik', TYPNAMEN[e.typ], ex(e), e)); });
  l.sprechen.forEach((t) => { add(t.id, 'Sprechen', t.typ, `${t.titel}: ${(t.zeilen || []).map((x) => `${x.rolle}: ${x.text}`).join(' / ') || Object.values(t.knoten || {}).map((k) => k.text).join(' / ') || ''}`, t); (t.aufgaben || []).forEach((a, i) => add(`${t.id}:${i}`, 'Sprechen', 'Sprechaufgabe', `${a.aufgabe} → ${a.vorbild}`, a)); });
  l.schreiben.forEach((e) => add(e.id, 'Schreiben', TYPNAMEN[e.typ], ex(e), e));
  l.lesen.forEach((t) => { add(t.id, 'Lesen', 'Lesetext', `${t.titel}: ${t.text}`, t); t.aufgaben.forEach((e) => add(e.id, 'Lesen', TYPNAMEN[e.typ], ex(e), e)); });
  l.hoeren.forEach((t) => { add(t.id, 'Hören', 'Hörskript', `${t.titel}: ${t.skript.map((x) => `${x.rolle}: ${x.text}`).join(' / ')}`, t); t.aufgaben.forEach((e) => add(e.id, 'Hören', TYPNAMEN[e.typ], ex(e), e)); });
  l.abschlusstest.forEach((e) => add(e.id, 'Abschlusstest', TYPNAMEN[e.typ], ex(e), e));
  return z;
}
export async function admin(seite) {
  const idx = await ladeIndex(), ls = (await Promise.all(idx.niveaus.flatMap((n) => n.lektionen.filter((l) => l.datei).map((l) => ladeLektion(l.id))))).filter(Boolean);
  const alle = ls.flatMap(sammle), gepr = (store.s.pruefung ||= {});
  let fQuelle = 'generiert', fLektion = 'alle', fBereich = 'alle', nurOffen = false;
  const kopf = h('div', {}), liste = h('div', {});
  const wahl = (label, wert, optionen, setze) => h('label', { class: 'klein' }, label + ' ', h('select', { class: 'eingabe schmal', onchange: (e) => { setze(e.target.value); zeichne(); } }, optionen.map(([v, t]) => h('option', { value: v, selected: v === wert }, t))));
  const zeichne = () => {
    const sicht = alle.filter((x) => (fQuelle === 'alle' || x.quelle === fQuelle) && (fLektion === 'alle' || x.lektion === fLektion) && (fBereich === 'alle' || x.bereich === fBereich) && (!nurOffen || !gepr[x.id]));
    const gen = alle.filter((x) => x.quelle === 'generiert');
    clear(kopf).append(h('p', {}, `${alle.length} Inhalte · ${alle.filter((x) => x.quelle === 'material').length} aus dem Material · ${gen.length} generiert · davon ${gen.filter((x) => gepr[x.id]).length} geprüft`),
      h('div', { class: 'knopfreihe' },
        wahl('Quelle', fQuelle, [['generiert', 'generiert'], ['material', 'material'], ['ohne Kennzeichnung', 'ohne Kennzeichnung'], ['alle', 'alle']], (v) => (fQuelle = v)),
        wahl('Lektion', fLektion, [['alle', 'alle'], ...ls.map((l) => [l.id, `${l.niveau} L${l.nummer}`])], (v) => (fLektion = v)),
        wahl('Bereich', fBereich, [['alle', 'alle'], ...[...new Set(alle.map((x) => x.bereich))].map((b) => [b, b])], (v) => (fBereich = v)),
        h('label', { class: 'schalter' }, h('input', { type: 'checkbox', checked: nurOffen, onchange: (e) => { nurOffen = e.target.checked; zeichne(); } }), 'nur ungeprüfte'),
        btn(`Alle ${sicht.length} angezeigten als geprüft markieren`, () => { sicht.forEach((x) => (gepr[x.id] = true)); store.save(); zeichne(); }, 'sek')));
    clear(liste).append(h('div', { class: 'tabelle-rahmen' }, h('table', { class: 'admin-tabelle' }, h('thead', {}, h('tr', {}, ['Geprüft', 'Lektion', 'Bereich', 'Art', 'Inhalt', 'Quelle'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, sicht.slice(0, 400).map((x) => h('tr', {}, h('td', {}, h('input', { type: 'checkbox', checked: !!gepr[x.id], 'aria-label': 'geprüft', onchange: (e) => { if (e.target.checked) gepr[x.id] = true; else delete gepr[x.id]; store.save(); } })),
        h('td', {}, `${x.niveau} L${x.nummer}`), h('td', {}, x.bereich), h('td', {}, x.art || ''), h('td', { dir: 'auto' }, x.text, x.hinweis ? h('div', { class: 'klein' }, x.hinweis) : null), h('td', {}, h('span', { class: 'badge q-' + x.quelle.split(' ')[0] }, x.quelle))))))),
      sicht.length > 400 ? h('p', { class: 'klein' }, `Es werden die ersten 400 von ${sicht.length} gezeigt – bitte Filter benutzen.`) : '');
  };
  seite.append(h('h1', {}, '🛠 Inhaltsprüfung (Entwickleransicht)'), h('p', {}, 'Diese Seite ist nicht verlinkt und für Lernende unsichtbar. Hier siehst du, welche Inhalte aus deinem Material stammen und welche generiert wurden, und kannst generierte Inhalte als geprüft abhaken. Der Prüfstand wird auf diesem Gerät gespeichert und mit dem Fortschritts-Export gesichert.'), kopf, liste);
  zeichne();
}
