// KI-Stimmen (Piper, Deutsch, laufen komplett im Browser – kostenlos, nach dem Laden auch offline).
// Männerstimme „thorsten“ und Frauenstimme „kerstin“. Klappt etwas nicht, nutzt audio.js automatisch die Gerätestimme.
import { store } from './storage.js';

// Piper-Stimmen von Hugging Face (rhasspy/piper-voices)
export const STIMMEN = { mann: 'de/de_DE/thorsten/medium/de_DE-thorsten-medium.onnx', frau: 'de/de_DE/kerstin/low/de_DE-kerstin-low.onnx' };
const UA = navigator.userAgent;
const handy = /Android|iPad|iPhone|iPod/i.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// Merker: Modell liegt auf diesem Gerät
const MERK = { mann: 'deutschlernen.kistimme', frau: 'deutschlernen.kistimme.frau' };
export const merk = {
  get: (w = 'mann') => { try { return localStorage.getItem(MERK[w]); } catch { return null; } },
  set: (w, v) => { try { v ? localStorage.setItem(MERK[w], v) : localStorage.removeItem(MERK[w]); } catch { /* egal */ } },
};

export const moeglich = () => typeof Worker !== 'undefined' && typeof WebAssembly === 'object' && typeof caches !== 'undefined' && typeof BigInt64Array !== 'undefined'
  && typeof Audio !== 'undefined' && !/FBAN|FBAV|FB_IAB|Instagram|Snapchat|TikTok|musical_ly|; wv\)/i.test(UA);
const modus = () => store.s.profile.kiStimme; // 'an' | 'aus' | undefined (automatisch)

// stand (Männerstimme, Grundlage): unmoeglich | aus | pruefen | fehlt | laedt | aufwaermen | bereit | fehler
// frau: fehlt | laedt | aufwaermen | bereit | fehler
let zustand = { stand: 'fehlt', anteil: 0, fehler: '', frau: 'fehlt', frauAnteil: 0 };
const zuhoerer = new Set();
export const aufNeuro = (f) => { zuhoerer.add(f); return () => zuhoerer.delete(f); };
export const neuroZustand = () => zustand;
const setze = (z) => { zustand = { ...zustand, ...z }; zuhoerer.forEach((f) => { try { f(zustand); } catch { /* egal */ } }); };
export const bereit = (wer = 'mann') => zustand.stand === 'bereit' && (wer !== 'frau' || zustand.frau === 'bereit');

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

// ---- Ablauf: prüfen → (laden) → aufwärmen → bereit; danach die Frauenstimme ----
let gestartet = false;
const autoLaden = () => modus() === 'an' || (!handy && !navigator.connection?.saveData && (navigator.deviceMemory ?? 4) >= 2);
export async function start() {
  gestartet = true;
  if (!moeglich()) return setze({ stand: 'unmoeglich' });
  if (modus() === 'aus') return setze({ stand: 'aus' });
  // Auf dem Handy ohne Zustimmung nichts aus dem Netz holen (Datenvolumen)
  if (!merk.get('mann') && !autoLaden()) return setze({ stand: 'fehlt' });
  setze({ stand: 'pruefen', fehler: '' });
  let liste;
  try { ({ da: liste } = await mitFrist(rufe('status', { pfade: [STIMMEN.mann, STIMMEN.frau] }), 45000)); } catch (e) { return fehler(e); }
  const hatF = liste.includes(STIMMEN.frau);
  merk.set('frau', hatF ? '1' : null);
  if (!liste.includes(STIMMEN.mann)) { merk.set('mann', null); return autoLaden() ? laden() : setze({ stand: 'fehlt' }); }
  merk.set('mann', '1');
  await aufwaermen();
  if (zustand.stand === 'bereit') { if (hatF) await frauAufwaermen(); else if (autoLaden()) await frauLaden(); }
}
export async function laden() {
  if (!moeglich()) return setze({ stand: 'unmoeglich' });
  if (['laedt', 'aufwaermen'].includes(zustand.stand)) return;
  if (zustand.stand !== 'bereit') {
    setze({ stand: 'laedt', anteil: 0, fehler: '' });
    try {
      try { navigator.storage?.persist?.(); } catch { /* egal */ }
      await mitFrist(rufe('laden', { pfad: STIMMEN.mann }, (a) => setze({ anteil: a })), 20 * 60000);
      merk.set('mann', '1');
    } catch (e) { return fehler(e); }
    await aufwaermen();
  }
  if (zustand.stand === 'bereit' && !['laedt', 'aufwaermen', 'bereit'].includes(zustand.frau)) await frauLaden();
}
async function aufwaermen() {
  setze({ stand: 'aufwaermen' });
  try {
    await mitFrist(erzeuge('Hallo.', 'mann'), 90000);
    fehlschlaege.mann = 0; setze({ stand: 'bereit', fehler: '' });
  } catch (e) { fehler(e); }
}
async function frauLaden() {
  setze({ frau: 'laedt', frauAnteil: 0 });
  try {
    await mitFrist(rufe('laden', { pfad: STIMMEN.frau }, (a) => setze({ frauAnteil: a })), 20 * 60000);
    merk.set('frau', '1');
  } catch (e) { return setze({ frau: zustand.stand === 'bereit' ? 'fehler' : 'fehlt', fehler: String(e?.message || e).slice(0, 200) }); }
  await frauAufwaermen();
}
async function frauAufwaermen() {
  setze({ frau: 'aufwaermen' });
  try {
    await mitFrist(erzeuge('Hallo.', 'frau'), 90000);
    fehlschlaege.frau = 0; setze({ frau: 'bereit' });
  } catch (e) { setze({ frau: zustand.stand === 'bereit' ? 'fehler' : 'fehlt', fehler: String(e?.message || e).slice(0, 200) }); }
}
function fehler(e) {
  beendeWorker('abgebrochen'); cache.clear();
  setze({ stand: 'fehler', frau: 'fehlt', fehler: String(e?.message || e).slice(0, 200) });
}
// Mehrmals hintereinander gescheitert → für diese Sitzung zur Gerätestimme wechseln
const fehlschlaege = { mann: 0, frau: 0 };
export function fehlschlag(e, wer = 'mann') {
  if (++fehlschlaege[wer] < 2) return;
  if (wer === 'frau') setze({ frau: 'fehler', fehler: String(e?.message || 'Wiedergabe gescheitert').slice(0, 200) });
  else fehler(e || new Error('Wiedergabe gescheitert'));
}
export const erfolg = (wer = 'mann') => { fehlschlaege[wer] = 0; };

// ---- Einstellungen ----
export function einschalten() { store.s.profile.kiStimme = 'an'; store.save(); if (merk.get('mann')) start(); else laden(); }
export function ausschalten() { store.s.profile.kiStimme = 'aus'; store.save(); setze({ stand: 'aus' }); }
export async function loeschen() {
  store.s.profile.kiStimme = 'aus'; store.save();
  try { await mitFrist(rufe('loeschen'), 30000); } catch { /* egal */ }
  for (const w of ['mann', 'frau']) merk.set(w, null);
  cache.clear(); beendeWorker('gelöscht'); setze({ stand: 'aus', anteil: 0, frau: 'fehlt', frauAnteil: 0 });
}

// ---- Erzeugen mit Zwischenspeicher (gleiche Texte sofort wieder abspielbar) ----
const cache = new Map();
// laenge: 1 = normales Tempo, > 1 langsamer (echt langsamer gesprochen, nicht gedehnt)
export function erzeuge(text, wer = 'mann', laenge = 1) {
  const t = String(text).trim(), k = `${wer}|${laenge}|${t}`;
  if (cache.has(k)) { const p = cache.get(k); cache.delete(k); cache.set(k, p); return p; }
  const p = rufe('sprich', { text: t, pfad: STIMMEN[wer] || STIMMEN.mann, laenge }).then((d) => URL.createObjectURL(d.wav));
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
  const p = document.createElement('p'); p.textContent = '🎙 Natürlichere KI-Stimmen laden (Mann und Frau)? Einmalig ca. 140 MB – am besten im WLAN. Danach klingt alles klarer.';
  const ja = document.createElement('button'); ja.type = 'button'; ja.className = 'btn'; ja.textContent = 'Laden';
  const nein = document.createElement('button'); nein.type = 'button'; nein.className = 'btn sek'; nein.textContent = 'Nein danke';
  ja.onclick = () => { box.remove(); einschalten(); };
  nein.onclick = () => { box.remove(); ausschalten(); };
  const reihe = document.createElement('div'); reihe.className = 'knopfreihe'; reihe.append(ja, nein);
  box.append(p, reihe); document.body.append(box);
}
