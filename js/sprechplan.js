// Wer spricht was mit welcher Stimme? Reine Funktionen ohne DOM – für die Seite (audio.js), das Audio-Studio und die Tests.
import { saetze } from './sprechtext.js';
import { bildTexte } from './bildwelt.js';

// ---- Männer- und Frauenrollen ----
// Rollenname → Geschlecht (Frau …/Herr …, -in-Formen, bekannte Vornamen). Unbekannte Rollen bekommen das Gegenteil des Partners.
const FRAUEN = new Set(['frau', 'lena', 'mia', 'elif', 'clara', 'nadia', 'ola', 'hanna', 'paula', 'ewa', 'aiko', 'svenja', 'seraina', 'ioana', 'anna', 'rania',
  'jule', 'sara', 'sarah', 'laura', 'julia', 'lisa', 'emma', 'sophie', 'maria', 'fatima', 'amina', 'leila', 'layla', 'yasmin', 'nora', 'eva', 'petra', 'sabine',
  'praxis', 'durchsage', 'mutter', 'mama', 'oma', 'tochter', 'schwester', 'tante']);
const MAENNER = new Set(['herr', 'mann', 'karim', 'jonas', 'omar', 'tobias', 'farid', 'tomás', 'tomas', 'paul', 'daniel', 'mateus', 'youssef', 'ali', 'paulo', 'max',
  'martin', 'benjamin', 'kevin', 'erwin', 'justin', 'tom', 'peter', 'lukas', 'felix', 'ben', 'leon', 'david', 'ahmed', 'mohamed', 'hassan', 'yusuf', 'stefan', 'michael',
  'kellner', 'moderator', 'angestellter', 'mitarbeiter', 'stadtführer', 'kunde', 'student', 'lehrer', 'verkäufer', 'werkstatt', 'arzt', 'chef', 'professor',
  'vater', 'papa', 'opa', 'sohn', 'bruder', 'onkel', 'polizist', 'fahrer', 'trainer', 'nachbar', 'prüfer', 'ansager', 'sprecher']);
const DR_FRAUEN = new Set(['kessler', 'marquardt', 'lorenz', 'jacobi']);
export function geschlecht(rolle) {
  if (typeof rolle !== 'string' || !rolle.trim()) return null;
  const w = rolle.trim().toLowerCase().split(/\s+/), a = w[0];
  if (FRAUEN.has(a)) return 'frau';
  if (MAENNER.has(a)) return 'mann';
  if (a === 'dr.' && DR_FRAUEN.has(w[w.length - 1])) return 'frau';
  if (/in$/.test(a) && a.length > 5) return 'frau'; // Moderatorin, Kundin, Professorin …
  return null;
}
// Vor dem Abspielen das ganze Gespräch lesen: jede Person bekommt ihre feste Stimme (Mann/Frau),
// Personen ohne erkennbares Geschlecht bekommen das Gegenteil ihres Gesprächspartners.
// Rückgabe: Map Rolle → { g: 'mann'|'frau', rang: wievielte Rolle dieses Geschlechts }
export function besetze(zeilen) {
  const rollen = new Map();
  const namen = [...new Set(zeilen.map((z) => z.rolle ?? 0))];
  for (const n of namen.filter((x) => geschlecht(x))) { const g = geschlecht(n); rollen.set(n, { g, rang: [...rollen.values()].filter((x) => x.g === g).length }); }
  for (const n of namen.filter((x) => !geschlecht(x))) {
    const gs = [...rollen.values()].map((x) => x.g);
    const m = gs.filter((x) => x === 'mann').length, f = gs.length - m;
    const g = m > f ? 'frau' : f > m ? 'mann' : (gs.length ? (gs[gs.length - 1] === 'mann' ? 'frau' : 'mann') : 'mann');
    rollen.set(n, { g, rang: gs.filter((x) => x === g).length });
  }
  return rollen;
}
// Stimme zu einer Rolle. besetzung: { frau: [...], mann: [...], erzaehler }
export function stimmeFuer(info, besetzung) {
  if (!info?.g) return besetzung.erzaehler;
  const liste = besetzung[info.g]; return liste[info.rang % liste.length];
}
export const KANDIDATEN_ALLE = { frau: ['F1', 'F5', 'F3', 'F2', 'F4'], mann: ['M5', 'M3', 'M4', 'M2', 'M1'] };
export const VORAUSWAHL = { frau: ['F1', 'F5', 'F3'], mann: ['M5', 'M3', 'M4'], erzaehler: 'F1' };

// ---- Abschnitte und Tempo ----
// Der erste Satz allein (damit das Sprechen schnell beginnt), danach Gruppen bis ~200 Zeichen.
export function stuecke(t) {
  const out = []; let cur = '';
  for (const x of saetze(t)) { if (!out.length && !cur) { out.push(x); continue; } if (cur && (cur + ' ' + x).length > 200) { out.push(cur); cur = x; } else cur = cur ? cur + ' ' + x : x; }
  if (cur) out.push(cur);
  return out.length ? out : [String(t)];
}
// rate: 1 = natürliches Gesprächstempo, kleiner = langsamer. Das Modell spricht selbst langsamer (nichts wird gedehnt).
// Viel langsamer als sein natürliches Tempo kann das Modell nicht (es beginnt dann, Silben zu wiederholen):
// darunter bleibt es beim langsamsten sicheren Tempo und macht dafür längere, deutliche Pausen (langsam = true).
export const RATE_MIN = 0.9, RATE_MAX = 1.25, LANGSAM_AB = 0.8;
export function tempo(rate) {
  const r = +rate || 1;
  return { rate: Math.round(Math.min(RATE_MAX, Math.max(RATE_MIN, r)) * 20) / 20, langsam: r < LANGSAM_AB };
}
export const marke = (t) => t.rate.toFixed(2) + (t.langsam ? 'L' : '');
export const sauber = (text) => String(text).replace(/\s+/g, ' ').trim();

// ---- Sprechplan: alle festen Texte eines Inhalts (Lektion, Grundkurs, Prüfung) ----
// Liefert [{ text, sid, marke }] ohne Doppelte. raten: z. B. [1, 0.65] (normal und langsamer Modus).
const EINZEL = new Set(['wort', 'beispiel', 'vorlesen', 'vorbild', 'laut', 'de', 'satz', 'ziel', 'hoertext', 'sagt']);
export function sprechplan(inhalt, besetzung = VORAUSWAHL, raten = [1, 0.65]) {
  const plan = new Map();
  const nimm = (text, sid) => {
    if (typeof text !== 'string' || !/\p{L}/u.test(text) || /[؀-ۿ]/.test(text)) return;
    for (const teil of stuecke(sauber(text))) for (const r of raten) { const m = marke(tempo(r)); plan.set(`${sid}|${m}|${teil}`, { text: teil, sid, marke: m, ...tempo(r) }); }
  };
  const geh = (o, eltern) => {
    if (Array.isArray(o)) {
      // Gespräch: Liste von Zeilen mit Rolle
      if (o.length && o.every((x) => x && typeof x === 'object' && 'rolle' in x && typeof (x.text ?? x.de) === 'string')) {
        const zeilen = o.map((x) => ({ rolle: x.rolle, text: x.text ?? x.de })), rollen = besetze(zeilen);
        for (const z of zeilen) nimm(z.text, stimmeFuer(rollen.get(z.rolle ?? 0), besetzung));
        return;
      }
      // Tabelle im Grundkurs: Zellen der Spalten, die vorgelesen werden
      if (eltern?.typ === 'tabelle' && Array.isArray(eltern.audio) && o === eltern.zeilen) { for (const z of o) for (const i of eltern.audio) nimm(String(z[i] ?? '').replace(/\(.*?\)/g, ''), besetzung.erzaehler); return; }
      for (const x of o) geh(x, eltern);
      return;
    }
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === 'string') {
        if (!EINZEL.has(k)) continue;
        nimm(v, besetzung.erzaehler);
        // Nomen werden mit Artikel vorgelesen
        if (k === 'wort' && o.wortart === 'nomen' && o.artikel) nimm(`${o.artikel} ${v}`, besetzung.erzaehler);
      } else geh(v, o);
    }
  };
  geh(inhalt, null);
  // Bild-Übungen: Wörter, Geschichten, Wegbeschreibungen, Gespräche
  if (inhalt?.bildwelt) for (const t of bildTexte(inhalt)) {
    if (t.zeilen) { const rollen = besetze(t.zeilen); for (const z of t.zeilen) nimm(z.text, stimmeFuer(rollen.get(z.rolle ?? 0), besetzung)); } else nimm(t.text, besetzung.erzaehler);
  }
  return [...plan.values()];
}

// ---- Dateiname einer vorab erzeugten Aufnahme ----
export const AUSGABE = 'a1'; // ändern, wenn alle Aufnahmen neu erzeugt werden sollen (anderes Modell, anderer Klang)
// Stimme + Tempo-Marke (z. B. „1.00“ oder „0.85L“) + Text → 16 Hex-Zeichen (SHA-256, gekürzt)
export async function schluessel(text, sid, m) {
  const daten = new TextEncoder().encode(`${AUSGABE}|${sid}|${m}|${sauber(text)}`);
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', daten));
  let s = ''; for (let i = 0; i < 8; i++) s += h[i].toString(16).padStart(2, '0');
  return s;
}
