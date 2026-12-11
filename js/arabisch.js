// Arabisch-geführtes Lernen: In der arabischen Version erklären arabische Texte die deutschen Lektionen.
// Deutsche Begriffe im arabischen Text werden automatisch als deutsche Wörter markiert (links nach rechts, hervorgehoben).
// Je höher das Niveau, desto mehr Deutsch: A1–A2 Arabisch zuerst (Deutsch zum Aufklappen), B1 beides,
// B2–C1 Deutsch zuerst mit arabischer Hilfe.
import { h } from './ui.js';
import { sprache } from './i18n.js';

export const AR = sprache === 'ar';
export const stufe = (n) => ({ A1: 1, A2: 2, B1: 3, B2: 4, C1: 5 })[String(n || '').toUpperCase().slice(0, 2)] || 1;

// Läufe aus lateinischen Wörtern (mit Umlauten), auch mehrere Wörter, Bindestrich-Endungen und deutsche Anführungszeichen
const LATEIN = /([„"(]?[A-Za-zÄÖÜäöüß0-9][A-Za-zÄÖÜäöüß0-9'’]*(?:(?:[ ./–-]|, )+[-A-Za-zÄÖÜäöüß0-9][A-Za-zÄÖÜäöüß0-9'’]*)*[“")]?)/g;
const istWort = (s) => /[A-Za-zÄÖÜäöüß]/.test(s);

function absatz(text, tag) {
  const el = h(tag, {});
  String(text).split(/\*\*(.+?)\*\*/).forEach((teil, i) => {
    const ziel = i % 2 ? h('strong', {}) : el;
    teil.split(LATEIN).forEach((x, j) => {
      if (!x) return;
      ziel.append(j % 2 && istWort(x) ? h('bdi', { lang: 'de', dir: 'ltr', class: 'de-wort' }, x) : x);
    });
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
