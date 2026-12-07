// Designs (Themes): Auswahl im Profil und über den Paletten-Knopf im Kopf. Gespeichert in profile.thema.
import { h } from './ui.js';
import { store } from './storage.js';

// [id, Name, dunkel?, [Hintergrund, Akzent, Zweitfarbe]]
export const THEMEN = [
  ['smaragd', 'Smaragd', false, ['#f6f4ef', '#0f4c3a', '#a8843f']],
  ['marine', 'Marine', false, ['#f3f5f8', '#16325c', '#b0733a']],
  ['bordeaux', 'Bordeaux', false, ['#f8f3ef', '#6d1f2f', '#b08a3e']],
  ['sand', 'Sand', false, ['#f4eee4', '#3d3229', '#c0623a']],
  ['nacht', 'Nacht', true, ['#0e1211', '#7fd1ae', '#d2b47a']],
  ['mitternacht', 'Mitternacht', true, ['#0b1020', '#9db8ff', '#e0c080']],
];
export function aktuellesThema() {
  const p = store.s.profile;
  return THEMEN.find((t) => t[0] === p.thema)?.[0] || (p.dark ? 'nacht' : 'smaragd');
}
export function wendeThemaAn() {
  const id = aktuellesThema(), t = THEMEN.find((x) => x[0] === id), d = document.documentElement;
  d.dataset.theme = id; d.dataset.modus = t[2] ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t[2] ? t[3][0] : t[3][1]);
}
export function setzeThema(id) {
  const t = THEMEN.find((x) => x[0] === id); if (!t) return;
  store.s.profile.thema = id; store.s.profile.dark = t[2]; store.save(); wendeThemaAn();
}
export function themaWahl(nach) {
  const akt = aktuellesThema();
  return h('div', { class: 'thema-wahl', role: 'group', 'aria-label': 'Design wählen' }, THEMEN.map(([id, name, dunkel, f]) =>
    h('button', { type: 'button', class: 'thema-knopf', 'aria-pressed': String(akt === id), onclick: () => { setzeThema(id); nach?.(id); } },
      h('span', { class: 'thema-muster', 'aria-hidden': 'true', style: { '--m1': f[0], '--m2': f[1], '--m3': f[2] } }),
      h('span', { class: 'thema-name' }, name), h('span', { class: 'klein' }, dunkel ? 'dunkel' : 'hell'))));
}
