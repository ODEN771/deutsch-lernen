import { h, clear, btn, ar } from '../ui.js';
import { store } from '../storage.js';
// Gemeinsame Bausteine
export const hinweisFuer = (w) => (store.s.profile.hilfssprache && w.ar ? ar(w.ar, 'gross') : h('span', {}, w.beispiel && w.beispiel.includes(w.wort) ? w.beispiel.replace(w.wort, '_____') : `${w.thema || 'Wort'} (${w.wort.length} Buchstaben, beginnt mit ${w.wort[0]})`));
export function endeKarte(buehne, { titel, text, punkte, ctx }) {
  clear(buehne).append(h('div', { class: 'karte-box ergebnis' }, h('h2', {}, titel), punkte != null ? h('p', { class: 'gross-zahl' }, punkte) : null, h('p', {}, text),
    h('div', { class: 'knopfreihe' }, btn('Noch einmal', ctx.neu), h('a', { class: 'btn sek', href: '#/spiele' }, 'Andere Spiele'))));
}
export const leiste = (...teile) => h('div', { class: 'spiel-leiste', 'aria-live': 'polite' }, teile.map((t) => h('span', {}, t)));
