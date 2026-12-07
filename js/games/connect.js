// Word Connection: Buchstabenkreise per Ziehen oder Antippen verbinden.
import { h, clear, btn, shuffle, sample, nomenForm } from '../ui.js';
import { store } from '../storage.js';
import { ton } from '../audio.js';
import { buchstabenWoerter } from '../gen.js';
import { hinweisFuer, endeKarte, leiste } from './common.js';

const SVG = 'http://www.w3.org/2000/svg';
export const connect = {
  regeln: ['Im großen Kreis liegen die Buchstaben eines Wortes. Der Hinweis zeigt die Bedeutung.', 'Verbinde die Buchstaben in der richtigen Reihenfolge: mit dem Finger/der Maus ziehen oder nacheinander antippen.', 'Falsch? Kein Neustart – die Auswahl wird zurückgesetzt und du versuchst es noch einmal.', 'Nach 3 Fehlversuchen kannst du einen Buchstaben als Tipp aufdecken (kostet 5 Punkte). Doppelte Buchstaben haben eigene Kreise.'],
  start(buehne, ctx) {
    const woerter = sample(buchstabenWoerter(ctx.woerter, 3, 9), 8); let nr = 0, punkte = 0;
    if (!woerter.length) { buehne.append(h('p', { class: 'karte-box' }, 'Keine passenden Wörter in dieser Auswahl.')); return; }
    const runde = () => {
      if (nr >= woerter.length) { const b = Math.max(punkte, store.spiel(ctx.key)?.punkte || 0); store.setSpiel(ctx.key, { punkte: b, text: `${b} Punkte` }); store.addXP(30); ton('sieg'); endeKarte(buehne, { titel: '🔗 Alle Wörter verbunden!', punkte: `${punkte} Punkte`, text: `${woerter.length} Wörter gelöst.`, ctx }); return; }
      const w = woerter[nr], ziel = w.wort.toUpperCase(); let buchst = shuffle([...ziel]);
      if (buchst.join('') === ziel && ziel.length > 1) buchst.reverse();
      let wahl = [], fehl = 0, tipps = 0, zieht = false, gezogen = false;
      const R = 120, r0 = 96, kreise = [];
      const svg = document.createElementNS(SVG, 'svg'); svg.setAttribute('viewBox', '-150 -150 300 300'); svg.setAttribute('class', 'kreis-svg'); svg.setAttribute('aria-hidden', 'true');
      const ring = document.createElementNS(SVG, 'circle'); ring.setAttribute('r', '145'); ring.setAttribute('class', 'kreis-ring'); const linie = document.createElementNS(SVG, 'polyline'); linie.setAttribute('class', 'kreis-linie'); svg.append(ring, linie);
      const pos = (i) => { const w2 = (i / buchst.length) * 2 * Math.PI - Math.PI / 2; return [Math.cos(w2) * r0, Math.sin(w2) * r0]; };
      const slots = h('div', { class: 'slots', 'aria-label': 'Dein Wort', 'aria-live': 'polite' }), meldung = h('div', { 'aria-live': 'polite' }), tippKnopf = btn('💡 Buchstaben aufdecken (−5)', () => { tipps = Math.min(ziel.length - 1, tipps + 1); punkte = Math.max(0, punkte - 5); wahl = []; zeichne(); }, 'sek'); tippKnopf.hidden = true;
      const feld = h('div', { class: 'kreis-feld' }, svg);
      buchst.forEach((b, i) => { const [x, y] = pos(i); const k = h('button', { type: 'button', class: 'buchstabe', 'data-i': i, style: { left: `${50 + (x / 300) * 100}%`, top: `${50 + (y / 300) * 100}%` }, 'aria-label': `Buchstabe ${b}` }, b); kreise.push(k); feld.append(k); });
      const zeichne = () => {
        kreise.forEach((k, i) => k.classList.toggle('gewaehlt', wahl.includes(i)));
        linie.setAttribute('points', wahl.map((i) => pos(i).join(',')).join(' '));
        clear(slots); [...ziel].forEach((z, i) => slots.append(h('span', { class: 'slot' + (i < tipps && !wahl[i] ? ' tipp' : '') }, wahl[i] != null ? buchst[wahl[i]] : i < tipps ? z : '')));
        kopf.replaceChildren(...leiste(`Wort ${nr + 1} von ${woerter.length}`, `Punkte: ${punkte}`, `Fehlversuche: ${fehl}`).childNodes);
      };
      const nimm = (i) => { if (wahl.includes(i)) { if (wahl[wahl.length - 1] === i && !zieht) wahl.pop(); } else wahl.push(i); zeichne(); if (wahl.length === ziel.length && !zieht) pruefe(); };
      const pruefe = () => {
        if (!wahl.length) return;
        const versuch = wahl.map((i) => buchst[i]).join('');
        if (versuch === ziel) { punkte += 10; ton('gut'); store.addXP(3); store.srsAdd([w.id]); kreise.forEach((k) => (k.disabled = true)); clear(meldung).append(h('div', { class: 'feedback fb-richtig' }, h('h3', {}, '✔ Richtig!'), h('p', { class: 'gross-wort', lang: 'de' }, nomenForm(w)), w.beispiel ? h('p', { lang: 'de' }, w.beispiel) : null, btn('Weiter →', () => { nr++; runde(); }, 'gross'))); meldung.querySelector('.btn').focus(); tippKnopf.hidden = true; return; }
        fehl++; ton('schlecht'); wahl = []; zeichne();
        clear(meldung).append(h('p', { class: 'warnung' }, `✘ „${versuch}“ ist nicht das gesuchte Wort. Auswahl zurückgesetzt – versuch es noch einmal!`));
        if (fehl >= 3) tippKnopf.hidden = false;
      };
      feld.addEventListener('pointerdown', (e) => { const k = e.target.closest('.buchstabe'); if (!k || k.disabled) return; zieht = true; gezogen = false; feld.setPointerCapture?.(e.pointerId); });
      feld.addEventListener('pointermove', (e) => { if (!zieht) return; const k = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.buchstabe'); if (k && !k.disabled) { const i = +k.dataset.i; if (!wahl.includes(i)) { if (wahl.length) gezogen = true; wahl.push(i); zeichne(); } } });
      const los = (e) => { if (!zieht) return; zieht = false; if (gezogen && wahl.length > 1) { e.preventDefault(); feld.dataset.zug = '1'; setTimeout(() => delete feld.dataset.zug, 50); pruefe(); } else if (wahl.length === 1 && !gezogen) { wahl = wahl.slice(0, -1); } };
      feld.addEventListener('pointerup', los); feld.addEventListener('pointercancel', los);
      feld.addEventListener('click', (e) => { const k = e.target.closest('.buchstabe'); if (!k || k.disabled || feld.dataset.zug) return; nimm(+k.dataset.i); });
      const kopf = h('div', { class: 'spiel-leiste' });
      clear(buehne).append(kopf, h('div', { class: 'karte-box aufgabe' }, h('p', { class: 'klein' }, `Hinweis (${w.wortart === 'nomen' ? 'Nomen' : w.wortart}, ${ziel.length} Buchstaben):`), h('p', {}, hinweisFuer(w))), slots, feld,
        h('div', { class: 'knopfreihe' }, btn('⌫ Zurücksetzen', () => { wahl = []; zeichne(); }, 'sek'), tippKnopf), meldung);
      zeichne();
    };
    runde();
  },
};
