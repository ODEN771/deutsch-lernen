// Feiern: Konfetti und ein kleines Fenster für Abzeichen, neue Stufen, Tagesziel und Serienschutz.
// Animationen laufen nur, wenn sie im Profil eingeschaltet sind UND das Gerät nicht „Bewegung reduzieren“ verlangt.
import { h } from './ui.js';
import { store, ABZEICHEN, stufe } from './storage.js';
import { ton } from './audio.js';

export const bewegung = () => store.s.profile.animation !== false && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function konfetti(dauer = 1800) {
  if (!bewegung()) return;
  const c = h('canvas', { class: 'konfetti', 'aria-hidden': 'true' }); document.body.append(c);
  const g = c.getContext('2d'), B = (c.width = innerWidth), H = (c.height = innerHeight), farben = ['#d9b24c', '#0f4c3a', '#c9694f', '#2c3e70', '#f59e0b', '#15803d'];
  const teile = [...Array(90)].map(() => ({ x: B / 2 + (Math.random() - 0.5) * B * 0.5, y: H * 0.35, vx: (Math.random() - 0.5) * 11, vy: -Math.random() * 11 - 3, w: 6 + Math.random() * 6, f: farben[Math.floor(Math.random() * farben.length)], r: Math.random() * 6 }));
  const start = performance.now();
  const bild = (t) => {
    const a = t - start; g.clearRect(0, 0, B, H);
    for (const p of teile) { p.vy += 0.32; p.x += p.vx; p.y += p.vy; p.r += 0.2; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.max(0, 1 - a / dauer); g.fillStyle = p.f; g.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); g.restore(); }
    if (a < dauer) requestAnimationFrame(bild); else c.remove();
  };
  requestAnimationFrame(bild);
}

// Warteschlange: mehrere Meldungen erscheinen nacheinander
const schlange = []; let offen = false, halt = false;
// Während eines Spiels warten Meldungen (neue Stufe, Abzeichen), damit kein Fenster das Spiel verdeckt
export function feierHalt(an) { halt = an; if (!an && !offen && schlange.length) setTimeout(() => { if (!halt && !offen) naechste(); }, 900); }
function naechste() {
  const m = halt ? null : schlange.shift(); if (!m) { offen = false; return; }
  offen = true; const vorher = document.activeElement;
  const zu = () => { el.remove(); document.removeEventListener('keydown', taste); try { vorher?.focus?.({ preventScroll: true }); } catch { /* egal */ } naechste(); };
  const taste = (e) => { if (e.key === 'Escape') zu(); };
  const ok = h('button', { type: 'button', class: 'btn gross', onclick: zu }, m.knopf || 'Weiter');
  const el = h('div', { class: 'feier-hintergrund', onclick: (e) => { if (e.target === el) zu(); } },
    h('div', { class: 'feier' + (bewegung() ? ' bewegt' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': m.titel }, h('div', { class: 'feier-icon', 'aria-hidden': 'true' }, m.icon), h('p', { class: 'feier-zeile' }, m.zeile || ''), h('h2', {}, m.titel), h('p', {}, m.text), ok));
  document.body.append(el); document.addEventListener('keydown', taste); ok.focus({ preventScroll: true });
  if (m.konfetti !== false) konfetti(); ton(m.ton || 'sieg');
}
export function feier(m) { schlange.push(m); if (!offen && !halt) naechste(); }

// Einmal beim Start aufrufen: verbindet die Ereignisse aus storage.js mit den Meldungen
export function starteFeiern() {
  window.addEventListener('abzeichen', (e) => e.detail.forEach((id) => feier({ icon: ABZEICHEN[id][0], zeile: 'Neues Abzeichen', titel: ABZEICHEN[id][1], text: ABZEICHEN[id][2] })));
  window.addEventListener('motiv', (e) => {
    const d = e.detail;
    if (d.art === 'stufe') feier({ icon: '⬆️', zeile: 'Neue Stufe', titel: `Stufe ${d.nr}`, text: `Bis zur nächsten Stufe fehlen dir ${stufe(store.s.xp).bis - store.s.xp} Punkte.` });
    else if (d.art === 'tagesziel') feier({ icon: '🎯', zeile: 'Tagesziel', titel: 'Tagesziel erreicht!', text: 'Stark! Du hast dein Ziel für heute geschafft.' });
    else if (d.art === 'serienschutz') feier({ icon: '🧊', zeile: 'Serienschutz', titel: 'Deine Lernserie ist gerettet', text: 'Gestern hast du nicht gelernt. Ein Serienschutz wurde eingesetzt – deine Serie läuft weiter.', konfetti: false, ton: 'gut' });
    else if (d.art === 'schutzNeu') feier({ icon: '🧊', zeile: 'Belohnung', titel: 'Neuer Serienschutz', text: 'Sieben Tage in Folge gelernt! Du bekommst einen Serienschutz. Er rettet deine Serie, wenn du einmal einen Tag verpasst.', konfetti: false, ton: 'gut' });
  });
}
