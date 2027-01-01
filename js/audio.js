// Audio: Sprachausgabe (Web Speech API), Aufnahme (MediaRecorder), Erkennung (SpeechRecognition), Soundeffekte
import { store } from './storage.js';
import { lev, norm } from './check.js';
import * as neuro from './neuro.js';
import { saetze } from './sprechtext.js';
import { geschlecht, besetze, stimmeFuer, stuecke, VORAUSWAHL } from './sprechplan.js';
export { stuecke };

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
export const __spieler = player; // nur für automatische Tests
const STILLE = 'data:audio/wav;base64,UklGRkYDAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YSIDAAAA' + 'A'.repeat(1068); // 0,05 s echte Stille (eine leere Datei lehnt Safari ab)
if (player) {
  player.preload = 'auto';
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* egal */ } // iPhone: auch im Lautlos-Modus hörbar
  // Beim Tippen zählt „pointerdown“ auf dem iPhone noch nicht als Erlaubnis, erst „touchend“/„click“: so lange versuchen, bis es geklappt hat.
  const ARTEN = ['pointerdown', 'touchend', 'click'];
  const entsperren = () => {
    if (neuAktiv || !player.paused) return;
    player.src = STILLE;
    player.play().then(() => ARTEN.forEach((a) => removeEventListener(a, entsperren, true))).catch(() => {});
  };
  ARTEN.forEach((a) => addEventListener(a, entsperren, true));
  // KI-Stimme kurz nach dem Start vorbereiten (blockiert die Seite nicht)
  setTimeout(() => neuro.start(), 1500);
}
export const ttsVerfuegbar = () => !!synth || neuro.vielleicht();

// ---- Männer- und Frauenrollen ----
// geschlecht(rolle) und die Besetzung stehen in sprechplan.js (auch vom Audio-Studio genutzt)
export { geschlecht };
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
function spiele(url, opts, text, wieSchnell = 1) {
  return new Promise((resolve) => {
    let fertig = false;
    const ctl = {
      ende(x) { if (fertig) return; fertig = true; player.onended = player.onerror = null; if (neuAktiv === ctl) neuAktiv = null; melde(); resolve(x); },
    };
    neuAktiv = ctl;
    // Immer Originalgeschwindigkeit: kein Dehnen, keine verstellte Tonhöhe (das klingt roboterhaft).
    // Das Tempo steuert die KI selbst beim Sprechen (laenge).
    player.preservesPitch = true; player.mozPreservesPitch = true; player.webkitPreservesPitch = true;
    player.defaultPlaybackRate = wieSchnell; player.src = url; player.playbackRate = wieSchnell; player.volume = 1;
    player.onended = () => ctl.ende(true);
    player.onerror = () => ctl.ende('ersatz');
    player.play().then(() => melde()).catch((e) => {
      if (e?.name !== 'AbortError') return ctl.ende('ersatz');
      setTimeout(() => { if (neuAktiv === ctl && player.paused && !pausiert) ctl.ende('ersatz'); }, 400);
    });
  });
}
// Sprechtempo: 1 = natürlich; der langsame Modus (🐢) übergibt z. B. 0,65. Das Tempo setzt die KI selbst um
// (langsamer sprechen und längere Pausen) – es wird nichts gedehnt und keine Tonhöhe verstellt.
const rateFuer = (opts) => opts.rate || store.s.profile.tempo || 1;
// KI-Stimme einer Person: feste Stimme je Geschlecht und Reihenfolge im Gespräch; ohne Rolle die Erzählstimme
export function sidFuer(rolle) {
  return rolle == null ? neuro.besetzung().erzaehler : stimmeFuer(rolleInfo(rolle), neuro.besetzung());
}
const warte = (ms, meinLauf) => new Promise((r) => { const t0 = Date.now(); const tick = () => (lauf !== meinLauf || (!pausiert && Date.now() - t0 >= ms) ? r() : setTimeout(tick, 40)); tick(); });
// Ergebnis: true (fertig), false (abgebrochen) oder { rest, von } (ab Abschnitt „von“ mit der Gerätestimme weitersprechen)
async function neuroSprich(text, opts, meinLauf) {
  const teile = stuecke(text), rate = rateFuer(opts);
  // Im Profil eine andere Stimme gewählt, für die es keine Aufnahme gibt? Dann die Aufnahme der Standardstimme (besser als eine Computerstimme).
  const ersatz = opts.sid ? null : opts.rolle == null ? VORAUSWAHL.erzaehler : stimmeFuer(rolleInfo(opts.rolle), VORAUSWAHL);
  const gewaehlt = opts.sid ?? sidFuer(opts.rolle);
  for (let i = 0; i < teile.length; i++) {
    const wer = await neuro.mitFrist(neuro.mitAufnahme(teile[i], gewaehlt, ersatz), 8000).catch(() => gewaehlt);
    if (lauf !== meinLauf) return false;
    const p = neuro.clip(teile[i], wer, rate);
    if (teile[i + 1]) neuro.clip(teile[i + 1], wer, rate).catch(() => {});
    else if (opts.vorladen?.text) {
      const v = opts.vorladen;
      neuro.clip(stuecke(v.text)[0], v.sid ?? sidFuer(v.rolle), rate).catch(() => {});
    }
    let url, schnell = 1;
    try { url = await neuro.mitFrist(p, i ? 25000 : 15000); } catch (e) { neuro.fehlschlag(e); url = null; }
    // Keine Aufnahme in diesem Tempo? Dann die normale Aufnahme etwas langsamer/schneller abspielen (besser als die Gerätestimme)
    if (!url && rate !== 1 && lauf === meinLauf) {
      try { url = await neuro.mitFrist(neuro.clip(teile[i], wer, 1), 15000); schnell = Math.min(1.5, Math.max(0.75, rate)); } catch { url = null; }
    }
    if (lauf !== meinLauf) return false;
    if (!url) return { rest: teile.slice(i).join(' '), von: i };
    while (pausiert) { await new Promise((r) => { pauseWarten = r; }); if (lauf !== meinLauf) return false; }
    const ok = await spiele(url, opts, teile[i], schnell);
    if (ok === 'ersatz') { neuro.fehlschlag(); return { rest: teile.slice(i).join(' '), von: i }; }
    if (!ok || lauf !== meinLauf) return false;
    neuro.erfolg();
    if (teile[i + 1]) { await warte(rate < 0.8 ? 450 : 300, meinLauf); if (lauf !== meinLauf) return false; }
  }
  return true;
}

// Liest Text vor. opts: { rolle, rate }. Ohne opts.intern beendet ein neuer Aufruf jede laufende Wiedergabe.
// Zuerst eine fertige Aufnahme oder die KI-Stimme; gibt es beides nicht, spricht die Gerätestimme.
export function speak(text, opts = {}) {
  if (!opts.intern) { lauf++; pausiert = false; const f = pauseWarten; pauseWarten = null; f?.(); abbrechen(); neuStopp(); }
  if (!opts.geraet && player && String(text).trim() && neuro.vielleicht()) {
    const meinLauf = lauf;
    return neuroSprich(String(text), opts, meinLauf).then((r) => {
      if (!r || typeof r !== 'object') return r;
      if (lauf !== meinLauf) return false;
      if (!r.von) neuro.bedarf();
      if (opts.nurKi && !r.von) return 'keinKi';
      return geraetSprich(r.rest, opts);
    });
  }
  neuro.bedarf();
  return opts.nurKi ? Promise.resolve('keinKi') : geraetSprich(text, opts);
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
      if (pausiert && opts.intern) return ende(false); // Pause genau vor dem Sprechen: der Satz kommt beim Fortsetzen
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
// Gerätestimme: kurze Sätze statt langer Texte (Chrome bricht lange Äußerungen sonst ab, Pause/Fortsetzen ist satzgenau).
// Vor dem Abspielen das ganze Gespräch lesen: jede Person bekommt ihre feste Stimme (Mann/Frau),
// Personen ohne erkennbares Geschlecht bekommen das Gegenteil ihres Gesprächspartners.
export function besetzen(zeilen) {
  resetRollen();
  besetze(zeilen).forEach((info, name) => rollen.set(name, info));
}
// Eine einzelne Zeile eines Gesprächs vorlesen – mit derselben Stimme wie im ganzen Gespräch
export function speakZeile(zeilen, i, opts = {}) {
  besetzen(zeilen);
  return speak(zeilen[i].text, { ...opts, rolle: zeilen[i].rolle ?? 0, sid: zeilen[i].sid });
}
export async function speakDialog(zeilen, opts = {}) {
  stopSpeak(); const meinLauf = lauf;
  besetzen(zeilen);
  for (let zi = 0; zi < zeilen.length; zi++) {
    const z = zeilen[zi]; let erledigt = false;
    opts.beiZeile?.(zi);
    // Fertige Aufnahme oder KI-Stimme: ganze Zeile auf einmal (klingt natürlicher, Pause ist sekundengenau); nächste Zeile vorausladen
    while (neuro.vielleicht()) {
      if (lauf !== meinLauf || opts.abbruch?.()) return false;
      if (pausiert) { await new Promise((r) => { pauseWarten = r; }); continue; }
      const r = await speak(z.text, { rolle: z.rolle ?? 0, sid: z.sid, rate: opts.rate, intern: true, nurKi: true, vorladen: zeilen[zi + 1] });
      if (lauf !== meinLauf) return false;
      if (r === 'keinKi') break;
      if (pausiert && r !== true) continue;
      erledigt = true; break;
    }
    // Gerätestimme: Satz für Satz
    for (const satz of erledigt ? [] : saetze(z.text)) {
      for (;;) {
        if (lauf !== meinLauf || opts.abbruch?.()) return false;
        if (pausiert) { await new Promise((r) => { pauseWarten = r; }); continue; }
        const r = await speak(satz, { rolle: z.rolle ?? 0, rate: opts.rate, intern: true, geraet: true });
        if (lauf !== meinLauf) return false;
        if (pausiert && r !== true) continue; // nach dem Fortsetzen denselben Satz noch einmal
        await new Promise((r) => setTimeout(r, 250)); // Pause nach jedem Satz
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

// ---- Hörfolge: mehrere Aufnahmen als EIN Hörtext (mit Zeitleiste, Springen und Tempo) ----
// zeilen: [{ text, rolle }] (Gespräch) oder [{ text, sid }] (feste Erzählstimme). beiStand({ zeit, dauer, laeuft, zeile, ende })
export function hoerfolge(zeilen, { beiStand = () => {}, pause = 0.45, innen = 0.3 } = {}) {
  let teile = null, laden = null, tempo = 1, zeit = 0, laeuft = false, meins = null, takt = null;
  const dauer = () => { const l = teile?.[teile.length - 1]; return l ? l.start + l.dauer : 0; };
  const stand = (ende = false) => beiStand({ zeit, dauer: dauer(), laeuft, ende, zeile: teile && (laeuft || zeit) ? (teile.findLast((t) => t.start <= zeit + 0.01) || teile[0]).zeile : -1 });
  const laenge = (url) => new Promise((ok, nein) => { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => ok(a.duration); a.onerror = () => nein(new Error('Aufnahme defekt')); a.src = url; });
  // Alle Aufnahmen holen; fehlt eine, gibt es keine Zeitleiste (dann liest speakDialog vor)
  const lade = () => (laden ||= (async () => {
    const rollen = besetze(zeilen), b = neuro.besetzung(), liste = [];
    zeilen.forEach((z, zi) => { const st = stuecke(z.text), sid = z.sid || stimmeFuer(rollen.get(z.rolle ?? 0), b);
      st.forEach((text, i) => liste.push({ text, sid, zeile: zi, pause: i < st.length - 1 ? innen : pause })); });
    // Fehlt eine Aufnahme, sofort aufgeben: dann liest speakDialog vor, ohne dass man warten muss
    if (!(await neuro.mitFrist(Promise.all(liste.map((t) => neuro.hatAufnahme(t.text, t.sid))), 10000)).every(Boolean)) throw new Error('keine Aufnahme');
    let n = 0;
    const arbeiter = async () => { while (n < liste.length) { const t = liste[n++]; const url = await neuro.mitFrist(neuro.clip(t.text, t.sid, 1), 25000); if (!url) throw new Error('keine Aufnahme'); t.url = url; t.dauer = await laenge(url); } };
    await Promise.all(Array.from({ length: 6 }, arbeiter));
    let s = 0; for (const t of liste) { t.start = s; s += t.dauer + t.pause; }
    teile = liste; stand();
  })().catch((e) => { laden = null; throw e; }));
  const halt = () => { clearInterval(takt); takt = null; laeuft = false; };
  // Ab einer Stelle spielen. Andere Wiedergaben werden beendet; beginnt danach eine andere, hält diese hier an.
  async function spieleAb(t, nochmal = true) {
    stopSpeak(); const nr = lauf; zeit = Math.max(0, Math.min(t, dauer() - 0.05)); laeuft = true;
    const ctl = meins = { ende() { if (neuAktiv === ctl) neuAktiv = null; if (meins === ctl) { halt(); meins = null; stand(); melde(); } } };
    neuAktiv = ctl; stand();
    let i = teile.findLastIndex((x) => x.start <= zeit);
    let ab = zeit - teile[i].start;
    for (; i < teile.length; i++) {
      const x = teile[i];
      if (ab < x.dauer - 0.02) {
        const ok = await new Promise((fertig) => {
          player.onended = () => fertig(true); player.onerror = () => fertig(false); ctl.weg = () => fertig(false);
          player.preservesPitch = true; player.webkitPreservesPitch = true;
          player.defaultPlaybackRate = tempo; player.src = x.url; player.playbackRate = tempo; player.volume = 1;
          const start = () => { if (lauf === nr && ab > 0.02) player.currentTime = ab; };
          if (ab > 0.02) player.addEventListener('loadedmetadata', start, { once: true });
          clearInterval(takt); takt = setInterval(() => { if (lauf !== nr) return fertig(false); if (!player.paused) { zeit = x.start + Math.min(x.dauer, player.currentTime); stand(); } }, 120);
          player.play().catch((e) => { if (e?.name !== 'AbortError') fertig(false); });
        });
        clearInterval(takt);
        if (lauf !== nr) return false;
        if (!ok) { player.onended = player.onerror = null; ctl.ende(); laden = null; const wo = zeit;
          // Adresse abgelaufen (lange Pause)? Einmal neu laden und an derselben Stelle weiter
          if (nochmal && lauf === nr) { try { await lade(); if (lauf === nr) return spieleAb(wo, false); } catch { /* unten */ } }
          return false; }
      }
      ab = 0;
      if (i < teile.length - 1) { zeit = x.start + x.dauer; await new Promise((r) => setTimeout(r, x.pause * 1000 / tempo)); if (lauf !== nr) return false; zeit = teile[i + 1].start; }
    }
    player.onended = player.onerror = null; halt(); meins = null; neuAktiv = null; zeit = 0; stand(true); melde();
    return true;
  }
  return {
    lade, bereit: () => !!teile, laeuft: () => laeuft, zeit: () => zeit, dauer,
    spiele: () => spieleAb(zeit),
    pause() { if (laeuft) stopSpeak(); },
    springe(t) { zeit = Math.max(0, Math.min(t, dauer())); if (laeuft) return spieleAb(zeit); stand(); return Promise.resolve(false); },
    setTempo(t) { tempo = t; if (laeuft) { player.defaultPlaybackRate = t; player.playbackRate = t; } },
  };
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
