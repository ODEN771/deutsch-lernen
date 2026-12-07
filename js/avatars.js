// Eigene Avatare (SVG, keine Emojis). Gespeichert wird nur die Kennung "p1" … "p10".
const kopf = (bg, hemd, haut, hinten, vorn) => `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="64" height="64" fill="${bg}"/><circle cx="50" cy="12" r="22" fill="#fff" fill-opacity=".10"/>${hinten}<path d="M9 66c0-14 9.5-21 23-21s23 7 23 21z" fill="${hemd}"/><rect x="27" y="35" width="10" height="13" rx="4.5" fill="${haut}"/><path d="M27 43.5c3 2.2 7 2.2 10 0" stroke="#000" stroke-opacity=".12" stroke-width="2" fill="none"/><circle cx="32" cy="27" r="12" fill="${haut}"/>${vorn}</svg>`;
const kurz = (c) => `<path d="M19.5 27c-1-10 5-16.5 12.500-16.500s13.500 6.500 12.500 16.500c-2.500-5-7-7.500-12.500-7.500s-10 2.500-12.500 7.500z" fill="${c}"/>`;
const lang = (c) => `<path d="M17 46V26c0-9.500 6.500-16 15-16s15 6.500 15 16v20h-7V27c-2.500-4-5-5.500-8-5.500s-5.500 1.500-8 5.500v19z" fill="${c}"/>`;
const brille = '<g fill="none" stroke="#20242a" stroke-width="1.7"><circle cx="27" cy="28.500" r="4.200"/><circle cx="37" cy="28.500" r="4.200"/><path d="M31.200 28.500h1.600"/></g>';
export const AVATARE = {
  p1: ['Smaragd', kopf('#0f4c3a', '#e9dfc8', '#e0b08a', '', kurz('#2a1d16'))],
  p2: ['Koralle', kopf('#c9694f', '#f6efe2', '#f0c7a4', lang('#3a2418'), '<path d="M20 27c0-9 5-14 12-14s12 5 12 14c-6-1-10-4-12-8-2 4-6 7-12 8z" fill="#3a2418"/>')],
  p3: ['Indigo', kopf('#2c3e70', '#d9b24c', '#d9a57c', '<path d="M14 50c0-6 1.500-11 3-16-1-14 5.500-24 15-24s16 10 15 24c1.500 5 3 10 3 16z" fill="#f3ede1"/>', '<path d="M19.500 30c-1.500-10 4-18 12.500-18s14 8 12.500 18c-2-7-6.500-10.500-12.500-10.500S21.500 23 19.500 30z" fill="#f3ede1"/>')],
  p4: ['Ocker', kopf('#b88a35', '#20362e', '#8d5a3b', '<circle cx="32" cy="22" r="16.500" fill="#1d1512"/>', '<path d="M21 24c2-5 6-7.500 11-7.500s9 2.500 11 7.500c-3-2-7-3-11-3s-8 1-11 3z" fill="#1d1512"/>')],
  p5: ['Schiefer', kopf('#46525c', '#c9694f', '#eac3a0', '', '<path d="M19 25c0-8.500 6-14 13-14s13 5.500 13 14z" fill="#f3ede1"/><path d="M18 24.500h34a2 2 0 0 1 0 4H18z" fill="#d9b24c"/>')],
  p6: ['Tanne', kopf('#1f6f54', '#f3ede1', '#c98d63', '', kurz('#2b1a12') + '<path d="M20.500 29c0 8.500 5 13 11.500 13s11.500-4.500 11.500-13c-3 3.500-7 5-11.500 5s-8.500-1.500-11.500-5z" fill="#2b1a12"/>')],
  p7: ['Rosé', kopf('#b76e79', '#2c3e70', '#f2cfb1', '<circle cx="32" cy="9" r="6" fill="#6b3f2a"/>' + lang('#6b3f2a'), '<path d="M20 27c0-9 5-14 12-14s12 5 12 14c-4-3-8-4.500-12-4.500S24 24 20 27z" fill="#6b3f2a"/>')],
  p8: ['Nachtblau', kopf('#16325c', '#e9dfc8', '#e6b995', '', kurz('#7a7f86') + brille)],
  p9: ['Terrakotta', kopf('#a0522d', '#f6efe2', '#b97a56', '', '<path d="M19 26c0-9.500 6-15 13-15s13 5.500 13 15z" fill="#20362e"/><rect x="17.500" y="22.500" width="29" height="5.500" rx="2.700" fill="#d9b24c"/><circle cx="32" cy="9.500" r="3.200" fill="#d9b24c"/>')],
  p10: ['Pflaume', kopf('#5b3a63', '#d9b24c', '#f0c7a4', '<path d="M18 40V25c0-8.500 6-15 14-15s14 6.500 14 15v15z" fill="#1b1b1b"/>', '<path d="M19.500 27c0-9 5.500-15 12.500-15s12.500 6 12.500 15c-7 0-12.500-2.500-15.500-7-1.500 3.500-4.500 6-9.500 7z" fill="#1b1b1b"/>' + brille)],
};
export const avatarId = (v) => (AVATARE[v] ? v : 'p1');
export function avatarBild(v, cls = '') {
  const el = document.createElement('span');
  el.className = 'avatar-bild ' + cls; el.innerHTML = AVATARE[avatarId(v)][1].replace(/(\d)\.(\d)00/g, '$1.$2');
  return el;
}
