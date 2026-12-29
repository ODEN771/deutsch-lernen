// Satz-Rennen: Wörter in die richtige Reihenfolge tippen – so viele Sätze wie möglich in 90 Sekunden.
import { h, clear, shuffle, btn } from '../ui.js';
import { store } from '../storage.js';
import { ton, speak } from '../audio.js';
import { diktatSaetze } from '../gen.js';
import { endeKarte, leiste, pausierbar, countdown } from './common.js';

const DAUER = 90;
export const rennen = {
  regeln: ['Du hast 90 Sekunden. Tippe die Wörter in der richtigen Reihenfolge an und baue den Satz.', 'Ein falsches Wort kostet 3 Sekunden. Mit „Zurück“ nimmst du das letzte Wort wieder weg.', 'Ist der Satz fertig, hörst du ihn und der nächste Satz kommt.', 'Ziel: so viele Sätze wie möglich. Die Figur läuft mit jedem Satz ein Stück weiter.'],
  start(buehne, ctx) {
    const saetze = shuffle(diktatSaetze(ctx.woerter).filter((s) => s.split(' ').length >= 3 && s.split(' ').length <= 7));
    if (saetze.length < 3) { buehne.append(h('p', { class: 'karte-box' }, 'Zu wenige Sätze für dieses Spiel.')); return; }
    let nr = 0, fertig = 0, aus = false, soll = [], ist = [], bank = [];
    const zeit = h('span', { role: 'timer', 'aria-live': 'off' }), stand = h('span', {}), ziel = h('p', { class: 'rennen-satz', lang: 'de', 'aria-live': 'polite' }), wahl = h('div', { class: 'rennen-bank' }), laeufer = h('span', { class: 'rennen-figur', 'aria-hidden': 'true' }, '🏃');
    const bahn = h('div', { class: 'rennen-bahn', role: 'img', 'aria-label': 'Rennbahn' }, laeufer, h('span', { class: 'rennen-ziel', 'aria-hidden': 'true' }, '🏁'));
    const zeichne = () => {
      clear(ziel).append(ist.length ? ist.join(' ') : '…'); clear(wahl);
      bank.forEach((w, k) => wahl.append(h('button', { type: 'button', class: 'karte', lang: 'de', onclick: () => tipp(k) }, w)));
      stand.textContent = `Sätze: ${fertig}`; laeufer.style.insetInlineStart = Math.min(88, fertig * 11) + '%';
    };
    const neu = () => { soll = saetze[nr % saetze.length].split(' '); ist = []; bank = shuffle(soll); if (bank.join(' ') === soll.join(' ')) bank.reverse(); zeichne(); };
    const tipp = (k) => {
      if (aus) return;
      if (bank[k] !== soll[ist.length]) { ton('schlecht'); const f = wahl.children[k]; f?.classList.remove('ist-falsch'); void f?.offsetWidth; f?.classList.add('ist-falsch'); setTimeout(() => f?.classList.remove('ist-falsch'), 700); uhr.abzug(3); return; }
      ist.push(bank[k]); bank.splice(k, 1); ton('klick');
      if (!bank.length) { fertig++; store.addXP(4); ton('gut'); speak(soll.join(' ')); nr++; neu(); } else zeichne();
      wahl.querySelector('button')?.focus({ preventScroll: true });
    };
    const ende = () => {
      aus = true; pause.ende();
      const best = Math.max(store.spiel(ctx.key)?.punkte || 0, fertig);
      store.setSpiel(ctx.key, { punkte: best, fertig: fertig >= 6, text: `${best} Sätze in 90 Sekunden` }); store.addXP(15); ton('sieg');
      endeKarte(buehne, { titel: '🏁 Zeit ist um!', punkte: String(fertig), text: `Sätze gebaut · Bestleistung: ${best}`, ctx });
    };
    const uhr = countdown(DAUER, (s) => { zeit.textContent = `⏱ ${s} s`; zeit.classList.toggle('knapp', s <= 10); }, ende), feld = h('div', {}), pause = pausierbar(feld, { anhalten: uhr.halt, weiter: uhr.los });
    clear(buehne).append(feld); feld.append(leiste(zeit, stand, pause.knopf), bahn, h('div', { class: 'karte-box' }, ziel, wahl, h('div', { class: 'knopfreihe' }, btn('⌫ Zurück', () => { if (aus || !ist.length) return; bank.push(ist.pop()); zeichne(); }, 'sek'))));
    neu(); uhr.los();
    return () => { aus = true; uhr.halt(); pause.ende(); };
  },
};
