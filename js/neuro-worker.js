// KI-Stimmen im Hintergrund-Thread: Piper-Stimmen (Open Source) mit ONNX Runtime direkt im Browser.
// Eigene Ausführung statt Fertig-Paket: Modell und Aussprache-Modul bleiben geladen (ca. 0,4 s statt 2–5 s pro Satz),
// natürliche Pausen zwischen Sätzen, einheitliche Lautstärke, langsames Sprechen ohne Verzerrung.
const T = (k, d) => (self.__TEST_QUELLEN || {})[k] || d; // nur für automatische Tests
const ORT_QUELLEN = ['https://esm.sh/onnxruntime-web@1.18.0', 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/+esm'];
const ORT_WASM = 'https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/';
const PHON_QUELLEN = ['https://esm.sh/@diffusionstudio/vits-web@1.0.3/dist/piper-DeOu3H9E.js', 'https://cdn.jsdelivr.net/npm/@diffusionstudio/vits-web@1.0.3/dist/piper-DeOu3H9E.js'];
const PHON_WASM = 'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize';
const HF = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/';
const CACHE = 'ki-stimmen-v1';

let ort = null, phon = null, phonOk = null;
const sitzungen = new Map();
const url = (pfad) => T('hf', HF) + pfad;

async function erstesModul(quellen) {
  let letzter = null;
  for (const q of quellen) { try { return await import(q); } catch (e) { letzter = e; } }
  throw letzter || new Error('Modul nicht geladen');
}
async function laufzeit() {
  if (ort) return ort;
  const m = await erstesModul(T('ort', ORT_QUELLEN)); ort = m.InferenceSession ? m : m.default;
  if (ort.env?.wasm) {
    ort.env.wasm.wasmPaths = ORT_WASM;
    ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
  }
  return ort;
}
async function aussprache() {
  if (phon) return phon;
  const m = await erstesModul(T('phon', PHON_QUELLEN));
  phon = await m.createPiperPhonemize({
    print: (l) => { try { phonOk?.(JSON.parse(l).phoneme_ids); } catch { /* egal */ } },
    printErr: () => {},
    locateFile: (l) => (l.endsWith('.wasm') ? PHON_WASM + '.wasm' : l.endsWith('.data') ? PHON_WASM + '.data' : l),
  });
  return phon;
}
const phoneme = (text, sprache) => new Promise((ok, nein) => {
  phonOk = ok;
  try { phon.callMain(['-l', sprache, '--input', JSON.stringify([{ text }]), '--espeak_data', '/espeak-ng-data']); } catch (e) { nein(e); }
  setTimeout(() => nein(new Error('Aussprache: keine Antwort')), 5000);
});

// ---- Speicher: Cache-Speicher des Browsers (überall verfügbar); ältere Downloads (OPFS) werden übernommen ----
async function ausOpfs(datei) {
  try { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle('piper'); return await (await d.getFileHandle(datei)).getFile(); } catch { return null; }
}
async function istDa(pfad) {
  const c = await caches.open(CACHE);
  return !!(await c.match(url(pfad))) || !!(await ausOpfs(pfad.split('/').pop()));
}
async function holen(pfad, beiFortschritt) {
  const c = await caches.open(CACHE);
  const da = await c.match(url(pfad)); if (da) return da.blob();
  const alt = await ausOpfs(pfad.split('/').pop());
  if (alt && alt.size > 1000) { try { await c.put(url(pfad), new Response(alt)); } catch { /* egal */ } return alt; }
  const r = await fetch(url(pfad)); if (!r.ok) throw new Error(`Download ${r.status}`);
  const gesamt = +r.headers.get('content-length') || 0; const teile = []; let geladen = 0;
  const leser = r.body.getReader();
  for (;;) { const { done, value } = await leser.read(); if (done) break; teile.push(value); geladen += value.length; if (gesamt) beiFortschritt?.(geladen / gesamt); }
  const blob = new Blob(teile);
  try { await c.put(url(pfad), new Response(blob)); } catch { /* Speicher voll: diesmal nur im Arbeitsspeicher */ }
  return blob;
}
async function sitzung(pfad) {
  if (sitzungen.has(pfad)) return sitzungen.get(pfad);
  const [o, cfgBlob] = await Promise.all([laufzeit(), holen(pfad + '.json')]);
  const cfg = JSON.parse(await cfgBlob.text());
  const modell = await (await holen(pfad)).arrayBuffer();
  const s = { sess: await o.InferenceSession.create(modell), cfg };
  sitzungen.set(pfad, s);
  return s;
}

// ---- Sprechen ----
// Text in Sätze teilen (nichts geht verloren), jeden Satz einzeln berechnen, dazwischen natürliche Pausen
const saetze = (t) => (String(t).match(/[^.!?…]+[.!?…]*["“”»)]?\s*|[.!?…]+/g) || [String(t)]).map((x) => x.trim()).filter(Boolean);
async function sprich({ text, pfad, sid = 0, laenge = 1 }) {
  const [{ sess, cfg }] = await Promise.all([sitzung(pfad), aussprache()]);
  const sr = cfg.audio.sample_rate, stuecke = [];
  const teile = saetze(text);
  for (let i = 0; i < teile.length; i++) {
    const ids = await phoneme(teile[i], cfg.espeak.voice);
    const feeds = {
      input: new ort.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
      input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]),
      // Werte des Modells selbst (für die Mehrsprecher-Stimmen 0,333): höhere Werte machen manche Stimmen
      // unruhig – lange Pausen, gedehnte Wörter, Nuscheln. laenge > 1 = langsamer, ohne die Tonhöhe zu verändern
      // noise_w klein = gleichmäßiger Sprechrhythmus ohne plötzliche Dehnungen
      scales: new ort.Tensor('float32', Float32Array.from([cfg.inference?.noise_scale ?? 0.333, (cfg.inference?.length_scale || 1) * laenge, Math.min(0.2, cfg.inference?.noise_w ?? 0.2)]), [3]),
    };
    if (Object.keys(cfg.speaker_id_map || {}).length) feeds.sid = new ort.Tensor('int64', BigInt64Array.from([BigInt(sid)]), [1]);
    stuecke.push(straffen((await sess.run(feeds)).output.data, sr));
    if (i < teile.length - 1) stuecke.push(new Float32Array(Math.round(sr * (/[?!]["“”»)]?$/.test(teile[i]) ? 0.38 : 0.3) * Math.min(1.4, Math.max(1, laenge)))));
  }
  return wav(stuecke, sr);
}
// Stille am Anfang/Ende abschneiden und zu lange Pausen mitten im Satz kürzen (max. 0,3 s)
function straffen(x, sr) {
  let pk = 0; for (let i = 0; i < x.length; i++) pk = Math.max(pk, Math.abs(x[i]));
  if (!pk) return x;
  const F = Math.round(sr * 0.01), grenze = pk * 0.02, still = [];
  for (let s = 0; s < x.length; s += F) { let m = 0; for (let i = s; i < Math.min(x.length, s + F); i++) m = Math.max(m, Math.abs(x[i])); still.push(m < grenze); }
  let a = still.indexOf(false), e = still.lastIndexOf(false);
  if (a < 0) return x;
  a = Math.max(0, a - 4); e = Math.min(still.length - 1, e + 6);
  const teile = []; let lauf = 0, maxPause = 30;
  for (let f = a; f <= e; f++) {
    if (still[f]) { lauf++; if (lauf > maxPause) continue; } else lauf = 0;
    teile.push(x.subarray(f * F, Math.min(x.length, (f + 1) * F)));
  }
  const out = new Float32Array(teile.reduce((n, t) => n + t.length, 0)); let o = 0;
  for (const t of teile) { out.set(t, o); o += t.length; }
  return out;
}
// Biquad-Filter (Audio-EQ-Cookbook)
function biquad(x, sr, typ, f0, q, dbGain = 0) {
  const A = 10 ** (dbGain / 40), w = 2 * Math.PI * f0 / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q);
  let b0, b1, b2, a0, a1, a2;
  if (typ === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (typ === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else { // Glocke (peaking)
    b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A;
  }
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const y = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = y; x[i] = y;
  }
}
// Weicher Klang: tiefes Brummen weg (Hochpass), weniger „dicke“ Tiefmitten, etwas mehr Klarheit, keine scharfen Höhen
function weich(x, sr) {
  biquad(x, sr, 'hp', 140, 0.707);
  biquad(x, sr, 'pk', 260, 1.0, -4);
  biquad(x, sr, 'pk', 3000, 1.0, 2);
  if (sr > 16000) biquad(x, sr, 'lp', 7500, 0.707);
}
// Zusammenfügen, sanft ein-/ausblenden und auf gleiche, angenehme Lautstärke bringen
function wav(stuecke, sr) {
  const n = stuecke.reduce((a, s) => a + s.length, 0); const x = new Float32Array(n); let o = 0;
  for (const s of stuecke) { x.set(s, o); o += s.length; }
  weich(x, sr);
  let spitze = 0; for (let i = 0; i < n; i++) { const a = Math.abs(x[i]); if (a > spitze) spitze = a; }
  const g = spitze > 0 ? 0.88 / spitze : 1, f = Math.min(n >> 1, Math.round(sr * 0.008));
  const buf = new ArrayBuffer(44 + n * 2), d = new DataView(buf);
  const w = (p, s) => { for (let i = 0; i < s.length; i++) d.setUint8(p + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, sr, true); d.setUint32(28, sr * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, 'data'); d.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    let v = x[i] * g; if (i < f) v *= i / f; else if (i > n - f) v *= (n - i) / f;
    d.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.round(v * 32767))), true);
  }
  return new Blob([buf], { type: 'audio/wav' });
}

async function arbeite({ id, typ, ...a }) {
  try {
    if (typ === 'status') {
      const da = []; for (const p of a.pfade) if (await istDa(p)) da.push(p);
      postMessage({ id, ok: true, da });
    } else if (typ === 'laden') {
      await holen(a.pfad + '.json');
      await holen(a.pfad, (x) => postMessage({ id, anteil: x }));
      await Promise.all([laufzeit(), aussprache()]);
      postMessage({ id, ok: true });
    } else if (typ === 'sprich') {
      postMessage({ id, ok: true, wav: await sprich(a) });
    } else if (typ === 'aufraeumen') {
      const c = await caches.open(CACHE);
      for (const p of a.pfade) { await c.delete(url(p)); await c.delete(url(p + '.json')); }
      try { await (await navigator.storage.getDirectory()).removeEntry('piper', { recursive: true }); } catch { /* egal */ }
      postMessage({ id, ok: true });
    } else if (typ === 'loeschen') {
      await caches.delete(CACHE); sitzungen.clear();
      try { await (await navigator.storage.getDirectory()).removeEntry('piper', { recursive: true }); } catch { /* egal */ }
      postMessage({ id, ok: true });
    } else throw new Error('Unbekannter Auftrag: ' + typ);
  } catch (e) {
    postMessage({ id, ok: false, fehler: String(e?.message || e).slice(0, 300) });
  }
}
let kette = Promise.resolve();
self.onmessage = ({ data }) => {
  if (data?.typ === 'test') { self.__TEST_QUELLEN = data.quellen; return; }
  kette = kette.then(() => arbeite(data));
};
