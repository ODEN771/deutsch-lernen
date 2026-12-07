// Konten und Anmeldung. Diese Seite hat keinen Server: Konten liegen im Browser dieses Geräts.
// Jedes Konto hat seinen eigenen Lernstand. Das Passwort wird nur als gesalzener PBKDF2-Hash gespeichert.
// Später austauschbar: Wer einen Server hat, ersetzt die Funktionen unten durch API-Aufrufe.
import { store, LocalAdapter } from './storage.js';

const KONTEN = 'deutschlernen.konten', SITZUNG = 'deutschlernen.sitzung', ALT = 'deutschlernen.v1', PRE = 'deutschlernen.v1.u.';
const lies = () => { try { return JSON.parse(localStorage.getItem(KONTEN)) || {}; } catch { return {}; } };
const schreib = (k) => localStorage.setItem(KONTEN, JSON.stringify(k));
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const zufall = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const norm = (mail) => String(mail || '').trim().toLowerCase();

async function hash(passwort, salz) {
  const enc = new TextEncoder();
  if (crypto.subtle) {
    const key = await crypto.subtle.importKey('raw', enc.encode(passwort), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salz), iterations: 120000, hash: 'SHA-256' }, key, 256));
  }
  // Nur ohne HTTPS (sehr alte Umgebung): einfache Ersatzfunktion, damit die Anmeldung trotzdem läuft.
  let a = 2166136261, b = 16777619;
  for (let r = 0; r < 2000; r++) for (const c of salz + passwort + r) { a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0; b = Math.imul(b + a, 2246822519) >>> 0; }
  return 'x' + a.toString(16) + b.toString(16);
}
const adapterFuer = (id) => ({
  load() { try { return JSON.parse(localStorage.getItem(PRE + id)); } catch { return null; } },
  save(s) { try { localStorage.setItem(PRE + id, JSON.stringify(s)); } catch (e) { console.warn('Speichern fehlgeschlagen', e); } },
});
function sitzungId() { return sessionStorage.getItem(SITZUNG) || localStorage.getItem(SITZUNG); }
function setzeSitzung(id, merken) {
  sessionStorage.removeItem(SITZUNG); localStorage.removeItem(SITZUNG);
  if (id) (merken ? localStorage : sessionStorage).setItem(SITZUNG, id);
  store.useAdapter(id && id !== 'gast' ? adapterFuer(id) : LocalAdapter);
  window.dispatchEvent(new CustomEvent('konto'));
}
export class AuthFehler extends Error { constructor(feld, text) { super(text); this.feld = feld; } }
export const mailOk = (m) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(norm(m));
// 0–4: Länge, Groß/Klein, Ziffer, Sonderzeichen
export function staerke(pw) {
  let n = 0; if (pw.length >= 8) n++; if (pw.length >= 12) n++;
  if (/[a-zäöü]/.test(pw) && /[A-ZÄÖÜ]/.test(pw)) n++; if (/\d/.test(pw) && /[^\wäöüÄÖÜß]/.test(pw)) n++;
  return pw.length < 8 ? Math.min(n, 1) : n;
}

export const auth = {
  start() { const id = sitzungId(); if (id && id !== 'gast' && !lies()[id]) { setzeSitzung(null); return; } store.useAdapter(id && id !== 'gast' ? adapterFuer(id) : LocalAdapter); },
  aktuell() { const id = sitzungId(); if (!id) return null; if (id === 'gast') return { id, gast: true, name: 'Gast' }; const k = lies()[id]; return k ? { id, name: k.name, email: k.email, erstellt: k.erstellt } : null; },
  anzahl() { return Object.keys(lies()).length; },
  async registrieren({ name, email, passwort, merken = true }) {
    name = String(name || '').trim(); email = norm(email);
    if (name.length < 2) throw new AuthFehler('name', 'Bitte gib deinen Namen ein (mindestens 2 Zeichen).');
    if (!mailOk(email)) throw new AuthFehler('email', 'Bitte gib eine gültige E-Mail-Adresse ein.');
    if (passwort.length < 8) throw new AuthFehler('passwort', 'Das Passwort braucht mindestens 8 Zeichen.');
    const k = lies();
    if (Object.values(k).some((x) => x.email === email)) throw new AuthFehler('email', 'Für diese E-Mail-Adresse gibt es auf diesem Gerät schon ein Konto.');
    const id = zufall(8), salz = zufall(16);
    k[id] = { name, email, salz, hash: await hash(passwort, salz), erstellt: new Date().toISOString() };
    // Bisheriger Lernstand (Gast oder alte Version) geht an das erste Konto über.
    let uebernommen = false;
    const alt = LocalAdapter.load();
    if (alt && (alt.xp > 0 || Object.keys(alt.lektionen || {}).length)) { adapterFuer(id).save(alt); localStorage.removeItem(ALT); uebernommen = true; }
    schreib(k); setzeSitzung(id, merken);
    if (!store.s.profile.name) store.s.profile.name = name.split(/\s+/)[0];
    store.save();
    return { uebernommen };
  },
  async anmelden(email, passwort, merken = true) {
    email = norm(email);
    const e = Object.entries(lies()).find(([, x]) => x.email === email);
    // gleiche Meldung für beide Fälle: verrät nicht, welche Adressen ein Konto haben
    if (!e || (await hash(passwort, e[1].salz)) !== e[1].hash) throw new AuthFehler('passwort', 'E-Mail-Adresse oder Passwort stimmt nicht.');
    setzeSitzung(e[0], merken);
  },
  alsGast() { setzeSitzung('gast', false); },
  abmelden() { setzeSitzung(null); },
  async passwortAendern(alt, neu) {
    const id = sitzungId(), k = lies(), x = k[id]; if (!x) throw new AuthFehler('alt', 'Nicht angemeldet.');
    if ((await hash(alt, x.salz)) !== x.hash) throw new AuthFehler('alt', 'Das aktuelle Passwort stimmt nicht.');
    if (neu.length < 8) throw new AuthFehler('neu', 'Das neue Passwort braucht mindestens 8 Zeichen.');
    x.salz = zufall(16); x.hash = await hash(neu, x.salz); schreib(k);
  },
  async kontoLoeschen(passwort) {
    const id = sitzungId(), k = lies(), x = k[id]; if (!x) return;
    if ((await hash(passwort, x.salz)) !== x.hash) throw new AuthFehler('passwort', 'Das Passwort stimmt nicht.');
    delete k[id]; schreib(k); localStorage.removeItem(PRE + id); setzeSitzung(null);
  },
  // „Passwort vergessen“: ohne Server gibt es keine E-Mail zum Zurücksetzen. Das Konto kann nur vom Gerät entfernt werden.
  entfernen(email) {
    email = norm(email); const k = lies(), e = Object.entries(k).find(([, x]) => x.email === email);
    if (!e) return false;
    delete k[e[0]]; schreib(k); localStorage.removeItem(PRE + e[0]); return true;
  },
};
