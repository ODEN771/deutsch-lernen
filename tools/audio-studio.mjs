#!/usr/bin/env node
// Audio-Studio für die Kommandozeile: erzeugt alle Aufnahmen der Kurstexte mit dem KI-Modell (Supertonic 3)
// und speichert sie als kleine MP3-Dateien (mono, 24 kHz, 32 kbit/s). Dasselbe kann die Seite #/besitzer → Audio-Studio
// im Browser; dieses Werkzeug ist schneller und läuft ohne Aufsicht.
//
//   npm install onnxruntime-node          (einmalig, in einem beliebigen Ordner; ffmpeg muss installiert sein)
//   node site/tools/audio-studio.mjs content-source-PRIVATE/inhalt-klar content-source-PRIVATE/audio-klar \
//        [--nur a1,grundlagen,pruefungen,einstufung,stolpersteine] [--raten 1,0.65] [--modell ORDNER] [--probe] [--pruefen] [--teil 1/2]
//   TRESOR_PASSWORT=… python3 site/tools/tresor.py audio content-source-PRIVATE/audio-klar
//
// --pruefen: jede Aufnahme wird von einer Spracherkennung gegengehört (pip install faster-whisper); klingt ein Satz nicht
//            sauber (Wort wiederholt oder verschluckt), wird er neu gesprochen. Dauert länger, lohnt sich aber.
// --teil 1/2: nur die erste Hälfte der Liste (für zwei Fenster gleichzeitig: --teil 1/2 und --teil 2/2).
// Schon vorhandene Aufnahmen werden übersprungen: nach neuen Lektionen einfach noch einmal starten.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const js = (n) => import(pathToFileURL(path.join(HIER, '..', 'js', n)).href);
const { Kern, sprich, wavDatei } = await js('stimme-kern.js');
const { sprechtext } = await js('sprechtext.js');
const { sprechplan, schluessel, VORAUSWAHL, KANDIDATEN_ALLE } = await js('sprechplan.js');

const arg = process.argv.slice(2), opt = (n, d) => { const i = arg.indexOf('--' + n); return i < 0 ? d : arg[i + 1]; };
const [klar, ziel] = arg.filter((a, i) => !a.startsWith('--') && !(arg[i - 1] || '').match(/^--(nur|raten|modell|teil|python|ohne|liste)$/));
if (!klar || !ziel) { console.error('Aufruf: node audio-studio.mjs <inhalt-klar> <audio-klar> [--nur a1,grundlagen,pruefungen] [--raten 1,0.65] [--modell ORDNER] [--probe]'); process.exit(1); }
const NUR = opt('nur', 'a1,a2,b1,b2,c1,grundlagen,pruefungen,einstufung,stolpersteine').split(','), RATEN = opt('raten', '1,0.65').split(',').map(Number);
const MODELL = opt('modell', path.join(os.homedir(), '.cache', 'deutsch-lernen-stimmen'));
// Hörproben für das Profil (Stimmen anhören, auch ohne geladenes Modell)
const PROBEN = { frau: 'Hallo! Schön, dass du da bist. Wie geht es dir heute?', mann: 'Hallo! Schön, dich kennenzulernen. Wie geht es dir?' };

// ---- Modell laden (einmalig aus dem Internet, ca. 145 MB) ----
const HF_M = 'https://huggingface.co/csukuangfj2/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/resolve/cca5a0e6c96e1d2c720986bf7e75fcc81dee3ae4/';
const HF_S = 'https://huggingface.co/Supertone/supertonic-3/resolve/3cadd1ee6394adea1bd021217a0e650ede09a323/';
const TEILE = { 'tts.json': HF_S + 'onnx/tts.json', 'unicode_indexer.json': HF_S + 'onnx/unicode_indexer.json', 'duration_predictor.onnx': HF_M + 'duration_predictor.int8.onnx',
  'text_encoder.onnx': HF_M + 'text_encoder.int8.onnx', 'vector_estimator.onnx': HF_M + 'vector_estimator.int8.onnx', 'vocoder.onnx': HF_M + 'vocoder.int8.onnx' };
async function datei(name, url) {
  const p = path.join(MODELL, name);
  if (!fs.existsSync(p) || fs.statSync(p).size < 100) {
    process.stderr.write(`Lade ${name} …\n`); fs.mkdirSync(MODELL, { recursive: true });
    const r = await fetch(url); if (!r.ok) throw new Error(`${name}: ${r.status}`);
    fs.writeFileSync(p, Buffer.from(await r.arrayBuffer()));
  }
  return p;
}
let ort;
try { ort = await import('onnxruntime-node'); } catch { console.error('Bitte zuerst installieren:  npm install onnxruntime-node'); process.exit(1); }
const json = async (n, u) => JSON.parse(fs.readFileSync(await datei(n, u), 'utf8'));
const sitz = async (n) => ort.InferenceSession.create(await datei(n, TEILE[n]), process.env.FAEDEN ? { intraOpNumThreads: +process.env.FAEDEN } : {});
const kern = new Kern(ort, { cfg: await json('tts.json', TEILE['tts.json']), indexer: await json('unicode_indexer.json', TEILE['unicode_indexer.json']),
  dp: await sitz('duration_predictor.onnx'), enc: await sitz('text_encoder.onnx'), est: await sitz('vector_estimator.onnx'), voc: await sitz('vocoder.onnx') });
const stile = new Map();
const stil = async (sid) => { if (!stile.has(sid)) stile.set(sid, kern.stil(await json(`stimme-${sid}.json`, HF_S + `voice_styles/${sid}.json`))); return stile.get(sid); };

// ---- Plan: alle Texte aus den Inhaltsdateien ----
const dateien = [];
const sammle = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) sammle(p); else if (e.name.endsWith('.json')) dateien.push(p); } };
sammle(klar);
dateien.sort(); // a1 vor a2 …: kommt ein Satz mehrfach vor, zählt das niedrigste Niveau
// --ohne DATEI: Liste (JSON) schon veröffentlichter Aufnahmen, die nicht noch einmal erzeugt werden
const OHNE = new Set(opt('ohne') ? JSON.parse(fs.readFileSync(opt('ohne'), 'utf8')) : []);
const plan = new Map();
for (const p of dateien) {
  const rel = path.relative(klar, p).split(path.sep), bereich = rel.length > 1 ? rel[0] : rel[0].replace(/\.json$/, '');
  if (!NUR.includes(bereich) && !NUR.includes('alles')) continue;
  for (const x of sprechplan(JSON.parse(fs.readFileSync(p, 'utf8')), VORAUSWAHL, RATEN)) { const k = `${x.sid}|${x.marke}|${x.text}`; if (!plan.has(k)) plan.set(k, x); }
}
for (const g of ['frau', 'mann']) for (const sid of KANDIDATEN_ALLE[g]) plan.set(`${sid}|probe`, { text: PROBEN[g], sid, marke: '1.00', rate: 1, langsam: false });
const liste = [...plan.values()];
const zeichen = liste.reduce((a, x) => a + x.text.length, 0);
console.log(`${liste.length} Aufnahmen geplant (${zeichen} Zeichen, ca. ${Math.round(zeichen / 12 / 60)} Minuten Ton) aus: ${NUR.join(', ')}`);
// --liste DATEI: Plan als JSON (für Berichte und die nachträgliche Hörprüfung)
if (opt('liste')) { for (const x of liste) x.k = await schluessel(x.text, x.sid, x.marke); fs.writeFileSync(opt('liste'), JSON.stringify(liste)); }
if (arg.includes('--probe')) process.exit(0);

// ---- Erzeugen und als MP3 speichern ----
const mp3 = (x, sr, p) => new Promise((ok, nein) => {
  const f = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(sr), '-ac', '1', '-i', '-', '-ar', '24000', '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '32k', p + '.teil.mp3']);
  f.on('error', nein); f.on('close', (c) => { if (c) return nein(new Error('ffmpeg ' + c)); fs.renameSync(p + '.teil.mp3', p); ok(); });
  f.stdin.end(Buffer.from(x.buffer, x.byteOffset, x.byteLength));
});
// ---- Gegenhören (--pruefen): Spracherkennung schreibt mit, was sie hört; verglichen wird Wort für Wort ----
let pruefer, mangel = [];
if (arg.includes('--pruefen')) {
  const py = spawn(opt('python', 'python3'), [path.join(HIER, 'hoerpruefung.py')], { stdio: ['pipe', 'pipe', 'inherit'] });
  let rest = '', wartend = [];
  py.stdout.on('data', (d) => { rest += d; let i; while ((i = rest.indexOf('\n')) >= 0) { wartend.shift()?.(rest.slice(0, i)); rest = rest.slice(i + 1); } });
  py.on('close', (c) => { if (c) { console.error('Die Hörprüfung ist abgebrochen (pip install faster-whisper?).'); process.exit(1); } });
  const tmp = path.join(os.tmpdir(), `hoerpruefung-${process.pid}.wav`);
  const hoer = (x) => new Promise((ok) => { fs.writeFileSync(tmp, Buffer.from(wavDatei(x, kern.sr))); wartend.push(ok); py.stdin.write(tmp + '\n'); });
  const woerter = (t) => sprechtext(t).toLowerCase().replace(/ß/g, 'ss').replace(/[^a-zäöü ]/g, ' ').split(/\s+/).filter(Boolean);
  const abstand = (a, b) => { let d = b.map((_, j) => j + 1); d.unshift(0);
    for (let i = 1; i <= a.length; i++) { const p = d.slice(); d[0] = i; for (let j = 1; j <= b.length; j++) d[j] = Math.min(p[j] + 1, d[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); } return d[b.length]; };
  // Sauber heißt: gleich viele Wörter (nichts wiederholt, nichts verschluckt) und höchstens ein einzelnes Wort anders gehört
  // (Namen wie „Elif“ schreibt die Erkennung oft anders – das ist kein Fehler der Stimme).
  pruefer = async (satz, x) => { const soll = woerter(satz), ist = woerter(await hoer(x)), f = abstand(soll, ist);
    return ist.length === soll.length && f <= Math.max(1, Math.round(soll.length * 0.15)) ? 0 : f + Math.abs(ist.length - soll.length); };
  process.on('exit', () => { try { py.kill(); fs.unlinkSync(tmp); } catch { /* egal */ } });
}
const [teilNr, teilVon] = opt('teil', '1/1').split('/').map(Number);
let neu = 0, da = 0, sek = 0; const t0 = Date.now();
for (const [i, x] of liste.entries()) {
  if (i % teilVon !== teilNr - 1) continue;
  const k = await schluessel(x.text, x.sid, x.marke), p = path.join(ziel, k.slice(0, 2), k + '.mp3');
  if (OHNE.has(k) || (fs.existsSync(p) && fs.statSync(p).size > 0)) { da++; continue; }
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const pcm = await sprich(kern, x.text, await stil(x.sid), { rate: x.rate, langsam: x.langsam, stimme: x.sid, pruefer, beiMangel: (satz, f) => mangel.push(`${x.sid} ${x.marke} (${f}): ${satz}`) });
  await mp3(pcm, kern.sr, p); neu++; sek += pcm.length / kern.sr;
  if (neu % 50 === 0) process.stderr.write(`  ${i + 1}/${liste.length} … ${Math.round(sek / 60)} Min. Ton in ${Math.round((Date.now() - t0) / 1000)} s, ${mangel.length} nicht ganz sauber\n`);
}
if (mangel.length) fs.appendFileSync(path.join(ziel, 'bitte-anhoeren.txt'), mangel.join('\n') + '\n');
console.log(`Fertig: ${neu} neu, ${da} schon vorhanden, ${Math.round(sek / 60)} Minuten neuer Ton → ${ziel}` + (pruefer ? `; ${mangel.length} Sätze blieben auch nach mehreren Versuchen unsicher (Liste: bitte-anhoeren.txt)` : ''));
process.exit(0);
