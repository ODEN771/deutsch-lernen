// Word Stack: Raster exakt 5 Reihen × 4 Spalten. Nachbarfelder (auch diagonal) verbinden, gefundene Wörter verschwinden, der Rest rutscht nach unten.
import { h, clear, btn, shuffle, pick, nomenForm, ar } from '../ui.js';
import { store } from '../storage.js';
import { ton } from '../audio.js';
import { buchstabenWoerter } from '../gen.js';
import { endeKarte, leiste } from './common.js';

export const REIHEN = 5, SPALTEN = 4;
const nachbar = (a, b) => Math.abs(a[0] - b[0]) <= 1 && Math.abs(a[1] - b[1]) <= 1 && !(a[0] === b[0] && a[1] === b[1]);

// Alle Pfade, die ein Wort im Raster bilden. spalten[c] = Buchstaben von unten nach oben.
function pfade(spalten, wort, limit = 40) {
  const out = [], z = [...wort];
  const geh = (pfad) => {
    if (out.length >= limit) return;
    if (pfad.length === z.length) { out.push([...pfad]); return; }
    for (let c = 0; c < SPALTEN; c++) for (let r = 0; r < spalten[c].length; r++) {
      if (spalten[c][r] !== z[pfad.length]) continue;
      if (pfad.length && !nachbar(pfad[pfad.length - 1], [c, r])) continue;
      if (pfad.some((p) => p[0] === c && p[1] === r)) continue;
      pfad.push([c, r]); geh(pfad); pfad.pop();
    }
  };
  geh([]); return out;
}
const entferne = (spalten, pfad) => spalten.map((s, c) => s.filter((_, r) => !pfad.some((p) => p[0] === c && p[1] === r)));
export function loesbar(spalten, woerter) {
  if (!woerter.length) return true;
  return woerter.some((w, i) => pfade(spalten, w, 12).some((p) => loesbar(entferne(spalten, p), woerter.filter((_, j) => j !== i))));
}
// Baut das Raster rückwärts: Wörter werden so "eingeschoben", dass sie nach dem Entfernen und Rutschen der anderen wieder intakt sind.
export function baueRaster(woerter) {
  const benutzt = new Set(woerter.join('')), fuell = [...'ABDEFGHIKLMNOPRSTUWZ'].filter((b) => !benutzt.has(b)); const fb = fuell.length ? fuell : [...'XYQJ'];
  for (let versuch = 0; versuch < 300; versuch++) {
    let spalten = Array.from({ length: SPALTEN }, () => []), ok = true;
    for (const wort of shuffle(woerter)) {
      let gesetzt = false;
      for (let t = 0; t < 400 && !gesetzt; t++) {
        const pfad = [[Math.floor(Math.random() * SPALTEN), Math.floor(Math.random() * REIHEN)]];
        while (pfad.length < wort.length) {
          const l = pfad[pfad.length - 1], kand = [];
          for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) { const c = l[0] + dc, r = l[1] + dr; if ((dc || dr) && c >= 0 && c < SPALTEN && r >= 0 && r < REIHEN && !pfad.some((p) => p[0] === c && p[1] === r)) kand.push([c, r]); }
          if (!kand.length) break; pfad.push(pick(kand));
        }
        if (pfad.length < wort.length) continue;
        const neu = []; let passt = true;
        for (let c = 0; c < SPALTEN && passt; c++) {
          const rs = pfad.map((p, i) => [p, i]).filter(([p]) => p[0] === c), hoehe = spalten[c].length + rs.length;
          if (hoehe > REIHEN || rs.some(([p]) => p[1] >= hoehe)) { passt = false; break; }
          const alt = [...spalten[c]], s = [];
          for (let r = 0; r < hoehe; r++) { const tr = rs.find(([p]) => p[1] === r); s.push(tr ? wort[tr[1]] : alt.shift()); }
          neu.push(s);
        }
        if (passt) { spalten = neu; gesetzt = true; }
      }
      if (!gesetzt) { ok = false; break; }
    }
    if (!ok) continue;
    spalten = spalten.map((s) => { const x = [...s]; while (x.length < REIHEN) x.push(pick(fb)); return x; });
    if (loesbar(spalten, woerter)) return spalten;
  }
  return null;
}
function waehleWoerter(pool, runde, benutzt) {
  const anzahl = [2, 2, 3, 3, 4, 4][Math.min(runde, 5)], max = [5, 6, 6, 7, 7, 8][Math.min(runde, 5)], min = runde >= 3 ? 4 : 3;
  let kand = shuffle(pool.filter((w) => w.wort.length >= min && w.wort.length <= max && !benutzt.has(w.wort)));
  if (kand.length < anzahl) kand = shuffle(pool.filter((w) => w.wort.length <= max));
  const out = []; let summe = 0;
  for (const w of kand) { if (out.length >= anzahl) break; if (summe + w.wort.length > 18 || out.some((o) => o.wort.toUpperCase() === w.wort.toUpperCase())) continue; out.push(w); summe += w.wort.length; }
  return out;
}

export const stack = {
  regeln: [`Das Raster hat genau ${REIHEN} Reihen × ${SPALTEN} Spalten = ${REIHEN * SPALTEN} Felder.`, 'Verbinde Buchstaben zu einem Wort: Jedes nächste Feld muss ein Nachbar sein – waagerecht, senkrecht oder diagonal. Jedes Feld höchstens einmal pro Wort.', 'Pro Runde sind 2–4 Wörter aus der Lektion versteckt, der Rest sind Füllbuchstaben.', 'Gefundene Wörter verschwinden, die Buchstaben darüber rutschen nach unten. Die Runden werden schwerer: längere und mehr Wörter.'],
  start(buehne, ctx) {
    const pool = buchstabenWoerter(ctx.woerter, 3, 8), benutzt = new Set(), RUNDEN = 5; let runde = 0, punkte = 0;
    if (pool.length < 2) { buehne.append(h('p', { class: 'karte-box' }, 'Zu wenige passende Wörter in dieser Auswahl.')); return; }
    const neueRunde = () => {
      if (runde >= RUNDEN) { const b = Math.max(punkte, store.spiel(ctx.key)?.punkte || 0); store.setSpiel(ctx.key, { punkte: b, text: `${b} Punkte` }); store.addXP(30); ton('sieg'); endeKarte(buehne, { titel: '🧱 Alle Runden geschafft!', punkte: `${punkte} Punkte`, text: `${RUNDEN} Runden gespielt.`, ctx }); return; }
      let ziele, spalten = null;
      for (let t = 0; t < 8 && !spalten; t++) { ziele = waehleWoerter(pool, runde, benutzt); spalten = baueRaster(ziele.map((w) => w.wort.toUpperCase())); }
      if (!spalten) { ziele = waehleWoerter(pool, 0, new Set()); spalten = baueRaster(ziele.map((w) => w.wort.toUpperCase())); }
      ziele.forEach((w) => benutzt.add(w.wort));
      let offen = [...ziele], gefunden = [], pfad = [], zieht = false, neuGefallen = new Set();
      const raster = h('div', { class: 'stack-raster', role: 'grid', 'aria-label': `Buchstabenraster ${REIHEN} mal ${SPALTEN}`, style: { '--spalten': SPALTEN } }), kopf = h('div', {}), listen = h('div', { class: 'stack-listen' }), wortAnzeige = h('p', { class: 'gross-wort stack-wort', 'aria-live': 'polite' }), meldung = h('div', { 'aria-live': 'polite' });
      const zeichne = () => {
        clear(raster);
        for (let r = REIHEN - 1; r >= 0; r--) for (let c = 0; c < SPALTEN; c++) {
          const b = spalten[c][r], i = pfad.findIndex((p) => p[0] === c && p[1] === r);
          raster.append(b ? h('button', { type: 'button', lang: 'de', class: 'feld' + (i >= 0 ? ' gewaehlt' : '') + (neuGefallen.has(`${c},${r}`) ? ' faellt' : ''), 'data-c': c, 'data-r': r, 'aria-label': `${b}, Spalte ${c + 1}, Reihe ${REIHEN - r}${i >= 0 ? ', gewählt' : ''}` }, b, i >= 0 ? h('small', {}, i + 1) : null) : h('span', { class: 'feld leer', 'aria-hidden': 'true' }));
        }
        neuGefallen = new Set();
        wortAnzeige.textContent = pfad.map((p) => spalten[p[0]][p[1]]).join('') || ' ';
        clear(kopf).append(leiste(`Runde ${runde + 1} von ${RUNDEN}`, `Punkte: ${punkte}`, `Felder: ${REIHEN}×${SPALTEN}`));
        clear(listen).append(h('div', {}, h('strong', {}, `Versteckte Wörter (${offen.length} offen)`), h('ul', {}, offen.map((w) => h('li', {}, store.s.profile.hilfssprache && w.ar ? ar(w.ar) : `${w.wort[0]}${'·'.repeat(w.wort.length - 1)}`, ` (${w.wort.length})`)))),
          h('div', {}, h('strong', {}, 'Gefundene Wörter'), gefunden.length ? h('ul', {}, gefunden.map((w) => h('li', { class: 'bestanden' }, '✔ ' + nomenForm(w)))) : h('p', { class: 'klein' }, 'noch keine')));
      };
      const tipp = (c, r) => {
        if (!offen.length) return; // Runde schon geschafft: der Knopf „Nächste Runde“ bleibt stehen
        const i = pfad.findIndex((p) => p[0] === c && p[1] === r);
        if (i >= 0) { if (i === pfad.length - 1 && !zieht) pfad.pop(); else if (zieht && i === pfad.length - 2) pfad.pop(); else if (!zieht) return hinweis('Jedes Feld darf nur einmal pro Wort benutzt werden.'); }
        else if (pfad.length && !nachbar(pfad[pfad.length - 1], [c, r])) { if (zieht) return; return hinweis('Das Feld ist kein Nachbar. Erlaubt: waagerecht, senkrecht oder diagonal.'); }
        else pfad.push([c, r]);
        clear(meldung); zeichne();
      };
      const hinweis = (t) => { clear(meldung).append(h('p', { class: 'warnung' }, t)); };
      const pruefe = () => {
        if (!offen.length) return;
        const wort = pfad.map((p) => spalten[p[0]][p[1]]).join(''); if (wort.length < 2) return;
        const i = offen.findIndex((w) => w.wort.toUpperCase() === wort);
        if (i < 0) { ton('schlecht'); pfad = []; zeichne(); return hinweis(`„${wort}“ ist kein verstecktes Wort. Auswahl zurückgesetzt.`); }
        const w = offen[i]; offen.splice(i, 1); gefunden.push(w); punkte += 10 * wort.length; ton('gut'); store.addXP(3); store.srsAdd([w.id]);
        // Stack-Effekt: Felder entfernen, der Rest rutscht nach unten
        const vorher = spalten; spalten = entferne(spalten, pfad);
        spalten.forEach((s, c) => s.forEach((_, r) => { const unter = pfad.filter((p) => p[0] === c && p[1] <= r + pfad.filter((q) => q[0] === c && q[1] <= r).length).length; if (unter && vorher[c].length !== s.length && pfad.some((p) => p[0] === c && p[1] <= r + unter)) neuGefallen.add(`${c},${r}`); }));
        pfad = []; let gemischt = false;
        if (offen.length && !loesbar(spalten, offen.map((x) => x.wort.toUpperCase()))) { const neu = baueRaster(offen.map((x) => x.wort.toUpperCase())); if (neu) { spalten = neu; gemischt = true; } }
        zeichne(); clear(meldung).append(h('p', { class: 'bestanden' }, `✔ ${nomenForm(w)} gefunden!`), gemischt ? h('p', { class: 'klein' }, 'Das Raster wurde neu gemischt, damit alle Wörter lösbar bleiben.') : '');
        if (!offen.length) { clear(meldung).append(h('div', { class: 'feedback fb-richtig' }, h('h3', {}, '✔ Runde geschafft!'), btn(runde + 1 < RUNDEN ? 'Nächste Runde →' : 'Ergebnis ansehen', () => { runde++; neueRunde(); }, 'gross'))); meldung.querySelector('.btn').focus(); }
      };
      // Beim Ziehen zählt nur die Mitte eines Feldes, sonst streift ein schräger Zug die Nachbarn
      const feldBei = (e) => {
        const f = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.stack-raster .feld:not(.leer)'); if (!f) return null;
        const q = f.getBoundingClientRect(); return Math.hypot((e.clientX - q.x - q.width / 2) / q.width, (e.clientY - q.y - q.height / 2) / q.height) < 0.4 ? f : null;
      };
      let start = null, bewegt = false;
      raster.addEventListener('pointerdown', (e) => { const f = e.target.closest('.feld:not(.leer)'); if (!f || !offen.length || !e.isPrimary) return; start = [+f.dataset.c, +f.dataset.r]; bewegt = false; zieht = false; });
      const zug = (e) => { if (!start) return; const f = feldBei(e); if (!f) return; const c = +f.dataset.c, r = +f.dataset.r; if (!bewegt && (c !== start[0] || r !== start[1])) { bewegt = true; zieht = true; try { raster.setPointerCapture(e.pointerId); } catch { /* Finger schon weg */ } pfad = [start]; zeichne(); } if (bewegt) { const l = pfad[pfad.length - 1]; if (l[0] !== c || l[1] !== r) tipp(c, r); } };
      // Schnelle Züge: auch die gebündelten Zwischenpunkte und den letzten Punkt beim Loslassen auswerten
      raster.addEventListener('pointermove', (e) => { const alle = e.getCoalescedEvents?.() || []; for (const x of alle.length ? alle : [e]) zug(x); });
      const los = () => { if (bewegt) { zieht = false; raster.dataset.zug = '1'; setTimeout(() => delete raster.dataset.zug, 50); pruefe(); } start = null; bewegt = false; zieht = false; };
      raster.addEventListener('pointerup', (e) => { zug(e); los(); }); raster.addEventListener('pointercancel', () => { start = null; bewegt = false; zieht = false; pfad = []; zeichne(); });
      raster.addEventListener('click', (e) => { const f = e.target.closest('.feld:not(.leer)'); if (!f || raster.dataset.zug) return; tipp(+f.dataset.c, +f.dataset.r); raster.querySelector(`[data-c="${f.dataset.c}"][data-r="${f.dataset.r}"]`)?.focus(); });
      clear(buehne).append(kopf, wortAnzeige, raster, h('div', { class: 'knopfreihe' }, btn('✔ Wort prüfen', pruefe), btn('⌫ Auswahl löschen', () => { if (!offen.length) return; pfad = []; clear(meldung); zeichne(); }, 'sek')), meldung, listen);
      zeichne();
    };
    neueRunde();
  },
};
