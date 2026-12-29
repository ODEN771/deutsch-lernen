// Hörleiste: ein Player für alle Hörtexte, Dialoge und Lesetexte.
// Abspielen/Pause, 5 Sekunden zurück, von vorn, Fortschrittsbalken, Zeit und Tempo. Gibt es (noch) keine Aufnahme
// – z. B. offline –, liest wie bisher die Computerstimme vor (Pause/Stopp statt Zeitleiste).
import { h, btn } from './ui.js';
import { store } from './storage.js';
import { hoerfolge, speakDialog, stopSpeak, resetRollen } from './audio.js';
import { steuerung } from './steuerung.js';

export const TEMPI = [0.75, 1, 1.25, 1.5];
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const naechstes = (t) => TEMPI.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a));

// opts: name (Beschriftung), max (höchstens so oft hören), pruefung (kein Springen, kein Tempo), niveau,
//       beiZeile(i) (−1 = keine), pause (Sekunden zwischen den Zeilen)
export function hoerleiste(zeilen, { name = 'Anhören', max = 0, pruefung = false, niveau = '', beiZeile, pause } = {}) {
  let uebrig = max || Infinity, tempo = pruefung ? 1 : naechstes(store.s.profile.tempo || 1), begonnen = false, zieht = false, letzte = -1, ersatz = false, wartet = false;
  const info = h('span', { class: 'klein hl-info', 'aria-live': 'polite' });
  const restText = () => { info.textContent = !max ? '' : uebrig > 0 ? (pruefung ? (uebrig === max ? (max === 1 ? 'Du hörst den Text einmal.' : `Du hörst den Text ${max}-mal.`) : `Noch ${uebrig}× abspielbar`) : `Noch ${uebrig}× hören möglich`) : (pruefung ? 'Kein weiterer Durchgang.' : 'Keine Wiederholung mehr. Jetzt die Aufgaben lösen!'); };
  const zeile = (i) => { if (i !== letzte) { letzte = i; beiZeile?.(i); } };
  const folge = hoerfolge(zeilen, { pause: pause ?? ({ A1: 0.45, A2: 0.45, B1: 0.5, B2: 0.4, C1: 0.35 }[niveau] || 0.5), innen: niveau === 'A1' ? 0.15 : 0.3, beiStand(s) {
    if (!zieht) balken.value = String(s.dauer ? Math.round(s.zeit / s.dauer * 1000) : 0);
    balken.style.setProperty('--hl', `${+balken.value / 10}%`);
    balken.setAttribute('aria-valuetext', `${mmss(s.zeit)} / ${mmss(s.dauer)}`);
    zeit.textContent = s.dauer ? `${mmss(s.zeit)} / ${mmss(s.dauer)}` : '–:–– / –:––';
    if (s.ende) { begonnen = false; restText(); }
    knopf(s.laeuft); zeile(s.laeuft || s.zeit ? s.zeile : -1);
  } });
  // Das Symbol nur beim Wechsel neu zeichnen: beiStand kommt etwa 8-mal pro Sekunde, und wird das Symbol zwischen Drücken und
  // Loslassen ersetzt, verwirft der Browser den Klick (Pause reagierte dann „manchmal“ nicht).
  let gezeigt = null;
  const knopf = (laeuft) => { if (gezeigt !== !!laeuft) { gezeigt = !!laeuft; play.replaceChildren(...btn(laeuft ? '⏸' : '▶').childNodes); play.setAttribute('aria-label', laeuft ? 'Pause' : name); } play.disabled = wartet || (!laeuft && !begonnen && uebrig <= 0); zurueck.disabled = vorn.disabled = balken.disabled = !folge.bereit() || (!begonnen && uebrig <= 0); if (pruefung) balken.disabled = true; };
  const nimm = () => { if (begonnen) return true; if (uebrig <= 0) return false; begonnen = true; uebrig--; return true; };

  // Ersatz ohne Aufnahmen: Computerstimme wie bisher
  async function mitComputerstimme() {
    ersatz = true; let abbruch = false; const st = steuerung({ onStopp: () => { abbruch = true; } });
    el.append(st.el); st.an(); knopf(false); play.disabled = true; info.textContent = '(Computerstimme)';
    if (zeilen.every((z) => z.rolle != null)) resetRollen();
    await speakDialog(zeilen, { rate: tempo, abbruch: () => abbruch, beiZeile: zeile });
    st.aus(); st.el.remove(); begonnen = false; ersatz = false; zeile(-1); knopf(false); restText();
  }
  async function start(vonVorn = false) {
    if (ersatz || wartet) return;
    if (folge.laeuft() && !vonVorn) { folge.pause(); return; }
    if (!nimm()) return;
    if (!folge.bereit()) {
      wartet = true; stopSpeak(); info.textContent = 'Ton wird geladen …'; knopf(false);
      try { await folge.lade(); } catch { wartet = false; return mitComputerstimme(); }
      wartet = false; if (!el.isConnected) return;
    }
    info.textContent = ''; folge.setTempo(tempo);
    if (vonVorn && !folge.laeuft()) await folge.springe(0);
    return vonVorn && folge.laeuft() ? folge.springe(0) : folge.spiele();
  }
  const play = h('button', { type: 'button', class: 'hl-play', 'aria-label': name, onclick: () => start() }, '▶');
  const zurueck = h('button', { type: 'button', class: 'hl-knopf', 'aria-label': '5 Sekunden zurück', title: '5 Sekunden zurück', onclick: () => folge.springe(folge.zeit() - 5) }, h('span', { 'aria-hidden': 'true' }, '−5 s'));
  // „Von vorn“ zählt bei begrenzten Hörtexten als neuer Durchgang
  const vorn = h('button', { type: 'button', class: 'hl-knopf', 'aria-label': 'Von vorn', title: 'Von vorn', onclick: () => { if (max && uebrig <= 0) { info.textContent = 'Keine Wiederholung mehr. Jetzt die Aufgaben lösen!'; return; } folge.pause(); begonnen = false; start(true); } }, '⏮');
  const balken = h('input', { type: 'range', class: 'hl-balken', min: 0, max: 1000, value: 0, step: 1, 'aria-label': 'Position im Hörtext',
    oninput: () => { zieht = true; balken.style.setProperty('--hl', `${+balken.value / 10}%`); }, onchange: () => { zieht = false; folge.springe(+balken.value / 1000 * folge.dauer()); } });
  const zeit = h('span', { class: 'hl-zeit', dir: 'ltr' }, '–:–– / –:––');
  const wahl = pruefung ? null : h('label', { class: 'hl-tempo klein' }, h('span', {}, 'Tempo'), ' ', h('select', { class: 'eingabe schmal', 'aria-label': 'Geschwindigkeit', onchange: (e) => { tempo = +e.target.value; folge.setTempo(tempo); } }, TEMPI.map((r) => h('option', { value: r, selected: r === tempo }, `${String(r).replace('.', ',')}×`))));
  const el = h('div', { class: 'player hoerleiste', role: 'group', 'aria-label': name }, play, h('span', { class: 'hl-name' }, name),
    h('div', { class: 'hl-mitte' }, balken, zeit), pruefung ? null : h('div', { class: 'hl-knoepfe' }, zurueck, vorn, wahl), info);
  restText(); knopf(false);
  return el;
}
