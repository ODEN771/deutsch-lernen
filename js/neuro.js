// KI-Stimmen (Piper, Deutsch, laufen komplett im Browser – kostenlos, nach dem Laden auch offline).
// Klappt etwas nicht, nutzt audio.js automatisch die Gerätestimme.
import { store } from './storage.js';

// Ein Piper-Modell mit vielen echten Sprecherinnen und Sprechern (Multilingual LibriSpeech, CC-BY 4.0).
// Aus allen 236 Stimmen wurden die weichsten, klarsten ausgewählt (Tonhöhe, Klarheit, Rauschen, Lebendigkeit gemessen).
export const MODELL = 'de/de_DE/mls/medium/de_DE-mls-medium.onnx';
const ALTE = ['de/de_DE/thorsten/medium/de_DE-thorsten-medium.onnx', 'de/de_DE/kerstin/low/de_DE-kerstin-low.onnx'];
// Ausgewählt aus allen 236 Stimmen (gemessen: Tonhöhe, Klarheit, Rauschabstand, kein dumpfer Klang)
// und danach auf Stabilität geprüft (gleiches Tempo bei jedem Satz, keine langen Pausen, Tonhöhe bleibt gleich).
// Unruhige Stimmen (68, 143, 172, 117, 34, 208, 217) wurden entfernt.
export const KANDIDATEN = { frau: [15, 84, 26, 120, 197], mann: [105, 67, 222, 159, 229] };
// Die Sprecher stammen aus Hörbüchern und lesen sehr langsam (das klang schleppend und unheimlich):
// Grundtempo etwas schneller wie in einem normalen Gespräch, dazu Ausgleich je Stimme (gemessen)
const GRUNDTEMPO = 0.75;
const TEMPO = { 15: 0.96, 84: 0.99, 26: 1, 120: 1.15, 197: 0.99, 105: 1.25, 67: 1.15, 222: 0.98, 159: 1.17, 229: 0.92 };
// Aktuelle Besetzung (kann im Profil geändert werden): Stimmen für Frauen, Männer und die Erzählstimme
export function besetzung() {
  const w = store.s.profile.kiBesetzung || {};
  const gueltig = (l, g, d) => { const x = Array.isArray(l) ? l.filter((sid) => KANDIDATEN[g].includes(sid)) : []; return x.length ? x : d; };
  const frau = gueltig(w.frau, 'frau', KANDIDATEN.frau.slice(0, 3)), mann = gueltig(w.mann, 'mann', KANDIDATEN.mann.slice(0, 3));
  const alle = [...KANDIDATEN.frau, ...KANDIDATEN.mann];
  return { frau, mann, erzaehler: alle.includes(w.erzaehler) ? w.erzaehler : frau[0] };
}
export function setzeBesetzung(b) { store.s.profile.kiBesetzung = { ...besetzung(), ...b }; store.save(); cache.clear(); }
const UA = navigator.userAgent;
const handy = /Android|iPad|iPhone|iPod/i.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const MERK = 'deutschlernen.kistimme.mls';
export const merk = {
  get: () => { try { return localStorage.getItem(MERK) || localStorage.getItem('deutschlernen.kistimme'); } catch { return null; } },
  set: (v) => { try { v ? localStorage.setItem(MERK, v) : localStorage.removeItem(MERK); localStorage.removeItem('deutschlernen.kistimme'); localStorage.removeItem('deutschlernen.kistimme.frau'); } catch { /* egal */ } },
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
const autoLaden = () => modus() === 'an' || (!handy && !navigator.connection?.saveData && (navigator.deviceMemory ?? 4) >= 2);
export async function start() {
  gestartet = true;
  if (!moeglich()) return setze({ stand: 'unmoeglich' });
  if (modus() === 'aus') return setze({ stand: 'aus' });
  // Auf dem Handy ohne Zustimmung nichts aus dem Netz holen (Datenvolumen); wer früher schon geladen hat, hat zugestimmt
  if (!merk.get() && !autoLaden()) return setze({ stand: 'fehlt' });
  setze({ stand: 'pruefen', fehler: '' });
  let da;
  try { ({ da } = await mitFrist(rufe('status', { pfade: [MODELL, ...ALTE] }), 45000)); } catch (e) { return fehler(e); }
  if (da.includes(MODELL)) { merk.set('1'); await aufwaermen(); }
  else if (autoLaden() || merk.get()) await laden();
  else return setze({ stand: 'fehlt' });
  // alte Stimmen (dick klingend) entfernen, sobald die neuen laufen
  if (zustand.stand === 'bereit' && da.some((p) => ALTE.includes(p))) rufe('aufraeumen', { pfade: ALTE }).catch(() => {});
}
export async function laden() {
  if (!moeglich()) return setze({ stand: 'unmoeglich' });
  if (['laedt', 'aufwaermen', 'bereit'].includes(zustand.stand)) return;
  setze({ stand: 'laedt', anteil: 0, fehler: '' });
  try {
    try { navigator.storage?.persist?.(); } catch { /* egal */ }
    await mitFrist(rufe('laden', { pfad: MODELL }, (a) => setze({ anteil: a })), 20 * 60000);
    merk.set('1');
  } catch (e) { return fehler(e); }
  await aufwaermen();
}
async function aufwaermen() {
  setze({ stand: 'aufwaermen' });
  try {
    await mitFrist(erzeuge('Hallo.', besetzung().erzaehler), 90000);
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
// sid: Nummer der Stimme; laenge: 1 = natürliches Tempo, > 1 langsamer (echt langsamer gesprochen, nicht gedehnt)
const cache = new Map();
export function erzeuge(text, sid, laenge = 1) {
  const t = String(text).trim(), k = `${sid}|${laenge}|${t}`;
  if (cache.has(k)) { const p = cache.get(k); cache.delete(k); cache.set(k, p); return p; }
  const p = rufe('sprich', { text: t, pfad: MODELL, sid, laenge: Math.round(laenge * GRUNDTEMPO * (TEMPO[sid] || 1) * 100) / 100 }).then((d) => URL.createObjectURL(d.wav));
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
  const p = document.createElement('p'); p.textContent = '🎙 Weiche, natürliche KI-Stimmen laden (Frauen und Männer)? Einmalig ca. 80 MB – am besten im WLAN. Danach klingt alles klarer.';
  const ja = document.createElement('button'); ja.type = 'button'; ja.className = 'btn'; ja.textContent = 'Laden';
  const nein = document.createElement('button'); nein.type = 'button'; nein.className = 'btn sek'; nein.textContent = 'Nein danke';
  ja.onclick = () => { box.remove(); einschalten(); };
  nein.onclick = () => { box.remove(); ausschalten(); };
  const reihe = document.createElement('div'); reihe.className = 'knopfreihe'; reihe.append(ja, nein);
  box.append(p, reihe); document.body.append(box);
}
