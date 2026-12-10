// Sprachwahl der Oberfläche: Deutsch, Arabisch oder Englisch.
// Die Oberfläche ist auf Deutsch geschrieben. Ein Übersetzer ersetzt UI-Texte im DOM anhand von locales/*.js.
// Deutsche Lerninhalte (alles mit lang="de") werden nie übersetzt.
import { UI } from './locales.js';

const KEY = 'deutschlernen.sprache';
export const SPRACHEN = [
  ['ar', 'العربية', 'تعلّم الألمانية بالعربية'],
  ['en', 'English', 'Learn German in English'],
  ['de', 'Deutsch', 'Deutsch lernen auf Deutsch'],
];
const gueltig = (l) => SPRACHEN.some((s) => s[0] === l);
let gespeichert = null;
try { gespeichert = localStorage.getItem(KEY); } catch { /* egal */ }
// Noch nichts gewählt, aber der Link aus einer E-Mail nennt die Sprache (?sprache=… oder im continueUrl): übernehmen
if (!gueltig(gespeichert)) {
  try {
    const q = new URLSearchParams(location.search), weiter = q.get('continueUrl');
    const l = q.get('sprache') || (weiter ? new URL(weiter).searchParams.get('sprache') : null);
    if (gueltig(l)) { gespeichert = l; localStorage.setItem(KEY, l); }
  } catch { /* egal */ }
}
// Noch nichts gewählt: die Sprache des Browsers/Handys übernehmen (Arabisch, Englisch oder Deutsch) und merken.
// Bei anderen Browsersprachen (z. B. Französisch) erscheint wie bisher die Sprachwahl.
if (!gueltig(gespeichert)) {
  try {
    const l = (navigator.languages?.length ? navigator.languages : [navigator.language || '']).map((x) => String(x).slice(0, 2).toLowerCase()).find(gueltig);
    if (l) { gespeichert = l; localStorage.setItem(KEY, l); }
  } catch { /* egal */ }
}
export const sprache = gueltig(gespeichert) ? gespeichert : 'de';
export const istGewaehlt = () => gueltig(gespeichert);
export const LOCALE = { de: 'de-DE', ar: 'ar', en: 'en-GB' }[sprache];
// Sprache der Übersetzungen (Bedeutungen, Beispiele): Englisch in der englischen Version, sonst Arabisch
export const hilfeSprache = sprache === 'en' ? 'en' : 'ar';

export function setSprache(l) {
  if (!gueltig(l)) return;
  try { localStorage.setItem(KEY, l); } catch { /* egal */ }
  location.reload();
}

// ---- Wörterbuch vorbereiten ----
const EXAKT = new Map(), MUSTER = [];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
if (sprache !== 'de') {
  const spalte = sprache === 'ar' ? 0 : 1;
  for (const [de, ...ue] of UI) {
    let ziel = ue[spalte];
    if (!ziel) continue;
    if (sprache === 'ar') ziel = ziel.replace(/„/g, '«').replace(/“/g, '»');
    if (/\{n?\}/.test(de)) {
      // {} = beliebiger Text, {n} = Zahl
      const teile = de.split(/(\{n?\})/);
      const re = new RegExp('^' + teile.map((t) => (t === '{}' ? '([\\s\\S]+?)' : t === '{n}' ? '(\\d+(?:[.,]\\d+)?)' : esc(t))).join('') + '$');
      MUSTER.push([re, ziel]);
    } else EXAKT.set(de, ziel);
  }
}
// Kern ohne führende Symbole/Emojis und ohne Leerzeichen am Rand
const TEIL = /^([^\p{L}\p{N}„“"'(«]*)([\s\S]*?)(\s*)$/u;
export function tx(text) {
  if (sprache === 'de' || text == null) return text;
  const s = String(text);
  const m = TEIL.exec(s); if (!m || !m[2]) return s;
  const kern = m[2].replace(/\s+/g, ' ');
  if (/[\u0600-\u06FF\u2068]/.test(kern)) return s; // schon übersetzt
  let ue = EXAKT.get(kern);
  if (ue == null) {
    for (const [re, ziel] of MUSTER) {
      const t = re.exec(kern);
      if (t) { ue = ziel.replace(/\{(\d)\}/g, (_, i) => { const x = tx(t[+i]) ?? ''; return sprache === 'ar' && x === t[+i] && /[A-Za-zÄÖÜäöüß]/.test(x) ? '\u2068' + x + '\u2069' : x; }); break; }
    }
  }
  return ue == null ? s : m[1] + ue + m[3];
}

// ---- DOM-Übersetzer ----
const ATTRS = ['aria-label', 'title', 'placeholder', 'alt'];
const fertig = new WeakMap(), fertigAttr = new WeakMap();
const OHNE = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE']);
function geschuetzt(el) {
  for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
    if (OHNE.has(e.tagName) || e.hasAttribute('data-kein-i18n')) return true;
    if (e.hasAttribute('lang')) return true; // lang="de" = Lerninhalt, lang="ar"/"en" = Übersetzung
  }
  return false;
}
function textKnoten(n) {
  const v = n.nodeValue;
  if (!v || !v.trim() || fertig.get(n) === v) return;
  const p = n.parentElement; if (!p || geschuetzt(p)) return;
  const ue = tx(v);
  // Die Seite bleibt in allen Sprachen links-nach-rechts; die Satzrichtung regelt CSS (unicode-bidi: plaintext)
  if (ue !== v) { n.nodeValue = ue; fertig.set(n, ue); }
}
function element(el) {
  if (el.nodeType !== 1 || geschuetzt(el)) return;
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (!v) continue;
    const memo = fertigAttr.get(el) || {};
    if (memo[a] === v) continue;
    const ue = tx(v);
    if (ue !== v) { memo[a] = ue; fertigAttr.set(el, memo); el.setAttribute(a, ue); }
  }
  if (el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && el.value) el.value = tx(el.value);
}
function durchlaufe(wurzel) {
  if (wurzel.nodeType === 3) return textKnoten(wurzel);
  if (wurzel.nodeType !== 1) return;
  element(wurzel);
  const w = document.createTreeWalker(wurzel, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) n.nodeType === 3 ? textKnoten(n) : element(n);
}

export function startI18n() {
  const d = document.documentElement;
  d.lang = sprache; d.dir = 'ltr'; // auch Arabisch: Layout wie in den anderen Sprachen
  d.dataset.sprache = sprache;
  if (sprache === 'de') return;
  document.title = tx(document.title);
  for (const f of ['alert', 'confirm', 'prompt']) { const orig = window[f].bind(window); window[f] = (msg, ...r) => orig(tx(msg), ...r); }
  // Datumsangaben in der gewählten Sprache
  const tld = Date.prototype.toLocaleDateString;
  Date.prototype.toLocaleDateString = function (loc, o) { return tld.call(this, loc === 'de-DE' ? LOCALE : loc, o); };
  durchlaufe(document.body);
  new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'childList') m.addedNodes.forEach(durchlaufe);
      else if (m.type === 'characterData') textKnoten(m.target);
      else if (m.type === 'attributes') element(m.target);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

// Sprachwahl beim ersten Start
export function sprachDialog(pflicht) {
  const box = document.createElement('div');
  box.className = 'sprach-dialog';
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'sprach-titel');
  box.setAttribute('data-kein-i18n', '');
  box.innerHTML = `<div class="sprach-karte">
    <h2 id="sprach-titel"><span lang="ar" dir="rtl">اختر لغتك</span> · <span lang="en">Choose your language</span> · <span lang="de">Sprache wählen</span></h2>
    <p class="klein" lang="en">You learn German in every version. This choice sets the language of menus, explanations and translations.</p>
    <div class="sprach-wahl">${SPRACHEN.map(([id, name, unter]) => `<button type="button" class="sprach-knopf${id === sprache && istGewaehlt() ? ' aktiv' : ''}" data-l="${id}" lang="${id}" dir="${id === 'ar' ? 'rtl' : 'ltr'}"><strong>${name}</strong><small>${unter}</small></button>`).join('')}</div>
    ${pflicht ? '' : '<button type="button" class="btn sek sprach-zu" lang="en">✕</button>'}
  </div>`;
  box.addEventListener('click', (e) => {
    const k = e.target.closest('[data-l]');
    if (k) { if (k.dataset.l === sprache && istGewaehlt()) box.remove(); else setSprache(k.dataset.l); }
    else if (e.target.closest('.sprach-zu') || (!pflicht && e.target === box)) box.remove();
  });
  if (!pflicht) box.addEventListener('keydown', (e) => { if (e.key === 'Escape') box.remove(); });
  document.body.append(box);
  box.querySelector('button').focus();
}
