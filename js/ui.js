// Kleine DOM-Hilfen (kein Framework nötig)
import { mitIcons } from './icons.js';
// Sicherheitsnetz: append/prepend/replaceChildren ignorieren null/false und entpacken Listen
// (verhindert „null“ oder „[object HTMLButtonElement]“ als Text auf der Seite).
for (const P of [Element.prototype, DocumentFragment.prototype]) {
  for (const m of ['append', 'prepend', 'replaceChildren']) {
    const orig = P[m];
    if (orig && !orig.__sicher) { const f = function (...k) { return orig.apply(this, k.flat(Infinity).filter((x) => x != null && x !== false)); }; f.__sicher = true; P[m] = f; }
  }
}
export { icon } from './icons.js';
const OHNE_ICONS = new Set(['OPTION', 'TEXTAREA', 'TITLE']);
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') { for (const [a, b] of Object.entries(v)) a.startsWith('--') ? el.style.setProperty(a, b) : (el.style[a] = b); }
    else el.setAttribute(k, v === true ? '' : v);
  }
  append(el, kids);
  return el;
}
export function append(el, kids) {
  for (const k of [kids].flat(Infinity)) {
    if (k == null || k === false) continue;
    if (k.nodeType) el.append(k); else if (OHNE_ICONS.has(el.tagName)) el.append(document.createTextNode(String(k))); else el.append(...mitIcons(String(k)));
  }
  return el;
}
export const clear = (el) => { el.replaceChildren(); return el; };
// Übersetzung (Arabisch oder Englisch) – Schriftrichtung wird am Text erkannt
export const ar = (text, cls = '') => (/[\u0600-\u06FF]/.test(String(text)) ? h('span', { lang: 'ar', dir: 'rtl', class: 'ar ' + cls }, text) : h('span', { lang: 'en', dir: 'ltr', class: 'uebers ' + cls }, text));
export function shuffle(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const sample = (a, n) => shuffle(a).slice(0, n);
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const pct = (x) => Math.round((x || 0) * 100);
export function toast(msg) {
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), 3200);
}
export const btn = (label, onclick, cls = '') => h('button', { class: 'btn ' + cls, type: 'button', onclick }, label);
export const link = (label, href, cls = '') => h('a', { class: cls, href }, label);
export function bar(value, label) {
  return h('div', { class: 'bar', role: 'progressbar', 'aria-valuenow': pct(value), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': label || 'Fortschritt' },
    h('div', { class: 'bar-fill', style: { width: pct(value) + '%' } }));
}
// Nomen immer als "der Mann, ¨-er"
export function nomenForm(w) {
  if (w.wortart !== 'nomen') return w.wort;
  const pl = w.plural === null || w.plural === undefined ? '' : (w.plural === '' ? ', (kein Plural)' : ', ' + w.plural);
  return `${w.artikel ? w.artikel + ' ' : ''}${w.wort}${pl}`;
}
export const WORTARTEN = {
  nomen: { name: 'Nomen', symbol: '◆', farbe: 'wa-nomen' },
  verb: { name: 'Verb', symbol: '▶', farbe: 'wa-verb' },
  adjektiv: { name: 'Adjektiv', symbol: '●', farbe: 'wa-adj' },
  adverb: { name: 'Adverb', symbol: '▲', farbe: 'wa-adv' },
  ausdruck: { name: 'Ausdruck', symbol: '✦', farbe: 'wa-ausdruck' },
  andere: { name: 'Andere', symbol: '■', farbe: 'wa-andere' },
};
export const wa = (w) => WORTARTEN[w.wortart] || WORTARTEN.andere;
