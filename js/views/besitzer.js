// Besitzer-Zugang: mit dem Besitzer-Passwort werden auf diesem Gerät alle Premium-Inhalte freigeschaltet.
// Im Code steht nur ein gesalzener PBKDF2-Hash, nicht das Passwort selbst.
import { h, btn, toast } from '../ui.js';
import { store } from '../storage.js';

const SALZ = 'e19b17b83fb1b5661dbd410a50163072';
const HASH = '86eeb5a46c593a84d978c8398c092fc57502b2923015e476219aee40f3dc9dce';
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
async function pruefe(pw) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(SALZ), iterations: 200000, hash: 'SHA-256' }, key, 256)) === HASH;
}
export const istBesitzer = () => !!store.s.profile.besitzer;

export function besitzer(seite) {
  const offen = istBesitzer();
  const eingabe = h('input', { class: 'eingabe', type: 'password', autocomplete: 'off', 'aria-label': 'Besitzer-Passwort', placeholder: 'Besitzer-Passwort' });
  const meldung = h('p', { class: 'auth-fehler', role: 'alert', hidden: true });
  const form = h('form', { class: 'konto-form', onsubmit: async (e) => {
    e.preventDefault(); meldung.hidden = true;
    if (await pruefe(eingabe.value.trim())) { store.s.profile.besitzer = true; store.save(); toast('Voller Zugang freigeschaltet.'); location.hash = '#/grundlagen'; }
    else { meldung.textContent = 'Das Passwort stimmt nicht.'; meldung.hidden = false; eingabe.select(); }
  } }, eingabe, meldung, h('div', { class: 'knopfreihe' }, h('button', { class: 'btn', type: 'submit' }, 'Freischalten')));
  seite.append(h('section', { class: 'karte-box gl-sperre' },
    h('h1', {}, '🔑 Besitzer-Zugang'),
    offen ? h('p', {}, '✔ Auf diesem Gerät hast du vollen Zugang zu allen Inhalten.') : h('p', {}, 'Gib das Besitzer-Passwort ein, um auf diesem Gerät alle Premium-Inhalte freizuschalten.'),
    offen ? h('div', { class: 'knopfreihe' }, h('a', { class: 'btn', href: '#/grundlagen' }, 'Zum Grundkurs'), btn('Wieder sperren', () => { store.s.profile.besitzer = false; store.save(); toast('Gesperrt.'); location.reload(); }, 'sek')) : form));
  if (!offen) setTimeout(() => eingabe.focus(), 0);
}
