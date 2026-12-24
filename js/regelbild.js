// Kleine Grafiken, die eine Grammatikregel zeigen (statt zufälliger Fotos).
// Die Beschreibung steht als kurze Zeile im Inhalt (g.skizze), z. B. "paar weil > wegen | obwohl > trotz".
import { h } from './ui.js';

const teile = (s, t) => s.split(t).map((x) => x.trim()).filter(Boolean);
// *Wort* = hervorgehoben (Verb oder Kernstück der Regel)
const chip = (t, cls = '') => { const m = t.match(/^\*(.+?)\*([.,!?]?)$/); return h('span', { class: `rb-chip ${m ? 'rb-kern' : ''} ${cls}` }, m ? m[1] + m[2] : t); };
const pfeil = (z = '→') => h('span', { class: 'rb-pfeil', 'aria-hidden': 'true' }, z);
const paarTeile = (t) => { const i = t.indexOf(': '); return i < 0 ? ['', t] : [t.slice(0, i), t.slice(i + 2)]; };

const ORTE = {
  wo: ['Wo? · Dativ', 'im Haus', '<circle cx="80" cy="66" r="9" class="rb-ball"/>'],
  wohin: ['Wohin? · Akkusativ', 'ins Haus', '<circle cx="14" cy="66" r="9" class="rb-ball"/><path d="M28 66H70M61 58l10 8-10 8" class="rb-weg"/>'],
};
function ort(k) {
  const [titel, text, svg] = ORTE[k];
  return h('div', { class: 'rb-ort' }, h('small', {}, titel),
    h('div', { 'aria-hidden': 'true', html: `<svg viewBox="${k === 'wo' ? 19 : 0} 0 130 84" width="130" height="84"><path d="M44 78V40L84 10l40 30v38z" class="rb-haus"/>${svg}</svg>` }), h('strong', {}, text));
}

const ARTEN = {
  paar: (s) => {
    const zeilen = teile(s, '|'), hoch = zeilen.some((z) => z[0] !== '#' && (z.length > 26 || teile(z, ' > ').reduce((n, x) => n + Math.max(...x.split(' ').map((w) => w.length)), 0) > 20)); // eine lange Zeile → alle untereinander
    return zeilen.map((z) => {
      const [a, b] = teile(z.replace(/^#/, ''), ' > ');
      if (z[0] === '#') return hoch ? h('small', {}, `${a} ↓ ${b}`) : h('div', { class: 'rb-paar rb-kopf' }, h('small', {}, a), pfeil(' '), h('small', {}, b));
      return h('div', { class: 'rb-paar' + (hoch ? ' rb-hoch' : '') }, chip(a), pfeil(hoch ? '↓' : '→'), chip(b, 'rb-kern'));
    });
  },
  kontrast: (s) => teile(s, '|').map((z, i) => { const [t, x] = paarTeile(z); return h('div', { class: `rb-feld rb-f${i % 3}` }, h('small', {}, t), h('strong', {}, x)); }),
  satz: (s) => teile(s, '//').map((z) => h('div', { class: 'rb-satz' }, teile(z, '|').map((x) => chip(x)))),
  formel: (s) => { const [l, r] = teile(s, ' = '); return [h('div', { class: 'rb-satz rb-formel' }, teile(l, ' + ').flatMap((x, i) => i ? [pfeil('+'), chip(x)] : [chip(x)])), pfeil('↓'), h('div', { class: 'rb-feld rb-f1' }, h('strong', {}, r))]; },
  gleich: (s) => teile(s, '|').flatMap((x, i) => i ? [pfeil('='), chip(x, 'rb-breit')] : [chip(x, 'rb-breit')]),
  skala: (s) => teile(s, '|').map((z) => { const m = z.match(/^(.*) (\d+)$/); return h('div', { class: 'rb-skala' }, h('span', {}, m[1]), h('i', { 'aria-hidden': 'true' }, h('b', { style: { width: m[2] + '%' } }))); }),
  zeit: (s) => [h('div', { class: 'rb-zeit' }, teile(s, '|').map((z) => { const [t, x] = paarTeile(z); return h('div', {}, h('small', {}, t), h('strong', {}, x)); }))],
  blase: (s) => teile(s, '|').map((x, i) => h('div', { class: 'rb-blase' + (i % 2 ? ' rb-b2' : '') }, x)),
  pruef: (s) => teile(s, '|').map((x) => h('div', { class: 'rb-pruef' }, h('span', { 'aria-hidden': 'true' }, '✓'), x)),
  ort: (s) => (s.trim() === 'beide' ? ['wo', 'wohin'] : [s.trim()]).map(ort),
};

export function regelBild(skizze) {
  const m = String(skizze || '').match(/^(\w+) (.+)$/); if (!m || !ARTEN[m[1]]) return null;
  return { art: 'regel', el: h('figure', { class: `bild rb`, lang: 'de', dir: 'ltr', 'data-kein-i18n': '' }, ARTEN[m[1]](m[2])) };
}
