// KI-Stimmen im Hintergrund-Thread: Supertonic 3 (Supertone Inc., offene Gewichte, Lizenz BigScience OpenRAIL-M) mit ONNX Runtime direkt im Browser.
// Kein Aussprache-Modul nötig. Die vier Modellteile bleiben geladen; jede Anfrage liefert eine fertige WAV-Datei
// (Sätze einzeln berechnet, natürliche Pausen, gleiche Lautstärke, sanfter Klang).
import { Kern, sprich, wavDatei } from './stimme-kern.js';

const T = (k, d) => (self.__TEST_QUELLEN || {})[k] || d; // nur für automatische Tests
const ORT_VERSION = '1.22.0';
const ORT_QUELLEN = [`https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/ort.wasm.min.mjs`, `https://unpkg.com/onnxruntime-web@${ORT_VERSION}/dist/ort.wasm.min.mjs`];
const ORT_WASM = [`https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/`, `https://unpkg.com/onnxruntime-web@${ORT_VERSION}/dist/`];
// Modell: verkleinerte Fassung aus dem sherpa-onnx-Projekt (ca. 145 MB statt 400 MB). Feste Versionsstände,
// damit sich nichts unbemerkt ändert. Andere int8-Fassungen nutzen „ConvInteger“ – das kann der Browser nicht ausführen.
const HF_M = 'https://huggingface.co/csukuangfj2/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/resolve/cca5a0e6c96e1d2c720986bf7e75fcc81dee3ae4/';
const HF_S = 'https://huggingface.co/Supertone/supertonic-3/resolve/3cadd1ee6394adea1bd021217a0e650ede09a323/'; // Original: Einstellungen, Zeichentabelle, Stimmen
// [Name im Speicher, Adresse, Größe in Bytes (für die Fortschrittsanzeige)]
const TEILE = [
  ['tts.json', HF_S + 'onnx/tts.json', 8253],
  ['unicode_indexer.json', HF_S + 'onnx/unicode_indexer.json', 277676],
  ['duration_predictor.onnx', HF_M + 'duration_predictor.int8.onnx', 3700147],
  ['text_encoder.onnx', HF_M + 'text_encoder.int8.onnx', 36416150],
  ['vector_estimator.onnx', HF_M + 'vector_estimator.int8.onnx', 78400833],
  ['vocoder.onnx', HF_M + 'vocoder.int8.onnx', 25991073],
];
const STIL = (s) => [`stimme-${s}.json`, HF_S + `voice_styles/${s}.json`, 292000];
const CACHE = 'ki-stimmen-v2', ALTE_CACHES = ['ki-stimmen-v1'];
const SCHLUESSEL = 'https://ki-stimmen.lokal/'; // fester Cache-Schlüssel, unabhängig von der Quelle

let ort = null, kern = null, kernLaeuft = null;
const stile = new Map();
const adresse = ([name, url]) => (T('basis') ? T('basis') + name : url);

async function laufzeit() {
  if (ort) return ort;
  const quellen = T('ort', ORT_QUELLEN); let letzter = null;
  for (let i = 0; i < quellen.length; i++) {
    try {
      const m = await import(quellen[i]); ort = m.InferenceSession ? m : m.default;
      if (ort.env?.wasm) {
        ort.env.wasm.wasmPaths = T('wasm', ORT_WASM[Math.min(i, ORT_WASM.length - 1)]);
        ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
      }
      return ort;
    } catch (e) { letzter = e; ort = null; }
  }
  throw letzter || new Error('Laufzeit nicht geladen');
}

// ---- Speicher: Cache-Speicher des Browsers (bleibt offline verfügbar) ----
async function istDa(teil) { return !!(await (await caches.open(CACHE)).match(SCHLUESSEL + teil[0])); }
async function holen(teil, beiBytes) {
  const c = await caches.open(CACHE), da = await c.match(SCHLUESSEL + teil[0]);
  if (da) { beiBytes?.(teil[2]); return da.arrayBuffer(); }
  const r = await fetch(adresse(teil)); if (!r.ok) throw new Error(`Download ${teil[0]}: ${r.status}`);
  const stuecke = []; let n = 0;
  if (r.body?.getReader) { const l = r.body.getReader(); for (;;) { const { done, value } = await l.read(); if (done) break; stuecke.push(value); n += value.length; beiBytes?.(Math.min(n, teil[2])); } } else { stuecke.push(new Uint8Array(await r.arrayBuffer())); }
  const blob = new Blob(stuecke);
  if (blob.size < 100) throw new Error(`Download ${teil[0]}: leer`);
  try { await c.put(SCHLUESSEL + teil[0], new Response(blob, { headers: { 'content-length': String(blob.size) } })); } catch { /* Speicher voll: diesmal nur im Arbeitsspeicher */ }
  beiBytes?.(teil[2]);
  return blob.arrayBuffer();
}
const alsJson = async (teil) => JSON.parse(new TextDecoder().decode(await holen(teil)));

async function starteKern() {
  if (kern) return kern;
  return (kernLaeuft ||= (async () => {
    const o = await laufzeit();
    const opt = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
    const sitzung = async (i) => o.InferenceSession.create(new Uint8Array(await holen(TEILE[i])), opt);
    const [cfg, indexer] = [await alsJson(TEILE[0]), await alsJson(TEILE[1])];
    // nacheinander laden: spart Arbeitsspeicher auf dem Handy
    const dp = await sitzung(2), enc = await sitzung(3), est = await sitzung(4), voc = await sitzung(5);
    kern = new Kern(o, { cfg, indexer, dp, enc, est, voc });
    return kern;
  })().catch((e) => { kernLaeuft = null; throw e; }));
}
async function stil(name) {
  if (!/^[FM][1-5]$/.test(name)) throw new Error('Unbekannte Stimme: ' + name);
  if (!stile.has(name)) stile.set(name, (await starteKern()).stil(await alsJson(STIL(name))));
  return stile.get(name);
}

async function arbeite({ id, typ, ...a }) {
  try {
    if (typ === 'status') {
      let da = true; for (const t of TEILE) if (!(await istDa(t))) { da = false; break; }
      const alt = []; for (const n of ALTE_CACHES) if (await caches.has(n)) alt.push(n);
      postMessage({ id, ok: true, da, alt });
    } else if (typ === 'laden') {
      const stimmen = a.stimmen || [], alle = [...TEILE, ...stimmen.map(STIL)], gesamt = alle.reduce((s, t) => s + t[2], 0), stand = new Map();
      const melde = () => postMessage({ id, anteil: Math.min(1, [...stand.values()].reduce((s, x) => s + x, 0) / gesamt) });
      // zwei Dateien gleichzeitig: schneller, ohne das Netz zu überlasten
      let i = 0; const laeufer = async () => { while (i < alle.length) { const t = alle[i++]; await holen(t, (n) => { stand.set(t[0], n); melde(); }); } };
      await Promise.all([laeufer(), laeufer()]);
      await starteKern();
      postMessage({ id, ok: true });
    } else if (typ === 'sprich') {
      const k = await starteKern(), s = await stil(a.stimme);
      const x = await sprich(k, a.text, s, { rate: a.rate || 1, langsam: !!a.langsam, stimme: a.stimme });
      if (a.roh) postMessage({ id, ok: true, pcm: x, sr: k.sr }, [x.buffer]);
      else postMessage({ id, ok: true, wav: new Blob([wavDatei(x, k.sr)], { type: 'audio/wav' }), dauer: x.length / k.sr });
    } else if (typ === 'aufraeumen') {
      for (const n of ALTE_CACHES) await caches.delete(n);
      try { await (await navigator.storage.getDirectory()).removeEntry('piper', { recursive: true }); } catch { /* egal */ }
      postMessage({ id, ok: true });
    } else if (typ === 'loeschen') {
      await caches.delete(CACHE); for (const n of ALTE_CACHES) await caches.delete(n);
      kern = null; kernLaeuft = null; stile.clear();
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
