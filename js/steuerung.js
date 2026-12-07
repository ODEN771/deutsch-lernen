// Pause / Fortsetzen / Stopp für alle Hörtexte (Computerstimme oder Audiodatei).
import { h, btn } from './ui.js';
import { pauseSpeak, weiterSpeak, stopSpeak, istPausiert } from './audio.js';

export function steuerung({ onStopp } = {}) {
  let medium = null; // optional: <audio>-Element statt Computerstimme
  const pausiert = () => (medium ? medium.paused && !medium.ended : istPausiert());
  const pause = btn('⏸ Pause', () => {
    if (medium) { if (medium.paused) medium.play().catch(() => {}); else medium.pause(); }
    else if (istPausiert()) weiterSpeak(); else pauseSpeak();
    setze();
  }, 'sek');
  const stopp = btn('⏹ Stopp', () => { if (medium) { medium.pause(); medium.dispatchEvent(new Event('ended')); } stopSpeak(); onStopp?.(); }, 'sek');
  const setze = () => { pause.textContent = pausiert() ? '▶ Fortsetzen' : '⏸ Pause'; };
  const el = h('span', { class: 'steuerung', hidden: true }, pause, stopp);
  return {
    el,
    an(m = null) { medium = m; el.hidden = false; setze(); },
    aus() { medium = null; el.hidden = true; },
  };
}
