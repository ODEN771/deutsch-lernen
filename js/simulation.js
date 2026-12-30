// Prüfungssimulation nach Konfiguration (js/sim/<prüfung>.js): Übungs- und Prüfungsmodus, Antwortbogen, Punkte wie im
// jeweiligen Format, Schreiben mit automatischer Vorprüfung + Bewertungsraster, Sprechen mit Aufnahme und Gesprächspartner.
// Die Inhalte (Modellsätze) liegen verschlüsselt unter content/pruefungen/<prüfung>-<satz>.json:
//   { exam, satz, thema?, module: { <modulId>: { <teilId>: [ { titel, anweisung?, material?, uebungen: [...] } ] } } }
// Neue Prüfung (z. B. B2/C1)? Nur eine Konfigurationsdatei in js/sim/ anlegen, in js/sim/index.js eintragen und Modellsätze schreiben.
import { h, clear, btn, bar, pct } from './ui.js';
import { renderExercise, feedback, recorderWidget } from './exercise.js';
import { checkExercise, punkte as anteilFuer } from './check.js';
import { material } from './pruefung.js';
import { speak, stopSpeak, erkennungVerfuegbar, erkenne, aufnahmeVerfuegbar } from './audio.js';
import { store } from './storage.js';
import { konfetti } from './feier.js';
import { teileAbschnitt, leistenHoehe } from './teilung.js';

const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const zahl = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
const frei = (ex) => ex.typ === 'freiesSchreiben' || ex.typ === 'sprechaufgabe';
export const HINWEIS = (K) => `Übungssimulation im Format von ${K.pruefung} – keine offizielle Prüfung`;

// ---------- Punkte ----------
export const modulMax = (m) => (m.max != null ? m.max : Math.round(m.teile.reduce((a, t) => a + (t.items || 1) * (t.punkte || 1), 0) * (m.faktor || 1) * 100) / 100);
// roh: { modulId: { teilId: Punkte } } → Auswertung nach den Regeln der Konfiguration
export function werte(K, roh, nurModule) {
  const mods = K.module.filter((m) => !nurModule || nurModule.includes(m.id)).map((m) => {
    const summe = m.teile.reduce((a, t) => a + (roh[m.id]?.[t.id] || 0), 0), max = modulMax(m);
    const p = Math.min(max, Math.round(summe * (m.faktor || 1) * (m.runden || 2)) / (m.runden || 2));
    return { id: m.id, titel: m.titel, punkte: p, max, quote: max ? p / max : 0, selbst: !!m.selbst };
  });
  const W = K.wertung, gesamt = mods.reduce((a, m) => a + m.punkte, 0), max = mods.reduce((a, m) => a + m.max, 0), quote = max ? gesamt / max : 0;
  const gruppen = (W.gruppen || []).map((g) => { const ms = mods.filter((m) => g.module.includes(m.id)); if (ms.length < g.module.length) return null; const p = ms.reduce((a, m) => a + m.punkte, 0), mx = ms.reduce((a, m) => a + m.max, 0); return { titel: g.titel, punkte: p, max: mx, ok: p >= mx * g.bestehen, grenze: mx * g.bestehen }; }).filter(Boolean);
  const stufe = (q, p) => (W.noten || []).find(([ab]) => (W.notenInPunkten ? p : q * 100) >= ab)?.[1] || null;
  if (W.notenProModul) mods.forEach((m) => { m.note = m.quote >= W.bestehen ? stufe(m.quote, m.punkte) : null; });
  const proModul = W.proModul ? mods.every((m) => m.quote >= W.proModul) : true;
  const minima = Object.entries(W.minima || {}).map(([id, min]) => { const m = mods.find((x) => x.id === id); return m ? { titel: m.titel, punkte: m.punkte, max: m.max, ok: m.punkte >= min, grenze: min } : null; }).filter(Boolean);
  gruppen.push(...minima);
  const bestanden = quote >= W.bestehen && proModul && gruppen.every((g) => g.ok);
  const note = bestanden && !W.notenProModul ? stufe(quote, gesamt) : null;
  return { mods, gesamt, max, quote, gruppen, bestanden, note, vollstaendig: !nurModule || nurModule.length === K.module.length };
}

// ---------- Schreiben: automatische Vorprüfung ----------
const woerter = (t) => (String(t).match(/[\p{L}\d-]+/gu) || []).length;
const KONNEKTOREN = ['und', 'aber', 'oder', 'denn', 'weil', 'dass', 'deshalb', 'dann', 'danach', 'trotzdem', 'außerdem', 'wenn', 'obwohl', 'zuerst', 'später', 'damit', 'also'];
export function pruefeText(ex, text) {
  const t = ' ' + String(text).toLowerCase().replace(/\s+/g, ' ') + ' ', n = woerter(text), [min, max] = ex.woerter || [25, 60], k = [];
  for (const p of ex.punkte || []) k.push({ art: 'inhalt', text: `Inhaltspunkt: ${p.text}`, ok: (p.woerter || []).some((w) => t.includes(w.toLowerCase())) });
  k.push({ art: 'umfang', text: `Umfang: ${min}–${max} Wörter empfohlen (du hast ${n})`, ok: n >= min * 0.8 });
  if (ex.form !== 'forum') {
    k.push({ art: 'form', text: ex.register === 'Sie' ? 'Anrede passt (Sehr geehrte … / Guten Tag …)' : 'Anrede passt (Liebe … / Lieber … / Hallo …)', ok: ex.register === 'Sie' ? /^\s*(sehr geehrte|guten tag|liebe frau|lieber herr)/i.test(text) : /^\s*(liebe[rs]?|hallo|hi|guten tag)/i.test(text) });
    k.push({ art: 'form', text: ex.register === 'Sie' ? 'Gruß am Ende (Mit freundlichen Grüßen …)' : 'Gruß am Ende (Viele Grüße / Liebe Grüße …)', ok: (ex.register === 'Sie' ? /(gr(ü|ue)(ß|ss)en?|vielen dank|hochachtungsvoll)/i : /(gr(ü|ue)(ß|ss)e?|bis (bald|dann|gleich|morgen|später|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag)|dein[e]?\s|tsch(ü|ue)ss?|bussi|servus|ciao|baba|danke)/i).test(String(text).trim().split(/\n|[.!?]\s/).slice(-3).join(' ')) });
    if (ex.register) k.push({ art: 'form', text: ex.register === 'Sie' ? 'Höfliche Form „Sie“ (kein „du“)' : 'Persönliche Form „du“ (kein „Sie“)', ok: ex.register === 'Sie' ? !/\b(du|dich|dir|dein\w*)\b/.test(text) : !/\b(Ihnen|Ihre[rnms]?)\b/.test(text) });
  }
  const kon = new Set(KONNEKTOREN.filter((w) => new RegExp('(^|[^a-zäöüß])' + w + '([^a-zäöüß]|$)').test(t)));
  const noetig = min >= 45 ? 2 : 0;
  if (noetig) k.push({ art: 'sprache', text: `Sätze verbinden (und, aber, weil, dann, deshalb …): du nutzt ${kon.size} verschiedene`, ok: kon.size >= noetig });
  const klein = (String(text).replace(/\b(z|d|u|v|ca|bzw|usw|Nr|Tel|Str|Dr)\.\s*/g, '').match(/[.!?]\s+[a-zäöü]/g) || []).length;
  k.push({ art: 'sprache', text: 'Satzanfänge groß, Satzzeichen am Ende', ok: klein <= 1 && /[.!?]/.test(text) });
  return k;
}
// Vorschlag für das Bewertungsraster: Inhalt aus den Inhaltspunkten, die übrigen Kriterien aus Form und Sprache (vorsichtig geschätzt)
export function rasterVorschlag(raster, kriterien, leer) {
  if (leer) return raster.map(() => 0);
  const q = (art) => { const x = kriterien.filter((k) => k.art === art); return x.length ? x.filter((k) => k.ok).length / x.length : 0.6; };
  const inhalt = Math.min(q('inhalt'), kriterien.find((k) => k.art === 'umfang')?.ok ? 1 : 0.6), rest = (q('form') + q('sprache')) / 2;
  return raster.map(([, max, art]) => Math.round(max * (art === 'inhalt' ? inhalt : Math.min(0.75, rest) * (inhalt > 0 ? 1 : 0.3)) * 2) / 2);
}
function rasterWahl(raster, werteStart, beiAenderung) {
  const w = [...werteStart];
  return h('table', { class: 'raster' }, h('thead', {}, h('tr', {}, h('th', {}, 'Kriterium'), h('th', {}, 'Punkte'))), h('tbody', {}, raster.map(([name, max], i) => h('tr', {}, h('th', { scope: 'row' }, name),
    h('td', {}, h('select', { class: 'eingabe', 'aria-label': name, onchange: (e) => { w[i] = +e.target.value; beiAenderung(w); } }, [...Array(max * 2 + 1)].map((_, n) => h('option', { value: n / 2, selected: n / 2 === w[i] }, `${zahl(n / 2)} / ${max}`))))))));
}

// ---------- Sprechen: Gesprächspartner (Computerstimme) + Aufnahme ----------
function sprechKarte(ex, uebung) {
  const box = h('div', { class: 'sim-sprechen' });
  if (ex.karten?.length) box.append(h('div', { class: 'sim-karten', lang: 'de' }, ex.karten.map((k) => h('span', { class: 'sim-wortkarte' }, k))));
  if (ex.partner?.length) {
    let i = -1; const verlauf = h('ol', { class: 'sim-dialog', 'aria-live': 'polite' });
    const naechste = btn('▶ Gespräch beginnen', async () => {
      i++; if (i >= ex.partner.length) return;
      const z = ex.partner[i], zeile = h('li', {}, h('p', { class: 'sim-partner' }, h('strong', {}, 'Partner/in: '), h('span', { lang: 'de' }, uebung ? z.sagt : '…'), ' ', h('button', { type: 'button', class: 'chip', 'aria-label': 'Noch einmal hören', onclick: () => speak(z.sagt) }, '🔊')),
        z.tipp ? h('p', { class: 'klein' }, h('strong', {}, 'Du: '), h('span', { lang: 'de' }, z.tipp)) : null, aufnahmeVerfuegbar() ? recorderWidget(null) : null);
      verlauf.append(zeile); naechste.textContent = i + 1 >= ex.partner.length ? '✔ Gespräch fertig' : 'Weiter: Partner/in antwortet →'; naechste.disabled = i + 1 >= ex.partner.length;
      if (erkennungVerfuegbar() && uebung) zeile.append(btn('🎤 Was versteht die Spracherkennung?', async (e) => { const b = e.currentTarget; b.disabled = true; try { const t = await erkenne(); zeile.append(h('p', { class: 'klein' }, 'Verstanden wurde: ', h('q', { lang: 'de' }, t || '–'))); } catch { /* optional */ } b.disabled = false; }, 'sek'));
      await speak(z.sagt);
    });
    box.append(h('p', { class: 'klein' }, 'Dein Gesprächspartner ist eine Computerstimme. Höre zu, antworte laut und nimm dich auf.'), verlauf, naechste);
  } else if (aufnahmeVerfuegbar()) box.append(recorderWidget(null));
  if (uebung && ex.vorbild) box.append(h('details', {}, h('summary', {}, 'Beispiel anzeigen'), h('blockquote', { class: 'muster', lang: 'de' }, ex.vorbild)));
  if (!aufnahmeVerfuegbar()) box.append(h('p', { class: 'warum' }, 'Dieser Browser kann nicht aufnehmen. Sprich die Aufgabe laut.'));
  return box;
}

// ---------- Ablauf ----------
// S = Modellsatz, K = Konfiguration, opts: { modus: 'pruefung'|'uebung', module?: [ids], zurueck }
export function runSimulation(root, K, S, opts = {}) {
  const uebung = opts.modus === 'uebung', module = K.module.filter((m) => S.module[m.id] && (!opts.module || opts.module.includes(m.id)));
  let mi = -1, uhr = null, rest = 0, fertig = false; const roh = {}, protokoll = []; // protokoll: { modul, teil, nr, ex, gegeben, r, abschnitt }
  const stoppen = () => { clearInterval(uhr); stopSpeak(); window.removeEventListener('beforeunload', warnen); };
  const warnen = (e) => { if (!fertig && mi >= 0 && !uebung) { e.preventDefault(); e.returnValue = ''; } };
  const kopfzeile = () => h('p', { class: 'sim-hinweis' }, HINWEIS(K));

  const start = () => {
    clear(root).append(h('div', { class: 'karte-box pr-start' }, kopfzeile(), h('h1', {}, h('span', { 'data-kein-i18n': '' }, K.kurz), ' · ', h('span', {}, `Modellsatz ${S.satz}`)), h('p', {}, uebung ? 'Übungsmodus: ohne Zeitdruck. Du kannst jeden Abschnitt sofort prüfen, Hörtexte beliebig oft hören und danach das Transkript lesen.' : 'Prüfungsmodus: wie in der echten Prüfung. Jeder Teil hat seine eigene Zeit, Hörtexte laufen nur so oft wie vorgesehen, die Lösungen siehst du erst am Ende.'),
      h('ul', {}, module.map((m) => h('li', {}, h('strong', {}, m.titel), ` – ${m.minuten} Min. · ${zahl(modulMax(m))} Punkte`))),
      h('p', { class: 'klein' }, K.wertung.text), h('div', { class: 'knopfreihe' }, btn(uebung ? '▶ Übung starten' : '▶ Prüfung starten', () => { window.addEventListener('beforeunload', warnen); naechstesModul(); }, 'gross'), opts.zurueck ? h('a', { class: 'btn sek', href: opts.zurueck }, 'Zurück') : null)));
  };

  const naechstesModul = () => {
    stoppen(); window.addEventListener('beforeunload', warnen); mi++;
    if (mi >= module.length) return ergebnis();
    const m = module[mi], inhalt = S.module[m.id], eintraege = []; let nr = 0;
    const uhrEl = h('span', { class: 'pr-uhr', role: 'timer', 'aria-live': 'off' }), bogen = h('div', { class: 'sim-bogen-liste' });
    const seite = h('div', { class: 'sim-modul' });
    for (const t of m.teile) {
      const abschnitte = inhalt[t.id] || []; if (!abschnitte.length) continue;
      seite.append(h('h2', { class: 'sim-teil', id: `sim-${m.id}-${t.id}` }, t.titel, h('span', { class: 'klein' }, ` · ${zahl((t.items || 1) * (t.punkte || 1) * (m.faktor || 1))} Punkte`)));
      if (t.anweisung) seite.append(h('p', { class: 'anweisung', lang: 'de' }, t.anweisung));
      abschnitte.forEach((a) => {
        const box = h('div', { class: 'karte-box pr-abschnitt' }, a.titel ? h('h3', { lang: 'de' }, a.titel) : null, a.anweisung ? h('p', { class: 'anweisung', lang: 'de' }, a.anweisung) : null);
        const mat = a.material && (uebung && a.material.art === 'hoeren' ? { ...a.material, maxWiederholungen: 99 } : a.material);
        if (mat) box.append(material(mat, true));
        const lokal = [];
        a.uebungen.forEach((ex) => {
          ex.deutsch ??= true; ex.sim = true; ex.id ||= `${S.exam}-${S.satz}:${m.id}:${t.id}:${nr}`; ex.bereich ||= m.id; ex.thema ||= `${K.kurz} ${m.titel}`;
          const ui = renderExercise(ex), e = { modul: m, teil: t, nr: ++nr, ex, ui, abschnitt: a }; ui.el.id = `sim-a-${m.id}-${nr}`;
          ui.el.prepend(h('span', { class: 'pr-nr' }, String(nr)));
          if (ex.typ === 'freiesSchreiben') { const z = h('p', { class: 'klein sim-zaehler', 'aria-live': 'polite' }); ui.el.append(z); ui.el.addEventListener('input', () => { z.textContent = `${woerter(ui.antwort() || '')} Wörter` + (ex.woerter ? ` (empfohlen: ${ex.woerter[0]}–${ex.woerter[1]})` : ''); }); }
          if (ex.typ === 'sprechaufgabe') ui.el.append(sprechKarte(ex, uebung));
          eintraege.push(e); lokal.push(e); box.append(ui.el);
        });
        if (uebung && lokal.some((e) => !frei(e.ex))) {
          const aus = h('div', {}); box.append(h('div', { class: 'knopfreihe sim-pruefen' }, btn('Abschnitt prüfen', () => { clear(aus); lokal.forEach((e) => { if (frei(e.ex)) return; const g = e.ui.antwort(), r = checkExercise(e.ex, g); aus.append(h('div', { class: 'pr-korr-aufgabe' }, h('p', { class: 'frage' }, h('span', { class: 'pr-nr' }, String(e.nr)), h('span', { lang: 'de' }, e.ex.frage || '')), feedback(e.ex, r, typeof g === 'string' ? g : null))); });
            if (a.material?.art === 'hoeren') aus.append(h('details', {}, h('summary', {}, 'Transkript anzeigen'), h('div', { lang: 'de' }, a.material.skript.map((z) => h('p', {}, h('strong', {}, z.rolle + ': '), z.text))))); }, 'sek')), aus);
        }
        if (lokal.length) teileAbschnitt(box, a.material?.art, lokal);
        seite.append(box);
      });
    }
    // Antwortbogen: Übersicht aller Aufgaben dieses Teils, Sprung zur Aufgabe
    const kurz = (e) => { const a = e.ui.antwort(); if (a == null || a === '' || (Array.isArray(a) && a.every((x) => !x))) return ''; if (frei(e.ex)) return '✎'; if (a === true) return 'R'; if (a === false) return 'F'; if (e.ex.typ === 'multipleChoice') { if (String(a).length <= 2) return String(a); const k = [...e.ui.el.querySelectorAll('.option')].findIndex((b) => b.getAttribute('aria-checked') === 'true'); return 'abcdefgh'[k] || '●'; } return '●'; };
    const zeichneBogen = () => { clear(bogen).append(eintraege.map((e) => { const k = kurz(e); return h('button', { type: 'button', class: 'sim-feld' + (k ? ' voll' : ''), 'aria-label': `Aufgabe ${e.nr}: ${k ? 'beantwortet' : 'offen'}`, onclick: () => { e.ui.el.scrollIntoView({ behavior: 'smooth', block: 'center' }); e.ui.el.querySelector('button, input, textarea, select')?.focus({ preventScroll: true }); } }, h('span', { class: 'sim-feld-nr' }, String(e.nr)), h('span', { class: 'sim-feld-wert', lang: 'de' }, k || '–')); })); offenEl.textContent = `${eintraege.filter((e) => !kurz(e)).length} offen`; };
    const offenEl = h('span', { class: 'klein' }), bogenBox = h('details', { class: 'sim-bogen', open: innerWidth > 900 }, h('summary', {}, h('strong', {}, 'Antwortbogen'), ' ', offenEl), bogen);
    seite.addEventListener('click', () => setTimeout(zeichneBogen, 30)); seite.addEventListener('input', zeichneBogen); seite.addEventListener('change', zeichneBogen);
    const abgeben = (zeitAus) => {
      stoppen(); roh[m.id] = {};
      for (const e of eintraege) { const g = e.ui.antwort(), r = checkExercise(e.ex, g); protokoll.push({ ...e, gegeben: g, r }); if (!frei(e.ex)) roh[m.id][e.teil.id] = (roh[m.id][e.teil.id] || 0) + anteilFuer(r.status) * (e.teil.punkte || 1) * (e.ex.gewicht || 1); }
      if (zeitAus) root.prepend(h('p', { class: 'warnung' }, 'Die Zeit für diesen Teil ist abgelaufen.'));
      naechstesModul();
    };
    const bestaetigung = h('div', { class: 'pr-bestaetigung', hidden: true, role: 'alertdialog' });
    const fuss = h('div', { class: 'knopfreihe pr-fuss' }, btn(mi + 1 < module.length ? `${m.titel} abgeben und weiter →` : `${m.titel} abgeben und Ergebnis ansehen`, () => {
      const offen = eintraege.filter((e) => !kurz(e)).length;
      clear(bestaetigung).append(h('p', {}, h('strong', {}, offen ? `Noch ${offen} Aufgaben sind offen.` : 'Alle Aufgaben sind bearbeitet.'), ' Diesen Teil jetzt abgeben? Danach kannst du hier nichts mehr ändern.'), h('div', { class: 'knopfreihe' }, btn('Ja, abgeben', () => abgeben(false)), btn('Weiterarbeiten', () => { bestaetigung.hidden = true; }, 'sek')));
      bestaetigung.hidden = false; bestaetigung.querySelector('button').focus();
    }, 'gross'));
    const leiste = h('div', { class: 'pr-kopf' }, h('strong', {}, h('span', { 'data-kein-i18n': '' }, K.kurz), ' · ', h('span', {}, m.titel)), h('span', { class: 'klein' }, `Teil ${mi + 1} von ${module.length}`), h('span', { class: 'pr-zeit' }, '⏱ ', uhrEl));
    clear(root).append(leiste, kopfzeile(),
      m.hinweis ? h('p', { class: 'anweisung' }, m.hinweis) : null, bogenBox, seite, bestaetigung, fuss);
    zeichneBogen(); leistenHoehe(root, [leiste, bogenBox]); root.scrollIntoView({ block: 'start' });
    rest = m.minuten * 60; let lauf = 0; uhrEl.textContent = uebung ? '00:00' : mmss(rest);
    uhr = setInterval(() => { if (uebung) { uhrEl.textContent = mmss(++lauf); return; } rest--; uhrEl.textContent = mmss(Math.max(0, rest)); if (rest === 300) uhrEl.classList.add('knapp'); if (rest <= 0) abgeben(true); }, 1000);
  };

  const ergebnis = () => {
    fertig = true; stoppen(); clear(root);
    const offene = protokoll.filter((p) => frei(p.ex)), kopf = h('div', { class: 'karte-box pr-ergebnis' }), raster = {};
    // Schreiben und Sprechen: Vorprüfung + Raster (Vorschlag, vom Lernenden anpassbar)
    for (const p of offene) {
      const r = p.teil.raster || [['Erfüllung der Aufgabe', p.teil.punkte || 5, 'inhalt']], text = typeof p.gegeben === 'string' ? p.gegeben : '', leer = p.ex.typ === 'freiesSchreiben' ? !text.trim() : false;
      p.kriterien = p.ex.typ === 'freiesSchreiben' ? pruefeText(p.ex, text) : null;
      raster[p.ex.id] = { p, r, werte: p.ex.typ === 'freiesSchreiben' ? rasterVorschlag(r, p.kriterien, leer) : r.map(() => 0) };
    }
    const rechne = () => {
      const R = JSON.parse(JSON.stringify(roh));
      for (const x of Object.values(raster)) { const s = x.werte.reduce((a, b) => a + b, 0), max = x.r.reduce((a, [, m]) => a + m, 0), ziel = (x.p.teil.punkte || max) * (x.p.ex.gewicht || 1); (R[x.p.modul.id] ||= {})[x.p.teil.id] = (R[x.p.modul.id][x.p.teil.id] || 0) + (max ? (s / max) * ziel : 0); }
      return werte(K, R, module.map((m) => m.id));
    };
    const zeichneKopf = (speichern) => {
      const E = rechne();
      clear(kopf).append(kopfzeile(), h('h1', {}, E.vollstaendig ? (E.bestanden ? '🎉 Bestanden!' : 'Noch nicht bestanden') : 'Ergebnis dieser Teile'), h('p', { class: 'gross-zahl' }, `${zahl(E.gesamt)} / ${zahl(E.max)}`), h('p', {}, `Punkte · ${pct(E.quote)} %`, E.note ? [' · Prädikat: ', h('strong', {}, E.note)] : null),
        h('div', { class: 'pr-teilwerte' }, E.mods.map((m) => h('div', {}, h('span', {}, m.titel), bar(m.quote, m.titel), h('span', { class: 'klein' }, `${zahl(m.punkte)} / ${zahl(m.max)} · ${pct(m.quote)} %`, m.note ? [' · ', h('strong', {}, m.note)] : null)))),
        E.gruppen.length ? h('ul', { class: 'kriterien' }, E.gruppen.map((g) => h('li', { class: g.ok ? 'k-ok' : 'k-fehlt' }, `${g.ok ? '✔' : '✘'} ${g.titel}: ${zahl(g.punkte)} / ${zahl(g.max)} (nötig: ${zahl(g.grenze)})`))) : null,
        h('p', { class: 'klein' }, K.wertung.text), Object.values(raster).some((x) => x.p.ex.typ === 'sprechaufgabe' && !x.werte.some(Boolean)) ? h('p', { class: 'warnung' }, 'Sprechen ist noch nicht bewertet (0 Punkte). Bewerte deine Aufnahmen unten im Bewertungsraster – dann stimmt das Ergebnis.') : null,
        offene.length ? h('p', { class: 'klein' }, 'Schreiben und Sprechen: Die Punkte sind ein Vorschlag aus der automatischen Vorprüfung und deiner Selbsteinschätzung. Passe sie unten im Bewertungsraster an – das Ergebnis rechnet sofort neu.') : null);
      if (speichern) {
        const st = (store.s.sim ||= {}), e = (st[K.id] ||= { versuche: [] });
        if (speichern === 'neu') e.versuche.push({ d: new Date().toISOString().slice(0, 10), satz: S.satz, modus: uebung ? 'u' : 'p', voll: E.vollstaendig, q: Math.round(E.quote * 1000) / 1000, ok: E.vollstaendig && E.bestanden, m: Object.fromEntries(E.mods.map((m) => [m.id, Math.round(m.quote * 100)])) });
        else { const v = e.versuche[e.versuche.length - 1]; Object.assign(v, { q: Math.round(E.quote * 1000) / 1000, ok: E.vollstaendig && E.bestanden, m: Object.fromEntries(E.mods.map((m) => [m.id, Math.round(m.quote * 100)])) }); }
        e.versuche = e.versuche.slice(-30); store.save();
      }
      kopf.append(verlaufGrafik(K), h('div', { class: 'knopfreihe' }, opts.zurueck ? h('a', { class: 'btn', href: opts.zurueck }, 'Zur Prüfungsübersicht') : null, btn('🖨 Ergebnis drucken', () => window.print(), 'sek')));
      return E;
    };
    const E = zeichneKopf('neu'); store.addXP(E.vollstaendig && E.bestanden ? 80 : 20); if (E.vollstaendig && E.bestanden) konfetti();
    opts.onFertig?.(E);
    root.append(kopf, h('h2', {}, 'Ausführliche Korrektur'));
    for (const m of module) {
      root.append(h('h3', { class: 'pr-korr-teil' }, m.titel));
      const pm = protokoll.filter((p) => p.modul === m), abschnitte = [...new Set(pm.map((p) => p.abschnitt))];
      for (const a of abschnitte) {
        const ps = pm.filter((p) => p.abschnitt === a), geschl = ps.filter((p) => !frei(p.ex));
        const box = h('details', { class: 'karte-box pr-korrektur', open: ps.some((p) => frei(p.ex) || p.r.status !== 'richtig') }, h('summary', {}, h('span', { lang: 'de' }, a.titel || ps[0].teil.titel), geschl.length ? h('span', { class: 'klein' }, ` (${geschl.filter((p) => p.r.status === 'richtig').length} / ${geschl.length} richtig)`) : null));
        if (a.material) box.append(material(a.material, false));
        for (const p of ps) {
          const zeile = h('div', { class: 'pr-korr-aufgabe' }, h('p', { class: 'frage' }, h('span', { class: 'pr-nr' }, String(p.nr)), h('span', { lang: 'de' }, p.ex.frage || p.ex.aufgabe || '')));
          if (!frei(p.ex)) { const g = Array.isArray(p.gegeben) ? p.gegeben.filter(Boolean).join(' | ') : p.gegeben === true ? 'Richtig' : p.gegeben === false ? 'Falsch' : (p.gegeben ?? ''); zeile.append(h('p', { class: 'klein' }, 'Deine Antwort: ', h('strong', { lang: 'de' }, g === '' ? '— (keine Antwort)' : String(g))), feedback(p.ex, p.r, typeof p.gegeben === 'string' ? p.gegeben : null)); } else {
            const x = raster[p.ex.id];
            if (p.ex.typ === 'freiesSchreiben') zeile.append(h('p', { class: 'klein' }, 'Dein Text:'), h('blockquote', { class: 'muster', lang: 'de' }, p.gegeben || '— (kein Text)'), h('h4', {}, 'Automatische Vorprüfung'), h('ul', { class: 'kriterien' }, p.kriterien.map((k) => h('li', { class: k.ok ? 'k-ok' : 'k-fehlt' }, k.ok ? '✔ ' : '✘ ', k.text))));
            zeile.append(h('h4', {}, 'Bewertungsraster'), h('p', { class: 'klein' }, p.ex.typ === 'freiesSchreiben' ? 'Vergleiche deinen Text mit der Musterlösung und passe die Punkte an.' : 'Höre deine Aufnahme, vergleiche mit dem Beispiel und gib dir Punkte.'), rasterWahl(x.r, x.werte, (w) => { x.werte = w; zeichneKopf('aktualisieren'); }),
              h('p', {}, h('strong', {}, p.ex.typ === 'freiesSchreiben' ? 'Musterlösung: ' : 'Beispiel: '), h('button', { type: 'button', class: 'chip', 'aria-label': 'Anhören', onclick: () => speak(String(p.ex.loesung || p.ex.vorbild).replace(/\n/g, ' ')) }, '🔊')), h('blockquote', { class: 'muster', lang: 'de' }, p.ex.loesung || p.ex.vorbild || ''),
              p.ex.checkliste ? h('ul', { lang: 'de' }, p.ex.checkliste.map((c) => h('li', {}, c))) : null);
          }
          box.append(zeile);
        }
        root.append(box);
      }
    }
    root.scrollIntoView({ block: 'start' });
  };
  start();
  return stoppen;
}

// ---------- Verlauf: Diagramm der Versuche ----------
export function verlaufGrafik(K) {
  const v = (store.s.sim?.[K.id]?.versuche || []).filter((x) => x.voll !== false).slice(-12); if (v.length < 1) return null;
  const B = 320, H = 150, l = 34, u = 22, x = (i) => l + (v.length === 1 ? (B - l - 10) / 2 : (i * (B - l - 10)) / (v.length - 1)), y = (q) => 8 + (1 - q) * (H - u - 8), grenze = K.wertung.bestehen;
  const svg = `<svg viewBox="0 0 ${B} ${H}" role="img" aria-label="Verlauf"><g class="sv-gitter">${[0, 0.5, 1].map((q) => `<line x1="${l}" x2="${B - 6}" y1="${y(q)}" y2="${y(q)}"/><text x="${l - 6}" y="${y(q) + 4}" text-anchor="end">${q * 100}</text>`).join('')}</g><line class="sv-grenze" x1="${l}" x2="${B - 6}" y1="${y(grenze)}" y2="${y(grenze)}"/>${v.length > 1 ? `<polyline class="sv-linie" points="${v.map((p, i) => `${x(i)},${y(p.q)}`).join(' ')}"/>` : ''}${v.map((p, i) => `<circle class="${p.ok ? 'sv-ok' : 'sv-nein'}" cx="${x(i)}" cy="${y(p.q)}" r="5"/><text class="sv-x" x="${x(i)}" y="${H - 6}" text-anchor="middle">${i + 1}</text>`).join('')}</svg>`;
  return h('figure', { class: 'sim-verlauf' }, h('figcaption', {}, 'Deine Versuche (in Prozent)'), h('div', { html: svg }),
    h('table', { class: 'sr-only' }, h('caption', {}, 'Deine Versuche'), h('tbody', {}, v.map((p, i) => h('tr', {}, h('th', {}, `Versuch ${i + 1}`), h('td', {}, `${pct(p.q)} %`), h('td', {}, p.ok ? 'bestanden' : 'nicht bestanden'))))),
    h('p', { class: 'klein' }, h('span', { class: 'sv-legende ok' }), ' ', h('span', {}, 'bestanden'), ' ', h('span', { class: 'sv-legende nein' }), ' ', h('span', {}, 'nicht bestanden'), ' · ', h('span', {}, `gestrichelt: Bestehensgrenze ${pct(grenze)} %`)));
}
