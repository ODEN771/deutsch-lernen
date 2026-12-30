// Übungs-Engine: ein einheitliches Format für alle Bereiche.
import { h, clear, shuffle, btn, bar, ar, pct } from './ui.js';
import { AR, arText, arZeile } from './arabisch.js';
import { checkExercise, punkte, satzWoerter, loesungText } from './check.js';
import { store } from './storage.js';
import { themaBild } from './titelbilder.js';
import { konfetti } from './feier.js';
import { BILDNAMEN, istBildTyp, renderBild, dokument, sagMuster } from './bilduebung.js';
import { teileLauf } from './teilung.js';
import { speak, Recorder, playUrl, aufnahmeVerfuegbar, erkennungVerfuegbar, erkenne, aehnlichkeit, ton } from './audio.js';

export const TYPNAMEN = { multipleChoice: 'Multiple Choice', richtigFalsch: 'Richtig oder falsch?', lueckentext: 'Lückentext', kurzantwort: 'Kurzantwort', zuordnen: 'Zuordnen', reihenfolge: 'Reihenfolge', satzbau: 'Satzbau', freiesSchreiben: 'Freies Schreiben', sprechaufgabe: 'Sprechaufgabe', ...BILDNAMEN };
export const BEREICHE = { grammatik: ['Grammatik', '🧩'], wortschatz: ['Wortschatz', '📚'], sprechen: ['Sprechen', '🗣️'], schreiben: ['Schreiben', '✍️'], lesen: ['Lesen', '📖'], hoeren: ['Hören', '🎧'] };
const offen = (ex) => ex.typ === 'freiesSchreiben' || ex.typ === 'sprechaufgabe';

// Umlaut-Tasten für Tastaturen ohne ä/ö/ü/ß
let letztesFeld = null;
function umlautLeiste() {
  return h('div', { class: 'umlaute', 'aria-label': 'Sonderzeichen einfügen' }, ['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'].map((z) =>
    h('button', { type: 'button', class: 'chip', tabindex: -1, onmousedown: (e) => e.preventDefault(), onclick: () => {
      const f = letztesFeld; if (!f || f.disabled) return;
      const s = f.selectionStart ?? f.value.length, e2 = f.selectionEnd ?? s;
      f.value = f.value.slice(0, s) + z + f.value.slice(e2); f.focus(); f.setSelectionRange(s + 1, s + 1);
    } }, z)));
}
const feld = (attrs = {}) => h('input', { type: 'text', class: 'eingabe', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', lang: 'de', onfocus: (e) => { letztesFeld = e.target; }, ...attrs });

// Aufnahme-Widget: aufnehmen, anhören, mit Vorbild vergleichen (Shadowing)
export function recorderWidget(vorbild) {
  const rec = new Recorder(); let url = null, laeuft = false;
  const status = h('span', { class: 'klein', 'aria-live': 'polite' });
  const bAuf = btn('⏺ Aufnehmen', async () => {
    try {
      if (!laeuft) { await rec.start(); laeuft = true; bAuf.textContent = '⏹ Stopp'; status.textContent = 'Aufnahme läuft …'; }
      else { url = await rec.stop(); laeuft = false; bAuf.textContent = '⏺ Neu aufnehmen'; status.textContent = 'Aufnahme fertig.'; bPlay.disabled = false; if (bShadow) bShadow.disabled = false; }
    } catch { status.textContent = 'Kein Mikrofon-Zugriff. Bitte im Browser erlauben.'; }
  }, 'sek');
  const bPlay = btn('▶ Meine Aufnahme', () => url && playUrl(url), 'sek'); bPlay.disabled = true;
  const bShadow = vorbild ? btn('🔁 Vorbild + ich', async () => { await speak(vorbild); if (url) await playUrl(url); }, 'sek') : null;
  if (bShadow) bShadow.disabled = true;
  const box = h('div', { class: 'recorder' });
  if (vorbild) box.append(btn('🔊 Vorbild hören', () => speak(vorbild), 'sek'));
  if (aufnahmeVerfuegbar()) box.append(bAuf, bPlay, bShadow || '');
  else box.append(h('span', { class: 'klein' }, 'Aufnahme wird von diesem Browser nicht unterstützt.'));
  if (vorbild && erkennungVerfuegbar()) {
    const erg = h('div', { class: 'klein', 'aria-live': 'polite' });
    box.append(btn('🎙 Aussprache-Check', async () => {
      erg.textContent = 'Ich höre zu … sprich jetzt.';
      try {
        const t = await erkenne();
        erg.textContent = t ? `Verstanden: „${t}“ · Ähnlichkeit ca. ${pct(aehnlichkeit(t, vorbild))} % (nur Orientierung, keine Bewertung)` : 'Nichts verstanden. Versuch es noch einmal.';
      } catch { erg.textContent = 'Spracherkennung nicht möglich (Mikrofon/Browser).'; }
    }, 'sek'), erg);
  }
  box.append(status);
  return box;
}

// Rendert eine Übung. Rückgabe: { el, antwort(), sperren(), zeige(result) }
export function renderExercise(ex) {
  const el = h('div', { class: 'uebung' });
  const kopf = h('div', { class: 'uebung-typ' }, TYPNAMEN[ex.art] || TYPNAMEN[ex.typ] || ex.typ);
  el.append(kopf);
  if (ex.anweisung) el.append(h('p', { class: 'anweisung', lang: ex.deutsch ? 'de' : null }, ex.anweisung));
  if (ex.vorlesen) el.append(h('div', { class: 'knopfreihe' }, btn('🔊 Anhören', () => speak(ex.vorlesen), 'sek'), btn('🐢 Langsam', () => speak(ex.vorlesen, { rate: 0.65 }), 'sek')));
  // Arabische Anleitung (arabisch-geführtes Lernen): zuerst Arabisch, dann die deutsche Aufgabe
  if (AR && ex.anleitungAr) el.append(arText(ex.anleitungAr, 'anleitung-ar'));
  const frage = (t) => t && el.append(h('p', { class: 'frage', dir: ex.deutsch === false ? 'auto' : null, lang: ex.deutsch && (t === ex.frage || t === ex.aufgabe) ? 'de' : null }, t, ex.frageAr ? [' ', ar(ex.frageAr, 'gross')] : null));
  let antwort = () => null, sperren = () => {}, zeige = () => {};
  if (ex.dokument) el.append(dokument(ex.dokument));
  if (istBildTyp(ex.typ)) {
    const textfeld = (rows) => h('textarea', { class: 'eingabe', rows, lang: 'de', 'aria-label': 'Dein Text', onfocus: (e) => { letztesFeld = e.target; } });
    const ui = renderBild(ex, el, { feld, umlautLeiste, textfeld });
    return { el, antwort: () => ui.antwort(), sperren: ui.sperren, zeige: ui.zeige || (() => {}), pruefe: ui.pruefe };
  }
  const optText = (o) => (ex.optionenAr ? ar(o) : o);

  if (ex.typ === 'multipleChoice' || ex.typ === 'richtigFalsch') {
    frage(ex.frage);
    const opts = ex.typ === 'richtigFalsch' ? [true, false] : (ex.fest ? ex.optionen : shuffle(ex.optionen));
    let wahl = null;
    const gruppe = h('div', { class: 'optionen' + (ex.typ === 'richtigFalsch' ? ' zwei' : ''), role: 'radiogroup', 'aria-label': 'Antwortmöglichkeiten' });
    const bs = opts.map((o) => h('button', { type: 'button', class: 'option', role: 'radio', 'aria-checked': 'false', lang: ex.typ === 'richtigFalsch' || ex.optionenAr || ex.optionenUi ? null : 'de', onclick: () => { wahl = o; bs.forEach((b, i) => b.setAttribute('aria-checked', String(opts[i] === o))); } },
      ex.typ === 'richtigFalsch' ? (o ? '✔ Richtig' : '✘ Falsch') : optText(o)));
    gruppe.append(...bs); el.append(gruppe);
    antwort = () => wahl;
    sperren = () => bs.forEach((b) => (b.disabled = true));
    zeige = () => bs.forEach((b, i) => { if (opts[i] === ex.loesung) { b.classList.add('ist-richtig'); b.append(' ✔'); } else if (opts[i] === wahl) { b.classList.add('ist-falsch'); b.append(' ✘'); } });
  } else if (ex.typ === 'kurzantwort') {
    frage(ex.frage);
    const f = feld({ 'aria-label': 'Deine Antwort' });
    el.append(f, umlautLeiste());
    antwort = () => f.value; sperren = () => (f.disabled = true);
    zeige = (r) => f.classList.add('ist-' + r.status);
  } else if (ex.typ === 'lueckentext') {
    frage(ex.frage);
    const teile = ex.text.split('___'), felder = [];
    const p = h('p', { class: 'lueckentext', lang: 'de' });
    teile.forEach((t, i) => { p.append(t); if (i < teile.length - 1) { const f = feld({ class: 'eingabe luecke', 'aria-label': `Lücke ${i + 1}`, size: Math.max(5, String([ex.loesung].flat()[i] || '').length + 2) }); felder.push(f); p.append(f); } });
    el.append(p);
    if (ex.wortbank) el.append(h('p', { class: 'wortbank' }, 'Wörter: ', ex.wortbank.map((w) => h('span', { class: 'chip still', lang: 'de' }, w))));
    el.append(umlautLeiste());
    antwort = () => felder.map((f) => f.value); sperren = () => felder.forEach((f) => (f.disabled = true));
    zeige = (r) => felder.forEach((f, i) => f.classList.add('ist-' + (r.teile?.[i] || r.status)));
  } else if (ex.typ === 'zuordnen') {
    frage(ex.frage || 'Was passt zusammen?');
    const rechts = shuffle(ex.paare.map((p) => p[1]));
    const sels = ex.paare.map(([a]) => h('select', { class: 'eingabe', 'aria-label': `Passend zu: ${a}` }, h('option', { value: '' }, '– wählen –'), rechts.map((r) => h('option', { value: r, lang: ex.rechtsUi ? null : 'de' }, r))));
    el.append(h('div', { class: 'zuordnen' }, ex.paare.map(([a], i) => h('div', { class: 'zeile' }, h('span', { class: 'links', lang: 'de' }, a), h('span', { 'aria-hidden': 'true' }, '→'), sels[i]))));
    antwort = () => sels.map((s) => s.value); sperren = () => sels.forEach((s) => (s.disabled = true));
    zeige = (r) => sels.forEach((s, i) => s.classList.add('ist-' + r.teile[i]));
  } else if (ex.typ === 'reihenfolge') {
    frage(ex.frage || 'Bringe die Elemente in die richtige Reihenfolge.');
    let liste = shuffle(ex.elemente);
    if (liste.every((x, i) => x === ex.elemente[i]) && liste.length > 1) liste.reverse();
    const ol = h('ol', { class: 'reihenfolge' }); let gesperrt = false;
    const zeichne = (fokus) => {
      clear(ol);
      liste.forEach((x, i) => ol.append(h('li', {}, h('span', { class: 'text', lang: 'de' }, x),
        h('span', { class: 'pfeile' },
          h('button', { type: 'button', class: 'chip', 'aria-label': `„${x}“ nach oben`, disabled: gesperrt || i === 0, onclick: () => { [liste[i - 1], liste[i]] = [liste[i], liste[i - 1]]; zeichne([i - 1, 0]); } }, '↑'),
          h('button', { type: 'button', class: 'chip', 'aria-label': `„${x}“ nach unten`, disabled: gesperrt || i === liste.length - 1, onclick: () => { [liste[i + 1], liste[i]] = [liste[i], liste[i + 1]]; zeichne([i + 1, 1]); } }, '↓')))));
      if (fokus) { const b = ol.children[fokus[0]]?.querySelectorAll('button')[fokus[1]]; (b && !b.disabled ? b : ol.children[fokus[0]]?.querySelector('button:not([disabled])'))?.focus(); }
    };
    zeichne(); el.append(ol);
    antwort = () => liste; sperren = () => { gesperrt = true; zeichne(); };
  } else if (ex.typ === 'satzbau') {
    frage(ex.frage || 'Bilde einen Satz. Tippe oder ziehe die Wörter in die richtige Reihenfolge.');
    const woerter = (ex.woerter || shuffle(satzWoerter(ex.loesung))).map((w, i) => ({ w, i }));
    let satz = [], gesperrt = false;
    const ziel = h('div', { class: 'satz-ziel', 'aria-label': 'Dein Satz', ondragover: (e) => e.preventDefault(), ondrop: (e) => { e.preventDefault(); nimm(+e.dataTransfer.getData('text/plain')); } });
    const bank = h('div', { class: 'satz-bank', 'aria-label': 'Wortkarten' });
    const nimm = (i) => { if (gesperrt || satz.includes(i) || Number.isNaN(i)) return; satz.push(i); zeichne(); };
    const karte = (o, imSatz, pos) => h('button', { type: 'button', class: 'karte', lang: 'de', draggable: !imSatz && !gesperrt, disabled: gesperrt,
      ondragstart: (e) => e.dataTransfer.setData('text/plain', String(o.i)),
      onclick: () => { if (imSatz) satz = satz.filter((x) => x !== o.i); else satz.push(o.i); zeichne(); } }, o.w, imSatz ? h('span', { class: 'pos' }, pos + 1) : null);
    const zeichne = () => {
      clear(ziel); clear(bank);
      satz.forEach((i, p) => ziel.append(karte(woerter[i], true, p)));
      if (!satz.length) ziel.append(h('span', { class: 'klein' }, 'Hier entsteht dein Satz …'));
      woerter.filter((o) => !satz.includes(o.i)).forEach((o) => bank.append(karte(o, false)));
    };
    zeichne(); el.append(ziel, bank);
    antwort = () => satz.map((i) => woerter[i].w); sperren = () => { gesperrt = true; zeichne(); };
  } else if (ex.typ === 'freiesSchreiben') {
    frage(ex.aufgabe || ex.frage);
    if (!ex.sim) el.append(h('p', { class: 'hinweis-offen' }, 'ℹ Offene Aufgabe: Musterlösung + Selbstkontrolle (keine automatische Bewertung).'));
    const t = h('textarea', { class: 'eingabe', rows: 5, lang: 'de', 'aria-label': 'Dein Text', onfocus: (e) => { letztesFeld = e.target; } });
    el.append(t, umlautLeiste());
    antwort = () => t.value; sperren = () => (t.disabled = true);
  } else if (ex.typ === 'sprechaufgabe') {
    frage(ex.aufgabe || ex.frage);
    // In der Prüfungssimulation (ex.sim) kommen Aufnahme, Gesprächspartner und Beispiel von simulation.js
    if (!ex.sim) {
      el.append(h('p', { class: 'hinweis-offen' }, 'ℹ Sprechaufgabe: Vorbild + Selbstkontrolle (keine automatische Bewertung).'));
      if (ex.vorbild) el.append(h('blockquote', { class: 'vorbild', lang: 'de' }, ex.vorbild));
      el.append(recorderWidget(ex.vorbild));
    }
  }
  return { el, antwort: () => antwort(), sperren, zeige };
}

// Satz mit markierter Verbposition
export function satzGrafik(ex) {
  const ws = satzWoerter(ex.loesung);
  return h('div', { class: 'satzgrafik' }, ws.map((w, i) => h('span', { class: 'sg-wort' + (w === ex.verb || (ex.verb2 && w === ex.verb2) ? ' sg-verb' : '') }, h('small', {}, w === ex.verb ? `Verb · Pos. ${i + 1}` : (ex.verb2 && w === ex.verb2 ? 'Verb · Satzende' : `${i + 1}`)), w)));
}

// arabischer Fehlerhinweis zu einem deutschen Hinweis (gleicher Schlüssel in fehlerHinweise / fehlerHinweiseAr)
const hinweisAr = (ex, x) => { if (!AR || !ex.fehlerHinweiseAr || typeof x !== 'string') return null; const k = Object.keys(ex.fehlerHinweise || {}).find((k) => ex.fehlerHinweise[k] === x); return k != null ? ex.fehlerHinweiseAr[k] || null : null; };
export function feedback(ex, r, gegeben) {
  const kopf = { richtig: ['✔', 'Richtig!'], fast: ['≈', 'Fast richtig'], falsch: ['✘', 'Leider falsch'], selbst: ['ℹ', 'Musterlösung + Selbstkontrolle'] }[r.status];
  const box = h('div', { class: 'feedback fb-' + r.status, role: 'status', 'aria-live': 'polite' }, h('h3', {}, h('span', { 'aria-hidden': 'true' }, kopf[0] + ' '), kopf[1]));
  if (r.status === 'selbst') {
    if (r.korrekt) box.append(h('p', {}, h('strong', {}, 'Musterlösung: ')), h('blockquote', { lang: 'de' }, r.korrekt));
    if (ex.checkliste?.length) box.append(h('p', {}, h('strong', {}, 'Checkliste zur Selbstkontrolle:')), h('ul', { class: 'checkliste' }, ex.checkliste.map((c) => h('li', {}, h('label', {}, h('input', { type: 'checkbox' }), ' ' + c)))));
  } else {
    if (r.kriterien) box.append(h('ul', { class: 'kriterien' }, r.kriterien.map((k) => h('li', { class: k.ok ? 'k-ok' : 'k-fehlt' }, h('span', { 'aria-hidden': 'true' }, k.ok ? '✔ ' : '✘ '), h('span', { class: 'sr-only' }, k.ok ? 'Erfüllt: ' : 'Fehlt noch: '), k.text))));
    if (r.muster) box.append(h('p', {}, h('strong', {}, 'Musterlösung: '), h('button', { type: 'button', class: 'chip', 'aria-label': 'Musterlösung anhören', onclick: () => sagMuster(r.muster) }, '🔊')), h('blockquote', { lang: 'de', class: 'muster' }, r.muster));
    if (r.status !== 'richtig' && r.korrekt) box.append(h('p', {}, h('strong', {}, 'Richtige Antwort: '), ex.optionenAr ? ar(r.korrekt) : h('span', { lang: ex.bild ? 'de' : null }, r.korrekt)));
    if (r.status !== 'richtig' && gegeben && typeof gegeben === 'string' && ex.typ !== 'multipleChoice') box.append(h('p', { class: 'klein' }, 'Deine Antwort: ', gegeben));
    r.hinweise.forEach((x) => box.append(ex.hoertext && x === ex.hoertext ? h('p', { class: 'warum' }, h('strong', {}, 'Du hast gehört: '), h('span', { lang: 'de' }, x)) : h('p', { class: 'warum' }, h('strong', {}, r.status === 'falsch' ? 'Warum falsch? ' : 'Hinweis: '), hinweisAr(ex, x) ? [arZeile(hinweisAr(ex, x)), h('span', { class: 'de-klein', lang: 'de' }, ' 🇩🇪 ', x)] : x)));
    if (ex.typ === 'satzbau' && ex.verb) box.append(satzGrafik(ex));
  }
  if (AR && ex.erklaerungAr) box.append(h('div', { class: 'erkl-ar' }, h('p', {}, h('strong', {}, 'Erklärung: ')), arText(ex.erklaerungAr), ex.erklaerung ? h('p', { class: 'de-klein', lang: 'de' }, '🇩🇪 ', ex.erklaerung) : null));
  else if (ex.erklaerung) box.append(h('p', {}, h('strong', {}, 'Erklärung: '), ex.sim || ex.deutschErkl ? h('span', { lang: 'de' }, ex.erklaerung) : ex.erklaerung));
  if (ex.regel) box.append(h('p', { class: 'regel' }, h('strong', {}, '📐 Regel: '), ex.regel));
  if (ex.wortInfo) box.append(h('p', { class: 'regel' }, h('strong', {}, '📚 Wortschatz: '), ex.wortInfo, ex.wortAr && store.s.profile.hilfssprache ? [' · ', ar(ex.wortAr)] : null));
  return box;
}

// Führt eine Liste von Übungen aus. opts: { text (Lesetext neben den Aufgaben), titel, uebungen, boss, onFertig(erg), zurueck, fehlerheft, srs, zeigeBereiche }
export function runExercises(root, opts) {
  const liste = opts.uebungen; let i = 0; const erg = [];
  const start = Date.now();
  if (!liste.length) { clear(root).append(h('div', { class: 'karte-box' }, h('p', {}, 'Für diese Auswahl gibt es noch keine Übungen.'), opts.zurueck ? h('a', { class: 'btn', href: opts.zurueck }, 'Zurück') : null)); return; }

  const schritt = () => {
    const ex = liste[i]; const ui = renderExercise(ex);
    const fertigAnteil = i / liste.length;
    const kopf = h('div', { class: 'lauf-kopf' },
      h('div', { class: 'lauf-titel' }, h('strong', { lang: opts.titelDe ? 'de' : null }, opts.titel), h('span', {}, `Aufgabe ${i + 1} von ${liste.length}`)),
      opts.boss ? bossLeiste(erg, liste.length) : bar(fertigAnteil, 'Fortschritt der Übung'));
    const fb = h('div', {});
    const pruefen = btn(offen(ex) ? 'Musterlösung zeigen' : 'Antwort überprüfen', () => {
      const a = ui.antwort();
      if (!offen(ex) && (a == null || a === '' || (Array.isArray(a) && (a.length === 0 || a.every((x) => !x))))) { fb.replaceChildren(h('p', { class: 'warnung', role: 'alert' }, 'Bitte gib zuerst eine Antwort.')); return; }
      ui.sperren(); const reihe = pruefen.parentElement; pruefen.remove(); if (!reihe.childElementCount) reihe.hidden = true;
      const r = ui.pruefe ? ui.pruefe(a) : checkExercise(ex, a);
      const weiter = btn(i + 1 < liste.length ? 'Weiter →' : 'Ergebnis ansehen', () => { i++; i < liste.length ? schritt() : ende(); }, 'gross');
      const abschluss = (res) => {
        erg.push({ ex, r: res, gegeben: a });
        const p = punkte(res.status, res.geschafft);
        store.addXP(p === 1 ? 10 : p === 0.5 ? 5 : 1);
        if (ex.wortId) { store.srsAdd([ex.wortId]); if (opts.srs) store.srsAnswer(ex.wortId, p === 1); }
        if (p < 1 && !offen(ex)) store.addFehler({ key: ex.id, ex: schlank(ex), gegeben: Array.isArray(a) ? a.join(' | ') : String(a), loesung: loesungText(ex), thema: ex.thema || ex.bereich || 'Allgemein', bereich: ex.bereich, lektion: ex.lektion });
        else if (p === 1 && opts.fehlerheft) store.removeFehler(ex.id);
        if (opts.boss) kopf.replaceChild(bossLeiste(erg, liste.length), kopf.lastChild);
      };
      if (r.status === 'selbst') {
        fb.replaceChildren(feedback(ex, r, a), h('div', { class: 'knopfreihe lauf-tasten' },
          btn('✔ Geschafft', () => { abschluss({ ...r, geschafft: true }); weiter.click(); }, 'gross'),
          btn('Ich übe das noch', () => { abschluss({ ...r, geschafft: false }); weiter.click(); }, 'sek gross')));
      } else {
        ui.zeige(r); abschluss(r);
        ton(r.status === 'falsch' ? 'schlecht' : 'gut');
        fb.replaceChildren(feedback(ex, r, typeof a === 'string' ? a : Array.isArray(a) ? a.join(' ') : ''), h('div', { class: 'knopfreihe lauf-tasten' }, weiter));
        weiter.focus();
      }
    }, 'gross');
    ui.el.classList.add('lauf-schritt');
    const tasten = h('div', { class: 'knopfreihe lauf-tasten' }, pruefen);
    clear(root).append(kopf, ui.el, tasten, fb);
    teileLauf(ex, ui, { tasten, rueckmeldung: fb, text: opts.text });
    if (!liste[i].bild) root.querySelector('.eingabe, .option, .karte')?.focus({ preventScroll: true });
    root.scrollIntoView({ block: 'start', behavior: 'instant' in window ? 'instant' : 'auto' });
  };
  root.onkeydown = (e) => { if (e.key === 'Enter' && e.target.matches('input.eingabe')) { e.preventDefault(); [...root.querySelectorAll('.lauf-tasten .btn')].find((b) => !b.disabled)?.click(); } };

  const ende = () => {
    const sum = erg.reduce((a, e) => a + punkte(e.r.status, e.r.geschafft), 0), quote = sum / erg.length;
    const proBereich = {};
    erg.forEach((e) => { const b = e.ex.bereich || 'allgemein'; (proBereich[b] ||= { p: 0, n: 0 }); proBereich[b].p += punkte(e.r.status, e.r.geschafft); proBereich[b].n++; });
    const falsche = erg.filter((e) => punkte(e.r.status, e.r.geschafft) < 1);
    if (quote >= 0.8) { ton('sieg'); konfetti(); }
    const lob = quote >= 0.95 ? 'Ausgezeichnet! Das sitzt.' : quote >= 0.8 ? 'Stark! Du hast es geschafft.' : quote >= 0.5 ? 'Guter Anfang – mit einer Wiederholung sitzt es.' : 'Nicht aufgeben: Jeder Fehler bringt dich weiter.';
    const box = h('div', { class: 'karte-box ergebnis' + (quote >= 0.8 ? ' geschafft' : '') },
      quote >= 0.8 ? themaBild('feier', 'neben', 'ergebnis-bild') : null,
      h('h2', {}, opts.boss ? (quote >= 0.8 ? '🏆 Boss besiegt!' : '🐲 Der Boss steht noch …') : 'Ergebnis'),
      h('p', { class: 'gross-zahl' }, `${pct(quote)} %`), bar(quote, 'Ergebnis'), h('p', { class: 'ergebnis-lob' }, lob),
      h('p', {}, `${Math.round(sum * 10) / 10} von ${erg.length} Punkten · Dauer ${Math.max(1, Math.round((Date.now() - start) / 60000))} Min.`),
      opts.bestehen ? h('p', { class: quote >= 0.8 ? 'bestanden' : 'offen' }, quote >= 0.8 ? '✔ Bestanden (ab 80 %)' : '✘ Noch nicht bestanden – du brauchst 80 %.') : null);
    if (opts.zeigeBereiche || Object.keys(proBereich).length > 1) box.append(h('h3', {}, 'Ergebnis je Bereich'), h('ul', { class: 'bereich-liste' }, Object.entries(proBereich).map(([b, v]) => h('li', {}, h('span', {}, (BEREICHE[b]?.[1] || '•') + ' ' + (BEREICHE[b]?.[0] || b)), bar(v.p / v.n, b), h('span', {}, `${pct(v.p / v.n)} %`)))));
    if (falsche.length) box.append(h('h3', {}, 'Das solltest du wiederholen'), h('ul', { class: 'fehler-liste' }, falsche.map((e) => h('li', {}, h('div', {}, e.ex.frage || e.ex.text || e.ex.aufgabe || loesungText(e.ex)), h('div', { class: 'klein' }, '✔ ', loesungText(e.ex))))),
      h('p', { class: 'klein' }, 'Falsche Antworten stehen jetzt in deinem ', h('a', { href: '#/fehlerheft' }, 'Fehlerheft'), '.'));
    box.append(h('div', { class: 'knopfreihe' }, btn('Noch einmal', () => { i = 0; erg.length = 0; schritt(); }, 'sek'), opts.zurueck ? h('a', { class: 'btn', href: opts.zurueck }, 'Fertig') : null));
    if (opts.text) root.before(opts.text);
    clear(root).append(box);
    opts.onFertig?.({ quote, proBereich: Object.fromEntries(Object.entries(proBereich).map(([k, v]) => [k, v.p / v.n])), erg });
  };
  schritt();
}
const schlank = (ex) => { const { lektion, ...rest } = ex; return rest; };
function bossLeiste(erg, n) {
  const treffer = erg.reduce((a, e) => a + punkte(e.r.status, e.r.geschafft), 0), fehler = erg.length - treffer;
  const hp = 1 - treffer / (n * 0.8), leben = Math.max(0, 1 - fehler / (n * 0.2 + 0.001));
  return h('div', { class: 'boss' },
    h('div', { class: 'boss-figur', 'aria-hidden': 'true' }, hp <= 0 ? '💥' : '🐲'),
    h('div', { class: 'boss-balken' }, h('span', {}, `Boss: ${Math.max(0, Math.round(hp * 100))} % Lebenspunkte`), bar(Math.max(0, hp), 'Lebenspunkte des Bosses'),
      h('span', {}, `Du: ${'❤'.repeat(Math.ceil(leben * 3))}${'♡'.repeat(3 - Math.ceil(leben * 3))} (${Math.round(fehler * 10) / 10} Fehler)`)));
}
