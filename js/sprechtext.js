// Text für die Sprachausgabe vorbereiten: Zahlen, Uhrzeiten, Daten, Abkürzungen und buchstabierte Wörter
// werden so ausgeschrieben, wie man sie spricht. Der Text auf dem Bildschirm bleibt unverändert.
// Reine Funktionen ohne DOM – laufen im Hintergrund-Thread, auf der Seite und in den Tests.

const EINER = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const ZEHNER = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];

function unter100(n, ein) {
  if (n < 20) return n === 1 ? ein : EINER[n];
  const e = n % 10, z = ZEHNER[Math.floor(n / 10)];
  return e ? (e === 1 ? 'ein' : EINER[e]) + 'und' + z : z;
}
function unter1000(n, ein) {
  const h = Math.floor(n / 100), r = n % 100;
  return (h ? (h === 1 ? '' : EINER[h]) + 'hundert' : '') + (r || !h ? unter100(r, h ? 'eins' : ein) : '');
}
// Ganze Zahl als Wort. ein: Form der 1 am Ende („eins“ allein, „ein“ vor Uhr/Euro, „eine“ vor Million)
export function zahlwort(n, ein = 'eins') {
  n = Math.floor(Math.abs(+n));
  if (!Number.isFinite(n)) return '';
  if (n < 1000) return unter1000(n, ein);
  if (n < 1e6) { const t = Math.floor(n / 1000), r = n % 1000; return (t === 1 ? '' : unter1000(t, 'ein')) + 'tausend' + (r ? unter1000(r, ein) : ''); }
  if (n < 1e9) { const m = Math.floor(n / 1e6), r = n % 1e6; return (m === 1 ? 'eine Million' : zahlwort(m, 'ein') + ' Millionen') + (r ? ' ' + zahlwort(r, ein) : ''); }
  return String(n).split('').map((z) => EINER[+z]).join(' ');
}
// Ordnungszahl-Stamm: 1 → erst, 3 → dritt, 7 → siebt, 20 → zwanzigst
export function ordnungsstamm(n) {
  const fest = { 1: 'erst', 3: 'dritt', 7: 'siebt', 8: 'acht' };
  if (fest[n]) return fest[n];
  if (n < 20) return EINER[n] + 't';
  if (n < 100 && n % 10 && fest[n % 10] && n > 100) return '';
  if (n > 100) { const h = Math.floor(n / 100) * 100, r = n % 100; return r ? zahlwort(h, 'ein') + ordnungsstamm(r) : zahlwort(n, 'ein') + 'st'; }
  return zahlwort(n, 'ein') + 'st';
}
// Jahreszahl: 1989 → neunzehnhundertneunundachtzig, 2024 → zweitausendvierundzwanzig
function jahr(n) {
  if (n >= 1100 && n <= 1999) { const r = n % 100; return unter100(Math.floor(n / 100), 'ein') + 'hundert' + (r ? unter100(r, 'eins') : ''); }
  return zahlwort(n);
}
const ziffern = (s) => String(s).replace(/\D/g, '').split('').map((z) => (z === '2' ? 'zwei' : EINER[+z])).join(' ');

const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const MONAT_RE = 'Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Jan\\.|Feb\\.|Mär\\.|Apr\\.|Jun\\.|Jul\\.|Aug\\.|Sept?\\.|Okt\\.|Nov\\.|Dez\\.';
const MONAT_LANG = { 'jan.': 'Januar', 'feb.': 'Februar', 'mär.': 'März', 'apr.': 'April', 'jun.': 'Juni', 'jul.': 'Juli', 'aug.': 'August', 'sep.': 'September', 'sept.': 'September', 'okt.': 'Oktober', 'nov.': 'November', 'dez.': 'Dezember' };
// Nach diesen Wörtern steht die Ordnungszahl im Dativ/Akkusativ (-en), sonst Nominativ (-e)
const VOR_EN = /(?:^|[\s(])(am|vom|zum|beim|im|des|seit dem|ab dem|bis zum|nach dem|vor dem|an dem|den|dem|seit|ab|bis)\s+$/i;
const ordnung = (n, davor) => ordnungsstamm(+n) + (VOR_EN.test(davor) ? 'en' : 'e');
// Datum ohne Artikel: „14. Mai“ → „vierzehnter Mai“ (nach „der“ bleibt „vierzehnte“)
const datum = (n, davor) => ordnungsstamm(+n) + (VOR_EN.test(davor) ? 'en' : /(?:^|[\s(])(der|die|das|jeder|dieser)\s+$/i.test(davor) ? 'e' : 'er');

// Deutsche Buchstabennamen (für Buchstabieren und Abkürzungen wie „EU“, „WG“)
const BUCHSTABEN = { a: 'A', b: 'Be', c: 'Ce', d: 'De', e: 'E', f: 'Eff', g: 'Ge', h: 'Ha', i: 'I', j: 'Jott', k: 'Ka', l: 'Ell', m: 'Emm', n: 'Enn', o: 'O', p: 'Pe', q: 'Ku', r: 'Err', s: 'Ess', t: 'Te', u: 'U', v: 'Vau', w: 'We', x: 'Ix', y: 'Ypsilon', z: 'Zett', 'ä': 'Ä', 'ö': 'Ö', 'ü': 'Ü', 'ß': 'Eszett' };
export const buchstabe = (b) => BUCHSTABEN[b.toLowerCase()] || b;

// Abkürzungen: [Muster, gesprochen]. Reihenfolge wichtig (lange zuerst).
const ABK = [
  [/\bz\.\s?B\./g, 'zum Beispiel'], [/\bd\.\s?h\./g, 'das heißt'], [/\bu\.\s?a\./g, 'unter anderem'], [/\bz\.\s?T\./g, 'zum Teil'],
  [/\bu\.\s?s\.\s?w\.|\busw\./g, 'und so weiter'], [/\bo\.\s?ä\./gi, 'oder ähnlich'], [/\bv\.\s?a\./g, 'vor allem'], [/\bi\.\s?d\.\s?R\./g, 'in der Regel'],
  [/\bbzw\./g, 'beziehungsweise'], [/\bca\./g, 'circa'], [/\bevtl\./g, 'eventuell'], [/\bggf\./g, 'gegebenenfalls'], [/\bvgl\./g, 'vergleiche'], [/\binkl\./g, 'inklusive'], [/\bzzgl\./g, 'zuzüglich'],
  [/\bDr\.\s?med\./g, 'Doktor'], [/\bDr\./g, 'Doktor'], [/\bProf\./g, 'Professor'], [/\bFr\.(?=\s+[A-ZÄÖÜ])/g, 'Frau'], [/\bHr\.(?=\s+[A-ZÄÖÜ])/g, 'Herr'],
  [/\bNr\./g, 'Nummer'], [/\bTel\./g, 'Telefon'], [/\bStr\./g, 'Straße'], [/(?<=[a-zäöü])str\./g, 'straße'], [/\bPl\./g, 'Platz'], [/\bBhf\./g, 'Bahnhof'], [/\bHbf\.?(?=\s|$|[,.!?])/g, 'Hauptbahnhof'],
  [/\bMin\./g, 'Minuten'], [/\bStd\./g, 'Stunden'], [/\bSek\./g, 'Sekunden'], [/\bJh\./g, 'Jahrhundert'], [/\bn\.\s?Chr\./g, 'nach Christus'], [/\bv\.\s?Chr\./g, 'vor Christus'],
  [/\bS\.(?=\s?\d)/g, 'Seite'], [/\bAbb\./g, 'Abbildung'], [/\bGr\.(?=\s)/g, 'Größe'], [/\bEG\b/g, 'Erdgeschoss'], [/\bOG\b/g, 'Obergeschoss'],
  [/\bZi\./g, 'Zimmer'], [/\bWhg\./g, 'Wohnung'], [/\bqm\b/g, 'Quadratmeter'], [/\bNK\b/g, 'Nebenkosten'], [/\bKM\b/g, 'Kaltmiete'], [/\bWM\b(?=\s|[,.:]|$)/g, 'Warmmiete'],
  [/\bMo\.(?=\s|[-–,;]|$)/g, 'Montag'], [/\bDi\.(?=\s|[-–,;]|$)/g, 'Dienstag'], [/\bMi\.(?=\s|[-–,;]|$)/g, 'Mittwoch'], [/\bDo\.(?=\s|[-–,;]|$)/g, 'Donnerstag'], [/\bFr\.(?=\s|[-–,;]|$)/g, 'Freitag'], [/\bSa\.(?=\s|[-–,;]|$)/g, 'Samstag'], [/\bSo\.(?=\s|[-–,;]|$)/g, 'Sonntag'],
];
const EINHEITEN = [
  [/(\d)\s?km\/h\b/g, '$1 Kilometer pro Stunde'], [/(\d)\s?km\b/g, '$1 Kilometer'], [/(\d)\s?cm\b/g, '$1 Zentimeter'], [/(\d)\s?mm\b/g, '$1 Millimeter'],
  [/(\d)\s?m²/g, '$1 Quadratmeter'], [/(\d)\s?m\b(?!\.)/g, '$1 Meter'], [/(\d)\s?kg\b/g, '$1 Kilo'], [/(\d)\s?g\b/g, '$1 Gramm'], [/(\d)\s?ml\b/g, '$1 Milliliter'], [/(\d)\s?l\b/g, '$1 Liter'],
  [/(\d)\s?°\s?C\b/g, '$1 Grad Celsius'], [/(\d)\s?°/g, '$1 Grad'], [/(\d)\s?%/g, '$1 Prozent'], [/(\d)\s?h\b/g, '$1 Stunden'],
];

// Text so umschreiben, wie er gesprochen wird
export function sprechtext(roh) {
  let t = String(roh ?? '').normalize('NFC');
  t = t.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, ' ');
  t = t.replace(/[„“”«»]/g, '"').replace(/[‚‘’´`]/g, "'").replace(/ | /g, ' ').replace(/…/g, '...');
  t = t.replace(/\b_{2,}\b|_{2,}/g, ' ... ');

  // Tausender mit Leerzeichen: „86 000“ (keine Telefonnummern: davor steht dort eine weitere Zifferngruppe)
  t = t.replace(/(?<![\d,.+/-]\s?)\b([1-9]\d{0,2})\s000\b(?!\s?\d)/g, (_, n) => zahlwort(+n * 1000));
  // Abkürzung in Anführungszeichen wird erklärt („EG“ bedeutet Erdgeschoss): buchstabieren statt ausschreiben
  t = t.replace(/"(EG|OG|DG|NK|KM|WM)"/g, (_, a) => `"${a.split('').map(buchstabe).join(' ')}"`);
  // Buchstabieren: „H – A – D“, „H-A-D-D-A-D“, „M wie Martha“ bleibt Text
  t = t.replace(/(?<![\p{L}\d])(\p{L}(?:\s?[-–—]\s?\p{L}){2,})(?![\p{L}\d])/gu, (m) => m.split(/\s?[-–—]\s?/).map(buchstabe).join(', ') + (/[.!?]$/.test(m) ? '' : ''));
  // E-Mail-Adressen und Internetadressen
  t = t.replace(/([\w.-]+)@([\w-]+)\.([a-z]{2,})/gi, (_, a, b, c) => `${a.replace(/\./g, ' Punkt ').replace(/-/g, ' Minus ')} ät ${b} Punkt ${c.length <= 3 ? c.split('').map(buchstabe).join(' ') : c}`);
  t = t.replace(/\bwww\.([\w-]+)\.([a-z]{2,3})\b/gi, (_, b, c) => `we we we Punkt ${b} Punkt ${c.split('').map(buchstabe).join(' ')}`);

  const TAGE = { Mo: 'Montag', Di: 'Dienstag', Mi: 'Mittwoch', Do: 'Donnerstag', Fr: 'Freitag', Sa: 'Samstag', So: 'Sonntag' };
  t = t.replace(/\b(Mo|Di|Mi|Do|Fr|Sa|So)\.?\s?[-–]\s?(Mo|Di|Mi|Do|Fr|Sa|So)\b\.?/g, (_, a, b) => `${TAGE[a]} bis ${TAGE[b]}`);
  for (const [re, s] of ABK) t = t.replace(re, s);

  // Uhrzeiten: 8:30 Uhr, 8.30 Uhr, 14:05, „um 9 Uhr“; Zeitspannen „9–17 Uhr“
  const uhr = (h, m) => `${zahlwort(+h, 'ein')} Uhr${+m ? ' ' + zahlwort(+m) : ''}`;
  t = t.replace(/\b(\d{1,2})\s?[-–]\s?(\d{1,2})\s?Uhr\b/g, (_, a, b) => `${zahlwort(+a, 'ein')} bis ${zahlwort(+b, 'ein')} Uhr`);
  t = t.replace(/\b([01]?\d|2[0-4])[:.]([0-5]\d)\s?[-–]\s?([01]?\d|2[0-4])[:.]([0-5]\d)(\s?Uhr)?/g, (_, a, b, c, d) => `${uhr(a, b)} bis ${uhr(c, d)}`);
  t = t.replace(/\b([01]?\d|2[0-4]):([0-5]\d)(\s?Uhr)?/g, (_, h, m) => uhr(h, m));
  t = t.replace(/\b([01]?\d|2[0-4])\.([0-5]\d)\s?Uhr\b/g, (_, h, m) => uhr(h, m));
  t = t.replace(/\b(\d{1,2})\s?Uhr\b/g, (_, h) => `${zahlwort(+h, 'ein')} Uhr`);

  // Datum: 03.05.2024, 3.5., 3. Mai (2024)
  t = t.replace(/(^|.*?)(\b)(\d{1,2})\.\s?(\d{1,2})\.(?:(\d{4}|\d{2})\b|\s(\d{4})\b)?(?!\d)/g, (m, davor, _b, tag, mon, j1, j2) => {
    const j = j1 || j2;
    if (+mon < 1 || +mon > 12 || +tag < 1 || +tag > 31) return m;
    return `${davor}${datum(tag, davor)} ${MONATE[+mon - 1]}${j ? ' ' + jahr(j.length === 2 ? 2000 + +j : +j) : ''}`;
  });
  t = t.replace(new RegExp(`(^|.*?)\\b(\\d{1,2})\\.\\s?(${MONAT_RE})(\\s\\d{4})?`, 'g'), (_, davor, tag, mon, j) => `${davor}${datum(tag, davor)} ${MONAT_LANG[mon.toLowerCase()] || mon}${j ? ' ' + jahr(+j) : ''}`);
  // Ordnungszahlen vor einem kleingeschriebenen oder großgeschriebenen Nomen: „im 2. Stock“, „die 1. Etage“
  t = t.replace(/(^|.*?)\b(\d{1,2})\.(?=\s(?:Stock|Etage|Klasse|Mal|Tag|Woche|Monat|Jahr|Straße|Reihe|Platz|Teil|Lektion|Obergeschoss|Semester|Gleis)\b)/g, (_, davor, n) => `${davor}${ordnung(n, davor)}`);
  // Jahreszahlen nach „im Jahr“, „seit“, „von … bis“, „19xx“ allein
  t = t.replace(/\b(im Jahr|im Jahre|seit|ab|bis|von|Anfang|Ende|Mitte|in)\s(1[1-9]\d{2}|20\d{2})\b/g, (_, w, j) => `${w} ${jahr(+j)}`);

  // Geld: 3,50 €, € 3,50, 12 €, 2,99 Euro
  const geld = (e, c) => `${zahlwort(+String(e).replace(/\./g, ''), 'ein')} Euro${c && +c ? ' ' + zahlwort(+c.padEnd(2, '0')) : ''}`;
  t = t.replace(/(?:€|EUR)\s?(\d{1,3}(?:\.\d{3})*|\d+)(?:,(\d{1,2}))?(?!\d)/g, (_, e, c) => geld(e, c));
  t = t.replace(/(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}|-|–))?\s?(?:€|EUR\b|Euro\b)/g, (_, e, c) => geld(e, /\d/.test(c || '') ? c : ''));
  t = t.replace(/(\d+)\s?(?:Cent|ct)\b/g, (_, c) => `${zahlwort(+c, 'ein')} Cent`);

  for (const [re, s] of EINHEITEN) t = t.replace(re, s);

  // Telefonnummern und Postleitzahlen: Ziffer für Ziffer (führende 0, + oder lange Gruppen)
  t = t.replace(/(?<![\d,.])(\+?\d[\d\s/-]{6,}\d)(?![\d,])/g, (m) => {
    const nur = m.replace(/\D/g, '');
    if (nur.length < 7 || (!/^[+0]/.test(m.trim()) && !/[\s/-]/.test(m.trim()))) return m;
    return m.trim().replace(/^\+/, 'plus ').split(/[\s/-]+/).map((g) => (/^plus/.test(g) ? 'plus ' + ziffern(g) : ziffern(g))).join(', ');
  });
  t = t.replace(/(?<![\d][.])\b(0\d{2,5})\b/g, (m) => ziffern(m));
  t = t.replace(/\b(\d{5})(?=\s+[A-ZÄÖÜ][a-zäöüß]+)/g, (m) => ziffern(m)); // Postleitzahl vor Ortsname

  // Dezimalzahlen und Tausenderpunkte
  t = t.replace(/\b(\d{1,3}(?:\.\d{3})+)\b/g, (m) => zahlwort(+m.replace(/\./g, '')));
  t = t.replace(/\b(\d+),(\d+)\b/g, (_, a, b) => `${zahlwort(+a)} Komma ${b.split('').map((z) => EINER[+z]).join(' ')}`);
  // Hausnummer mit Buchstabe („12a“), Buslinien („U6“, „S1“)
  t = t.replace(/\b(\d+)([a-d])\b/g, (_, n, b) => `${zahlwort(+n)} ${buchstabe(b)}`);
  t = t.replace(/\b([US])\s?(\d{1,2})\b/g, (_, b, n) => `${buchstabe(b)} ${zahlwort(+n)}`);
  // Bereich „3–5“, Rechenzeichen
  t = t.replace(/(\d)\s?[–-]\s?(?=\d)/g, '$1 bis ');
  t = t.replace(/(\d)\s?\+\s?(?=\d)/g, '$1 plus ').replace(/(\p{L})\s\+\s(?=\p{L})/gu, '$1 plus ').replace(/(\d)\s?=\s?(?=\d)/g, '$1 ist ').replace(/(\d)\s?[x×]\s?(?=\d)/g, '$1 mal ');
  // Alle übrigen Zahlen; „1“ vor einem Nomen heißt „ein“ wird nicht erraten – „eins“ ist beim Zählen richtig
  t = t.replace(/(?<![\d.,])(1[1-9]\d{2})(?![\d.,]\d)\b/g, (m) => jahr(+m));
  t = t.replace(/\d+/g, (m) => (m.length > 9 ? ziffern(m) : zahlwort(+m)));

  // Großbuchstaben-Abkürzungen buchstabieren (EU, WG, PLZ, ICE, DVD …), bekannte Wörter nicht
  const WORT = new Set(['UNO', 'NATO', 'IKEA', 'ALDI', 'OK', 'TÜV', 'AIDS', 'UFO', 'WLAN', 'IBAN', 'PIN']);
  t = t.replace(/(?<![\p{L}])([A-ZÄÖÜ]{2,4}|DSGVO)(?![\p{L}])/gu, (m) => (WORT.has(m) ? (m === 'OK' ? 'okay' : m === 'WLAN' ? 'We-Lan' : m === 'IBAN' || m === 'PIN' ? m[0] + m.slice(1).toLowerCase() : m) : m.split('').map(buchstabe).join(' ')));

  t = t.replace(/&/g, ' und ').replace(/@/g, ' ät ').replace(/\s*[=→←↔]\s*/g, ', ').replace(/[*#|\\[\]{}<>^~]/g, ' ').replace(/\//g, ' ');
  t = t.replace(/\s+([,.;:!?])/g, '$1').replace(/\(\s*/g, ', ').replace(/\s*\)/g, ',').replace(/,\s*([.!?;:,])/g, '$1').replace(/\s[–—-]\s/g, ', ');
  return t.replace(/\s+/g, ' ').replace(/^[,\s]+/, '').trim();
}

// In Sätze teilen, ohne an Abkürzungen oder Zahlen zu trennen. Nichts geht verloren.
export function saetze(text) {
  const t = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!t) return [];
  const out = []; let start = 0;
  const re = /[.!?…]+["“”»)']*(?=\s+|$)/g; let m;
  while ((m = re.exec(t))) {
    const ende = m.index + m[0].length, davor = t.slice(start, m.index), wort = (davor.match(/(\S+)$/) || [])[1] || '';
    const punkt = m[0][0] === '.' && m[0].length === 1;
    const danach = t.slice(ende).trimStart();
    // kein Satzende: Abkürzung („Dr.“, „z. B.“, „Nr.“), einzelner Buchstabe, Ordnungszahl vor Kleinbuchstabe/Monat
    if (punkt && danach && (/^(Dr|Prof|Nr|Tel|Str|Fr|Hr|St|ca|bzw|usw|z|B|d|h|u|a|o|ä|v|i|R|T|Mo|Di|Mi|Do|Sa|So|Min|Std|Abb|S|Chr|n|inkl|evtl|ggf|vgl)$/.test(wort) && !/^(usw)$/.test(wort) || /^\p{L}$/u.test(wort)
      || (/^\d{1,2}$/.test(wort) && /^(\p{Ll}|Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Stock|Etage|Klasse|\d)/u.test(danach)))) continue;
    out.push(t.slice(start, ende).trim()); start = ende;
  }
  if (t.slice(start).trim()) out.push(t.slice(start).trim());
  return out;
}
