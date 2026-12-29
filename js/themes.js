// Designs (Themes): Auswahl im Profil und über den Paletten-Knopf im Kopf. Gespeichert in profile.thema.
import { h } from './ui.js';
import { store } from './storage.js';

// [id, Name, dunkel?, [Hintergrund, Akzent, Zweitfarbe]]
export const THEMEN = [
  ['smaragd', 'Smaragd', false, ['#f6f4ef', '#0f4c3a', '#a8843f']],
  ['marine', 'Marine', false, ['#f3f5f8', '#16325c', '#b0733a']],
  ['bordeaux', 'Bordeaux', false, ['#f8f3ef', '#6d1f2f', '#b08a3e']],
  ['sand', 'Sand', false, ['#f4eee4', '#3d3229', '#c0623a']],
  ['nacht', 'Nacht', true, ['#0f1513', '#7fd1ae', '#d2b47a']],
  ['mitternacht', 'Mitternacht', true, ['#0c1222', '#9db8ff', '#e0c080']],
];
// Öffentliche Seiten und Plattform teilen sich die Wahl über localStorage „dsbs-thema“ (so stimmt die Farbe schon beim ersten Bild).
// Ohne eigene Wahl gilt die Einstellung des Geräts.
const GETEILT = 'dsbs-thema', systemDunkel = matchMedia('(prefers-color-scheme:dark)');
const lies = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const schreib = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* privat */ } };
export function aktuellesThema() {
  const p = store.s.profile;
  return THEMEN.find((t) => t[0] === p.thema)?.[0] || (p.dark ? 'nacht' : THEMEN.find((t) => t[0] === lies(GETEILT))?.[0] || (systemDunkel.matches ? 'nacht' : 'smaragd'));
}
export function wendeThemaAn() {
  // Auf einer öffentlichen Seite umgeschaltet? Dann gilt diese neuere Wahl auch hier.
  if (lies(GETEILT + '-neu')) { schreib(GETEILT + '-neu', null); const w = THEMEN.find((x) => x[0] === lies(GETEILT)), jetzt = THEMEN.find((x) => x[0] === store.s.profile.thema); if (w && w[2] !== !!jetzt?.[2]) { store.s.profile.thema = w[0]; store.s.profile.dark = w[2]; store.save(); } }
  const id = aktuellesThema(), t = THEMEN.find((x) => x[0] === id), d = document.documentElement;
  if (store.s.profile.thema || store.s.profile.dark) schreib(GETEILT, id);
  if (d.dataset.theme !== id) d.dataset.theme = id; d.dataset.modus = t[2] ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t[2] ? t[3][0] : t[3][1]);
}
systemDunkel.addEventListener('change', wendeThemaAn);
export function setzeThema(id) {
  const t = THEMEN.find((x) => x[0] === id); if (!t) return;
  const d = document.documentElement; d.classList.add('thema-wechsel'); setTimeout(() => d.classList.remove('thema-wechsel'), 260);
  store.s.profile.thema = id; store.s.profile.dark = t[2]; store.save(); wendeThemaAn();
}
export function themaWahl(nach) {
  const akt = aktuellesThema();
  return h('div', { class: 'thema-wahl', role: 'group', 'aria-label': 'Design wählen' }, THEMEN.map(([id, name, dunkel, f]) =>
    h('button', { type: 'button', class: 'thema-knopf', 'aria-pressed': String(akt === id), onclick: () => { setzeThema(id); nach?.(id); } },
      h('span', { class: 'thema-muster', 'aria-hidden': 'true', style: { '--m1': f[0], '--m2': f[1], '--m3': f[2] } }),
      h('span', { class: 'thema-name' }, name), h('span', { class: 'klein' }, dunkel ? 'dunkel' : 'hell'))));
}
