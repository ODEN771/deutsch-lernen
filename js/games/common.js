import { h, clear, btn, ar } from '../ui.js';
import { store } from '../storage.js';
import { konfetti, feierHalt } from '../feier.js';
// Gemeinsame Bausteine
export const hinweisFuer = (w) => (store.s.profile.hilfssprache && w.ar ? ar(w.ar, 'gross') : h('span', {}, w.beispiel && w.beispiel.includes(w.wort) ? w.beispiel.replace(w.wort, '_____') : `${w.thema || 'Wort'} (${w.wort.length} Buchstaben, beginnt mit ${w.wort[0]})`));
export function endeKarte(buehne, { titel, text, punkte, ctx, jubel = true }) {
  const rekord = store.spiel(ctx.key)?.text && store.spiel(ctx.key).text !== ctx.vorher, kopf = h('h2', { tabindex: '-1' }, titel);
  clear(buehne).append(h('div', { class: 'karte-box ergebnis spiel-ende' }, kopf, punkte != null ? h('p', { class: 'gross-zahl' }, punkte) : null, h('p', {}, text),
    rekord ? h('p', { class: 'rekord' }, 'Neue Bestleistung!') : null,
    h('div', { class: 'knopfreihe' }, btn('Noch einmal', ctx.neu, 'gross'), btn('Andere Auswahl', ctx.auswahl, 'sek'), h('a', { class: 'btn sek', href: '#/spiele' }, 'Andere Spiele'))));
  if (jubel) konfetti();
  kopf.focus({ preventScroll: true }); feierHalt(false);
}
export const leiste = (...teile) => h('div', { class: 'spiel-leiste', 'aria-live': 'polite' }, teile.map((t) => h('span', {}, t)));

// Pause: von Hand oder automatisch, sobald der Tab verdeckt ist. anhalten()/weiter() stoppen und starten die Uhr des Spiels.
export function pausierbar(feld, { anhalten, weiter }) {
  let decke = null;
  const auf = () => { if (!decke) return; decke.remove(); decke = null; feld.inert = false; weiter(); };
  const zu = () => {
    if (decke || !feld.isConnected) return; anhalten(); feld.inert = true;
    const k = btn('Weiterspielen', auf, 'gross'); decke = h('div', { class: 'spiel-pause', role: 'dialog', 'aria-label': 'Pause' }, h('h2', {}, 'Pause'), h('p', {}, 'Das Spiel wartet auf dich.'), k);
    feld.after(decke); k.focus({ preventScroll: true });
  };
  const sicht = () => { if (document.hidden) zu(); };
  document.addEventListener('visibilitychange', sicht);
  return { knopf: h('button', { type: 'button', class: 'chip', onclick: zu }, 'Pause'), aktiv: () => !!decke, ende: () => { document.removeEventListener('visibilitychange', sicht); decke?.remove(); decke = null; feld.inert = false; } };
}
// Countdown nach echter Zeit (nicht nach gezählten Ticks): bleibt genau, auch wenn der Browser bremst.
export function countdown(sekunden, zeige, ende) {
  let rest = sekunden * 1000, seit = 0, uhr = null;
  const jetzt = () => (seit ? rest - (performance.now() - seit) : rest);
  const tick = () => { const r = jetzt(); zeige(Math.max(0, Math.ceil(r / 1000))); if (r <= 0) { halt(); ende(); } };
  const halt = () => { rest = jetzt(); seit = 0; clearInterval(uhr); uhr = null; };
  const los = () => { if (uhr) return; seit = performance.now(); uhr = setInterval(tick, 200); tick(); };
  return { los, halt, abzug: (s) => { rest -= s * 1000; tick(); } };
}
