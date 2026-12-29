// Wer spricht was mit welcher Stimme? Reine Funktionen ohne DOM – für die Seite (audio.js), das Audio-Studio und die Tests.
import { saetze } from './sprechtext.js';
import { bildTexte } from './bildwelt.js';

// ---- Männer- und Frauenrollen ----
// Rollenname → Geschlecht (Frau …/Herr …, -in-Formen, bekannte Vornamen). Unbekannte Rollen bekommen das Gegenteil des Partners.
const FRAUEN = new Set(['frau', 'lena', 'mia', 'elif', 'clara', 'nadia', 'ola', 'hanna', 'paula', 'ewa', 'aiko', 'svenja', 'seraina', 'ioana', 'anna', 'rania',
  'jule', 'sara', 'sarah', 'laura', 'julia', 'lisa', 'emma', 'sophie', 'maria', 'fatima', 'amina', 'leila', 'layla', 'yasmin', 'nora', 'eva', 'petra', 'sabine',
  'tina', 'praxis', 'durchsage', 'mutter', 'mama', 'oma', 'tochter', 'schwester', 'tante']);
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
  if (a === 'dr.' && w.length > 2 && /in$/.test(w[w.length - 1])) return 'frau'; // „Dr. Tiedemann, Phonetikerin“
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

// ---- Regie: wie klingt welcher Inhalt? ----
// Die Seite fragt immer nach „normal“ (Marke 1.00). Wie schnell und mit welcher Stimme eine Aufnahme wirklich gesprochen
// ist, entscheidet diese Regie beim Erzeugen: Anfänger langsam und deutlich, ab B2 natürliches Gesprächstempo.
export const TEMPO_NIVEAU = {
  wort: { A1: 1, A2: 1, B1: 1, B2: 1.05, C1: 1.05 },
  satz: { A1: 1, A2: 1.03, B1: 1.1, B2: 1.15, C1: 1.2 },
  dialog: { A1: 1, A2: 1.08, B1: 1.2, B2: 1.32, C1: 1.42 },
  erzaehlung: { A1: 1, A2: 1.05, B1: 1.12, B2: 1.22, C1: 1.3 },
};
// Erzählstimmen für ganze Texte: Geschichten warm wie ein Hörbuch, Sachtexte klar wie im Radio (feste Stimmen)
export const ERZAEHLER = { geschichte: 'F3', sachtext: 'M3' };
export const leseStimme = (niveau) => (/^(B2|C1|C2)$/.test(niveau) ? ERZAEHLER.sachtext : ERZAEHLER.geschichte);
// Feste Stimmen der Hauptfiguren (A2–C1): dieselbe Person klingt in jeder Lektion gleich
const FIGUREN = { karim: 'M5', jonas: 'M3', omar: 'M4', farid: 'M2', tobias: 'M1', moderator: 'M1', lena: 'F1', mia: 'F5', elif: 'F4', 'frau brandt': 'F2', moderatorin: 'F2', 'professorin winkler': 'F2', svenja: 'F3' };
// Gemessen mit Spracherkennung (12 Sätze je Stimme und Tempo): unter diesem Tempo verschluckt oder wiederholt eine Stimme
// in längeren Sätzen Wörter. Langsamer wird sie deshalb nicht gesprochen.
export const TEMPO_MIN = { F1: 1.08, F2: 1.3, F3: 0.95, F4: 1.05, F5: 1.08, M1: 1.3, M2: 1.3, M3: 1, M4: 1.1, M5: 0.95 };
const RUHIG = { frau: ['F5', 'F1', 'F3', 'F4', 'F2'], mann: ['M3', 'M4', 'M5', 'M1', 'M2'] }; // sichere Stimmen zuerst
// Rolle → Stimme, mit der wirklich gesprochen wird; in einem Gespräch hat jede Person eine eigene Stimme
export function regieStimmen(zeilen) {
  const rollen = besetze(zeilen), aus = new Map(), belegt = new Set();
  for (const n of rollen.keys()) { const f = FIGUREN[String(n).trim().toLowerCase()]; if (f && !belegt.has(f)) { aus.set(n, f); belegt.add(f); } }
  for (const [n, info] of rollen) {
    if (aus.has(n)) continue;
    const alle = RUHIG[info.g], start = [...String(n)].reduce((a, c) => a + c.charCodeAt(0), 0) % 3; // Nebenfiguren: über den Namen gewählt, also immer gleich
    const f = alle.map((_, i) => alle[(start + i) % alle.length]).find((x) => !belegt.has(x)) || alle[start];
    aus.set(n, f); belegt.add(f);
  }
  return aus;
}
// Gespräche dieser Niveaus sind mit ElevenLabs-Stimmen aufgenommen (Zuordnung: tools/stimmen-elevenlabs.json). Ihre Stimmen heißen
// 'M5e' statt 'M5', damit sie sich nie mit den älteren Aufnahmen mischen; fehlt eine Aufnahme, gilt die Grundstimme 'M5'.
export const STUDIO_NIVEAUS = new Set(['A2']);
export const grundStimme = (sid) => String(sid ?? '').replace(/e$/, '') || sid;
// Lektionen ab A2: jeder Gesprächszeile ihre feste Stimme mitgeben (z.sid). Die Seite (js/content.js) und das Audio-Studio
// rufen beide diese Funktion auf – so passt die Aufnahme immer zur Person, auch bei Sätzen, die in mehreren Lektionen vorkommen.
export const istGespraech = (o) => Array.isArray(o) && o.length > 0 && o.every((x) => x && typeof x === 'object' && 'rolle' in x && typeof (x.text ?? x.de) === 'string');
export function mitStimmen(l) {
  if (!l?.wortschatz || !l.niveau || l.niveau === 'A1') return l;
  const e = STUDIO_NIVEAUS.has(l.niveau) ? 'e' : '';
  const geh = (o) => {
    if (istGespraech(o)) { const s = regieStimmen(o); for (const x of o) x.sid = s.get(x.rolle ?? 0) + e; return; }
    if (Array.isArray(o)) { o.forEach(geh); return; }
    if (!o || typeof o !== 'object') return;
    if (o.typ === 'rollenspiel' && o.knoten) o.stimmen = Object.fromEntries([...regieStimmen([{ rolle: o.figur, text: '' }, { rolle: 'ich', text: '' }])].map(([n, s]) => [n, s + e]));
    Object.values(o).forEach(geh);
  };
  geh(l); return l;
}
// Rollenspiel (t) als Zwei-Personen-Gespräch: Figur und Lernende/r
export const rollenspielZeilen = (t, text, ich = '') => [{ rolle: t.figur, text, sid: t.stimmen?.[t.figur] }, { rolle: 'ich', text: ich, sid: t.stimmen?.ich }];
export const absaetze = (text) => String(text).split(/\n+/).map((x) => x.trim()).filter(Boolean);

// ---- Abschnitte und Tempo ----
// Der erste Satz allein (damit das Sprechen schnell beginnt), danach Gruppen bis ~200 Zeichen.
export function stuecke(t) {
  const out = []; let cur = '';
  for (const x of saetze(t)) { if (!out.length && !cur) { out.push(x); continue; } if (cur && (cur + ' ' + x).length > 200) { out.push(cur); cur = x; } else cur = cur ? cur + ' ' + x : x; }
  if (cur) out.push(cur);
  const laut = out.filter((x) => /[\p{L}\p{N}]/u.test(x)); // Stücke nur aus Emojis/Zeichen nicht vorlesen
  return laut.length ? laut : [String(t)];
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
  const niveau = inhalt?.wortschatz && inhalt?.niveau; // Regie nur für Lektionen (Grundkurs und Prüfungen bleiben unverändert)
  mitStimmen(inhalt);
  const nimm = (text, sid, art = 'satz') => {
    if (typeof text !== 'string' || !/\p{L}/u.test(text) || /[؀-ۿ]/.test(text)) return;
    for (const teil of stuecke(sauber(text))) for (const r of raten) { const m = marke(tempo(r)), k = `${sid}|${m}|${teil}`; if (plan.has(k)) continue;
      const t = tempo(r); if (niveau) { t.rate = Math.round(t.rate * (TEMPO_NIVEAU[art][niveau] || 1) * 100) / 100; if (teil.length > 30) t.rate = Math.max(t.rate, TEMPO_MIN[sid] || 1); }
      plan.set(k, { text: teil, sid, marke: m, ...t, art }); }
  };
  const gespraech = (zeilen) => {
    const rollen = besetze(zeilen);
    for (const z of zeilen) nimm(z.text, grundStimme(z.sid) || stimmeFuer(rollen.get(z.rolle ?? 0), besetzung), 'dialog');
  };
  const geh = (o, eltern) => {
    if (Array.isArray(o)) {
      // Gespräch: Liste von Zeilen mit Rolle
      if (istGespraech(o)) {
        gespraech(o.map((x) => ({ rolle: x.rolle, text: x.text ?? x.de, sid: x.sid })));
        return;
      }
      // Tabelle im Grundkurs: Zellen der Spalten, die vorgelesen werden
      if (eltern?.typ === 'tabelle' && Array.isArray(eltern.audio) && o === eltern.zeilen) { for (const z of o) for (const i of eltern.audio) nimm(String(z[i] ?? '').replace(/\(.*?\)/g, ''), besetzung.erzaehler); return; }
      for (const x of o) geh(x, eltern);
      return;
    }
    if (!o || typeof o !== 'object') return;
    if (o.typ === 'rollenspiel' && o.knoten) for (const kn of Object.values(o.knoten)) {
      gespraech(rollenspielZeilen(o, kn.text));
      for (const x of kn.optionen || []) if (x.weiter) gespraech(rollenspielZeilen(o, '', x.text));
    }
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === 'string') {
        if (!EINZEL.has(k)) continue;
        nimm(v, besetzung.erzaehler, k === 'wort' || k === 'laut' ? 'wort' : 'satz');
        // Nomen werden mit Artikel vorgelesen
        if (k === 'wort' && o.wortart === 'nomen' && o.artikel) nimm(`${o.artikel} ${v}`, besetzung.erzaehler, 'wort');
      } else geh(v, o);
    }
  };
  // Zuerst Gespräche und ganze Texte, danach einzelne Wörter und Sätze
  if (niveau) {
    geh(inhalt.hoeren, inhalt); geh(inhalt.sprechen, inhalt);
    const lies = (text, sid) => absaetze(text || '').forEach((a) => nimm(a, sid, 'erzaehlung'));
    lies(inhalt.story?.text, ERZAEHLER.geschichte); lies(inhalt.landeskunde?.text, ERZAEHLER.sachtext);
    for (const t of inhalt.lesen || []) lies(t.text, leseStimme(niveau));
    const kb = (o) => { if (Array.isArray(o)) o.forEach(kb); else if (o && typeof o === 'object') { if (o.art === 'text' && typeof o.text === 'string') lies(o.text, leseStimme(niveau)); Object.values(o).forEach(kb); } };
    kb(inhalt.kursbuch);
  }
  geh(inhalt, null);
  // Bild-Übungen: Wörter, Geschichten, Wegbeschreibungen, Gespräche
  if (inhalt?.bildwelt) for (const t of bildTexte(inhalt)) {
    if (t.zeilen) gespraech(t.zeilen); else nimm(t.text, besetzung.erzaehler);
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
