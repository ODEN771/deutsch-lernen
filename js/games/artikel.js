// Der, die oder das? – Farben fest: der = Schwarz, die = Rot, das = Gelb (immer mit Text).
import { h, clear, btn, shuffle, nomenForm, bar, ar } from '../ui.js';
import { store } from '../storage.js';
import { ton, speak } from '../audio.js';
import { nomen, artikelErklaerung } from '../gen.js';
import { endeKarte, leiste } from './common.js';

export const artikel = {
  regeln: ['Wähle zu jedem Nomen den Artikel: der (schwarz), die (rot) oder das (gelb).', 'Nach jeder Antwort siehst du die volle Form, z. B. „der Mann, ¨-er“.', 'Ein Fehler? Du siehst die Lösung mit Erklärung – dann beginnt die Runde von vorne.', 'Geschafft ist das Spiel erst, wenn alle Nomen in einem Durchgang fehlerfrei waren.'],
  start(buehne, ctx) {
    const alle = nomen(ctx.woerter); let liste = [], i = 0, anlauf = 0, timer = null;
    if (!alle.length) { buehne.append(h('p', { class: 'karte-box' }, 'In dieser Auswahl gibt es keine Nomen.')); return; }
    const neuerAnlauf = () => { liste = shuffle(alle); i = 0; anlauf++; zeige(); };
    const zeige = () => {
      const w = liste[i], erg = h('div', { 'aria-live': 'assertive' });
      const knoepfe = ['der', 'die', 'das'].map((a) => h('button', { type: 'button', class: 'artikel-knopf art-bg-' + a, onclick: () => antwort(a) }, a));
      const antwort = (a) => {
        knoepfe.forEach((k) => (k.disabled = true));
        const erkl = artikelErklaerung(w);
        if (a === w.artikel) {
          store.s.zaehler.artikelRichtig++; store.addXP(2); ton('gut');
          clear(erg).append(h('div', { class: 'feedback fb-richtig' }, h('h3', {}, '✔ Richtig!'), h('p', { class: 'gross-wort' }, h('span', { class: 'art-' + w.artikel }, w.artikel), ' ', nomenForm(w).replace(/^\S+ /, ''))));
          timer = setTimeout(() => { i++; if (i >= liste.length) gewonnen(); else zeige(); }, 1100);
        } else {
          ton('schlecht'); store.save();
          store.addFehler({ key: `gen:multipleChoice:${w.id}:artikel`, ex: { id: `gen:multipleChoice:${w.id}:artikel`, typ: 'multipleChoice', bereich: 'wortschatz', thema: 'Artikel', frage: `Der, die oder das? ___ ${w.wort}`, optionen: ['der', 'die', 'das'], fest: true, loesung: w.artikel, erklaerung: erkl, wortId: w.id }, gegeben: a, loesung: w.artikel, thema: 'Artikel', bereich: 'wortschatz', lektion: w.lektion });
          const weiter = btn('↻ Neustart von vorne', neuerAnlauf, 'gross');
          clear(erg).append(h('div', { class: 'feedback fb-falsch' }, h('h3', {}, `✘ Nicht „${a}“`), h('p', { class: 'gross-wort' }, 'Richtig: ', h('span', { class: 'art-' + w.artikel }, w.artikel), ' ', nomenForm(w).replace(/^\S+ /, '')), h('p', {}, h('strong', {}, 'Erklärung: '), erkl), h('p', { class: 'klein' }, `Du warst bei ${i} von ${liste.length}. Jetzt geht es noch einmal von vorne los.`), weiter));
          weiter.focus();
        }
      };
      clear(buehne).append(leiste(`Anlauf ${anlauf}`, `Nomen ${i + 1} von ${liste.length}`, `Serie: ${i}`), bar(i / liste.length, 'Fortschritt'),
        h('div', { class: 'karte-box artikel-karte' }, h('p', { class: 'klein' }, 'Der, die oder das?'), h('p', { class: 'riesen-wort', lang: 'de' }, w.wort, ' ', h('button', { type: 'button', class: 'chip', 'aria-label': 'Vorlesen', onclick: () => speak(w.wort) }, '🔊')),
          store.s.profile.hilfssprache && w.ar ? h('p', {}, ar(w.ar)) : null, h('div', { class: 'artikel-knoepfe' }, knoepfe)), erg);
      knoepfe[0].focus({ preventScroll: true });
    };
    const gewonnen = () => {
      const alt = store.spiel(ctx.key)?.anlaeufe, best = alt ? Math.min(alt, anlauf) : anlauf;
      store.setSpiel(ctx.key, { anlaeufe: best, fertig: true, text: `alle ${alle.length} Nomen fehlerfrei in ${best} ${best === 1 ? 'Anlauf' : 'Anläufen'}` }); store.addXP(40); ton('sieg');
      endeKarte(buehne, { titel: '🎯 Alle Artikel fehlerfrei!', punkte: `${alle.length} / ${alle.length}`, text: `Geschafft im ${anlauf}. Anlauf. Bestleistung: ${best} ${best === 1 ? 'Anlauf' : 'Anläufe'}.`, ctx });
    };
    neuerAnlauf();
    return () => clearTimeout(timer);
  },
};
