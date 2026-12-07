// Audio: Sprachausgabe (Web Speech API), Aufnahme (MediaRecorder), Erkennung (SpeechRecognition), Soundeffekte
import { store } from './storage.js';
import { lev, norm } from './check.js';

const synth = window.speechSynthesis;
let stimmen = [];
function ladeStimmen() { stimmen = (synth?.getVoices() || []).filter((v) => /^de(-|_|$)/i.test(v.lang)); }
if (synth) { ladeStimmen(); synth.addEventListener?.('voiceschanged', ladeStimmen); }
export const ttsVerfuegbar = () => !!synth;
const rollen = new Map();
export function resetRollen() { rollen.clear(); }

// ---- Wiedergabe mit echtem Stopp und Pause ----
// Jede neue Wiedergabe bekommt eine Laufnummer. Stopp erhöht die Nummer: laufende Dialoge brechen sofort ab.
// Pause: der aktuelle Satz wird abgebrochen und beim Fortsetzen neu gesprochen
// (speechSynthesis.pause() funktioniert mit vielen Stimmen nicht zuverlässig).
let lauf = 0, pausiert = false, pauseWarten = null;
const zuhoerer = new Set();
const melde = () => zuhoerer.forEach((f) => f({ pausiert, aktiv: !!synth?.speaking || pausiert }));
export const aufZustand = (f) => { zuhoerer.add(f); return () => zuhoerer.delete(f); };
export const istPausiert = () => pausiert;
export function stopSpeak() {
  lauf++; pausiert = false; const f = pauseWarten; pauseWarten = null; f?.();
  synth?.cancel(); melde();
}
export function pauseSpeak() { if (!synth || pausiert) return; pausiert = true; synth.cancel(); melde(); }
export function weiterSpeak() { if (!pausiert) return; pausiert = false; const f = pauseWarten; pauseWarten = null; f?.(); melde(); }

// Liest Text vor. opts: { rolle, rate }. Ohne opts.intern beendet ein neuer Aufruf jede laufende Wiedergabe.
export function speak(text, opts = {}) {
  if (!opts.intern) { lauf++; pausiert = false; const f = pauseWarten; pauseWarten = null; f?.(); synth?.cancel(); }
  return new Promise((resolve) => {
    if (!synth) return resolve(false);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'de-DE';
    u.rate = opts.rate || store.s.profile.tempo || 1;
    if (!stimmen.length) ladeStimmen();
    if (opts.rolle != null) {
      if (!rollen.has(opts.rolle)) rollen.set(opts.rolle, rollen.size);
      const i = rollen.get(opts.rolle);
      if (stimmen.length > 1) u.voice = stimmen[i % stimmen.length];
      else { if (stimmen[0]) u.voice = stimmen[0]; u.pitch = [1, 1.35, 0.75, 1.2][i % 4]; }
    } else if (stimmen[0]) u.voice = stimmen[0];
    let fertig = false;
    const ende = (ok) => { if (!fertig) { fertig = true; clearTimeout(netz); melde(); resolve(ok); } };
    u.onend = () => ende(true); u.onerror = () => ende(false); u.onstart = melde;
    synth.speak(u);
    const netz = setTimeout(() => ende(true), 4000 + text.length * 160); // Sicherheitsnetz, falls onend ausbleibt
  });
}
// Kurze Sätze statt langer Texte: Chrome bricht lange Äußerungen sonst ab, und Pause/Fortsetzen ist satzgenau.
const saetze = (t) => (String(t).match(/[^.!?…]+[.!?…]*["“”»]?\s*|[.!?…]+/g) || [String(t)]).map((x) => x.trim()).filter(Boolean);
export async function speakDialog(zeilen, opts = {}) {
  stopSpeak(); const meinLauf = lauf;
  for (const z of zeilen) {
    for (const satz of saetze(z.text)) {
      for (;;) {
        if (lauf !== meinLauf || opts.abbruch?.()) return false;
        if (pausiert) { await new Promise((r) => { pauseWarten = r; }); continue; }
        await speak(satz, { rolle: z.rolle ?? 0, rate: opts.rate, intern: true });
        if (lauf !== meinLauf) return false;
        if (pausiert) continue; // nach dem Fortsetzen denselben Satz noch einmal
        break;
      }
    }
  }
  melde();
  return true;
}

// ---- Aufnahme ----
export const aufnahmeVerfuegbar = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
export class Recorder {
  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.chunks = [];
    this.rec = new MediaRecorder(this.stream);
    this.rec.ondataavailable = (e) => e.data.size && this.chunks.push(e.data);
    this.rec.start();
  }
  stop() {
    return new Promise((resolve) => {
      if (!this.rec) return resolve(null);
      this.rec.onstop = () => {
        this.stream.getTracks().forEach((t) => t.stop());
        resolve(URL.createObjectURL(new Blob(this.chunks, { type: this.rec.mimeType || 'audio/webm' })));
      };
      this.rec.stop();
    });
  }
}
export function playUrl(url) { return new Promise((res) => { const a = new Audio(url); a.onended = res; a.onerror = res; a.play().catch(res); }); }

// ---- Spracherkennung (nur Orientierung!) ----
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const erkennungVerfuegbar = () => !!SR;
export function erkenne() {
  return new Promise((resolve, reject) => {
    if (!SR) return reject(new Error('nicht verfügbar'));
    const r = new SR(); r.lang = 'de-DE'; r.interimResults = false; r.maxAlternatives = 1;
    let text = '';
    r.onresult = (e) => { text = e.results[0][0].transcript; };
    r.onerror = (e) => reject(new Error(e.error));
    r.onend = () => resolve(text);
    r.start();
  });
}
export function aehnlichkeit(a, b) {
  const x = norm(a).toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ''), y = norm(b).toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '');
  if (!x || !y) return 0;
  return Math.max(0, 1 - lev(x, y) / Math.max(x.length, y.length));
}

// ---- Soundeffekte ----
let ctx;
export function ton(art) {
  if (!store.s.profile.ton) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    const f = { gut: [660, 880], schlecht: [220, 160], sieg: [523, 659, 784, 1047], klick: [440] }[art] || [440];
    f.forEach((freq, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = freq; o.type = art === 'schlecht' ? 'sawtooth' : 'sine';
      g.gain.setValueAtTime(0.12, ctx.currentTime + i * 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.11 + 0.18);
      o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + i * 0.11); o.stop(ctx.currentTime + i * 0.11 + 0.2);
    });
  } catch { /* Ton ist optional */ }
}
