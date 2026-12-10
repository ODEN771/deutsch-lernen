// Bilder direkt neben den Texten: wählt zu jedem Text passende vorhandene Bilder (Szenen, Dinge, Personen)
// und baut daraus ein ruhiges Text-Bild-Layout. Keine Galerien, nichts zum Aufklappen – alles sofort sichtbar.
import { h } from './ui.js';
import { sprache } from './i18n.js';
import { DINGE, SZENEN_ALT } from './bilddaten.js';

const FIGUREN = { lena: 'Lena', karim: 'Karim', mia: 'Mia', elif: 'Elif', jonas: 'Jonas', omar: 'Omar' };
// Themen der acht Szenen (Wortanfänge, klein geschrieben)
const THEMEN = {
  szene1: ['kurs', 'unterricht', 'universität', 'uni ', 'schule', 'lehrer', 'student', 'studier', 'studium', 'lern', 'sprache', 'begrüß', 'vorstell', 'name', 'heiße', 'herkunft', 'komme aus', 'kommt aus', 'alphabet', 'buchstab', 'zahl', 'tafel', 'hallo', 'guten tag', 'tschüss', 'wörterbuch', 'hausaufgabe', 'klasse', 'kennenlernen', 'freund'],
  szene2: ['restaurant', 'essen', 'isst', 'café', 'kaffee', 'kellner', 'bestell', 'speisekarte', 'suppe', 'salat', 'fisch', 'getränk', 'trink', 'hunger', 'durst', 'frühstück', 'mittag', 'abendessen', 'koch', 'lecker', 'rechnung', 'nachtisch', 'tee', 'wasser', 'gast'],
  szene3: ['supermarkt', 'einkauf', 'kauf', 'preis', 'kostet', 'kosten', 'euro', 'markt', 'obst', 'gemüse', 'bäcker', 'brot', 'milch', 'käse', 'apfel', 'äpfel', 'banane', 'lebensmittel', 'kasse', 'liter', 'kilo', 'gramm', 'angebot', 'geschäft', 'eier'],
  szene4: ['büro', 'arbeit', 'beruf', 'firma', 'termin', 'uhr', 'kalender', 'chef', 'kolleg', 'telefon', 'computer', 'wirtschaft', 'bewerb', 'job', 'meeting', 'besprechung', 'mail', 'praktikum', 'gehalt', 'pünktlich', 'zeit', 'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'woche', 'unternehmen', 'kunde', 'technik', 'handy', 'laptop'],
  szene5: ['sport', 'fußball', 'freizeit', 'hobby', 'spiel', 'mannschaft', 'training', 'verein', 'wochenende', 'fitness', 'ball', 'schwimm', 'lauf', 'jogg', 'tennis', 'basketball', 'yoga', 'gesund', 'fan', 'pokal', 'party', 'feier', 'geburtstag', 'musik', 'kino', 'konzert', 'urlaub'],
  szene6: ['wohnung', 'zimmer', 'wohn', 'möbel', 'umzug', 'zieh', 'miete', 'haus', 'küche', 'bett', 'schlüssel', ' wg', 'sofa', 'schrank', 'regal', 'lampe', 'tisch', 'stuhl', 'einricht', 'nachbar', 'balkon', 'bad', 'familie', 'eltern', 'mutter', 'vater', 'kind', 'zuhause', 'zu hause'],
  szene7: ['kleid', 'mode', 'anzieh', 'pullover', 'jacke', 'waschsalon', 'wäsche', 'wasch', 'größe', 'farbe', 'laden', 'hose', 'hemd', 'rock', 'schuh', 't-shirt', 'trag', 'bluse', 'socke', 'anprobier', 'passt', 'rot', 'blau', 'grün', 'gelb', 'schwarz', 'weiß'],
  szene8: ['stadt', 'reise', 'reis', 'weg', 'stadtplan', 'bahnhof', 'zug', 'tourist', 'sehenswürdig', 'straße', 'verkehr', 'fahr', 'bus', 'bahn', 'brücke', 'kirche', 'turm', 'bern', 'berlin', 'wien', 'leipzig', 'hamburg', 'münchen', 'zürich', 'museum', 'hotel', 'flug', 'land', 'ausflug', 'richtung', 'links', 'rechts', 'geradeaus', 'deutschland', 'österreich', 'schweiz', 'altstadt'],
};
const SZENEN = Object.keys(THEMEN);

const klein = (s) => String(s || '').toLowerCase();
const ohneUml = (s) => klein(s).replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss');
const umlaut = (w) => w.replace(/[aou](?!.*[aou])/, (v) => ({ a: 'ä', o: 'ö', u: 'ü' })[v]); // letzter Vokal → Umlaut (Haus → Häus)
const ENDUNGEN = ['', 'e', 'er', 'en', 'n', 's', 'es', 'chen'];
// Kurze Wörter nur als ganzes Wort (sonst "Tor" in "Motor"); diese dürfen auch am Ende eines zusammengesetzten Worts stehen
const AM_ENDE_OK = new Set(['haus', 'land', 'buch', 'brot', 'geld', 'turm', 'kind', 'tisch', 'stuhl', 'stadt', 'zimmer']);
const DING_LISTE = Object.entries(DINGE).map(([id, [artikel, wort]]) => ({ id, artikel, wort, k: klein(wort) })).sort((a, b) => b.k.length - a.k.length);

function dingImWort(tok) {
  if (!/^[A-ZÄÖÜ]/.test(tok)) return null; // Nomen sind großgeschrieben
  const t = klein(tok);
  for (const d of DING_LISTE) {
    const formen = [d.k, umlaut(d.k)];
    if (formen.some((f) => ENDUNGEN.some((e) => t === f + e))) return d.id;
    if (d.k.length >= 5 && t.startsWith(d.k) && t.length - d.k.length >= 3) return d.id;
    if ((d.k.length >= 6 || AM_ENDE_OK.has(d.k)) && t.length > d.k.length + 2 && formen.some((f) => ENDUNGEN.some((e) => t.endsWith(f + e)))) return d.id;
  }
  return null;
}
// Alle Dinge, die in einem deutschen Text vorkommen (Reihenfolge des ersten Auftretens)
export function dingeIn(text) {
  const out = [];
  for (const tok of String(text || '').match(/[A-Za-zÄÖÜäöüß-]+/g) || []) {
    const id = dingImWort(tok.replace(/-$/, '')); if (id && !out.includes(id)) out.push(id);
  }
  return out;
}
export function figurenIn(text) {
  const t = String(text || ''); return Object.keys(FIGUREN).filter((id) => new RegExp(`\\b${FIGUREN[id]}\\b`).test(t));
}
function szenePunkte(text) {
  const t = ' ' + klein(text) + ' ';
  return SZENEN.map((s) => [s, THEMEN[s].reduce((n, k) => n + (t.split(k).length - 1), 0)]).sort((a, b) => b[1] - a[1]);
}
const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

// ---- Bild-Elemente ----
const alt = (o) => o[sprache] || o.en || o.de;
export function szeneBild(id, cls = '') {
  return h('figure', { class: 'bild bild-szene ' + cls }, h('img', { src: `bilder/szenen/${id}.webp`, width: 1024, height: 688, loading: 'lazy', decoding: 'async', alt: alt(SZENEN_ALT[id]) }));
}
export function dingBild(id, cls = '') {
  const [artikel, wort, en, ar] = DINGE[id];
  return h('figure', { class: 'bild bild-ding ' + cls },
    h('img', { src: `bilder/dinge/${id}.webp`, width: 224, height: 224, loading: 'lazy', decoding: 'async', alt: sprache === 'ar' ? ar : sprache === 'en' ? en : `${artikel} ${wort}` }),
    h('figcaption', { lang: 'de', 'data-kein-i18n': '' }, h('span', { class: 'art-' + artikel }, artikel), ' ', wort));
}
export function figurBild(id, cls = '') {
  return h('img', { class: 'bild-figur ' + cls, src: `bilder/figuren/${id}.webp`, width: 200, height: 200, loading: 'lazy', decoding: 'async', alt: FIGUREN[id] });
}
// Kleine Personen-Bilder für Dialoge (bekannte Figuren als Bild, sonst Anfangsbuchstabe)
export function rollenBild(rolle) {
  const id = Object.keys(FIGUREN).find((k) => FIGUREN[k] === String(rolle || '').split(' ')[0]);
  if (id) return figurBild(id, 'rund');
  const n = String(rolle || '?').replace(/^(Frau|Herr|Dr\.)\s+/g, '').trim();
  return h('span', { class: 'bild-figur rund initiale', 'aria-hidden': 'true', style: { '--hue': hash(n) % 360 } }, n.charAt(0).toUpperCase());
}

// ---- Auswahl pro Seite: jede Seite bekommt einen Bild-Kontext, damit sich Bilder nicht wiederholen ----
// kontext: Text der ganzen Seite/Lektion – passt ein Abschnitt zu keinem Thema, kommt die Szene, die zur Lektion passt
export function bildKontext(seed = '', kontext = '') {
  const szenen = new Set(), dinge = new Set();
  const rang = szenePunkte(kontext);
  const naechsteSzene = (text, nur) => {
    const p = szenePunkte(text);
    const frei = p.filter(([s]) => !szenen.has(s));
    if (nur && !(frei[0]?.[1] >= nur)) return null;
    const ausKontext = rang.find(([s, n]) => n > 0 && !szenen.has(s))?.[0] || (rang[0][1] > 0 ? rang[0][0] : null);
    const s = (frei[0]?.[1] > 0 ? frei[0][0] : null) || (p[0][1] > 0 && !ausKontext ? p[0][0] : null) || ausKontext
      || (frei.length ? frei[hash(seed + text) % frei.length][0] : SZENEN[hash(seed + text) % SZENEN.length]);
    szenen.add(s); return s;
  };
  return {
    hat: (id) => szenen.has(id),
    szene: (text) => naechsteSzene(text),
    // Hauptbild für einen Textblock: passendes Ding → klar passende Szene → Person → irgendeine Szene
    hauptbild(text, { bevorzugt } = {}) {
      const ds = dingeIn(text).filter((d) => !dinge.has(d));
      const sTreffer = bevorzugt !== 'ding' ? naechsteSzene(text, 2) : null;
      if (sTreffer) return { art: 'szene', id: sTreffer, el: szeneBild(sTreffer) };
      if (ds.length) { dinge.add(ds[0]); return { art: 'ding', id: ds[0], el: dingBild(ds[0]) }; }
      const f = figurenIn(text)[0];
      if (f && bevorzugt !== 'szene') return { art: 'figur', id: f, el: h('figure', { class: 'bild bild-portrait' }, figurBild(f), h('figcaption', { 'data-kein-i18n': '' }, FIGUREN[f])) };
      // Statt dasselbe Szenenbild zu wiederholen: lieber ein noch nicht gezeigtes Ding aus der Lektion
      const vorher = new Set(szenen), s = naechsteSzene(text);
      if (vorher.has(s)) {
        const d = dingeIn(kontext).find((x) => !dinge.has(x));
        if (d) { dinge.add(d); return { art: 'ding', id: d, el: dingBild(d) }; }
      }
      return { art: 'szene', id: s, el: szeneBild(s) };
    },
    // weitere Dinge aus dem Text als kleine Bildleiste (ohne die schon gezeigten)
    woerter(text, max = 5) {
      const ds = dingeIn(text).filter((d) => !dinge.has(d)).slice(0, max);
      ds.forEach((d) => dinge.add(d));
      return ds.length ? h('div', { class: 'bild-woerter' }, ds.map((d) => dingBild(d, 'klein'))) : null;
    },
  };
}

// Text und Bild nebeneinander (auf dem Handy: Bild oben, Text darunter). seite: 'rechts' | 'links'
export function mitBild(bild, inhalt, seite = 'rechts') {
  if (!bild) return h('div', {}, inhalt);
  const art = bild.art || 'szene';
  return h('div', { class: `text-bild tb-${seite} tb-${art}` }, h('div', { class: 'tb-text' }, inhalt), bild.el || bild);
}
// Titelbild über einer Seite oder einem Abschnitt
export function bannerBild(id, titel) {
  return h('figure', { class: 'bild bild-banner' }, h('img', { src: `bilder/szenen/${id}.webp`, width: 1024, height: 688, loading: 'eager', fetchpriority: 'high', decoding: 'async', alt: alt(SZENEN_ALT[id]) }), titel ? h('figcaption', {}, titel) : null);
}
// Text aus beliebigen Lektionsdaten einsammeln (nur deutsche Felder)
export function textVon(...xs) {
  const out = [];
  const lauf = (x) => {
    if (x == null) return;
    if (typeof x === 'string') { out.push(x); return; }
    if (Array.isArray(x)) { x.forEach(lauf); return; }
    if (typeof x === 'object') for (const k of ['titel', 'text', 'de', 'einleitung', 'situation', 'merke', 'wort', 'beispiel', 'thema', 'erklaerung', 'skript', 'zeilen', 'beispiele', 'themen', 'regeln']) lauf(x[k]);
  };
  xs.forEach(lauf);
  return out.join(' \n ');
}
