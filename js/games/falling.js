// Falling Words: zwei Wörter fallen – das richtige antippen. Falsch oder zu spät = Neustart.
import { h, clear, btn, shuffle, pick, nomenForm, bar, ar } from '../ui.js';
import { store } from '../storage.js';
import { ton } from '../audio.js';
import { endeKarte, leiste, pausierbar } from './common.js';

function aufgabe(w, pool) {
  const hilfe = store.s.profile.hilfssprache, arten = [];
  const andere = (f) => shuffle(pool.filter((x) => x.wort !== w.wort && f(x)))[0];
  if (hilfe && w.ar) arten.push(() => { const f = andere((x) => x.ar !== w.ar); return f && { text: ar(w.ar, 'gross'), art: 'Bedeutung', falsch: f }; });
  if (w.wortart === 'nomen' && w.artikel) arten.push(() => { const f = andere((x) => x.wortart === 'nomen' && x.artikel && x.artikel !== w.artikel); return f && { text: h('span', {}, h('strong', { class: 'art-' + w.artikel }, w.artikel), ' _____'), art: 'Welches Nomen hat diesen Artikel?', falsch: f }; });
  if (w.beispiel && w.beispiel.includes(w.wort)) arten.push(() => { const f = andere((x) => x.wortart === w.wortart); return f && { text: h('span', { lang: 'de' }, w.beispiel.replace(w.wort, '_____')), art: 'Welches Wort passt in die Lücke?', falsch: f }; });
  for (const a of shuffle(arten)) { const r = a(); if (r) return r; }
  const f = andere(() => true); return { text: h('span', {}, `Beginnt mit „${w.wort[0]}“ und hat ${w.wort.length} Buchstaben`), art: 'Welches Wort ist es?', falsch: f };
}
export const falling = {
  regeln: ['Oben steht eine Aufgabe: eine arabische Bedeutung, ein Artikel mit Lücke oder ein Lückensatz.', 'Zwei Wörter fallen. Tippe das richtige an, bevor es unten ankommt (Tastatur: ← und →).', 'Mit jeder Runde fallen die Wörter schneller.', 'Falsch getippt oder zu spät: Neustart. Gewonnen hast du, wenn alle Wörter geschafft sind.'],
  start(buehne, ctx) {
    const ws = ctx.woerter; let liste = [], i = 0, raf = 0, aktiv = false, tasten = null, takt = null;
    if (ws.length < 3) { buehne.append(h('p', { class: 'karte-box' }, 'Zu wenige Wörter für dieses Spiel.')); return; }
    const stumm = h('button', { type: 'button', class: 'chip', 'aria-pressed': String(!store.s.profile.ton), onclick: () => { store.s.profile.ton = !store.s.profile.ton; store.save(); stumm.textContent = store.s.profile.ton ? '🔊 Ton an' : '🔇 Ton aus'; stumm.setAttribute('aria-pressed', String(!store.s.profile.ton)); } }, store.s.profile.ton ? '🔊 Ton an' : '🔇 Ton aus');
    const neustart = () => { liste = shuffle(ws); i = 0; runde(); };
    const runde = () => {
      cancelAnimationFrame(raf);
      if (i >= liste.length) { const b = Math.max(store.spiel(ctx.key)?.punkte || 0, liste.length); store.setSpiel(ctx.key, { punkte: b, fertig: true, text: `alle ${liste.length} Wörter geschafft` }); store.addXP(40); ton('sieg'); endeKarte(buehne, { titel: '🌧 Alle Wörter gefangen!', punkte: `${liste.length} / ${liste.length}`, text: 'Du hast jedes Wort rechtzeitig erwischt.', ctx }); return; }
      const w = liste[i], a = aufgabe(w, ws), links = Math.random() < 0.5;
      const feld = h('div', { class: 'fall-feld' });
      const mk = (wort, richtig, seite) => h('button', { type: 'button', class: 'fall-wort ' + seite, lang: 'de', onclick: () => (richtig ? treffer() : verloren(`„${wort.wort}“ war falsch.`)) }, wort.wort);
      const bL = mk(links ? w : a.falsch, links, 'links'), bR = mk(links ? a.falsch : w, !links, 'rechts');
      feld.append(bL, bR, h('div', { class: 'fall-boden', 'aria-hidden': 'true' }));
      clear(spielfeld).append(leiste(`Wort ${i + 1} von ${liste.length}`, `Tempo ${(1 + i * 0.06).toFixed(1)}×`, stumm, pause.knopf), bar(i / liste.length, 'Fortschritt'), h('div', { class: 'karte-box aufgabe' }, h('p', { class: 'klein' }, a.art), h('p', {}, a.text)), feld); if (!spielfeld.isConnected) clear(buehne).append(spielfeld);
      const dauer = Math.max(2600, 7000 / (1 + i * 0.06)); let gefallen = 0, letzte = null; aktiv = true;
      const tick = (t) => {
        if (!aktiv || pause.aktiv()) return;
        if (letzte != null) gefallen += Math.min(100, t - letzte); letzte = t; // nach einem Ruckler fällt nichts sprunghaft
        const anteil = gefallen / dauer, y = anteil * (feld.clientHeight - 56);
        bL.style.transform = bR.style.transform = `translateY(${y}px)`;
        if (anteil >= 1) return verloren('Zu spät! Das Wort ist unten angekommen.');
        raf = requestAnimationFrame(tick);
      };
      const treffer = () => { if (!aktiv) return; aktiv = false; cancelAnimationFrame(raf); ton('gut'); store.addXP(2); store.srsAdd([w.id]); i++; runde(); };
      const verloren = (grund) => {
        if (!aktiv) return; aktiv = false; cancelAnimationFrame(raf); ton('schlecht');
        const nochmal = btn('↻ Neustart', neustart, 'gross');
        clear(buehne).append(h('div', { class: 'feedback fb-falsch' }, h('h3', {}, '✘ ' + grund), h('p', {}, 'Richtig war: ', h('strong', {}, nomenForm(w))), w.beispiel ? h('p', { lang: 'de' }, w.beispiel) : null, h('p', { class: 'klein' }, `Du hattest ${i} von ${liste.length} Wörtern. Das Spiel beginnt neu.`), nochmal));
        const b = Math.max(store.spiel(ctx.key)?.punkte || 0, i); if (!store.spiel(ctx.key)?.fertig) store.setSpiel(ctx.key, { punkte: b, text: `${b} Wörter in Folge` });
        nochmal.focus();
      };
      tasten = (e) => { if (!aktiv || e.repeat || pause.aktiv() || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return; e.preventDefault(); (e.key === 'ArrowLeft' ? bL : bR).click(); };
      takt = { halt: () => { cancelAnimationFrame(raf); letzte = null; }, los: () => { if (aktiv) raf = requestAnimationFrame(tick); } };
      takt.los();
    };
    const spielfeld = h('div', { class: 'fall-spiel' }), pause = pausierbar(spielfeld, { anhalten: () => takt?.halt(), weiter: () => takt?.los() });
    const beiTaste = (e) => tasten?.(e); document.addEventListener('keydown', beiTaste);
    neustart();
    return () => { aktiv = false; pause.ende(); cancelAnimationFrame(raf); document.removeEventListener('keydown', beiTaste); };
  },
};
