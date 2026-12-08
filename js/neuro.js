// KI-Stimme (Piper „thorsten“, Deutsch, läuft komplett im Browser – kostenlos, nach dem Laden auch offline).
// Klappt etwas nicht (alter Browser, wenig Speicher, App-Browser, kein Netz), nutzt audio.js automatisch die Gerätestimme.
import { store } from './storage.js';

export const STIMME = 'de_DE-thorsten-medium';
const QUELLEN = globalThis.__NEURO_QUELLEN || [
  'https://esm.sh/@diffusionstudio/vits-web@1.0.3?deps=onnxruntime-web@1.18.0',
  'https://cdn.jsdelivr.net/npm/@diffusionstudio/vits-web@1.0.3/+esm',
];
const UA = navigator.userAgent;
const handy = /Android|iPad|iPhone|iPod/i.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const MERK = 'deutschlernen.kistimme'; // '1' = Modell liegt auf diesem Gerät
const merk = { get: () => { try { return localStorage.getItem(MERK); } catch { return null; } }, set: (v) => { try { v ? localStorage.setItem(MERK, v) : localStorage.removeItem(MERK); } catch { /* egal */ } } };

export const moeglich = () => typeof Worker !== 'undefined' && typeof WebAssembly === 'object' && !!navigator.storage?.getDirectory
  && typeof Audio !== 'undefined' && !/FBAN|FBAV|FB_IAB|Instagram|Snapchat|TikTok|musical_ly|; wv\)/i.test(UA);
const modus = () => store.s.profile.kiStimme; // 'an' | 'aus' | undefined (automatisch)

// Zustand: unmoeglich | aus | pruefen | fehlt | laedt | aufwaermen | bereit | fehler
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
  }
  return new Promise((ok, nein) => {
    const id = ++nr; offen.set(id, { ok, nein, beiFortschritt });
    worker.postMessage({ id, typ, stimme: STIMME, quellen: QUELLEN, ...daten });
  });
}
export const mitFrist = (p, ms) => new Promise((ok, nein) => {
  const t = setTimeout(() => nein(new Error('Zeitüberschreitung')), ms);
  p.then((x) => { clearTimeout(t); ok(x); }, (e) => { clearTimeout(t); nein(e); });
});

// ---- Ablauf: prüfen → (laden) → aufwärmen → bereit ----
let gestartet = false;
export async function start() {
  gestartet = true;
  if (!moeglich()) return setze({ stand: 'unmoeglich' });
  if (modus() === 'aus') return setze({ stand: 'aus' });
  const autoLaden = modus() === 'an' || (!handy && !navigator.connection?.saveData && (navigator.deviceMemory ?? 4) >= 2);
  // Auf dem Handy ohne Zustimmung nichts aus dem Netz holen (Datenvolumen)
  if (!merk.get() && !autoLaden) return setze({ stand: 'fehlt' });
  setze({ stand: 'pruefen', fehler: '' });
  try {
    const { gespeichert } = await mitFrist(rufe('status'), 45000);
    if (gespeichert) { merk.set('1'); return aufwaermen(); }
    merk.set(null);
    if (autoLaden) return laden();
    setze({ stand: 'fehlt' });
  } catch (e) { fehler(e); }
}
export async function laden() {
  if (!moeglich()) return setze({ stand: 'unmoeglich' });
  if (['laedt', 'aufwaermen', 'bereit'].includes(zustand.stand)) return;
  setze({ stand: 'laedt', anteil: 0, fehler: '' });
  try {
    await mitFrist(rufe('laden', {}, (a) => setze({ anteil: a })), 20 * 60000);
    merk.set('1');
    await aufwaermen();
  } catch (e) { fehler(e); }
}
async function aufwaermen() {
  setze({ stand: 'aufwaermen' });
  try {
    await mitFrist(erzeuge('Hallo.'), 90000);
    fehlschlaege = 0; setze({ stand: 'bereit', fehler: '' });
  } catch (e) { fehler(e); }
}
function fehler(e) {
  beendeWorker('abgebrochen'); cache.clear();
  setze({ stand: 'fehler', fehler: String(e?.message || e).slice(0, 200) });
}
// Mehrmals hintereinander gescheitert → für diese Sitzung zur Gerätestimme wechseln
let fehlschlaege = 0;
export function fehlschlag(e) { if (++fehlschlaege >= 2) fehler(e || new Error('Wiedergabe gescheitert')); }
export const erfolg = () => { fehlschlaege = 0; };

// ---- Einstellungen ----
export function einschalten() { store.s.profile.kiStimme = 'an'; store.save(); if (merk.get()) start(); else laden(); }
export function ausschalten() { store.s.profile.kiStimme = 'aus'; store.save(); setze({ stand: 'aus' }); }
export async function loeschen() {
  store.s.profile.kiStimme = 'aus'; store.save();
  try { await mitFrist(rufe('loeschen'), 30000); } catch { /* egal */ }
  merk.set(null); cache.clear(); beendeWorker('gelöscht'); setze({ stand: 'aus', anteil: 0 });
}

// ---- Erzeugen mit Zwischenspeicher (gleiche Texte sofort wieder abspielbar) ----
const cache = new Map();
export function erzeuge(text) {
  const k = String(text).trim();
  if (cache.has(k)) { const p = cache.get(k); cache.delete(k); cache.set(k, p); return p; }
  const p = rufe('sprich', { text: k }).then((d) => URL.createObjectURL(d.wav));
  p.catch(() => cache.delete(k));
  cache.set(k, p);
  if (cache.size > 150) {
    const [alt, ap] = cache.entries().next().value;
    cache.delete(alt); ap.then((u) => setTimeout(() => URL.revokeObjectURL(u), 60000), () => {});
  }
  return p;
}

// ---- Angebot auf dem Handy (einmal fragen, weil der Download groß ist) ----
let gefragt = false;
export function bedarf() {
  if (gefragt || !gestartet || zustand.stand !== 'fehlt' || modus() || !moeglich()) return;
  gefragt = true;
  try { if (sessionStorage.getItem('kistimme.gefragt')) return; sessionStorage.setItem('kistimme.gefragt', '1'); } catch { /* egal */ }
  if (document.querySelector('.ki-angebot')) return;
  const box = document.createElement('div'); box.className = 'ton-hinweis ki-angebot'; box.setAttribute('role', 'dialog');
  const p = document.createElement('p'); p.textContent = '🎙 Natürlichere KI-Stimme laden? Einmalig ca. 75 MB – am besten im WLAN. Danach klingt alles klarer.';
  const ja = document.createElement('button'); ja.type = 'button'; ja.className = 'btn'; ja.textContent = 'Laden';
  const nein = document.createElement('button'); nein.type = 'button'; nein.className = 'btn sek'; nein.textContent = 'Nein danke';
  ja.onclick = () => { box.remove(); einschalten(); };
  nein.onclick = () => { box.remove(); ausschalten(); };
  const reihe = document.createElement('div'); reihe.className = 'knopfreihe'; reihe.append(ja, nein);
  box.append(p, reihe); document.body.append(box);
}
