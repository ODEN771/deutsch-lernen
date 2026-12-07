// Hive – Wortschatz-Waben: eine Wabe pro Vokabel (100 % der Lektionsvokabeln).
import { h, clear, btn, shuffle, wa, WORTARTEN, nomenForm } from '../ui.js';
import { store } from '../storage.js';
import { ton } from '../audio.js';
import { vokabelKarte } from '../views/lernen.js';
import { hinweisFuer, endeKarte, leiste } from './common.js';

export const hive = {
  regeln: ['Jede Wabe ist ein Wort der Lektion. Farbe und Symbol zeigen die Wortart.', 'Entdecken: Tippe auf eine Wabe und sieh die Wortkarte (Bedeutung, Artikel, Plural, Beispiel, Audio).', 'Spielen: Oben steht eine Bedeutung. Finde die richtige Wabe!', 'Richtig: Die Wabe füllt sich mit Honig (+10 Punkte). Falsch: −2 Punkte, das Wort kommt am Ende noch einmal.'],
  start(buehne, ctx) {
    const ws = ctx.woerter; let modus = 'entdecken', schlange = [], honig = new Set(), punkte = 0, fehler = 0;
    const kopf = h('div', {}), waben = h('div', { class: 'waben' }), karte = h('div', { 'aria-live': 'polite' });
    const legende = h('p', { class: 'klein legende' }, [...new Set(ws.map((w) => w.wortart))].map((a) => h('span', { class: 'chip still ' + (WORTARTEN[a] || WORTARTEN.andere).farbe }, `${(WORTARTEN[a] || WORTARTEN.andere).symbol} ${(WORTARTEN[a] || WORTARTEN.andere).name}`)));
    const zeichneWaben = () => {
      clear(waben);
      const breite = waben.clientWidth || buehne.clientWidth || 320, pro = Math.max(3, Math.floor((breite - 46) / 92));
      for (let i = 0, r = 0; i < ws.length; r++) {
        const n = r % 2 ? pro - 1 : pro, reihe = h('div', { class: 'waben-reihe' });
        ws.slice(i, i + n).forEach((w) => reihe.append(h('button', { type: 'button', class: `wabe ${wa(w).farbe}${honig.has(w.id) ? ' honig' : ''}`, 'data-id': w.id, 'aria-label': `${wa(w).name}: ${w.wort}${honig.has(w.id) ? ' (gelöst)' : ''}`, onclick: () => tipp(w) },
          h('span', { class: 'w-symbol', 'aria-hidden': 'true' }, honig.has(w.id) ? '🍯' : wa(w).symbol), h('span', { class: 'w-wort', lang: 'de' }, w.wort))));
        waben.append(reihe); i += n;
      }
    };
    const zeichneKopf = () => {
      clear(kopf).append(leiste(`Waben: ${waben.querySelectorAll('.wabe').length} · Vokabeln: ${ws.length} ${waben.querySelectorAll('.wabe').length === ws.length ? '✔' : '✘'}`, `🍯 ${honig.size}/${ws.length}`, `Punkte: ${punkte}`),
        h('div', { class: 'tabs', role: 'group', 'aria-label': 'Modus' }, btnModus('entdecken', '🔍 Entdecken'), btnModus('spielen', '▶ Spielen')),
        modus === 'spielen' && schlange.length ? h('div', { class: 'karte-box aufgabe' }, h('p', { class: 'klein' }, `Finde das Wort (noch ${schlange.length}):`), h('p', {}, hinweisFuer(schlange[0]))) : '');
    };
    const btnModus = (m, t) => h('button', { type: 'button', class: 'tab', 'aria-pressed': String(modus === m), onclick: () => { modus = m; if (m === 'spielen' && !schlange.length) { schlange = shuffle(ws.filter((w) => !honig.has(w.id))); } clear(karte); zeichneKopf(); } }, t);
    const tipp = (w) => {
      if (modus === 'entdecken') { clear(karte).append(vokabelKarte(w)); karte.scrollIntoView({ block: 'nearest' }); return; }
      const ziel = schlange[0]; if (!ziel || honig.has(w.id)) return;
      const el = waben.querySelector(`[data-id="${CSS.escape(w.id)}"]`);
      if (w.id === ziel.id || (w.wort === ziel.wort)) {
        honig.add(ziel.id); punkte += 10; schlange.shift(); ton('gut'); store.addXP(3); store.srsAdd([ziel.id]);
        zeichneWaben(); clear(karte).append(h('p', { class: 'bestanden' }, `✔ ${nomenForm(ziel)}`));
        if (!schlange.length) { store.setSpiel(ctx.key, { fertig: true, punkte: Math.max(punkte, store.spiel(ctx.key)?.punkte || 0), text: `${Math.max(punkte, store.spiel(ctx.key)?.punkte || 0)} Punkte, alle ${ws.length} Waben gefüllt` }); store.addXP(30); ton('sieg'); endeKarte(buehne, { titel: '🍯 Alle Waben sind voll Honig!', punkte: `${punkte} Punkte`, text: `${ws.length} Wörter, ${fehler} Fehlversuche.`, ctx }); return; }
      } else {
        punkte = Math.max(0, punkte - 2); fehler++; ton('schlecht'); el?.classList.add('wackel'); setTimeout(() => el?.classList.remove('wackel'), 500);
        schlange.push(schlange.shift());
        clear(karte).append(h('div', { class: 'feedback fb-falsch' }, h('h3', {}, '✘ Das war nicht richtig'), h('p', {}, `Du hast „${nomenForm(w)}“ gewählt. Gesucht war: `, h('strong', {}, nomenForm(ziel)), '. Dieses Wort kommt am Ende noch einmal.')));
      }
      zeichneKopf();
    };
    buehne.append(kopf, legende, waben, karte);
    zeichneWaben(); zeichneKopf();
    const beiGroesse = () => zeichneWaben(); window.addEventListener('resize', beiGroesse);
    requestAnimationFrame(() => { zeichneWaben(); zeichneKopf(); });
    return () => window.removeEventListener('resize', beiGroesse);
  },
};
