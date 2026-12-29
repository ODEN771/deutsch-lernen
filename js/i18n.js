// Sprachwahl der Oberfläche: Deutsch, Arabisch, Englisch oder Französisch.
// Die Oberfläche ist auf Deutsch geschrieben. Ein Übersetzer ersetzt UI-Texte im DOM anhand von locales/*.js.
// Deutsche Lerninhalte (alles mit lang="de") werden nie übersetzt.
import { UI } from './locales.js';

const KEY = 'deutschlernen.sprache';
export const SPRACHEN = [
  ['ar', 'العربية', 'تعلّم الألمانية بالعربية'],
  ['fr', 'Français', 'Apprendre l’allemand en français'],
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
// Noch nichts gewählt: die Sprache des Browsers/Handys übernehmen (Arabisch, Französisch, Englisch oder Deutsch) und merken.
// Bei anderen Browsersprachen (z. B. Spanisch) erscheint wie bisher die Sprachwahl.
if (!gueltig(gespeichert)) {
  try {
    const l = (navigator.languages?.length ? navigator.languages : [navigator.language || '']).map((x) => String(x).slice(0, 2).toLowerCase()).find(gueltig);
    if (l) { gespeichert = l; localStorage.setItem(KEY, l); }
  } catch { /* egal */ }
}
export const sprache = gueltig(gespeichert) ? gespeichert : 'de';
export const istGewaehlt = () => gueltig(gespeichert);
export const LOCALE = { de: 'de-DE', ar: 'ar', en: 'en-GB', fr: 'fr-FR' }[sprache];
// Sprache der Übersetzungen (Bedeutungen, Beispiele): Englisch in der englischen Version, sonst Arabisch (auch bei Französisch: Zielgruppe Maghreb)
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
  const spalte = { ar: 0, en: 1, fr: 2 }[sprache];
  for (const [de, ...ue] of UI) {
    let ziel = ue[spalte] || (sprache === 'fr' ? ue[1] : '');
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
// ---- Deutsch zuerst ----
// Die Oberfläche bleibt auf Deutsch; die Übersetzung steht klein darunter. Wie viel Hilfe erscheint, hängt vom
// Niveau der Seite ab (html[data-stufe], gesetzt in app.js):
//   A1: Titel und kurze Sätze Deutsch + kleine Übersetzung, lange Erklärungen nur in der Übersetzung
//   A2: alles Deutsch + kleine Übersetzung          B1: Titel nur Deutsch, Sätze mit kleiner Übersetzung
//   B2/C1: nur lange Erklärungen behalten die kleine Übersetzung
// Knöpfe, Reiter und sehr kurze Wörter sind immer nur Deutsch (Übersetzung als Tooltip).
// Ausnahme: alles in [data-ue="voll"] wird wie früher vollständig übersetzt.
const orig = new WeakMap(), zeilen = new WeakMap(), wartend = new Set();
let geplant = false;
const stufe = () => document.documentElement.dataset.stufe || 'a1';
const NUR_ERSETZEN = 'option, select, title, svg, [data-ue="voll"]';
const KNOPF = 'button, .btn, summary, [role=button], [role=tab], .kruemel';
const anzeige = (el) => getComputedStyle(el).display;
const durchsichtig = (el) => { if (el.classList.contains('de-ue')) return true; const d = anzeige(el); return d === 'inline' || d === 'contents'; };
function hostVon(n) {
  let e = n.parentElement;
  while (e && e !== document.body && durchsichtig(e)) e = e.parentElement;
  return e;
}
function plane(host) {
  if (!host) return;
  wartend.add(host);
  if (!geplant) { geplant = true; queueMicrotask(lauf); }
}
function textKnoten(n) {
  const v = n.nodeValue;
  if (!v || !v.trim() || fertig.get(n) === v) return;
  const p = n.parentElement; if (!p || geschuetzt(p) || !n.isConnected) return;
  if (p.closest(NUR_ERSETZEN)) { const ue = tx(v); if (ue !== v) { n.nodeValue = ue; fertig.set(n, ue); } return; }
  plane(hostVon(n));
}
// Textknoten eines Hosts: ohne eigene Hosts (Block-Kinder) und ohne die Übersetzungszeile
function knotenIn(host) {
  const out = [];
  const geh = (el) => {
    for (const k of el.childNodes) {
      if (k.nodeType === 3) out.push(k);
      else if (k.nodeType === 1 && !k.classList.contains('ue-klein') && !OHNE.has(k.tagName) && k.namespaceURI === 'http://www.w3.org/1999/xhtml' && durchsichtig(k)) geh(k);
    }
  };
  geh(host); return out;
}
function wie(host, laenge) {
  const s = stufe(), anfang = s === 'a1' || s === 'a2';
  if (host.matches(KNOPF) || host.closest('button, .btn, summary, [role=tab], .kruemel')) return 'deutsch';
  if (host.closest('#nav')) return anfang ? 'beide' : 'deutsch';
  if (host.closest('h1, h2, h3, h4')) return anfang ? 'beide' : 'deutsch';
  if (laenge < 14) return 'deutsch';
  if (laenge <= 140) return s === 'b2' || s === 'c1' ? 'deutsch' : 'beide';
  return s === 'a1' ? 'ersetzen' : 'beide';
}
// 1. Schritt (nur lesen): was soll mit dem Host geschehen?
function plan(host) {
  if (!host.isConnected || host.isContentEditable || geschuetzt(host)) return null;
  const alle = knotenIn(host).map((n) => {
    if (!n.nodeValue.trim()) return { n, leer: true, de: ' ', ue: ' ' };
    const o = orig.get(n), de = o && o.ue === n.nodeValue ? o.de : n.nodeValue;
    const frei = !geschuetzt(n.parentElement);
    return { n, de, ue: frei ? tx(de) : de, frei };
  });
  const teile = alle.filter((t) => !t.leer);
  if (!teile.length) return null;
  // nur Anführungszeichen o. Ä. geändert: keine eigene Übersetzungszeile
  const kern = (x) => x.replace(/[\u2068\u2069«»„“”"\s]/g, '');
  const neu = teile.some((t) => t.ue !== t.de) && kern(alle.map((t) => t.ue).join('')) !== kern(alle.map((t) => t.de).join(''));
  const klar = (x) => x.replace(/\s+/g, ' ').trim();
  const d = anzeige(host);
  const art = !neu ? 'nichts' : d.startsWith('inline') ? 'deutsch' : wie(host, klar(alle.map((t) => t.de).join('')).length);
  const zeile = klar(alle.map((t) => t.ue).join('')).replace(/^[^\p{L}\p{N}«"($€]+/u, '');
  const ta = getComputedStyle(host).textAlign;
  return { host, teile, art, zeile, flex: /flex|grid/.test(d), links: !/center|right|end/.test(ta) };
}
// 2. Schritt (nur schreiben)
function wende(p) {
  const { host, teile, art, zeile } = p;
  let z = zeilen.get(host);
  if (z && !host.contains(z)) z = null;
  const ohneZeile = () => {
    if (!z) return;
    const w = z.parentElement; z.remove(); zeilen.delete(host); host.classList.remove('ue-umbruch');
    if (w && w.classList.contains('de-ue')) w.replaceWith(...w.childNodes);
  };
  const ohneTitel = () => { if (host.dataset.ueTitel) { host.removeAttribute('title'); delete host.dataset.ueTitel; } };
  if (art === 'ersetzen') {
    for (const t of teile) if (t.ue !== t.de && t.n.nodeValue !== t.ue) { orig.set(t.n, { de: t.de, ue: t.ue }); t.n.nodeValue = t.ue; }
    ohneZeile(); ohneTitel();
  } else {
    for (const t of teile) if (t.n.nodeValue !== t.de) t.n.nodeValue = t.de;
    if (art === 'nichts') { ohneZeile(); ohneTitel(); }
    else if (art === 'deutsch') {
      ohneZeile();
      if (!host.hasAttribute('title') || host.dataset.ueTitel) { if (host.getAttribute('title') !== zeile) host.setAttribute('title', zeile); host.dataset.ueTitel = '1'; }
    } else {
      ohneTitel();
      if (!z) {
        z = document.createElement('span'); z.className = 'ue-klein'; z.lang = sprache; z.dir = 'auto';
        const eigene = teile.filter((t) => t.ue !== t.de);
        if (p.flex && eigene.length === 1 && eigene[0].n.parentElement === host) {
          const w = document.createElement('span'); w.className = 'de-ue';
          eigene[0].n.replaceWith(w); w.append(eigene[0].n, z);
        } else {
          // hinter das letzte Textstück (nicht hinter spätere Block-Kinder wie eine Unterliste)
          let c = teile[teile.length - 1].n; while (c.parentNode !== host) c = c.parentNode;
          c.after(z);
          if (p.flex) host.classList.add('ue-umbruch');
        }
        zeilen.set(host, z);
      }
      if (z.textContent !== zeile) z.textContent = zeile;
      const ta = p.links ? 'left' : ''; if (z.style.textAlign !== ta) z.style.textAlign = ta;
    }
  }
  for (const t of teile) fertig.set(t.n, t.n.nodeValue);
}
function lauf() {
  geplant = false;
  const hosts = [...wartend]; wartend.clear();
  const plaene = [];
  for (const host of hosts) { try { const p = plan(host); if (p) plaene.push(p); } catch (e) { console.warn(e); } }
  for (const p of plaene) { try { wende(p); } catch (e) { console.warn(e); } }
}
// Nach einem Niveauwechsel: feste Teile der Seite (Menü, Kopfzeile) neu bewerten
export function neuBewerten(wurzel = document.body) {
  if (sprache === 'de' || !wurzel) return;
  const w = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) { const p = n.parentElement; if (n.nodeValue.trim() && p && !geschuetzt(p) && !p.closest(NUR_ERSETZEN)) plane(hostVon(n)); }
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
  // Datumsangaben bleiben deutsch (Deutsch zuerst)
  durchlaufe(document.body);
  new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'childList') { m.addedNodes.forEach(durchlaufe); if (m.removedNodes.length && m.target.nodeType === 1 && m.target.isConnected && !geschuetzt(m.target)) plane(durchsichtig(m.target) ? hostVon(m.target.firstChild || m.target) : m.target); }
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
    <h2 id="sprach-titel"><span lang="ar" dir="rtl">اختر لغتك</span> · <span lang="fr">Choisis ta langue</span> · <span lang="en">Choose your language</span> · <span lang="de">Sprache wählen</span></h2>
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
