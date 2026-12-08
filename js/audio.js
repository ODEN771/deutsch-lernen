// Audio: Sprachausgabe (Web Speech API), Aufnahme (MediaRecorder), Erkennung (SpeechRecognition), Soundeffekte
import { store } from './storage.js';
import { lev, norm } from './check.js';
import * as neuro from './neuro.js';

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
// Abspieler für die KI-Stimme. Beim ersten Tippen kurz stumm abspielen: danach darf er auf iPhone/Android jederzeit spielen.
const player = typeof Audio !== 'undefined' ? new Audio() : null;
const STILLE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
if (player) {
  player.preload = 'auto';
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* egal */ } // iPhone: auch im Lautlos-Modus hörbar
  addEventListener('pointerdown', () => { if (!neuAktiv && player.paused) { player.src = STILLE; player.play().catch(() => {}); } }, { once: true, capture: true });
  // KI-Stimme kurz nach dem Start vorbereiten (blockiert die Seite nicht)
  setTimeout(() => neuro.start(), 1500);
}
export const ttsVerfuegbar = () => !!synth || neuro.bereit();

// ---- Männer- und Frauenrollen ----
// Rollenname → Geschlecht (Frau …/Herr …, -in-Formen, bekannte Vornamen). Unbekannte Rollen wechseln sich ab.
const FRAUEN = new Set(['frau', 'lena', 'mia', 'elif', 'clara', 'nadia', 'ola', 'hanna', 'paula', 'ewa', 'aiko', 'svenja', 'seraina', 'ioana', 'anna', 'rania',
  'jule', 'sara', 'sarah', 'laura', 'julia', 'lisa', 'emma', 'sophie', 'maria', 'fatima', 'amina', 'leila', 'layla', 'yasmin', 'nora', 'eva', 'petra', 'sabine',
  'praxis', 'durchsage', 'mutter', 'mama', 'oma', 'tochter', 'schwester', 'tante']);
const MAENNER = new Set(['herr', 'mann', 'karim', 'jonas', 'omar', 'tobias', 'farid', 'tomás', 'tomas', 'paul', 'daniel', 'mateus', 'youssef', 'ali', 'paulo', 'max',
  'martin', 'benjamin', 'kevin', 'erwin', 'justin', 'tom', 'peter', 'lukas', 'felix', 'ben', 'leon', 'david', 'ahmed', 'mohamed', 'hassan', 'yusuf', 'stefan', 'michael',
  'kellner', 'moderator', 'angestellter', 'mitarbeiter', 'stadtführer', 'kunde', 'student', 'lehrer', 'verkäufer', 'werkstatt', 'arzt', 'chef', 'professor',
  'vater', 'papa', 'opa', 'sohn', 'bruder', 'onkel', 'polizist', 'fahrer', 'trainer', 'nachbar']);
const DR_FRAUEN = new Set(['kessler', 'marquardt', 'lorenz', 'jacobi']);
export function geschlecht(rolle) {
  if (typeof rolle !== 'string' || !rolle.trim()) return null;
  const w = rolle.trim().toLowerCase().split(/\s+/), a = w[0];
  if (FRAUEN.has(a)) return 'frau';
  if (MAENNER.has(a)) return 'mann';
  if (a === 'dr.' && DR_FRAUEN.has(w[w.length - 1])) return 'frau';
  if (/in$/.test(a) && a.length > 5) return 'frau'; // Moderatorin, Kundin, Professorin …
  return null;
}
// Geschlecht einer Gerätestimme am Namen erkennen (Apple, Microsoft, Google, Android)
const W_STIMMEN = /\b(anna|petra|helena|hedda|katja|amala|seraphina|louisa|elke|gisela|klarissa|maja|tanja|vicki|marlene|ingrid|yvonne|sandy|shelley|grandma|google deutsch|female|frau|weiblich)\b/i;
const M_STIMMEN = /\b(markus|stefan|hans|conrad|killian|florian|kasper|bernd|christoph|klaus|ralf|yannick|martin|viktor|eddy|reed|rocko|flo|grandpa|jonas|male|mann|männlich)\b/i;
export function stimmeGeschlecht(v) { const n = v?.name || ''; return W_STIMMEN.test(n) ? 'frau' : M_STIMMEN.test(n) ? 'mann' : null; }

const rollen = new Map();
export function resetRollen() { rollen.clear(); }
// { g: 'mann'|'frau'|null, rang: wievielte Rolle dieses Geschlechts (für leicht andere Tonhöhe) }
function rolleInfo(rolle) {
  if (rolle == null) return { g: null, rang: 0 };
  if (!rollen.has(rolle)) {
    let g = geschlecht(rolle);
    if (!g) { const alle = [...rollen.values()]; g = alle.length && alle[alle.length - 1].g === 'mann' ? 'frau' : 'mann'; }
    rollen.set(rolle, { g, rang: [...rollen.values()].filter((x) => x.g === g).length });
  }
  return rollen.get(rolle);
}
// Passende Gerätestimme wählen; gibt es keine Stimme des richtigen Geschlechts, die Tonhöhe verschieben
function waehleStimme({ g, rang }) {
  if (!stimmen.length) ladeStimmen();
  if (!g) return { voice: stimmen[0], pitch: 1 };
  const passend = stimmen.filter((v) => stimmeGeschlecht(v) === g);
  const variante = (r) => (g === 'mann' ? [1, 0.96, 1.04] : [1, 1.04, 0.96])[r % 3]; // nur ganz leicht – starke Verstellung klingt unheimlich
  if (passend.length) {
    const gute = passend.filter((v) => stimmenWert(v) >= stimmenWert(passend[0]) - 10);
    return { voice: gute[rang % gute.length], pitch: variante(Math.floor(rang / gute.length)) };
  }
  const v = stimmen[0], vg = v ? stimmeGeschlecht(v) : null;
  const basis = g === 'mann' ? (vg === 'mann' ? 1 : 0.85) : (vg === 'frau' ? 1 : 1.15);
  return { voice: v, pitch: Math.min(2, basis * variante(rang)) };
}

// ---- Wiedergabe mit echtem Stopp und Pause ----
// Jede neue Wiedergabe bekommt eine Laufnummer. Stopp erhöht die Nummer: laufende Dialoge brechen sofort ab.
// Pause: der aktuelle Satz wird abgebrochen und beim Fortsetzen neu gesprochen
// (speechSynthesis.pause() funktioniert mit vielen Stimmen nicht zuverlässig).
let lauf = 0, pausiert = false, pauseWarten = null, abgebrochenUm = 0, aktuell = null, neuAktiv = null;
const zuhoerer = new Set();
const melde = () => zuhoerer.forEach((f) => f({ pausiert, aktiv: !!synth?.speaking || pausiert || !!neuAktiv }));
export const aufZustand = (f) => { zuhoerer.add(f); return () => zuhoerer.delete(f); };
export const istPausiert = () => pausiert;
// Nur abbrechen, wenn wirklich etwas läuft: Chrome verschluckt sonst oft die nächste Äußerung.
function abbrechen() {
  if (synth && (synth.speaking || synth.pending || synth.paused)) { synth.cancel(); abgebrochenUm = Date.now(); }
}
function neuStopp() { if (neuAktiv) { try { player.pause(); } catch { /* egal */ } neuAktiv.ende(false); } }
export function stopSpeak() {
  lauf++; pausiert = false; const f = pauseWarten; pauseWarten = null; f?.();
  abbrechen(); neuStopp(); melde();
}
// KI-Stimme: echtes Anhalten der Audiodatei. Gerätestimme: Satz abbrechen und beim Fortsetzen neu sprechen.
export function pauseSpeak() { if (pausiert) return; pausiert = true; if (neuAktiv) player.pause(); else abbrechen(); melde(); }
export function weiterSpeak() {
  if (!pausiert) return; pausiert = false;
  if (neuAktiv) player.play().catch(() => neuAktiv?.ende('ersatz'));
  const f = pauseWarten; pauseWarten = null; f?.(); melde();
}

// ---- KI-Stimme abspielen ----
// Lange Texte in Abschnitte (~220 Zeichen) teilen: der nächste wird berechnet, während der aktuelle läuft.
function stuecke(t) {
  const out = []; let cur = '';
  for (const x of saetze(t)) { if (cur && (cur + ' ' + x).length > 220) { out.push(cur); cur = x; } else cur = cur ? cur + ' ' + x : x; }
  if (cur) out.push(cur);
  return out.length ? out : [String(t)];
}
function spiele(url, opts, text) {
  return new Promise((resolve) => {
    let fertig = false;
    const ctl = {
      ende(x) { if (fertig) return; fertig = true; player.onended = player.onerror = null; if (neuAktiv === ctl) neuAktiv = null; melde(); resolve(x); },
    };
    neuAktiv = ctl;
    // Immer Originalgeschwindigkeit: kein Dehnen, keine verstellte Tonhöhe (das klingt roboterhaft).
    // Das Tempo steuert die KI selbst beim Sprechen (laenge).
    player.preservesPitch = true; player.mozPreservesPitch = true; player.webkitPreservesPitch = true;
    player.defaultPlaybackRate = 1; player.src = url; player.playbackRate = 1; player.volume = 1;
    player.onended = () => ctl.ende(true);
    player.onerror = () => ctl.ende('ersatz');
    player.play().then(() => melde()).catch((e) => {
      if (e?.name !== 'AbortError') return ctl.ende('ersatz');
      setTimeout(() => { if (neuAktiv === ctl && player.paused && !pausiert) ctl.ende('ersatz'); }, 400);
    });
  });
}
// Ergebnis: true (fertig), false (abgebrochen) oder { rest } (mit der Gerätestimme weitersprechen)
// Sprechtempo der KI: 1 = natürlich; langsamer Modus (🐢) spricht wirklich langsamer, einzelne Wörter etwas deutlicher
function laengeFuer(text, opts) {
  const tempo = opts.rate || store.s.profile.tempo || 1;
  const kurz = String(text).trim().length < 14 ? 1.12 : 1;
  return Math.round(Math.min(1.8, Math.max(0.7, (1 / tempo) * kurz * 1.04)) * 100) / 100; // etwas ruhiger = weicher
}
// KI-Stimme einer Person: feste Stimme je Geschlecht und Reihenfolge im Gespräch; ohne Rolle die Erzählstimme
function sidFuer(rolle) {
  const b = neuro.besetzung(), { g, rang } = rolleInfo(rolle);
  if (!g) return b.erzaehler;
  const liste = b[g]; return liste[rang % liste.length];
}
async function neuroSprich(text, opts, meinLauf) {
  const teile = stuecke(text), wer = opts.sid ?? sidFuer(opts.rolle), laenge = laengeFuer(text, opts);
  for (let i = 0; i < teile.length; i++) {
    const p = neuro.erzeuge(teile[i], wer, laenge);
    if (teile[i + 1]) neuro.erzeuge(teile[i + 1], wer, laenge).catch(() => {});
    else if (i === 0 && opts.vorladen?.text) {
      const v = opts.vorladen;
      neuro.erzeuge(stuecke(v.text)[0], sidFuer(v.rolle), laengeFuer(v.text, { rate: opts.rate, rolle: v.rolle })).catch(() => {});
    }
    let url;
    try { url = await neuro.mitFrist(p, i ? 25000 : 15000); } catch (e) { neuro.fehlschlag(e); return { rest: teile.slice(i).join(' ') }; }
    if (lauf !== meinLauf) return false;
    while (pausiert) { await new Promise((r) => { pauseWarten = r; }); if (lauf !== meinLauf) return false; }
    const ok = await spiele(url, opts, teile[i]);
    if (ok === 'ersatz') { neuro.fehlschlag(); return { rest: teile.slice(i).join(' ') }; }
    if (!ok || lauf !== meinLauf) return false;
    neuro.erfolg();
  }
  return true;
}

// Liest Text vor. opts: { rolle, rate }. Ohne opts.intern beendet ein neuer Aufruf jede laufende Wiedergabe.
export function speak(text, opts = {}) {
  if (!opts.intern) { lauf++; pausiert = false; const f = pauseWarten; pauseWarten = null; f?.(); abbrechen(); neuStopp(); }
  if (!opts.geraet && neuro.bereit() && player && String(text).trim()) {
    const meinLauf = lauf;
    return neuroSprich(String(text), opts, meinLauf).then((r) => (r && typeof r === 'object' ? (lauf === meinLauf ? geraetSprich(r.rest, opts) : false) : r));
  }
  neuro.bedarf();
  return geraetSprich(text, opts);
}
// Gerätestimme (Web Speech API) – Ersatz, wenn die KI-Stimme nicht verfügbar ist
function geraetSprich(text, opts = {}) {
  return new Promise((resolve) => {
    if (!synth || istAppBrowser) { if (!opts.intern || !hinweisGezeigt) zeigeTonHinweis(); if (!synth) return resolve(false); }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'de-DE';
    // Deutlicher: etwas langsamer als normal, einzelne Wörter noch etwas langsamer; immer volle Lautstärke
    // Natürliches Tempo; nur einzelne Wörter etwas langsamer
    const basis = (opts.rate || store.s.profile.tempo || 1) * 0.97;
    u.rate = String(text).trim().length < 14 ? basis * 0.9 : basis;
    u.volume = 1; u.pitch = 1;
    if (!stimmen.length) ladeStimmen();
    const wahl = waehleStimme(rolleInfo(opts.rolle));
    if (wahl.voice) u.voice = wahl.voice;
    u.pitch = wahl.pitch;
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
// Vor dem Abspielen das ganze Gespräch lesen: jede Person bekommt ihre feste Stimme (Mann/Frau),
// Personen ohne erkennbares Geschlecht bekommen das Gegenteil ihres Gesprächspartners.
function besetzen(zeilen) {
  resetRollen();
  const namen = [...new Set(zeilen.map((z) => z.rolle ?? 0))];
  const bekannt = namen.filter((n) => geschlecht(n)), offen = namen.filter((n) => !geschlecht(n));
  bekannt.forEach((n) => rolleInfo(n));
  for (const n of offen) {
    const gs = [...rollen.values()].map((x) => x.g);
    const m = gs.filter((x) => x === 'mann').length, f = gs.length - m;
    const g = m > f ? 'frau' : f > m ? 'mann' : (gs.length ? (gs[gs.length - 1] === 'mann' ? 'frau' : 'mann') : 'mann');
    rollen.set(n, { g, rang: gs.filter((x) => x === g).length });
  }
}
export async function speakDialog(zeilen, opts = {}) {
  stopSpeak(); const meinLauf = lauf;
  besetzen(zeilen);
  for (let zi = 0; zi < zeilen.length; zi++) {
    const z = zeilen[zi];
    // KI-Stimme: ganze Zeile auf einmal (klingt natürlicher, Pause ist sowieso sekundengenau); nächste Zeile vorausberechnen
    const ki = neuro.bereit();
    for (const satz of ki ? [z.text] : saetze(z.text)) {
      for (;;) {
        if (lauf !== meinLauf || opts.abbruch?.()) return false;
        if (pausiert) { await new Promise((r) => { pauseWarten = r; }); continue; }
        const r = await speak(satz, { rolle: z.rolle ?? 0, rate: opts.rate, intern: true, vorladen: ki ? zeilen[zi + 1] : undefined });
        if (lauf !== meinLauf) return false;
        if (pausiert && r !== true) continue; // Gerätestimme: nach dem Fortsetzen denselben Satz noch einmal
        if (!ki) await new Promise((r) => setTimeout(r, 250)); // Pause nach jedem Satz (die KI macht sie selbst)
        break;
      }
    }
    // Natürliche Pause: länger, wenn eine andere Person weiterspricht
    const wechsel = zeilen[zi + 1] && (zeilen[zi + 1].rolle ?? 0) !== (z.rolle ?? 0);
    await new Promise((r) => setTimeout(r, wechsel ? 550 : 350));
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
