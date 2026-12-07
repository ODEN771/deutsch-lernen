// Audio: Sprachausgabe (Web Speech API), Aufnahme (MediaRecorder), Erkennung (SpeechRecognition), Soundeffekte
import { store } from './storage.js';
import { lev, norm } from './check.js';

const synth = window.speechSynthesis;
let stimmen = [];
// Qualität einer Stimme schätzen: neuronale/„natürliche“ Stimmen zuerst, de-DE vor de-AT/de-CH, keine Kompakt-Stimmen
export function stimmenWert(v) {
  const n = v.name.toLowerCase(); let w = 0;
  if (/natural|neural|online/.test(n)) w += 50;
  if (/premium|enhanced|verbessert|siri/.test(n)) w += 40;
  if (/google/.test(n)) w += 30;
  if (/^de[-_]de/i.test(v.lang)) w += 5;
  if (/compact|espeak/.test(n)) w -= 40;
  if (v.localService === false) w += 3;
  return w;
}
function ladeStimmen() {
  stimmen = (synth?.getVoices() || []).filter((v) => /^de(-|_|$)/i.test(v.lang)).sort((a, b) => stimmenWert(b) - stimmenWert(a));
  const gewaehlt = store.s.profile.stimme && stimmen.find((v) => v.name === store.s.profile.stimme);
  if (gewaehlt) stimmen = [gewaehlt, ...stimmen.filter((v) => v !== gewaehlt)];
}
export const deutscheStimmen = () => { ladeStimmen(); return stimmen; };
export function setStimme(name) { store.s.profile.stimme = name || ''; store.save(); ladeStimmen(); }
if (synth) { ladeStimmen(); if (synth.addEventListener) synth.addEventListener('voiceschanged', ladeStimmen); else synth.onvoiceschanged = ladeStimmen; }

// ---- Handy-Probleme erkennen und erklären ----
const UA = navigator.userAgent;
export const istIOS = /iPad|iPhone|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const istAndroid = /Android/i.test(UA);
// Eingebaute Browser von Apps (Instagram, Facebook, TikTok, Snapchat, Android-WebView) haben oft keine Sprachausgabe
export const istAppBrowser = /FBAN|FBAV|FB_IAB|Instagram|Snapchat|TikTok|musical_ly|Line\/|; wv\)/i.test(UA);
export function tonHilfe() {
  if (!synth || istAppBrowser) return 'Dieser Browser kann keinen Ton abspielen. Öffne die Seite in Chrome (Android) oder Safari (iPhone): Menü ⋮ oder ··· → „Im Browser öffnen“.';
  if (istIOS) return 'Kein Ton? Schalte den Lautlos-Modus aus (Schalter an der Seite des iPhones), dreh die Lautstärke hoch und tippe noch einmal auf 🔊.';
  if (istAndroid) return 'Kein Ton? Dreh die Medien-Lautstärke hoch. Fehlt eine deutsche Stimme: Einstellungen → Sprachausgabe (Text-in-Sprache) → Google → Sprachdaten installieren → Deutsch.';
  return 'Kein Ton? Prüfe die Lautstärke und ob dein Browser eine deutsche Stimme hat (Profil → Deutsche Stimme).';
}
let hinweisGezeigt = false;
export function zeigeTonHinweis(text = tonHilfe()) {
  if (hinweisGezeigt || document.querySelector('.ton-hinweis')) return; hinweisGezeigt = true;
  const box = document.createElement('div'); box.className = 'ton-hinweis'; box.setAttribute('role', 'alert');
  const p = document.createElement('p'); p.textContent = '🔇 ' + text;
  const x = document.createElement('button'); x.type = 'button'; x.className = 'btn sek'; x.textContent = 'OK';
  x.onclick = () => box.remove(); box.append(p, x); document.body.append(box);
}
// iPhone/iPad: die Sprachausgabe erst beim ersten Tippen „aufwecken“, sonst bleibt sie manchmal stumm
if (synth && (istIOS || istAndroid)) {
  const wecken = () => { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'de-DE'; synth.speak(u); } catch { /* egal */ } };
  addEventListener('pointerdown', wecken, { once: true, capture: true });
}
export const ttsVerfuegbar = () => !!synth;
const rollen = new Map();
export function resetRollen() { rollen.clear(); }

// ---- Wiedergabe mit echtem Stopp und Pause ----
// Jede neue Wiedergabe bekommt eine Laufnummer. Stopp erhöht die Nummer: laufende Dialoge brechen sofort ab.
// Pause: der aktuelle Satz wird abgebrochen und beim Fortsetzen neu gesprochen
// (speechSynthesis.pause() funktioniert mit vielen Stimmen nicht zuverlässig).
let lauf = 0, pausiert = false, pauseWarten = null, abgebrochenUm = 0, aktuell = null;
const zuhoerer = new Set();
const melde = () => zuhoerer.forEach((f) => f({ pausiert, aktiv: !!synth?.speaking || pausiert }));
export const aufZustand = (f) => { zuhoerer.add(f); return () => zuhoerer.delete(f); };
export const istPausiert = () => pausiert;
// Nur abbrechen, wenn wirklich etwas läuft: Chrome verschluckt sonst oft die nächste Äußerung.
function abbrechen() {
  if (synth && (synth.speaking || synth.pending || synth.paused)) { synth.cancel(); abgebrochenUm = Date.now(); }
}
export function stopSpeak() {
  lauf++; pausiert = false; const f = pauseWarten; pauseWarten = null; f?.();
  abbrechen(); melde();
}
export function pauseSpeak() { if (!synth || pausiert) return; pausiert = true; abbrechen(); melde(); }
export function weiterSpeak() { if (!pausiert) return; pausiert = false; const f = pauseWarten; pauseWarten = null; f?.(); melde(); }

// Liest Text vor. opts: { rolle, rate }. Ohne opts.intern beendet ein neuer Aufruf jede laufende Wiedergabe.
export function speak(text, opts = {}) {
  if (!opts.intern) { lauf++; pausiert = false; const f = pauseWarten; pauseWarten = null; f?.(); abbrechen(); }
  return new Promise((resolve) => {
    if (!synth || istAppBrowser) { if (!opts.intern || !hinweisGezeigt) zeigeTonHinweis(); if (!synth) return resolve(false); }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'de-DE';
    // Deutlicher: etwas langsamer als normal, einzelne Wörter noch etwas langsamer; immer volle Lautstärke
    const basis = (opts.rate || store.s.profile.tempo || 1) * 0.9;
    u.rate = String(text).trim().length < 14 ? basis * 0.85 : basis;
    u.volume = 1; u.pitch = 1;
    if (!stimmen.length) ladeStimmen();
    if (opts.rolle != null) {
      if (!rollen.has(opts.rolle)) rollen.set(opts.rolle, rollen.size);
      const i = rollen.get(opts.rolle);
      const gute = stimmen.filter((v) => stimmenWert(v) >= stimmenWert(stimmen[0]) - 10);
      if (gute.length > 1) u.voice = gute[i % gute.length];
      else { if (stimmen[0]) u.voice = stimmen[0]; u.pitch = [1, 1.2, 0.85, 1.1][i % 4]; }
    } else if (stimmen[0]) u.voice = stimmen[0];
    let fertig = false, netz = null, gestartet = false, waechter = null;
    const ende = (ok) => { if (!fertig) { fertig = true; clearTimeout(netz); clearTimeout(waechter); if (aktuell === u) aktuell = null; melde(); resolve(ok); } };
    u.onend = () => ende(true);
    u.onerror = (e) => { if (e?.error && !['interrupted', 'canceled'].includes(e.error)) zeigeTonHinweis(); ende(false); };
    u.onstart = () => { gestartet = true; melde(); };
    aktuell = u; // Referenz halten: Chrome verliert sonst manchmal die Ereignisse (Garbage Collection)
    const los = () => {
      if (fertig) return;
      if (synth.paused) synth.resume();
      synth.speak(u);
      netz = setTimeout(() => ende(true), 4000 + text.length * 160); // Sicherheitsnetz, falls onend ausbleibt
      // Startet die Stimme nicht (Handy ohne deutsche Stimme, App-Browser …), Hinweis zeigen
      waechter = setTimeout(() => { if (!gestartet && !fertig && !synth.speaking && !pausiert) zeigeTonHinweis(); }, 3000);
    };
    // Direkt nach einem Abbruch kurz warten (Chrome-Fehler); sonst sofort sprechen (wichtig für iPhone/iPad).
    const warte = 120 - (Date.now() - abgebrochenUm);
    if (warte > 0) setTimeout(los, warte); else los();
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
        await new Promise((r) => setTimeout(r, 200)); // kurze Pause nach jedem Satz
        break;
      }
    }
    await new Promise((r) => setTimeout(r, 400)); // längere Pause beim Sprecherwechsel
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
