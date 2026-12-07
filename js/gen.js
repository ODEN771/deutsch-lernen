// Erzeugt Übungen automatisch aus den Wortschatzdaten (für Niveautraining, Spiele, Wiederholung).
import { shuffle, sample, nomenForm, pick } from './ui.js';
import { store } from './storage.js';

export const ARTIKEL_REGELN = [
  ['ung', 'die', 'Nomen auf -ung sind immer feminin: die Wohnung, die Zeitung.'],
  ['heit', 'die', 'Nomen auf -heit sind feminin: die Freiheit.'],
  ['keit', 'die', 'Nomen auf -keit sind feminin: die Möglichkeit.'],
  ['schaft', 'die', 'Nomen auf -schaft sind feminin: die Wirtschaft.'],
  ['tät', 'die', 'Nomen auf -tät sind feminin: die Universität, die Nationalität.'],
  ['ion', 'die', 'Nomen auf -ion sind feminin: die Information.'],
  ['ik', 'die', 'Nomen auf -ik sind meistens feminin: die Musik, die Technik.'],
  ['ur', 'die', 'Nomen auf -ur sind meistens feminin: die Kultur.'],
  ['ie', 'die', 'Nomen auf -ie sind meistens feminin: die Familie, die Chemie.'],
  ['in', 'die', 'Weibliche Personen auf -in sind feminin: die Lehrerin, die Studentin.'],
  ['chen', 'das', 'Nomen auf -chen sind immer neutral: das Mädchen.'],
  ['lein', 'das', 'Nomen auf -lein sind immer neutral.'],
  ['ment', 'das', 'Nomen auf -ment sind meistens neutral: das Dokument.'],
  ['um', 'das', 'Nomen auf -um sind meistens neutral: das Praktikum, das Zentrum.'],
  ['o', 'das', 'Viele Fremdwörter auf -o sind neutral: das Auto, das Foto.'],
  ['ling', 'der', 'Nomen auf -ling sind maskulin: der Frühling.'],
  ['ismus', 'der', 'Nomen auf -ismus sind maskulin: der Tourismus.'],
  ['or', 'der', 'Nomen auf -or sind maskulin: der Professor.'],
  ['er', 'der', 'Viele Nomen auf -er (Personen, Geräte) sind maskulin: der Lehrer, der Computer.'],
  ['e', 'die', 'Viele Nomen auf -e sind feminin: die Sprache, die Straße. (Ausnahmen: der Name, der Junge)'],
];
export function artikelRegel(w) {
  for (const [end, art, text] of ARTIKEL_REGELN) if (w.wort.toLowerCase().endsWith(end) && w.wort.length > end.length + 1) return { endung: '-' + end, artikel: art, text, passt: art === w.artikel };
  return null;
}
export function artikelErklaerung(w) {
  const r = artikelRegel(w);
  if (w.artikelHinweis) return w.artikelHinweis;
  if (r?.passt) { store.s.regeln[r.endung] = true; return `Endungsregel ${r.endung} → ${r.artikel}. ${r.text}`; }
  if (r && !r.passt) return `Achtung, Ausnahme: Trotz Endung ${r.endung} heißt es „${w.artikel} ${w.wort}“. Lerne dieses Wort mit Artikel.`;
  return `Für „${w.wort}“ gibt es keine einfache Regel. Lerne Nomen immer zusammen mit Artikel und Plural: ${nomenForm(w)}.`;
}
export const nomen = (ws) => ws.filter((w) => w.wortart === 'nomen' && !w.nurPlural && ['der', 'die', 'das'].includes(w.artikel));
const info = (w) => `${nomenForm(w)}${w.beispiel ? ' – ' + w.beispiel : ''}`;

function pluralFalsch(w) {
  const basis = w.wort, richtig = w.pluralVoll.replace(/^die /, '');
  const k = [basis + 'e', basis + 'en', basis + 'er', basis + 's', basis + 'n', basis].filter((x) => x !== richtig && !/ee$|nn$|ss$/.test(x));
  return sample([...new Set(k)], 3).map((x) => 'die ' + x);
}
function ex(w, typ, rest) { return { id: `gen:${typ}:${w.id}:${rest.art}`, typ, bereich: 'wortschatz', thema: rest.themaName || w.thema || 'Wortschatz', lektion: w.lektion, wortId: w.id, wortInfo: info(w), wortAr: w.ar, ...rest }; }

// arten: bedeutung | artikel | plural | verben | luecke ; stufe 1–3
export function vokabelUebung(w, art, stufe, pool) {
  const hilfe = store.s.profile.hilfssprache;
  const andere = (n, f = () => true) => { const ar = new Set(); return sample(pool.filter((x) => x.id !== w.id && x.wort !== w.wort && f(x) && !(x.ar && ar.has(x.ar)) && (!x.ar || ar.add(x.ar))), n); };
  if (art === 'artikel' && w.wortart === 'nomen' && w.artikel && !w.nurPlural) {
    return ex(w, 'multipleChoice', { art, themaName: 'Artikel', frage: `Der, die oder das? ___ ${w.wort}`, optionen: ['der', 'die', 'das'], fest: true, loesung: w.artikel, erklaerung: artikelErklaerung(w) });
  }
  if (art === 'plural' && w.wortart === 'nomen' && w.pluralVoll) {
    const erkl = `Singular: ${w.artikel} ${w.wort} → Plural: ${w.pluralVoll}. Im Plural ist der Artikel immer „die“.`;
    if (stufe >= 3) return ex(w, 'kurzantwort', { art, themaName: 'Plural', frage: `Wie heißt der Plural mit Artikel? ${w.artikel} ${w.wort} → ?`, loesung: w.pluralVoll, akzeptierteVarianten: [w.pluralVoll.replace(/^die /, '')], erklaerung: erkl });
    return ex(w, 'multipleChoice', { art, themaName: 'Plural', frage: `Wie heißt der Plural? ${w.artikel} ${w.wort}`, optionen: [w.pluralVoll, ...pluralFalsch(w).slice(0, stufe === 1 ? 2 : 3)], loesung: w.pluralVoll, erklaerung: erkl });
  }
  if (art === 'verben' && w.wortart === 'verb' && w.formen) {
    const pers = { ich: 'ich', du: 'du', er: 'er/sie/es', wir: 'wir', ihr: 'ihr', sie: 'sie/Sie' };
    const ks = Object.keys(w.formen).filter((k) => pers[k]); if (!ks.length) return null;
    const k = pick(ks);
    const erkl = `${w.wort}: ` + ks.map((x) => `${pers[x]} ${w.formen[x]}`).join(', ') + '.';
    if (stufe === 1) { const f = [...new Set(ks.map((x) => w.formen[x]).concat(w.wort))].filter((x) => x !== w.formen[k]); return ex(w, 'multipleChoice', { art, themaName: 'Verben', frage: `Welche Form passt? ${pers[k]} ___ (${w.wort})`, optionen: [w.formen[k], ...sample(f, 2)], loesung: w.formen[k], erklaerung: erkl }); }
    return ex(w, 'lueckentext', { art, themaName: 'Verben', frage: 'Ergänze die richtige Verbform.', text: `${pers[k]} ___ (${w.wort})`, loesung: [w.formen[k]], erklaerung: erkl });
  }
  if (art === 'luecke' || (art === 'bedeutung' && !hilfe)) {
    if (!w.beispiel || !new RegExp(`(^|[^\\p{L}])${w.wort}([^\\p{L}]|$)`, 'u').test(w.beispiel)) return null;
    const satz = w.beispiel.replace(w.wort, '___');
    const f = andere(stufe === 1 ? 2 : 3, (x) => x.wortart === w.wortart);
    if (f.length < 2) return null;
    if (stufe >= 3) return ex(w, 'lueckentext', { art: 'luecke', frage: 'Welches Wort fehlt?', text: satz, loesung: [w.wort], erklaerung: `Der ganze Satz: ${w.beispiel}` });
    return ex(w, 'multipleChoice', { art: 'luecke', frage: `Welches Wort passt? ${satz}`, optionen: [w.wort, ...f.map((x) => x.wort)], loesung: w.wort, erklaerung: `Der ganze Satz: ${w.beispiel}` });
  }
  if (art === 'bedeutung' && w.ar) {
    const gleich = (x) => x.ar && x.ar !== w.ar;
    if (stufe === 1) { const f = andere(2, gleich); if (f.length < 2) return null; return ex(w, 'multipleChoice', { art, frage: `Was bedeutet „${nomenForm(w)}“?`, optionen: [w.ar, ...f.map((x) => x.ar)], optionenAr: true, loesung: w.ar, erklaerung: w.beispiel ? `Beispiel: ${w.beispiel}` : '' }); }
    if (stufe === 2) { const f = andere(3, gleich); if (f.length < 2) return null; return ex(w, 'multipleChoice', { art: art + '2', frage: 'Welches deutsche Wort passt?', frageAr: w.ar, optionen: [nomenForm(w), ...f.map(nomenForm)], loesung: nomenForm(w), erklaerung: w.beispiel ? `Beispiel: ${w.beispiel}` : '' }); }
    const vs = w.wortart === 'nomen' ? [`${w.artikel} ${w.wort}`] : [];
    return ex(w, 'kurzantwort', { art: art + '3', frage: w.wortart === 'nomen' ? 'Schreibe das deutsche Wort (Nomen groß!):' : 'Schreibe das deutsche Wort:', frageAr: w.ar, loesung: w.wort, akzeptierteVarianten: [...vs, ...(w.varianten || [])], erklaerung: w.beispiel ? `Beispiel: ${w.beispiel}` : '' });
  }
  return null;
}
export function vokabelUebungen(woerter, { arten = ['bedeutung', 'artikel', 'plural', 'verben', 'luecke'], stufe = 1, anzahl = 12, pool } = {}) {
  pool ||= woerter; const out = [];
  for (const w of shuffle(woerter)) {
    for (const a of shuffle(arten)) { const e = vokabelUebung(w, a, stufe, pool); if (e) { out.push(e); break; } }
    if (out.length >= anzahl) break;
  }
  return out;
}
export const grammatikUebungen = (lektionen) => lektionen.flatMap((l) => l.grammatik.flatMap((g) => g.uebungen || []));
// Stufe: 1 = Auswahlaufgaben, 2 = gemischt, 3 = vor allem Schreiben/Bauen
export function nachStufe(uebungen, stufe) {
  const leicht = ['multipleChoice', 'richtigFalsch', 'zuordnen'];
  if (stufe === 1) return uebungen.filter((e) => leicht.includes(e.typ));
  if (stufe === 3) return uebungen.filter((e) => !leicht.includes(e.typ));
  return uebungen;
}
export const diktatSaetze = (woerter) => [...new Set(woerter.map((w) => w.beispiel).filter((s) => s && s.split(' ').length >= 3 && s.split(' ').length <= 9))];
// Wörter, die sich für Buchstabenspiele eignen
export const buchstabenWoerter = (ws, min = 3, max = 9) => ws.filter((w) => /^[A-Za-zÄÖÜäöü]+$/.test(w.wort) && w.wort.length >= min && w.wort.length <= max);
