// Zweispaltige Ansicht für Prüfungen und Übungen: links lesen (Aufgabe, Text, Frage), rechts antworten.
// Hier werden nur fertige Elemente umgestellt. Fragen, Antworten, Korrektur und Punkte bleiben unverändert in exercise.js,
// bilduebung.js, pruefung.js und simulation.js. Ist der Platz zu schmal (Handy), steht alles wie bisher untereinander.
import { h } from './ui.js';
import { mitIcons } from './icons.js';

const AB_BREITE = 600; // ab dieser Breite des Kastens zwei Spalten
// Teile einer Übung, mit denen man antwortet (alles andere wird gelesen und bleibt links)
const ANTWORT = '.optionen,.umlaute,.wortbank,input.eingabe,textarea.eingabe,.satz-ziel,ol.reihenfolge,.recorder,.bildgitter,.bildreihe,.dok-formular,.postkarte,.wortkarte,.legende,.sim-sprechen,.sim-zaehler';
// Antworten, die mehr Platz brauchen als 30 %
const BREITE = { freiesSchreiben: 45, sprechaufgabe: 42, postkarte: 48, bildBeschreiben: 42, reihenfolge: 50, hoerReihenfolge: 44, satzbau: 42, formular: 42, zuordnen: 36, lueckentext: 34, comic: 36, hoerBild: 38, hoerWahl: 40, bildText: 34, bildGeschichte: 42 };

// Breite beobachten: ruft beiWechsel(true/false) auf, sobald zwei Spalten passen oder nicht mehr passen
const waechter = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver((liste) => {
  for (const e of liste) {
    const breite = e.contentRect.width; if (!breite) continue; // noch nicht sichtbar (anderer Prüfungsteil)
    const breit = breite >= AB_BREITE, el = e.target; if (el.__breit === breit) continue;
    el.__breit = breit; el.classList.toggle('ist-breit', breit); el.__wechsel?.forEach((f) => f(breit));
  }
});
function beobachte(el, beiWechsel) {
  (el.__wechsel ||= []).push(beiWechsel);
  if (waechter) waechter.observe(el);
  if (el.__breit != null) beiWechsel(el.__breit);
}
const titel = (n) => h('p', { class: 'ex-titel' }, n > 1 ? 'Deine Antworten' : 'Deine Antwort');

// Eingaben, die mitten im Text stehen (Lücken, Zuordnen, Comic): In zwei Spalten wandern sie nach rechts.
// Links bleibt eine nummerierte Stelle, die zeigt, was man rechts einträgt.
function eingabenNachRechts(el, rechts, felder) {
  const reihen = h('div', { class: 'ex-felder' }), viele = felder.length > 1;
  const stellen = felder.map((f, i) => {
    const platz = h('span', { class: 'ex-stelle', lang: 'de', onclick: () => f.focus() });
    const zeige = () => {
      platz.textContent = f.value || (viele ? String(i + 1) : '…');
      platz.className = 'ex-stelle' + (f.value ? ' voll' : '') + ['richtig', 'fast', 'falsch'].map((s) => (f.classList.contains('ist-' + s) ? ' ist-' + s : '')).join('');
    };
    f.addEventListener('input', zeige); f.addEventListener('change', zeige);
    el.addEventListener('click', () => setTimeout(zeige)); // Umlaut-Tasten und Wortbank schreiben ohne „input“-Ereignis
    new MutationObserver(zeige).observe(f, { attributes: true, attributeFilter: ['class'] });
    f.addEventListener('focus', () => platz.classList.add('aktiv')); f.addEventListener('blur', () => platz.classList.remove('aktiv'));
    return { f, platz, zeige, reihe: h('div', { class: 'ex-feld' }, viele ? h('span', { class: 'ex-nr', 'aria-hidden': 'true' }, String(i + 1)) : null) };
  });
  return (breit) => {
    const aktiv = document.activeElement;
    if (breit) {
      stellen.forEach((s) => { if (s.platz.isConnected || s.reihe.contains(s.f)) return; s.f.replaceWith(s.platz); s.reihe.append(s.f); reihen.append(s.reihe); s.zeige(); });
      const kopf = rechts.querySelector(':scope > .ex-titel'); kopf ? kopf.after(reihen) : rechts.prepend(reihen);
    } else {
      stellen.forEach((s) => { if (s.reihe.contains(s.f)) s.platz.replaceWith(s.f); });
      reihen.remove();
    }
    if (felder.includes(aktiv)) aktiv.focus({ preventScroll: true });
  };
}

// Nur Buchstaben zur Auswahl (Anzeige a–j): kleine Felder nebeneinander statt einer langen Liste
const kurzeOptionen = (el) => el.querySelectorAll('.optionen').forEach((o) => { const k = [...o.children]; if (k.length > 3 && k.every((b) => b.textContent.trim().length <= 3)) o.classList.add('kurz'); });

// Eine fertige Übung (Ergebnis von renderExercise) in „lesen“ und „antworten“ teilen
export function teileUebung(ex, el) {
  if (el.classList.contains('geteilt')) return el.__teile;
  kurzeOptionen(el);
  const links = h('div', { class: 'ex-innen' }), rechts = h('div', { class: 'ex-innen' }, titel(1));
  const felder = [...el.querySelectorAll('.lueckentext input, .zuordnen select, .comic input')];
  [...el.children].forEach((k) => (k.matches(ANTWORT) ? rechts : links).append(k));
  // Karten legen: Bilder links, Karten zum Auswählen rechts
  const legen = links.querySelector(':scope > .legen'); if (legen) rechts.append(...[...legen.children].filter((k) => !k.matches('.leg-faecher')));
  // Im Bild finden: „Neu anfangen“ gehört zur Antwort
  if (ex.typ === 'bildFinden') rechts.append(...[...links.children].filter((k) => k.matches('.btn')));
  // Gesprächsszene: Die eigentliche Frage („Wer sagt das?“) steht direkt über den Antworten
  if (ex.typ === 'dialogSzene') { const f = [...links.querySelectorAll(':scope > .frage')].slice(1).pop(); if (f) rechts.firstChild.after(f); }
  // Wortkarten der Sprechprüfung sind Aufgabe, nicht Antwort
  const karten = rechts.querySelector('.sim-karten'); if (karten) links.append(karten);
  const l = h('div', { class: 'ex-l' }, links), r = h('div', { class: 'ex-r' }, rechts);
  el.classList.add('geteilt', 'typ-' + ex.typ); el.append(l, r);
  if (BREITE[ex.typ]) el.style.setProperty('--re', BREITE[ex.typ] + '%');
  // Satzbau: Wortkarten links, der Satz rechts; auf dem Handy bleiben die Karten unter dem Satz
  const bank = links.querySelector(':scope > .satz-bank'), ziel = rechts.querySelector(':scope > .satz-ziel');
  const stelleUm = felder.length ? eingabenNachRechts(el, rechts, felder) : bank && ziel ? (breit) => (breit ? links.append(bank) : ziel.after(bank)) : null;
  if (bank && ziel) ziel.after(bank);
  const teile = { links, rechts, l, r, stelleUm };
  el.__teile = teile;
  return teile;
}

// Einzelne Übung mit „Prüfen“-Knopf und Rückmeldung (runExercises). text: Lesetext, der links mitläuft
export function teileLauf(ex, ui, { tasten, rueckmeldung, text } = {}) {
  const t = teileUebung(ex, ui.el);
  beobachte(ui.el, (breit) => {
    t.stelleUm?.(breit);
    if (breit) { t.rechts.append(tasten, rueckmeldung); if (text) t.links.append(text); }
    else { ui.el.after(tasten, rueckmeldung); if (text) ui.el.parentElement?.before(text); }
  });
}

// Abschnitt einer Prüfung: box = Karte mit Überschrift, Anweisung, Material und Übungen
// art: 'text' | 'anzeigen' | 'hoeren' | undefined
export function teileAbschnitt(box, art, eintraege) {
  const uebungen = eintraege.map((e) => e.ui.el), kinder = [...box.children], erste = kinder.indexOf(uebungen[0]);
  const vorher = kinder.slice(0, erste), pruefen = box.querySelector(':scope > .sim-pruefen');
  const lesen = art === 'text' || art === 'anzeigen', offen = eintraege.length === 1;
  const umstellen = [];
  uebungen.forEach(kurzeOptionen);
  box.classList.add('teilung', lesen || offen ? 'tl-lesen' : 'tl-zeilen');
  const links = h('div', { class: 'ex-innen' }, vorher), rechts = h('div', { class: 'ex-innen' }, titel(eintraege.length));
  const l = h('div', { class: 'ex-l' }, links), r = h('div', { class: 'ex-r' }, rechts), kopf = h('div', { class: 'tl-kopf' }, l, r);
  box.prepend(kopf);
  if (offen) {
    // Eine einzige Frage: links Anweisung, Text oder Hörtext und die Frage, rechts die Antwort
    const { ex, ui } = eintraege[0], t = teileUebung(ex, ui.el);
    t.r.querySelector('.ex-titel').remove(); rechts.append(ui.el);
    umstellen.push((breit) => { if (breit) links.append(t.l); else ui.el.prepend(t.l); }); if (t.stelleUm) umstellen.push(t.stelleUm);
    if (BREITE[ex.typ]) box.style.setProperty('--re', BREITE[ex.typ] + '%');
    if (pruefen) rechts.append(pruefen);
  } else if (lesen) {
    // Text links (bleibt beim Antworten sichtbar), rechts jede Frage direkt über ihren Antworten
    rechts.append(uebungen); box.style.setProperty('--re', '38%');
    // Auf dem Handy öffnet ein Knopf den Text über den Fragen, ohne dass man zurückscrollen muss
    const zeige = (an) => { if (an) kopf.style.paddingTop = l.offsetHeight + 'px'; box.classList.toggle('text-offen', an); if (!an) kopf.style.paddingTop = ''; auf.replaceChildren(...mitIcons(an ? '✕ Text schließen' : '📄 Text anzeigen')); auf.setAttribute('aria-expanded', String(an)); };
    const auf = h('button', { type: 'button', class: 'btn sek tl-textknopf', 'aria-expanded': 'false', onclick: () => zeige(!box.classList.contains('text-offen')) }, '📄 Text anzeigen');
    // Knopf nur zeigen, solange der Text selbst nicht zu sehen ist
    if (typeof IntersectionObserver !== 'undefined') new IntersectionObserver(([e]) => auf.classList.toggle('weg', e.isIntersecting && !box.classList.contains('text-offen'))).observe(l);
    if (typeof IntersectionObserver !== 'undefined') new IntersectionObserver(([e]) => { if (!e.isIntersecting && box.classList.contains('text-offen')) zeige(false); }).observe(r);
    box.append(auf); umstellen.push((breit) => { if (breit && box.classList.contains('text-offen')) zeige(false); });
    l.classList.add('tl-blatt'); links.tabIndex = 0; links.setAttribute('role', 'group'); links.setAttribute('aria-label', 'Text');
    if (pruefen) rechts.append(pruefen);
  } else {
    // Mehrere Fragen zu einem Hörtext: jede Frage links, ihre Antwort genau daneben
    const re = Math.max(...eintraege.map(({ ex }) => BREITE[ex.typ] || 0)); if (re) box.style.setProperty('--re', re + '%');
    eintraege.forEach(({ ex, ui }) => { const t = teileUebung(ex, ui.el); ui.el.style.removeProperty('--re'); t.r.querySelector('.ex-titel').remove(); if (t.stelleUm) umstellen.push(t.stelleUm); });
    if (pruefen) uebungen[uebungen.length - 1].__teile.rechts.append(pruefen);
  }
  beobachte(box, (breit) => umstellen.forEach((f) => f(breit)));
}

// Höhe der festen Leisten oben (Uhr, Antwortbogen): So weit unten beginnt der mitlaufende Text
export function leistenHoehe(root, leisten) {
  const setze = () => root.style.setProperty('--ex-leisten', leisten.reduce((a, el) => (el.isConnected && getComputedStyle(el).position === 'sticky' ? a + el.offsetHeight + 8 : a), 0) + 'px');
  if (typeof ResizeObserver !== 'undefined') { const r = new ResizeObserver(setze); leisten.forEach((el) => r.observe(el)); }
  setze();
}
