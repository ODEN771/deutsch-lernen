// Prüfungssimulator: Zeitlimit, alle Antworten sammeln, Abgabe, Punktzahl und ausführliche Korrektur.
// Daten: { id, titel, minuten, bestehen, hinweis, teile: [{ id, titel, minuten, anweisung, abschnitte: [{ titel, anweisung, material, uebungen }] }] }
import { h, clear, btn, bar, pct } from './ui.js';
import { renderExercise, feedback } from './exercise.js';
import { checkExercise, punkte } from './check.js';
import { speakDialog, stopSpeak, resetRollen, speak } from './audio.js';
import { store } from './storage.js';
import { steuerung } from './steuerung.js';

const offen = (ex) => ex.typ === 'freiesSchreiben' || ex.typ === 'sprechaufgabe';
const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

// Hörtext-Player mit begrenzter Anzahl an Durchgängen (wie in der Prüfung)
export function pruefungsPlayer(m, tempo) {
  const max = m.maxWiederholungen || 2; let uebrig = max, laeuft = false, abbruch = false;
  const info = h('span', { class: 'klein', 'aria-live': 'polite' }, max === 1 ? 'Du hörst den Text einmal.' : `Du hörst den Text ${max}-mal.`);
  const play = btn('▶ Hörtext abspielen', async () => {
    if (laeuft || uebrig <= 0) return;
    laeuft = true; abbruch = false; uebrig--; play.disabled = true; info.textContent = 'Läuft …';
    st.an(); resetRollen(); await speakDialog(m.skript, { rate: tempo, abbruch: () => abbruch }); st.aus();
    laeuft = false; play.disabled = uebrig <= 0;
    info.textContent = uebrig > 0 ? `Noch ${uebrig}× abspielbar` : 'Kein weiterer Durchgang.';
  });
  const st = steuerung({ onStopp: () => { abbruch = true; } });
  return h('div', { class: 'player' }, play, st.el, info, h('span', { class: 'klein' }, '(Computerstimme)'));
}

export function material(m, imTest = true) {
  if (!m) return null;
  const box = h('div', { class: 'pr-material' });
  if (m.art === 'hoeren') {
    box.append(m.situation ? h('p', { class: 'klein', lang: 'de' }, m.situation) : '', pruefungsPlayer(m, store.s.profile.tempo || 1));
    if (!imTest) box.append(h('details', {}, h('summary', {}, 'Transkript anzeigen'), h('div', { lang: 'de' }, m.skript.map((z) => h('p', {}, h('strong', {}, z.rolle + ': '), z.text)))));
    return box;
  }
  if (m.art === 'anzeigen') {
    box.append(h('div', { class: 'pr-anzeigen' }, m.eintraege.map((e) => h('div', { class: 'pr-anzeige', lang: 'de' }, h('span', { class: 'pr-kennung' }, e.kennung), e.titel ? h('strong', {}, e.titel) : null, e.text.split('\n').map((z) => h('p', {}, z))))));
    return box;
  }
  // Lesetext (Zeitungsartikel, E-Mail, Blog …)
  box.append(h('article', { class: 'pr-text', lang: 'de' }, m.textsorte ? h('p', { class: 'pr-textsorte', lang: 'de' }, m.textsorte) : null, m.titel ? h('h4', {}, m.titel) : null, m.text.split(/\n+/).map((z) => h('p', {}, z))));
  return box;
}

export function runPruefung(root, P, opts = {}) {
  const alle = []; // { ex, ui, teil, abschnitt }
  let rest = P.minuten * 60, uhr = null, abgegeben = false, teilIdx = 0;
  const antworten = new Map();
  const seiten = P.teile.map((t, ti) => {
    const s = h('section', { class: 'pr-teil', hidden: ti !== 0, 'aria-labelledby': `pr-t${ti}` });
    s.append(h('h2', { id: `pr-t${ti}` }, `${t.titel}`, t.minuten ? h('span', { class: 'klein' }, ` · empfohlen ${t.minuten} Min.`) : null));
    if (t.anweisung) s.append(h('p', { class: 'anweisung', lang: 'de' }, t.anweisung));
    let nr = 0;
    t.abschnitte.forEach((a, ai) => {
      const box = h('div', { class: 'karte-box pr-abschnitt' }, h('h3', { lang: a.ui ? null : 'de' }, a.titel), a.anweisung ? h('p', { class: 'anweisung', lang: a.ui ? null : 'de' }, a.anweisung) : null, material(a.material));
      a.uebungen.forEach((ex, ei) => {
        ex.deutsch ??= true; const ui = renderExercise(ex);
        ui.el.prepend(h('span', { class: 'pr-nr' }, `${++nr}`));
        alle.push({ ex, ui, teil: ti, abschnitt: ai, nr });
        box.append(ui.el);
      });
      s.append(box);
    });
    return s;
  });
  const uhrAnzeige = h('span', { class: 'pr-uhr', role: 'timer', 'aria-live': 'off' }, mmss(rest));
  const tabs = h('div', { class: 'tabs pr-tabs', role: 'tablist' }, P.teile.map((t, ti) => h('button', { type: 'button', class: 'tab', role: 'tab', 'aria-selected': String(ti === 0), onclick: () => zeigeTeil(ti) }, t.titel)));
  const zurueckB = btn('← Vorheriger Teil', () => zeigeTeil(teilIdx - 1), 'sek');
  const weiterB = btn('Nächster Teil →', () => zeigeTeil(teilIdx + 1));
  const abgebenB = btn('Prüfung abgeben', () => bestaetigen(), 'gross');
  const bestaetigung = h('div', { class: 'pr-bestaetigung', hidden: true, role: 'alertdialog' });
  const fuss = h('div', { class: 'knopfreihe pr-fuss' }, zurueckB, weiterB, abgebenB);
  const zeigeTeil = (i) => {
    if (i < 0 || i >= seiten.length) return;
    stopSpeak(); teilIdx = i;
    seiten.forEach((s, j) => (s.hidden = j !== i));
    [...tabs.children].forEach((b, j) => b.setAttribute('aria-selected', String(j === i)));
    zurueckB.disabled = i === 0; weiterB.hidden = i === seiten.length - 1;
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const beantwortet = () => alle.filter(({ ex, ui }) => { const a = ui.antwort(); return offen(ex) ? !!a : !(a == null || a === '' || (Array.isArray(a) && a.every((x) => !x))); }).length;
  const bestaetigen = () => {
    const n = beantwortet();
    clear(bestaetigung).append(h('p', {}, h('strong', {}, `Du hast ${n} von ${alle.length} Aufgaben bearbeitet.`), ' Willst du die Prüfung jetzt abgeben? Danach kannst du nichts mehr ändern.'),
      h('div', { class: 'knopfreihe' }, btn('Ja, abgeben', () => abgeben()), btn('Weiterarbeiten', () => { bestaetigung.hidden = true; }, 'sek')));
    bestaetigung.hidden = false; bestaetigung.querySelector('button').focus();
  };
  const vorStart = () => {
    clear(root).append(h('div', { class: 'karte-box pr-start' },
      h('h1', {}, P.titel),
      P.hinweis ? h('p', {}, P.hinweis) : null,
      h('ul', {}, P.teile.map((t) => h('li', {}, h('strong', {}, t.titel), ` – ${t.abschnitte.reduce((a, x) => a + x.uebungen.length, 0)} Aufgaben`, t.minuten ? ` (ca. ${t.minuten} Min.)` : ''))),
      h('p', {}, h('strong', {}, `Zeit: ${P.minuten} Minuten.`), ` Bestanden ab ${pct(P.bestehen || 0.6)} %. Du siehst die Lösungen erst nach der Abgabe.`),
      h('p', { class: 'klein' }, 'Hörtexte kannst du nur so oft abspielen, wie es in der Aufgabe steht. Wenn die Zeit abläuft, wird die Prüfung automatisch abgegeben.'),
      h('div', { class: 'knopfreihe' }, btn('▶ Prüfung starten', starten, 'gross'), opts.zurueck ? h('a', { class: 'btn sek', href: opts.zurueck }, 'Zurück') : null)));
  };
  const starten = () => {
    clear(root).append(h('div', { class: 'pr-kopf' }, h('strong', {}, P.titel), h('span', { class: 'pr-zeit' }, '⏱ ', uhrAnzeige)), tabs, ...seiten, bestaetigung, fuss);
    zeigeTeil(0);
    window.addEventListener('beforeunload', warnen);
    uhr = setInterval(() => {
      rest--; uhrAnzeige.textContent = mmss(Math.max(rest, 0));
      if (rest === 300) uhrAnzeige.classList.add('knapp');
      if (rest <= 0) abgeben(true);
    }, 1000);
  };
  const warnen = (e) => { if (!abgegeben) { e.preventDefault(); e.returnValue = ''; } };
  const abgeben = (zeitAus = false) => {
    if (abgegeben) return; abgegeben = true;
    clearInterval(uhr); stopSpeak(); window.removeEventListener('beforeunload', warnen);
    const erg = alle.map((x) => { const a = x.ui.antwort(); return { ...x, gegeben: a, r: checkExercise(x.ex, a) }; });
    const gewertet = erg.filter((e) => !offen(e.ex));
    const summe = gewertet.reduce((s, e) => s + punkte(e.r.status), 0);
    const quote = gewertet.length ? summe / gewertet.length : 0;
    const proTeil = P.teile.map((t, ti) => { const g = gewertet.filter((e) => e.teil === ti); return { titel: t.titel, quote: g.length ? g.reduce((s, e) => s + punkte(e.r.status), 0) / g.length : null, n: g.length, punkte: g.reduce((s, e) => s + punkte(e.r.status), 0) }; });
    const bestanden = quote >= (P.bestehen || 0.6);
    const dauer = Math.round((P.minuten * 60 - Math.max(rest, 0)) / 60);
    const alt = store.s.pruefung[P.id];
    store.s.pruefung[P.id] = { best: Math.max(alt?.best || 0, quote), letzte: quote, bestanden: !!(alt?.bestanden || bestanden), datum: new Date().toISOString().slice(0, 10), versuche: (alt?.versuche || 0) + 1 };
    store.addXP(bestanden ? 80 : 15);
    opts.onFertig?.({ quote, proTeil, bestanden });
    // Ergebnis und Korrektur
    clear(root).append(h('div', { class: 'karte-box pr-ergebnis' },
      h('h1', {}, bestanden ? '🎉 Bestanden!' : 'Noch nicht bestanden'),
      zeitAus ? h('p', { class: 'warnung' }, 'Die Zeit ist abgelaufen. Die Prüfung wurde automatisch abgegeben.') : null,
      h('p', { class: 'gross-zahl' }, `${pct(quote)} %`),
      h('p', {}, `${String(summe).replace('.', ',')} von ${gewertet.length} Punkten · Bestehensgrenze ${pct(P.bestehen || 0.6)} % · Zeit: ${dauer} Min.`),
      h('div', { class: 'pr-teilwerte' }, proTeil.filter((t) => t.n).map((t) => h('div', {}, h('span', {}, t.titel), bar(t.quote, t.titel), h('span', { class: 'klein' }, `${String(t.punkte).replace('.', ',')} / ${t.n} · ${pct(t.quote)} %`)))),
      erg.some((e) => offen(e.ex)) ? h('p', { class: 'klein' }, 'Schreib- und Sprechaufgaben zählen nicht automatisch. Vergleiche sie unten mit der Musterlösung und der Checkliste.') : null,
      h('div', { class: 'knopfreihe' }, btn('Noch einmal', () => runPruefung(root, P, opts)), opts.zurueck ? h('a', { class: 'btn sek', href: opts.zurueck }, 'Fertig') : null)));
    root.append(h('h2', {}, 'Ausführliche Korrektur'));
    P.teile.forEach((t, ti) => {
      root.append(h('h3', { class: 'pr-korr-teil' }, t.titel));
      t.abschnitte.forEach((a, ai) => {
        const box = h('details', { class: 'karte-box pr-korrektur', open: erg.some((e) => e.teil === ti && e.abschnitt === ai && e.r.status !== 'richtig' && !offen(e.ex)) },
          h('summary', {}, h('span', { lang: a.ui ? null : 'de' }, a.titel), ' ', h('span', { class: 'klein' }, `(${erg.filter((e) => e.teil === ti && e.abschnitt === ai && e.r.status === 'richtig').length} / ${erg.filter((e) => e.teil === ti && e.abschnitt === ai && !offen(e.ex)).length} richtig)`)));
        if (a.material) box.append(material(a.material, false));
        erg.filter((e) => e.teil === ti && e.abschnitt === ai).forEach((e, i) => {
          const zeile = h('div', { class: 'pr-korr-aufgabe' }, h('p', { class: 'frage' }, h('span', { class: 'pr-nr' }, `${e.nr ?? i + 1}`), h('span', { lang: e.ex.deutsch === false ? null : 'de' }, e.ex.frage || e.ex.aufgabe || e.ex.anweisung || '')));
          if (e.ex.typ === 'lueckentext') zeile.append(h('p', { lang: 'de', class: 'klein' }, e.ex.text));
          const geg = Array.isArray(e.gegeben) ? e.gegeben.filter(Boolean).join(' | ') : e.gegeben === true ? 'Richtig' : e.gegeben === false ? 'Falsch' : (e.gegeben ?? '');
          if (!offen(e.ex)) zeile.append(h('p', { class: 'klein' }, 'Deine Antwort: ', h('strong', {}, geg === '' ? '— (keine Antwort)' : String(geg))));
          zeile.append(feedback(e.ex, e.r, typeof e.gegeben === 'string' ? e.gegeben : null));
          box.append(zeile);
        });
        root.append(box);
      });
    });
  };
  vorStart();
  return () => { clearInterval(uhr); stopSpeak(); window.removeEventListener('beforeunload', warnen); };
}
export { speak };
