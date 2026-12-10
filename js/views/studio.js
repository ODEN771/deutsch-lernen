// Audio-Studio (#/studio, nur für den Besitzer): erzeugt mit dem KI-Modell die Aufnahmen aller festen Kurstexte
// und speichert sie als kleine MP3-Dateien (mono, 24 kHz, 32 kbit/s). Danach verschlüsselt tools/tresor.py sie
// in den Ordner content/audio/. Lernende laden dann nur noch die kleinen Dateien – kein 145-MB-Modell.
import { h, btn, clear, bar } from '../ui.js';
import { store } from '../storage.js';
import { ladeIndex } from '../content.js';
import { ladeJson } from '../tresor.js';
import * as neuro from '../neuro.js';
import * as konserve from '../konserve.js';
import { sprechplan, schluessel, VORAUSWAHL, KANDIDATEN_ALLE } from '../sprechplan.js';
import { STIMMPROBE } from './ich.js';

const LAME = ['https://cdn.jsdelivr.net/npm/@breezystack/lamejs@1.2.7/+esm', 'https://esm.sh/@breezystack/lamejs@1.2.7'];
let lame = null;
async function encoder() {
  if (lame) return lame;
  let letzter; for (const q of LAME) { try { lame = await import(q); return lame; } catch (e) { letzter = e; } }
  throw letzter;
}
// 44,1 kHz → 24 kHz (sauber gefiltert vom Browser) → MP3
async function alsMp3(pcm, sr) {
  const ZIEL = 24000, n = Math.ceil(pcm.length * ZIEL / sr);
  const ctx = new OfflineAudioContext(1, n, ZIEL), buf = ctx.createBuffer(1, pcm.length, sr);
  buf.copyToChannel(pcm, 0); const q = ctx.createBufferSource(); q.buffer = buf; q.connect(ctx.destination); q.start();
  const x = (await ctx.startRendering()).getChannelData(0), i16 = new Int16Array(x.length);
  for (let i = 0; i < x.length; i++) i16[i] = Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767)));
  const { Mp3Encoder } = await encoder(), enc = new Mp3Encoder(1, ZIEL, 32), teile = [];
  for (let i = 0; i < i16.length; i += 1152) { const d = enc.encodeBuffer(i16.subarray(i, i + 1152)); if (d.length) teile.push(new Uint8Array(d)); }
  const ende = enc.flush(); if (ende.length) teile.push(new Uint8Array(ende));
  return new Blob(teile, { type: 'audio/mpeg' });
}
// ZIP ohne Kompression (MP3 ist schon komprimiert) – für Browser ohne Ordnerzugriff
function zip(dateien) {
  const crcT = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (u) => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = crcT[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const teile = [], zentral = []; let pos = 0; const te = new TextEncoder();
  for (const [name, daten] of dateien) {
    const n = te.encode(name), c = crc(daten), k = new DataView(new ArrayBuffer(30));
    k.setUint32(0, 0x04034b50, true); k.setUint16(4, 20, true); k.setUint32(14, c, true); k.setUint32(18, daten.length, true); k.setUint32(22, daten.length, true); k.setUint16(26, n.length, true);
    const z = new DataView(new ArrayBuffer(46));
    z.setUint32(0, 0x02014b50, true); z.setUint16(4, 20, true); z.setUint16(6, 20, true); z.setUint32(16, c, true); z.setUint32(20, daten.length, true); z.setUint32(24, daten.length, true); z.setUint16(28, n.length, true); z.setUint32(42, pos, true);
    teile.push(k.buffer, n, daten); zentral.push(z.buffer, n); pos += 30 + n.length + daten.length;
  }
  const zg = zentral.reduce((a, x) => a + (x.byteLength ?? x.length), 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, dateien.length, true); e.setUint16(10, dateien.length, true); e.setUint32(12, zg, true); e.setUint32(16, pos, true);
  return new Blob([...teile, ...zentral, e.buffer], { type: 'application/zip' });
}

const UMFANG = [['a1', 'Niveau A1 (Lektionen 1–8)'], ['grundlagen', 'Grundkurs'], ['pruefungen', 'Prüfungen'], ['einstufung', 'Einstufungstest'], ['stolpersteine', 'Stolpersteine'], ['a2', 'Niveau A2'], ['b1', 'Niveau B1'], ['b2', 'Niveau B2'], ['c1', 'Niveau C1']];

export async function studio(seite) {
  if (!store.s.profile.besitzer) { seite.append(h('section', { class: 'karte-box' }, h('h1', {}, '🎚 Audio-Studio'), h('p', {}, 'Dieser Bereich ist nur für den Besitzer.'), h('a', { class: 'btn', href: '#/besitzer' }, 'Zum Besitzer-Bereich'))); return; }
  const dateien = await (await fetch('content/alle-dateien.json')).json().catch(() => []);
  const wahl = new Set(['a1', 'grundlagen', 'pruefungen', 'einstufung', 'stolpersteine']);
  let langsam = true, laeuft = false, stopp = false, ordner = null;
  const status = h('p', { 'aria-live': 'polite' }, 'Wähle den Umfang und tippe auf „Plan berechnen“.');
  const balken = h('div', {}); const log = h('p', { class: 'klein', 'aria-live': 'polite' });
  let plan = [];
  const bereichVon = (d) => { const r = d.replace(/^content\//, '').split('/'); return r.length > 1 ? r[0] : r[0].replace(/\.json$/, ''); };
  const berechne = async () => {
    status.textContent = 'Lese die Inhalte …'; await ladeIndex();
    const m = new Map(), raten = langsam ? [1, 0.65] : [1];
    for (const d of dateien.filter((x) => wahl.has(bereichVon(x)))) {
      try { for (const x of sprechplan(await ladeJson(d), VORAUSWAHL, raten)) m.set(`${x.sid}|${x.marke}|${x.text}`, x); } catch { /* Datei überspringen */ }
    }
    for (const [g, satz] of Object.entries(STIMMPROBE)) for (const sid of KANDIDATEN_ALLE[g]) m.set(`${sid}|probe`, { text: satz, sid, marke: '1.00', rate: 1, langsam: false });
    const vorhanden = (await konserve.lade()).menge; plan = [];
    for (const x of m.values()) { x.k = await schluessel(x.text, x.sid, x.marke); if (!vorhanden.has(x.k)) plan.push(x); }
    const z = plan.reduce((a, x) => a + x.text.length, 0);
    status.textContent = `${m.size} Aufnahmen im Plan, ${m.size - plan.length} schon veröffentlicht, ${plan.length} fehlen (ca. ${Math.round(z / 12 / 60)} Minuten Ton, ca. ${Math.round(z / 12 * 4 / 1024)} MB).`;
    start.disabled = !plan.length;
  };
  const erzeuge = async () => {
    if (laeuft) return;
    if (!neuro.bereit()) { status.textContent = 'Die KI-Stimmen sind noch nicht geladen. Lade sie zuerst im Profil (Mein Profil → KI-Stimmen laden).'; return; }
    if (window.showDirectoryPicker && !ordner) { try { ordner = await window.showDirectoryPicker({ mode: 'readwrite' }); } catch { return; } }
    laeuft = true; stopp = false; start.disabled = true; halt.hidden = false;
    const fuerZip = []; let fertig = 0, uebersprungen = 0; const t0 = Date.now();
    for (const x of plan) {
      if (stopp) break;
      try {
        let ziel = null;
        if (ordner) {
          const unter = await ordner.getDirectoryHandle(x.k.slice(0, 2), { create: true });
          try { await unter.getFileHandle(x.k + '.mp3'); uebersprungen++; fertig++; continue; } catch { ziel = await unter.getFileHandle(x.k + '.mp3', { create: true }); }
        }
        const { pcm, sr } = await neuro.rohTon(x.text, x.sid, x.marke.endsWith('L') ? 0.65 : 1);
        const blob = await alsMp3(pcm, sr);
        if (ziel) { const w = await ziel.createWritable(); await w.write(blob); await w.close(); } else fuerZip.push([`${x.k.slice(0, 2)}/${x.k}.mp3`, new Uint8Array(await blob.arrayBuffer())]);
      } catch (e) { log.textContent = `Fehler bei „${x.text.slice(0, 40)}“: ${e.message}`; }
      fertig++;
      if (fertig % 5 === 0 || fertig === plan.length) { clear(balken).append(bar(fertig / plan.length, 'Fortschritt')); status.textContent = `${fertig} von ${plan.length} · ${Math.round((Date.now() - t0) / 60000)} Min.`; }
      // ohne Ordnerzugriff: alle 400 Aufnahmen ein ZIP herunterladen (schont den Arbeitsspeicher)
      if (!ordner && (fuerZip.length >= 400 || fertig === plan.length) && fuerZip.length) { const a = h('a', { href: URL.createObjectURL(zip(fuerZip.splice(0))), download: `audio-klar-${Date.now()}.zip` }); document.body.append(a); a.click(); a.remove(); }
    }
    if (!ordner && fuerZip.length) { const a = h('a', { href: URL.createObjectURL(zip(fuerZip)), download: `audio-klar-${Date.now()}.zip` }); document.body.append(a); a.click(); a.remove(); }
    laeuft = false; halt.hidden = true; start.disabled = false;
    status.textContent = stopp ? `Angehalten bei ${fertig} von ${plan.length}. Starte später noch einmal: fertige Aufnahmen werden übersprungen.` : `Fertig: ${fertig - uebersprungen} neue Aufnahmen${uebersprungen ? `, ${uebersprungen} waren schon da` : ''}. Jetzt verschlüsseln (Schritt 3).`;
  };
  const start = btn('▶ Aufnahmen erzeugen', erzeuge, 'gross'); start.disabled = true;
  const halt = btn('⏹ Anhalten', () => { stopp = true; }, 'sek'); halt.hidden = true;
  const z = neuro.neuroZustand();
  seite.append(h('header', {}, h('h1', {}, '🎚 Audio-Studio'), h('p', {}, 'Hier entstehen die fertigen Aufnahmen aller Kurstexte. Lernende laden danach nur kleine Audiodateien – der Ton startet sofort, auch auf alten Handys.')),
    h('section', { class: 'karte-box' }, h('h2', {}, '1 · Umfang wählen'),
      h('div', { class: 'studio-wahl' }, UMFANG.filter(([id]) => dateien.some((d) => bereichVon(d) === id)).map(([id, name]) => h('label', {}, h('input', { type: 'checkbox', checked: wahl.has(id), onchange: (e) => { e.target.checked ? wahl.add(id) : wahl.delete(id); } }), ' ' + name))),
      h('label', {}, h('input', { type: 'checkbox', checked: true, onchange: (e) => { langsam = e.target.checked; } }), ' auch die langsame Fassung (🐢) erzeugen'),
      h('div', { class: 'knopfreihe' }, btn('Plan berechnen', berechne, 'sek')), status),
    h('section', { class: 'karte-box' }, h('h2', {}, '2 · Aufnahmen erzeugen'),
      h('p', { class: 'klein' }, z.stand === 'bereit' ? '✅ KI-Stimmen sind aktiv.' : 'Die KI-Stimmen müssen geladen sein (Mein Profil → KI-Stimmen laden). Am besten am Computer in Chrome oder Edge.'),
      h('p', { class: 'klein' }, window.showDirectoryPicker ? 'Wähle beim Start den Ordner „audio-klar“ neben „inhalt-klar“ (im privaten Ordner content-source-PRIVATE). Die Dateien werden direkt dort gespeichert.' : 'Dieser Browser kann nicht direkt in einen Ordner schreiben: die Aufnahmen kommen als ZIP-Dateien. Entpacke sie in den Ordner „audio-klar“ neben „inhalt-klar“.'),
      h('div', { class: 'knopfreihe' }, start, halt), balken, log),
    h('section', { class: 'karte-box' }, h('h2', {}, '3 · Verschlüsseln und veröffentlichen'),
      h('p', {}, 'Im Terminal (im Projektordner):'),
      h('pre', { class: 'studio-code', lang: 'en', dir: 'ltr' }, "FREI_KEY='…' SITE_SECRET='…' python3 site/tools/tresor.py veroeffentlichen content-source-PRIVATE/inhalt-klar content-source-PRIVATE/audio-klar freie.json"),
      h('p', { class: 'klein' }, 'Danach den Ordner site/ zu GitHub hochladen. Schneller und ohne Browser geht es mit dem Werkzeug site/tools/audio-studio.mjs (Anleitung steht in der Datei).')),
    h('p', {}, h('a', { href: '#/besitzer' }, '← Zurück zum Kontrollzentrum')));
}
