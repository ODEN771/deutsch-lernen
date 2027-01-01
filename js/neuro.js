// KI-Stimmen (Supertonic 3, Deutsch): laufen komplett im Browser – kostenlos, nach dem Laden auch offline.
// Reihenfolge beim Sprechen: 1) vorab erzeugte Aufnahme (kleine Datei, sofort da, auf jedem Gerät)
// 2) Zwischenspeicher  3) KI-Modell live im Hintergrund-Thread  4) sonst nutzt audio.js die Gerätestimme.
// Nichts hiervon wird beim ersten Seitenaufruf geladen.
import { store } from './storage.js';
import * as konserve from './konserve.js';
import { tempo, marke, sauber, grundStimme, KANDIDATEN_ALLE, VORAUSWAHL } from './sprechplan.js';
export { tempo };

// Zehn fertige Stimmen des Modells. Namen nur zur Anzeige im Profil.
export const STIMMEN = {
  F1: { name: 'Marie', g: 'frau', art: 'warm, ruhig' }, F2: { name: 'Johanna', g: 'frau', art: 'hell, freundlich' }, F4: { name: 'Greta', g: 'frau', art: 'klar, lebhaft' },
  F3: { name: 'Ida', g: 'frau', art: 'sanft, langsam' }, F5: { name: 'Frieda', g: 'frau', art: 'ruhig, etwas tiefer' },
  M1: { name: 'Emil', g: 'mann', art: 'warm, freundlich' }, M4: { name: 'Anton', g: 'mann', art: 'weich, ruhig' }, M3: { name: 'Theo', g: 'mann', art: 'hell, jung' },
  M2: { name: 'Oskar', g: 'mann', art: 'ruhig, tiefer' }, M5: { name: 'Bruno', g: 'mann', art: 'tief' },
};
// Reihenfolge = Vorauswahl: die weichsten, hellsten Stimmen zuerst; die tiefen stehen am Ende und sind nicht vorausgewählt
export const KANDIDATEN = KANDIDATEN_ALLE;
export const GROESSE_MB = 145;
// Aktuelle Besetzung (im Profil änderbar): Stimmen für Frauen, Männer und die Erzählstimme
export function besetzung() {
  const w = store.s.profile.kiBesetzung || {};
  const gueltig = (l, g, d) => { const x = Array.isArray(l) ? l.filter((sid) => KANDIDATEN[g].includes(sid)) : []; return x.length ? x : d; };
  const frau = gueltig(w.frau, 'frau', VORAUSWAHL.frau), mann = gueltig(w.mann, 'mann', VORAUSWAHL.mann);
  return { frau, mann, erzaehler: STIMMEN[w.erzaehler] ? w.erzaehler : frau[0] };
}
export function setzeBesetzung(b) { store.s.profile.kiBesetzung = { ...besetzung(), ...b }; store.save(); }
const UA = navigator.userAgent;
const handy = /Android|iPad|iPhone|iPod/i.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const MERK = 'deutschlernen.kistimme.st3';
export const merk = {
  get: () => { try { return localStorage.getItem(MERK); } catch { return null; } },
  set: (v) => { try { v ? localStorage.setItem(MERK, v) : localStorage.removeItem(MERK); ['deutschlernen.kistimme', 'deutschlernen.kistimme.frau', 'deutschlernen.kistimme.mls'].forEach((k) => localStorage.removeItem(k)); } catch { /* egal */ } },
};

export const moeglich = () => typeof Worker !== 'undefined' && typeof WebAssembly === 'object' && typeof caches !== 'undefined' && typeof BigInt64Array !== 'undefined'
  && typeof Audio !== 'undefined' && !/FBAN|FBAV|FB_IAB|Instagram|Snapchat|TikTok|musical_ly|; wv\)/i.test(UA);
const modus = () => store.s.profile.kiStimme; // 'an' | 'aus' | undefined (automatisch)

// stand: unmoeglich | aus | pruefen | fehlt | laedt | aufwaermen | bereit | fehler
let zustand = { stand: 'fehlt', anteil: 0, fehler: '' };
const zuhoerer = new Set();
export const aufNeuro = (f) => { zuhoerer.add(f); return () => zuhoerer.delete(f); };
export const neuroZustand = () => zustand;
const setze = (z) => { zustand = { ...zustand, ...z }; zuhoerer.forEach((f) => { try { f(zustand); } catch { /* egal */ } }); };
export const bereit = () => zustand.stand === 'bereit';

// ---- Hintergrund-Thread ----
let worker = null, nr = 0;
const offen = new Map();
function beendeWorker(grund) {
  try { worker?.terminate(); } catch { /* egal */ }
  worker = null;
  offen.forEach((o) => o.nein(new Error(grund))); offen.clear();
}
function rufe(typ, daten = {}, beiFortschritt) {
  if (!worker) {
    worker = new Worker(new URL('./neuro-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      const o = offen.get(data.id); if (!o) return;
      if ('anteil' in data) { o.beiFortschritt?.(data.anteil); return; }
      offen.delete(data.id);
      if (data.ok) o.ok(data); else o.nein(new Error(data.fehler || 'Fehler'));
    };
    worker.onerror = (e) => { e.preventDefault?.(); beendeWorker('Hintergrund-Thread: ' + (e.message || 'Fehler')); };
    if (globalThis.__NEURO_TEST) worker.postMessage({ typ: 'test', quellen: globalThis.__NEURO_TEST });
  }
  return new Promise((ok, nein) => {
    const id = ++nr; offen.set(id, { ok, nein, beiFortschritt });
    worker.postMessage({ id, typ, ...daten });
  });
}
export const mitFrist = (p, ms) => new Promise((ok, nein) => {
  const t = setTimeout(() => nein(new Error('Zeitüberschreitung')), ms);
  p.then((x) => { clearTimeout(t); ok(x); }, (e) => { clearTimeout(t); nein(e); });
});

// ---- Ablauf: prüfen → (laden) → aufwärmen → bereit ----
let gestartet = false;
// Automatisch nur am Computer mit genug Arbeitsspeicher und ohne Datensparmodus; auf dem Handy erst nach Zustimmung
const autoLaden = () => modus() === 'an' || (!handy && !navigator.connection?.saveData && (navigator.deviceMemory ?? 4) >= 4);
const alleStimmen = () => { const b = besetzung(); return [...new Set([b.erzaehler, ...b.frau, ...b.mann])]; };
export async function start() {
  if (gestartet && ['pruefen', 'laedt', 'aufwaermen', 'bereit'].includes(zustand.stand)) return;
  gestartet = true;
  if (!moeglich()) return setze({ stand: 'unmoeglich' });
  if (modus() === 'aus') return setze({ stand: 'aus' });
  // Auf dem Handy ohne Zustimmung nichts aus dem Netz holen (Datenvolumen); wer früher schon geladen hat, hat zugestimmt
  if (!merk.get() && !autoLaden()) return setze({ stand: 'fehlt' });
  setze({ stand: 'pruefen', fehler: '' });
  let s;
  try { s = await mitFrist(rufe('status'), 45000); } catch (e) { return fehler(e); }
  if (s.da) { merk.set('1'); await aufwaermen(); }
  else if (autoLaden() || merk.get()) await laden();
  else return setze({ stand: 'fehlt' });
  // alte Stimmen (Piper) entfernen, sobald die neuen laufen
  if (zustand.stand === 'bereit' && s.alt?.length) rufe('aufraeumen').catch(() => {});
}
export async function laden() {
  if (!moeglich()) return setze({ stand: 'unmoeglich' });
  if (['laedt', 'aufwaermen', 'bereit'].includes(zustand.stand)) return;
  setze({ stand: 'laedt', anteil: 0, fehler: '' });
  try {
    try { navigator.storage?.persist?.(); } catch { /* egal */ }
    await mitFrist(rufe('laden', { stimmen: alleStimmen() }, (a) => setze({ anteil: a })), 30 * 60000);
    merk.set('1');
  } catch (e) { return fehler(e); }
  await aufwaermen();
}
async function aufwaermen() {
  setze({ stand: 'aufwaermen' });
  try {
    await mitFrist(live('Hallo.', besetzung().erzaehler, 1), 120000);
    fehlschlaege = 0; setze({ stand: 'bereit', fehler: '' });
  } catch (e) { fehler(e); }
}
function fehler(e) {
  beendeWorker('abgebrochen');
  setze({ stand: 'fehler', fehler: String(e?.message || e).slice(0, 200) });
}
// Mehrmals hintereinander gescheitert → für diese Sitzung zur Gerätestimme wechseln
let fehlschlaege = 0;
export function fehlschlag(e) { if (bereit() && ++fehlschlaege >= 2) fehler(e || new Error('Wiedergabe gescheitert')); }
export const erfolg = () => { fehlschlaege = 0; };

// ---- Einstellungen ----
export function einschalten() { store.s.profile.kiStimme = 'an'; store.save(); if (merk.get()) { gestartet = false; setze({ stand: 'fehlt' }); start(); } else laden(); }
export function ausschalten() { store.s.profile.kiStimme = 'aus'; store.save(); beendeWorker('ausgeschaltet'); setze({ stand: 'aus' }); }
export async function loeschen() {
  store.s.profile.kiStimme = 'aus'; store.save();
  try { await mitFrist(rufe('loeschen'), 30000); } catch { /* egal */ }
  try { await caches.delete(CLIPS); } catch { /* egal */ }
  merk.set(null); leereSpeicher(); beendeWorker('gelöscht'); setze({ stand: 'aus', anteil: 0 });
}
// Belegter Speicher (Modell + gespeicherte Sätze) in MB, für die Anzeige im Profil
export async function speicherMB() {
  let n = 0;
  try {
    for (const name of ['ki-stimmen-v2', CLIPS]) {
      if (!(await caches.has(name))) continue;
      const c = await caches.open(name);
      for (const req of await c.keys()) { const r = await c.match(req); n += +(r.headers.get('content-length') || 0) || (await r.clone().blob()).size; }
    }
  } catch { /* egal */ }
  return Math.round(n / 1048576);
}

// ---- Tempo: siehe sprechplan.js (tempo, marke) ----
// Gibt es vielleicht eine KI-Aufnahme? (Modell bereit oder vorab erzeugte Aufnahmen vorhanden bzw. noch nicht geprüft)
export const vielleicht = () => bereit() || konserve.vorhanden() !== false;

// ---- Erzeugen mit Zwischenspeicher (gleiche Texte sofort wieder abspielbar) ----
const speicher = new Map(); // im Arbeitsspeicher: Schlüssel → Promise<Adresse>
const CLIPS = 'ki-saetze-v1', CLIPS_MAX = 120, CLIP_URL = 'https://ki-saetze.lokal/';
function leereSpeicher() { speicher.forEach((p) => p.then((u) => u && URL.revokeObjectURL(u), () => {})); speicher.clear(); }
function merke(k, p) {
  speicher.set(k, p); p.catch(() => speicher.delete(k));
  if (speicher.size > 150) { const [alt, ap] = speicher.entries().next().value; speicher.delete(alt); ap.then((u) => u && setTimeout(() => URL.revokeObjectURL(u), 60000), () => {}); }
  return p;
}
async function ausClips(k) { try { const r = await (await caches.open(CLIPS)).match(CLIP_URL + k); return r ? URL.createObjectURL(await r.blob()) : null; } catch { return null; } }
async function inClips(k, blob) {
  try {
    const c = await caches.open(CLIPS); await c.put(CLIP_URL + k, new Response(blob, { headers: { 'content-type': blob.type, 'content-length': String(blob.size) } }));
    const ks = await c.keys(); for (let i = 0; i < ks.length - CLIPS_MAX; i++) await c.delete(ks[i]);
  } catch { /* Speicher voll: egal */ }
}
// Live mit dem Modell (nur wenn es geladen ist oder gerade aufgewärmt wird)
async function live(text, sid, rate) {
  const d = await rufe('sprich', { text, stimme: sid, ...tempo(rate) });
  return URL.createObjectURL(d.wav);
}
// Liefert die Adresse einer fertigen Aufnahme oder null (dann spricht die Gerätestimme).
// sid: 'F1' … 'M5'; rate: 1 = normal, kleiner = langsamer (0,65 = langsamer Modus).
export function clip(text, sid, rate = 1) {
  const t = sauber(text), tp = tempo(rate), m = marke(tp), k = `${sid}|${m}|${t}`;
  if (speicher.has(k)) { const p = speicher.get(k); speicher.delete(k); speicher.set(k, p); return p; }
  return merke(k, (async () => {
    const grund = grundStimme(sid), normal = marke(tempo(1));
    for (const s of new Set([sid, grund])) {
      const fertig = await konserve.hole(t, s, m).catch(() => null);
      if (fertig) return fertig;
      // Nur in normalem Tempo aufgenommen? Dann spielt audio.js diese Aufnahme langsamer/schneller – nie das KI-Modell statt der Aufnahme.
      if (m !== normal && await konserve.gibtEs(t, s, normal).catch(() => false)) { speicher.delete(k); return null; }
    }
    if (!bereit()) { speicher.delete(k); return null; }
    const hk = await konserve.schluessel(t, grund, m);
    const alt = await ausClips(hk); if (alt) return alt;
    const d = await rufe('sprich', { text: t, stimme: grund, ...tp });
    inClips(hk, d.wav);
    return URL.createObjectURL(d.wav);
  })());
}
export const erzeuge = clip;
// Steht für diesen Text eine fertige Aufnahme (normales Tempo) im Verzeichnis?
export const hatAufnahme = async (text, sid) => {
  const t = sauber(text), m = marke(tempo(1));
  try { return await konserve.gibtEs(t, sid, m) || await konserve.gibtEs(t, grundStimme(sid), m); } catch { return false; }
};
// Stimme, für die es eine Aufnahme gibt: die gewünschte, sonst die Ersatzstimme. Gibt es beides nicht, bleibt es bei der gewünschten.
export const mitAufnahme = async (text, sid, ersatz) =>
  (!ersatz || ersatz === sid || await hatAufnahme(text, sid) || !(await hatAufnahme(text, ersatz)) ? sid : ersatz);
// Rohe Samples für das Audio-Studio (nur mit geladenem Modell)
export async function rohTon(text, sid, rate = 1) { const d = await rufe('sprich', { text: sauber(text), stimme: sid, ...tempo(rate), roh: true }); return { pcm: d.pcm, sr: d.sr }; }
export const konservenMarke = (rate) => marke(tempo(rate));

// ---- Angebot auf dem Handy (einmal fragen, weil der Download groß ist) ----
let gefragt = false;
export function bedarf() {
  if (gefragt || !gestartet || zustand.stand !== 'fehlt' || modus() || !moeglich()) return;
  gefragt = true;
  try { if (sessionStorage.getItem('kistimme.gefragt')) return; sessionStorage.setItem('kistimme.gefragt', '1'); } catch { /* egal */ }
  if (document.querySelector('.ki-angebot')) return;
  const box = document.createElement('div'); box.className = 'ton-hinweis ki-angebot'; box.setAttribute('role', 'dialog');
  const p = document.createElement('p'); p.textContent = '🎙 Weiche, natürliche KI-Stimmen laden (Frauen und Männer)? Einmalig ca. 145 MB – am besten im WLAN. Danach klingt alles klarer.';
  const ja = document.createElement('button'); ja.type = 'button'; ja.className = 'btn'; ja.textContent = 'Laden';
  const nein = document.createElement('button'); nein.type = 'button'; nein.className = 'btn sek'; nein.textContent = 'Nein danke';
  ja.onclick = () => { box.remove(); einschalten(); };
  nein.onclick = () => { box.remove(); ausschalten(); };
  const reihe = document.createElement('div'); reihe.className = 'knopfreihe'; reihe.append(ja, nein);
  box.append(p, reihe); document.body.append(box);
}
