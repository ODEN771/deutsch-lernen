// Artikel-Wischen: Karte nach links (der), oben (die) oder rechts (das) wischen – 60 Sekunden.
import { h, clear, shuffle, ar } from '../ui.js';
import { store } from '../storage.js';
import { ton } from '../audio.js';
import { nomen } from '../gen.js';
import { endeKarte, leiste } from './common.js';

const DAUER = 60;
export const wisch = {
  regeln: ['Du hast 60 Sekunden. Wische die Karte: nach links = der, nach oben = die, nach rechts = das.', 'Du kannst auch die drei Knöpfe benutzen oder die Pfeiltasten ← ↑ →.', 'Richtig: +1 und die Serie wächst. Falsch: Du siehst den richtigen Artikel, die Serie beginnt neu.', 'Ziel: so viele Nomen wie möglich.'],
  start(buehne, ctx) {
    const alle = nomen(ctx.woerter); let liste = shuffle(alle), i = 0, punkte = 0, serie = 0, besteSerie = 0, rest = DAUER, uhr = null, warte = null, aus = false, start = null;
    if (alle.length < 3) { buehne.append(h('p', { class: 'karte-box' }, 'In dieser Auswahl gibt es keine Nomen.')); return; }
    const zeit = h('span', { role: 'timer' }), stand = h('span', {}), melde = h('p', { class: 'wisch-meldung', 'aria-live': 'assertive' });
    const karte = h('div', { class: 'wisch-karte' });
    const wort = () => liste[i % liste.length];
    const zeige = () => { const w = wort(); karte.className = 'wisch-karte'; karte.style.transform = ''; clear(karte).append(h('p', { class: 'riesen-wort', lang: 'de' }, w.wort), store.s.profile.hilfssprache && w.ar ? h('p', {}, ar(w.ar)) : null); stand.textContent = `Punkte: ${punkte} · Serie: ${serie}`; };
    const antwort = (a) => {
      if (aus || warte) return; const w = wort(), ok = a === w.artikel;
      if (ok) { punkte++; serie++; besteSerie = Math.max(besteSerie, serie); store.s.zaehler.artikelRichtig++; ton('gut'); melde.textContent = ''; } else { serie = 0; ton('schlecht'); clear(melde).append('✘ ', h('strong', { class: 'art-' + w.artikel, lang: 'de' }, w.artikel), ' ', h('span', { lang: 'de' }, w.wort)); }
      karte.classList.add(ok ? 'gut' : 'schlecht', 'weg-' + a);
      warte = setTimeout(() => { warte = null; i++; if (i % liste.length === 0) liste = shuffle(alle); zeige(); }, ok ? 220 : 900);
    };
    // Wischen mit Finger oder Maus
    karte.addEventListener('pointerdown', (e) => { start = [e.clientX, e.clientY]; karte.setPointerCapture?.(e.pointerId); });
    karte.addEventListener('pointermove', (e) => { if (start && !warte) karte.style.transform = `translate(${e.clientX - start[0]}px, ${Math.min(0, e.clientY - start[1])}px) rotate(${(e.clientX - start[0]) / 18}deg)`; });
    const los = (e) => { if (!start) return; const dx = e.clientX - start[0], dy = e.clientY - start[1]; start = null; if (Math.max(Math.abs(dx), -dy) < 45) { karte.style.transform = ''; return; } antwort(-dy > Math.abs(dx) ? 'die' : dx < 0 ? 'der' : 'das'); };
    karte.addEventListener('pointerup', los); karte.addEventListener('pointercancel', () => { start = null; karte.style.transform = ''; });
    const taste = (e) => { const a = { ArrowLeft: 'der', ArrowUp: 'die', ArrowRight: 'das' }[e.key]; if (a) { e.preventDefault(); antwort(a); } };
    document.addEventListener('keydown', taste);
    const ende = () => {
      aus = true; clearInterval(uhr); clearTimeout(warte); document.removeEventListener('keydown', taste);
      const best = Math.max(store.spiel(ctx.key)?.punkte || 0, punkte);
      store.setSpiel(ctx.key, { punkte: best, fertig: punkte >= 15, text: `${best} Nomen in 60 Sekunden` }); store.addXP(Math.min(60, punkte * 2)); ton('sieg');
      endeKarte(buehne, { titel: '⏱ Zeit ist um!', punkte: String(punkte), text: `richtige Artikel · längste Serie: ${besteSerie} · Bestleistung: ${best}`, ctx });
    };
    const tick = () => { zeit.textContent = `⏱ ${rest} s`; if (rest-- <= 0) ende(); };
    clear(buehne).append(leiste(zeit, stand), h('div', { class: 'wisch-buehne' }, h('span', { class: 'wisch-ziel wz-der art-bg-der', 'aria-hidden': 'true', lang: 'de' }, '← der'), h('span', { class: 'wisch-ziel wz-die art-bg-die', 'aria-hidden': 'true', lang: 'de' }, '↑ die'), h('span', { class: 'wisch-ziel wz-das art-bg-das', 'aria-hidden': 'true', lang: 'de' }, 'das →'), karte), melde,
      h('div', { class: 'artikel-knoepfe' }, ['der', 'die', 'das'].map((a) => h('button', { type: 'button', class: 'artikel-knopf art-bg-' + a, lang: 'de', onclick: () => antwort(a) }, a))));
    zeige(); tick(); uhr = setInterval(tick, 1000);
    return () => { aus = true; clearInterval(uhr); clearTimeout(warte); document.removeEventListener('keydown', taste); };
  },
};
