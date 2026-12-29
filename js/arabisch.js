// Arabisch-geführtes Lernen: In der arabischen Version erklären arabische Texte die deutschen Lektionen.
// Deutsche Begriffe im arabischen Text werden automatisch als deutsche Wörter markiert (links nach rechts, hervorgehoben).
// Je höher das Niveau, desto mehr Deutsch: A1–A2 Arabisch zuerst (Deutsch zum Aufklappen), B1 beides,
// B2–C1 Deutsch zuerst mit arabischer Hilfe.
import { h } from './ui.js';
import { sprache } from './i18n.js';

export const AR = sprache === 'ar' || sprache === 'fr'; // Französisch: Erklärungen der Lektionen auf Arabisch (eigene gibt es nicht)
export const stufe = (n) => ({ A1: 1, A2: 2, B1: 3, B2: 4, C1: 5 })[String(n || '').toUpperCase().slice(0, 2)] || 1;

// Deutsche Läufe im arabischen Text finden: alles zwischen zwei arabischen Stellen, mit Pfeilen, Kommas und Punkten darin.
// Klammern kommen nur mit in den Lauf, wenn beide Seiten darin liegen – sonst stünden sie auf der falschen Seite.
const W = 'A-Za-zÄÖÜäöüß0-9';
const istWort = (s) => /[A-Za-zÄÖÜäöüß]/.test(s);
const NICHT_AR = /([^\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF«»]+)/;
const KERN = new RegExp(`(?:(?<![${W}])[-…„"]+ ?)?[${W}](?:.*[${W}])?(?:[-…“"?!]|…)*`, 's');

// erste Klammer ohne Partner (Stelle) oder -1
function offeneKlammer(s) {
  const auf = [];
  for (let i = 0; i < s.length; i++) { if (s[i] === '(') auf.push(i); else if (s[i] === ')') { if (!auf.length) return i; auf.pop(); } }
  return auf.length ? auf[0] : -1;
}
function laeufe(seg) {
  if (!istWort(seg)) return [[seg, false]];
  const m = seg.match(KERN); if (!m) return [[seg, false]];
  let von = m.index, bis = von + m[0].length;
  // schließende Klammer direkt danach mitnehmen, wenn die öffnende im Lauf liegt: "Balkon (der)"
  while (seg[bis] === ')' && offeneKlammer(seg.slice(von, bis)) >= 0 && offeneKlammer(seg.slice(von, bis + 1)) < 0) bis++;
  const k = offeneKlammer(seg.slice(von, bis));
  if (k >= 0) return [...(von ? [[seg.slice(0, von), false]] : []), ...laeufe(seg.slice(von, von + k)), [seg[von + k], false], ...laeufe(seg.slice(von + k + 1))].filter((x) => x[0]);
  return [[seg.slice(0, von), false], [seg.slice(von, bis), istWort(seg.slice(von, bis))], [seg.slice(bis), false]].filter((x) => x[0]);
}
// Text in [Stück, istDeutsch] zerlegen; Nummern und Spiegelstriche am Zeilenanfang bleiben arabisch geordnet
export function zerlege(text) {
  const n = text.match(/^(?:\d+[.)]|•)\s*/), kopf = n ? n[0] : '';
  return [...(kopf ? [[kopf, false]] : []), ...text.slice(kopf.length).split(NICHT_AR).filter(Boolean).flatMap(laeufe)];
}

function absatz(text, tag) {
  const el = h(tag, {});
  String(text).split(/\*\*(.+?)\*\*/).forEach((teil, i) => {
    const ziel = i % 2 ? h('strong', {}) : el;
    zerlege(teil).forEach(([x, de]) => ziel.append(de ? h('bdi', { lang: 'de', dir: 'ltr', class: 'de-wort' }, x) : x));
    if (i % 2) el.append(ziel);
  });
  return el;
}

// Arabischer Text (mehrere Absätze durch Leerzeile oder Zeilenumbruch)
export function arText(text, cls = '') {
  const teile = String(text || '').split(/\n+/).filter((x) => x.trim());
  const box = h('div', { class: ('ar-text ' + cls).trim(), lang: 'ar', dir: 'rtl' });
  teile.forEach((t) => box.append(/^[-•]\s/.test(t) ? absatz(t.replace(/^[-•]\s*/, '• '), 'p') : absatz(t, 'p')));
  return box;
}
// kurzer arabischer Text in einer Zeile (für Hinweise in Listen und Rückmeldungen)
export const arZeile = (text, cls = '') => { const s = absatz(text, 'span'); s.className = ('ar-text ' + cls).trim(); s.lang = 'ar'; s.dir = 'rtl'; return s; };

// Deutscher Originaltext zum Aufklappen (A1–A2) oder offen darunter (ab B1)
export function deutschOriginal(inhalt, n, titel = '🇩🇪 الشرح الأصلي بالألمانية – Auf Deutsch') {
  if (!inhalt || (Array.isArray(inhalt) && !inhalt.length)) return null;
  const k = h('div', { class: 'de-original', lang: 'de', dir: 'ltr' }, inhalt);
  return stufe(n) <= 2 ? h('details', { class: 'de-original-box' }, h('summary', {}, titel), k) : h('div', { class: 'de-original-box offen' }, h('p', { class: 'klein de-label' }, titel), k);
}
