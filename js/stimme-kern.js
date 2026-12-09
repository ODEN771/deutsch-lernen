// Kern der KI-Stimmen: Supertonic 3 (offene Gewichte, Deutsch, 44,1 kHz) mit ONNX Runtime.
// Portierung der offiziellen web/helper.js – ohne Aussprache-Modul: der Text geht direkt als Unicode ins Modell.
// Läuft im Hintergrund-Thread (neuro-worker.js), im Audio-Studio und in den Tests (Node).
import { sprechtext, saetze } from './sprechtext.js';

export const SPRACHE = 'de';
// Grundtempo: der Standard des Modells (1,05) ist für Lernende zu schnell. 0,72 entspricht einem ruhigen,
// freundlichen Gespräch (ca. 3,5 Silben pro Sekunde). Kurze Sätze spricht das Modell von sich aus schneller:
// sie werden etwas stärker gebremst, damit einzelne Wörter und kurze Fragen deutlich bleiben.
// Tempo je Stimme (1 = so schnell, wie das Modell von sich aus spricht – das ist zügiges Muttersprachler-Tempo).
// Eingemessen am Satz „Wie ist Ihr Name, bitte?“: jede Stimme braucht dafür etwa 1,8–2,0 Sekunden (ruhiges Lerntempo).
export const GRUNDTEMPO = 0.63;
export const STIMMEN_TEMPO = { F1: 0.643, F2: 0.627, F3: 0.69, F4: 0.62, F5: 0.646, M1: 0.60, M2: 0.59, M3: 0.623, M4: 0.62, M5: 0.666 };
export function tempoFuer(text, stimme, rate = 1) {
  // sehr kurze Texte (ein Wort, „Hallo!“) etwas zügiger: zu viel Zeit für wenig Text lässt das Modell Silben wiederholen
  const kurz = String(text).length < 14 ? 1.12 : 1;
  return Math.max(0.5, Math.min(1.5, (STIMMEN_TEMPO[stimme] || GRUNDTEMPO) * kurz * rate));
}
export const SCHRITTE = 5;
// Prüfung beim Vorab-Erzeugen (Audio-Studio): klingt ein Satz nicht sauber, wird er neu gesprochen – erst mit anderem
// Zufall, dann jeweils ein wenig zügiger. [Zufall, Tempo-Faktor]
export const VERSUCHE = [[0, 1], [1, 1], [2, 1.06], [3, 1.06], [4, 1.12], [5, 1.12], [6, 1.2], [7, 1.3]];

// Fester Zufall je Stimme und Text: derselbe Satz klingt bei jedem Abspielen gleich (stabile Länge, kein Zittern)
function saat(text) { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function zufall(a) { return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Text → Zeichen-IDs (wie UnicodeProcessor.preprocessText in helper.js)
export function vorbereiten(text) {
  let t = String(text).normalize('NFKD');
  const ers = { '–': '-', '‑': '-', '—': '-', _: ' ', '“': '"', '”': '"', '‘': "'", '’': "'", '´': "'", '`': "'", '[': ' ', ']': ' ', '|': ' ', '/': ' ', '#': ' ', '→': ' ', '←': ' ' };
  for (const [k, v] of Object.entries(ers)) t = t.replaceAll(k, v);
  t = t.replace(/[♥☆♡©\\]/g, '').replace(/ ([,.!?;:'])/g, '$1');
  while (t.includes('""')) t = t.replace('""', '"');
  while (t.includes("''")) t = t.replace("''", "'");
  t = t.replace(/\s+/g, ' ').trim();
  if (!/[.!?;:,'"')\]}…»]$/.test(t)) t += '.';
  return `<${SPRACHE}>${t}</${SPRACHE}>`;
}

export class Kern {
  // teile: { cfg, indexer, dp, enc, est, voc } – vier ONNX-Sitzungen, tts.json und unicode_indexer.json
  constructor(ort, teile) {
    Object.assign(this, teile); this.ort = ort;
    this.sr = this.cfg.ae.sample_rate;
    this.chunk = this.cfg.ae.base_chunk_size * this.cfg.ttl.chunk_compress_factor;
    this.dim = this.cfg.ttl.latent_dim * this.cfg.ttl.chunk_compress_factor;
  }
  // Stimme (voice_styles/F1.json …) in Tensoren umwandeln
  stil(j) {
    const T = this.ort.Tensor;
    return { ttl: new T('float32', Float32Array.from(j.style_ttl.data.flat(Infinity)), j.style_ttl.dims), dp: new T('float32', Float32Array.from(j.style_dp.data.flat(Infinity)), j.style_dp.dims) };
  }
  // Ein Satz (schon ausgeschrieben) → rohe Samples. tempo > 1 schneller, < 1 langsamer: das Modell spricht selbst anders,
  // nichts wird gedehnt oder in der Tonhöhe verschoben.
  async satz(text, stil, { tempo = GRUNDTEMPO, schritte = SCHRITTE, schluessel = '' } = {}) {
    const T = this.ort.Tensor, s = vorbereiten(text), n = s.length;
    const ids = new BigInt64Array(n);
    for (let i = 0; i < n; i++) { const c = s.codePointAt(i); ids[i] = BigInt(c < this.indexer.length ? this.indexer[c] : -1); }
    const textIds = new T('int64', ids, [1, n]), textMask = new T('float32', new Float32Array(n).fill(1), [1, 1, n]);
    const dauer = (await this.dp.run({ text_ids: textIds, style_dp: stil.dp, text_mask: textMask })).duration.data[0] / tempo;
    const textEmb = (await this.enc.run({ text_ids: textIds, style_ttl: stil.ttl, text_mask: textMask })).text_emb;
    const wavLen = Math.floor(dauer * this.sr), L = Math.max(1, Math.floor((wavLen + this.chunk - 1) / this.chunk));
    const r = zufall(saat(schluessel + '|' + s));
    let xt = new Float32Array(this.dim * L);
    for (let i = 0; i < xt.length; i++) xt[i] = Math.sqrt(-2 * Math.log(Math.max(1e-4, r()))) * Math.cos(2 * Math.PI * r());
    const latentMask = new T('float32', new Float32Array(L).fill(1), [1, 1, L]), total = new T('float32', Float32Array.from([schritte]), [1]);
    for (let k = 0; k < schritte; k++) {
      const aus = await this.est.run({ noisy_latent: new T('float32', xt, [1, this.dim, L]), text_emb: textEmb, style_ttl: stil.ttl, latent_mask: latentMask, text_mask: textMask,
        current_step: new T('float32', Float32Array.from([k]), [1]), total_step: total });
      xt = Float32Array.from(aus.denoised_latent.data);
    }
    const wav = (await this.voc.run({ latent: new T('float32', xt, [1, this.dim, L]) })).wav_tts.data;
    return Float32Array.from(wav.subarray ? wav.subarray(0, Math.min(wav.length, wavLen)) : wav);
  }
}

// ---- Nachbearbeitung ----
// Stille am Anfang/Ende abschneiden und Pausen mitten im Satz auf höchstens 0,3 s kürzen
export function straffen(x, sr, maxPause = 0.3) {
  let pk = 0; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > pk) pk = a; }
  if (!pk) return x;
  const F = Math.round(sr * 0.01), grenze = pk * 0.02, still = [];
  for (let s = 0; s < x.length; s += F) { let m = 0; for (let i = s; i < Math.min(x.length, s + F); i++) { const a = Math.abs(x[i]); if (a > m) m = a; } still.push(m < grenze); }
  let a = still.indexOf(false), e = still.lastIndexOf(false);
  if (a < 0) return x;
  a = Math.max(0, a - 3); e = Math.min(still.length - 1, e + 8);
  const teile = [], max = Math.round(maxPause / 0.01); let lauf = 0;
  for (let f = a; f <= e; f++) {
    if (still[f]) { lauf++; if (lauf > max) continue; } else lauf = 0;
    teile.push(x.subarray(f * F, Math.min(x.length, (f + 1) * F)));
  }
  const out = new Float32Array(teile.reduce((n, t) => n + t.length, 0)); let o = 0;
  for (const t of teile) { out.set(t, o); o += t.length; }
  return out;
}
// Biquad-Filter (Audio-EQ-Cookbook)
function biquad(x, sr, typ, f0, q, db = 0) {
  const A = 10 ** (db / 40), w = 2 * Math.PI * f0 / sr, c = Math.cos(w), sn = Math.sin(w), al = sn / (2 * q);
  let b0, b1, b2, a0, a1, a2;
  if (typ === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (typ === 'hs') { const k = 2 * Math.sqrt(A) * al; b0 = A * ((A + 1) + (A - 1) * c + k); b1 = -2 * A * ((A - 1) + (A + 1) * c); b2 = A * ((A + 1) + (A - 1) * c - k); a0 = (A + 1) - (A - 1) * c + k; a1 = 2 * ((A - 1) - (A + 1) * c); a2 = (A + 1) - (A - 1) * c - k; }
  else { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const y = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = y; x[i] = y; }
}
// Sanfter Klang: kein Dröhnen im Bass, etwas weniger „dicke“ Tiefmitten, keine scharfen Höhen
export function weich(x, sr) {
  biquad(x, sr, 'hp', 90, 0.707);
  biquad(x, sr, 'pk', 220, 0.9, -2.5);
  biquad(x, sr, 'pk', 3200, 1.0, 1);
  biquad(x, sr, 'hs', 8000, 0.707, -3);
}
// Gleiche Lautstärke für alle Stimmen: mittlere Lautstärke der gesprochenen Teile auf einen festen Wert (-20 dBFS)
export function lautheit(x, sr, ziel = 0.1) {
  const F = Math.round(sr * 0.02); let sum = 0, n = 0, spitze = 0;
  const rms = [];
  for (let s = 0; s + F <= x.length; s += F) { let q = 0; for (let i = s; i < s + F; i++) q += x[i] * x[i]; rms.push(Math.sqrt(q / F)); }
  const max = Math.max(1e-9, ...rms);
  for (const r of rms) if (r > max * 0.1) { sum += r * r; n++; }
  for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > spitze) spitze = a; }
  if (!n || !spitze) return x;
  const g = Math.min(ziel / Math.sqrt(sum / n), 0.89 / spitze);
  for (let i = 0; i < x.length; i++) x[i] *= g;
  return x;
}
export function blenden(x, sr, ms = 12) {
  const f = Math.min(x.length >> 1, Math.round(sr * ms / 1000));
  for (let i = 0; i < f; i++) { const g = 0.5 - 0.5 * Math.cos(Math.PI * i / f); x[i] *= g; x[x.length - 1 - i] *= g; }
  return x;
}
export function wavDatei(x, sr) {
  const n = x.length, buf = new ArrayBuffer(44 + n * 2), d = new DataView(buf);
  const w = (p, s) => { for (let i = 0; i < s.length; i++) d.setUint8(p + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) d.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), true);
  return buf;
}

// Langsamer Modus: Sprechpausen im Satz (Kommas, Atempausen) verlängern – wie ein Mensch, der deutlich und ruhig spricht.
// Die Wörter selbst bleiben unverändert: nichts wird gedehnt.
export function pausenDehnen(x, sr, faktor = 2.2, hoechstens = 0.45) {
  let pk = 0; for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > pk) pk = a; }
  if (!pk) return x;
  const F = Math.round(sr * 0.01), grenze = pk * 0.025, n = Math.floor(x.length / F), still = [];
  for (let f = 0; f < n; f++) { let m = 0; for (let i = f * F; i < (f + 1) * F; i++) { const a = Math.abs(x[i]); if (a > m) m = a; } still.push(m < grenze); }
  const teile = []; let f = 0;
  while (f < n) {
    let e = f; while (e < n && still[e] === still[f]) e++;
    teile.push(x.subarray(f * F, e === n ? x.length : e * F));
    // nur echte Pausen (ab 0,09 s) mitten im Satz verlängern, nicht die kurzen Verschlusslaute (p, t, k)
    if (still[f] && f > 0 && e < n && (e - f) >= 9) {
      const jetzt = (e - f) * 0.01, ziel = Math.min(hoechstens, jetzt * faktor);
      if (ziel > jetzt) teile.push(new Float32Array(Math.round((ziel - jetzt) * sr)));
    }
    f = e;
  }
  const out = new Float32Array(teile.reduce((a, t) => a + t.length, 0)); let o = 0;
  for (const t of teile) { out.set(t, o); o += t.length; }
  return out;
}
// Pause nach einem Satz: ca. 0,3 s, nach Frage/Ausruf etwas länger; im langsamen Modus deutlich länger
const pauseNach = (satz, langsam) => (/[?!]["')»]*$/.test(satz) ? 0.36 : 0.3) * (langsam ? 2 : 1);

// Ganzen Text sprechen: erst ausschreiben, dann Satz für Satz erzeugen. Rückgabe: fertige Samples (Float32Array).
// rate: 1 = normal, kleiner = langsamer (das Modell spricht selbst langsamer). langsam: zusätzlich längere Pausen (🐢).
// stimme: 'F1' … 'M5' (für den Tempo-Ausgleich und den festen Zufall).
export async function sprich(kern, text, stil, { rate = 1, langsam = false, stimme = '', schritte = SCHRITTE, beiSatz, pruefer, beiMangel } = {}) {
  const teile = saetze(text).map(sprechtext).filter((t) => /[\p{L}\d]/u.test(t));
  if (!teile.length) return new Float32Array(Math.round(kern.sr * 0.05));
  const stuecke = [];
  for (let i = 0; i < teile.length; i++) {
    beiSatz?.(i, teile.length);
    const mache = async ([zufall, faktor]) => straffen(await kern.satz(teile[i], stil, { tempo: tempoFuer(teile[i], stimme, rate) * faktor, schritte, schluessel: stimme + (zufall ? '#' + zufall : '') }), kern.sr);
    let x = await mache(VERSUCHE[0]);
    if (pruefer) {
      // pruefer(satz, samples) → Zahl der Fehler (0 = sauber). Der beste Versuch gewinnt.
      let best = x, fehler = await pruefer(teile[i], x);
      for (let v = 1; fehler > 0 && v < VERSUCHE.length; v++) { const y = await mache(VERSUCHE[v]), f = await pruefer(teile[i], y); if (f < fehler) { best = y; fehler = f; } }
      if (fehler > 0) beiMangel?.(teile[i], fehler);
      x = best;
    }
    if (langsam) x = pausenDehnen(x, kern.sr);
    stuecke.push(x);
    if (i < teile.length - 1) stuecke.push(new Float32Array(Math.round(kern.sr * pauseNach(teile[i], langsam))));
  }
  const x = new Float32Array(stuecke.reduce((a, s) => a + s.length, 0)); let o = 0;
  for (const s of stuecke) { x.set(s, o); o += s.length; }
  weich(x, kern.sr); lautheit(x, kern.sr); blenden(x, kern.sr);
  return x;
}
