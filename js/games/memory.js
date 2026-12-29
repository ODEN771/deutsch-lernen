// Memory: Paare finden – Bild und Wort (wenn es ein Bild gibt), sonst Wort und Bedeutung.
import { h, clear, shuffle, sample, ar } from '../ui.js';
import { store } from '../storage.js';
import { ton, speak } from '../audio.js';
import { hilfeSprache } from '../i18n.js';
import { bildIndex, bildPfad } from '../bildwelt.js';
import { endeKarte, leiste } from './common.js';

export const memory = {
  regeln: ['Decke zwei Karten auf. Gehören sie zusammen (Bild und Wort oder Wort und Bedeutung), bleiben sie offen.', 'Passen sie nicht, werden sie wieder umgedreht. Merke dir, wo sie liegen!', 'Jedes gefundene Wort hörst du auf Deutsch.', 'Ziel: alle 8 Paare mit möglichst wenigen Zügen finden.'],
  start(buehne, ctx) {
    const bild = bildIndex(ctx.lektionen), mitBild = ctx.woerter.filter((w) => bild(w.wort)), ohne = ctx.woerter.filter((w) => !bild(w.wort) && (w[hilfeSprache] || w.ar || w.en));
    const woerter = [...sample(mitBild, 8), ...sample(ohne, 8)].slice(0, 8); let timer = null;
    if (woerter.length < 4) { buehne.append(h('p', { class: 'karte-box' }, 'Zu wenige Wörter für dieses Spiel.')); return; }
    const karten = shuffle(woerter.flatMap((w, i) => [{ i, w, art: 'wort' }, { i, w, art: bild(w.wort) ? 'bild' : 'sinn' }]));
    let offen = [], gefunden = 0, zuege = 0, sperre = null;
    const stand = h('span', {}), feld = h('div', { class: 'memory-feld', role: 'group', 'aria-label': 'Memory-Karten' });
    const zeigeStand = () => { stand.textContent = `Züge: ${zuege} · Paare: ${gefunden} von ${woerter.length}`; };
    const inhalt = (k) => (k.art === 'wort' ? h('span', { lang: 'de', class: 'memory-wort' }, k.w.artikel ? k.w.artikel + ' ' : '', k.w.wort)
      : k.art === 'bild' ? h('img', { src: bildPfad(bild(k.w.wort)), alt: k.w[hilfeSprache] || k.w.en || 'Bild', width: 224, height: 224, 'data-kein-i18n': '' }) : ar(k.w[hilfeSprache] || k.w.ar || k.w.en));
    const knoepfe = karten.map((k, nr) => h('button', { type: 'button', class: 'memory-karte', 'aria-label': `Karte ${nr + 1}, verdeckt`, onclick: () => dreh(nr) }, h('span', { class: 'memory-rueck', 'aria-hidden': 'true' }, 'D')));
    const zu = (nr) => { const b = knoepfe[nr]; b.classList.remove('offen'); clear(b).append(h('span', { class: 'memory-rueck', 'aria-hidden': 'true' }, 'D')); b.setAttribute('aria-label', `Karte ${nr + 1}, verdeckt`); };
    const dreh = (nr) => {
      const b = knoepfe[nr]; if (sperre) { sperre(); if (b.classList.contains('offen')) return; } else if (b.classList.contains('offen')) return;
      b.classList.add('offen'); b.removeAttribute('aria-label'); clear(b).append(inhalt(karten[nr])); offen.push(nr);
      if (offen.length < 2) return;
      zuege++; const [a, c] = offen; offen = [];
      if (karten[a].i === karten[c].i) {
        gefunden++; [a, c].forEach((x) => { knoepfe[x].classList.add('paar'); knoepfe[x].disabled = true; }); ton('gut'); store.addXP(3); store.srsAdd([karten[a].w.id].filter(Boolean)); speak((karten[a].w.artikel ? karten[a].w.artikel + ' ' : '') + karten[a].w.wort);
        if (gefunden === woerter.length) timer = setTimeout(fertig, 900);
      } else { ton('klick'); sperre = () => { clearTimeout(timer); sperre = null; zu(a); zu(c); }; timer = setTimeout(() => sperre?.(), 1100); } // nächster Tipp dreht das Paar sofort zurück
      zeigeStand();
    };
    const fertig = () => {
      const alt = store.spiel(ctx.key)?.zuege, best = alt ? Math.min(alt, zuege) : zuege;
      store.setSpiel(ctx.key, { zuege: best, fertig: true, text: `${woerter.length} Paare in ${best} Zügen` }); store.addXP(30); ton('sieg');
      endeKarte(buehne, { titel: '🧠 Alle Paare gefunden!', punkte: `${zuege}`, text: `Züge. Bestleistung: ${best} Züge.`, ctx });
    };
    feld.append(knoepfe); zeigeStand(); clear(buehne).append(leiste(stand), feld);
    return () => clearTimeout(timer);
  },
};
