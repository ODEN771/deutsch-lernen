// Eigenes Icon-Set (Linien-Icons, 24×24). Emojis im Code werden zentral in ui.js durch diese Icons ersetzt.
// Format: Pfad-Daten; ein führendes "*" bedeutet: gefüllt statt Linie.
export const ICONS = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  cap: 'M22 10 12 5 2 10l10 5 10-5z M6 12.2V17c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.8 M22 10v6',
  shapes: 'M4 4h7v7H4z M13 7.5a3.5 3.5 0 1 0 7 0 3.5 3.5 0 0 0-7 0 M4 20l3.5-7 3.5 7z M13 13h7v7h-7z',
  book: 'M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0 0 4h13 M9 8h6',
  bookOpen: 'M12 6.5C10.5 5 8 4.5 3 4.5v14c5 0 7.5.5 9 2 1.5-1.5 4-2 9-2v-14c-5 0-7.5.5-9 2z M12 6.5v14',
  headphones: 'M4 15v-3a8 8 0 0 1 16 0v3 M4 15a2 2 0 0 1 2-2h1v7H6a2 2 0 0 1-2-2z M20 15a2 2 0 0 0-2-2h-1v7h1a2 2 0 0 0 2-2z',
  pen: 'M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z M14.5 6.5l3 3',
  speech: 'M21 12a8 8 0 0 1-11.8 7L4 20l1.2-4.6A8 8 0 1 1 21 12z M9 11h6 M9 14h4',
  gamepad: 'M7 8h10a5 5 0 0 1 5 5v1a3 3 0 0 1-5.4 1.8L15.5 14h-7l-1.1 1.8A3 3 0 0 1 2 14v-1a5 5 0 0 1 5-5z M7 10.5v3 M5.5 12h3 M15.5 11h.01 M17.5 13h.01',
  clipboard: 'M9 3.5h6v3H9z M15 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2 M9 12.5l2 2 4-4',
  chart: 'M4 4v16h16 M7.5 15l3.5-4 3 3 5-6.5 M19 7.5V11 M19 7.5h-3.5',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0',
  flame: 'M12 2.5c.5 3.5 5 5.5 5 11a5 5 0 0 1-10 0c0-2 .8-3.3 1.8-4.5.3 1.6 1 2.5 2 3C10.5 9 10.8 5.5 12 2.5z',
  star: 'M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  hexagon: 'M12 2.5l8 4.6v9.8l-8 4.6-8-4.6V7.1z M12 8l3.5 2v4L12 16l-3.5-2v-4z',
  rain: 'M7 15a4 4 0 0 1 .5-8 5.5 5.5 0 0 1 10.6 1.5A3.3 3.3 0 0 1 17.5 15z M8 18l-1 2.5 M12 18l-1 2.5 M16 18l-1 2.5',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  blocks: 'M3 5h8v6H3z M13 5h8v6h-8z M7 13h10v6H7z',
  zap: 'M13 2 4 14h7l-1 8 9-12h-7z',
  speaker: 'M4 9.5h3l5-4v13l-5-4H4z M16 9a4.5 4.5 0 0 1 0 6 M18.5 6.5a8 8 0 0 1 0 11',
  mute: 'M4 9.5h3l5-4v13l-5-4H4z M16 9.5l5 5 M21 9.5l-5 5',
  play: '*M7 4.5v15l12-7.5z',
  vonvorn: 'M4 4.5v5h5M4.6 14.5a8 8 0 1 0 .9-7.3L4 9.5',
  pause: '*M6.5 5h4v14h-4zM13.5 5h4v14h-4z',
  stop: '*M6.5 6.5h11v11h-11z',
  record: '*M12 18.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z',
  mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z M6 11a6 6 0 0 0 12 0 M12 17v4 M9 21h6',
  repeat: 'M17 3l3 3-3 3 M4 11V9a3 3 0 0 1 3-3h13 M7 21l-3-3 3-3 M20 13v2a3 3 0 0 1-3 3H4',
  award: 'M12 14a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11z M8.5 13 7 21l5-3 5 3-1.5-8',
  trophy: 'M7 4h10v5a5 5 0 0 1-10 0z M7 6H4a3 3 0 0 0 3 4 M17 6h3a3 3 0 0 1-3 4 M12 14v4 M8.5 21h7 M9.5 18h5v3h-5z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M20 20l-4-4',
  warn: 'M12 4l9 16H3z M12 10v4 M12 17h.01',
  file: 'M6 3h8l4 4v14H6z M14 3v4h4 M9 12h6 M9 16h6',
  timer: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M12 9v4l2.5 2 M9.5 2h5',
  cards: 'M3 8h18v12H3z M6 8V5h12v3 M9 13h6',
  map: 'M9 4l6 2 6-2v14l-6 2-6-2-6 2V6z M9 4v14 M15 6v14',
  bulb: 'M9 17h6 M10 20.5h4 M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.3 1 2.1h5c0-.8.4-1.6 1-2.1A6 6 0 0 0 12 3z',
  lock: 'M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  unlock: 'M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 6.8-1.2',
  notebook: 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6z M4 7h3 M4 12h3 M4 17h3 M10.5 8h5',
  gauge: 'M4 17a8 8 0 1 1 16 0 M12 17l-4-5',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M15.5 8.5l-2 5-5 2 2-5z',
  ruler: 'M4 20 20 4v16z M9 20v-2 M13 20v-3 M17 20v-2',
  rocket: 'M12 3c3 2 5 5.5 5 9.5l-2 3.5H9l-2-3.5C7 8.5 9 5 12 3z M12 11a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z M9 16l-2 4 3-1 M15 16l2 4-3-1',
  checkCircle: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M8 12.5l2.7 2.7L16 9.5',
  download: 'M12 4v11 M7 11l5 5 5-5 M5 20h14',
  upload: 'M12 16V5 M7 9l5-5 5 5 M5 20h14',
  sparkles: 'M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z',
  trash: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 11v6 M14 11v6',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4',
  printer: 'M7 8V3h10v5 M7 17H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2 M7 14h10v7H7z',
  tool: 'M14.5 6.5a4 4 0 0 0-5.2 5.2L3 18l3 3 6.3-6.3a4 4 0 0 0 5.2-5.2l-2.6 2.6-2.4-.6-.6-2.4z',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6 6l12 12 M18 6 6 18',
  refresh: 'M20 11a8 8 0 1 0-2.3 6.6 M20 4v7h-7',
  sprout: 'M12 21v-9 M12 12c0-3.5-2.5-6-7-6 0 4 2.5 6 7 6z M12 15c0-3 2-5 6-5 0 3.5-2 5-6 5z',
  leaf: 'M5 19C5 10 10 5 20 4c0 10-5 15-15 15z M5 19l8-8',
  tree: 'M12 21v-6 M12 15a6 6 0 0 1-4-10.5 4.5 4.5 0 0 1 8 0A6 6 0 0 1 12 15z M9 21h6',
  mountain: 'M3 20l6.5-12 4 7 2.5-4 5 9z',
  menu: 'M4 7h16 M4 12h16 M4 17h16',
  logout: 'M10 4H5v16h5 M15 8l4 4-4 4 M19 12H9',
  palette: 'M12 3a9 9 0 1 0 0 18c1.400 0 2-.900 2-1.800 0-1.700-1.300-2.200-1.300-3.400 0-1 .800-1.800 1.800-1.800H17a4 4 0 0 0 4-4c0-3.900-4-7-9-7z M7.500 11.500h.01 M10 7.500h.01 M14.500 7.500h.01 M17.500 11h.01'.replace(/(\d)00/g, '$1'),
};
// Emoji → Icon (ohne Variantenselektor U+FE0F; der wird beim Ersetzen mit entfernt)
export const EMOJI = {
  '🏠': 'home', '🎓': 'cap', '🧩': 'shapes', '📚': 'book', '📖': 'bookOpen', '🎧': 'headphones', '👂': 'headphones', '✍': 'pen', '🗣': 'speech',
  '🎮': 'gamepad', '📝': 'clipboard', '📈': 'chart', '👤': 'user', '🧑': 'user', '🔥': 'flame', '⭐': 'star', '🌟': 'star', '★': 'star', '🎯': 'target', '🍯': 'hexagon',
  '🌧': 'rain', '🔗': 'link', '🧱': 'blocks', '🐲': 'zap', '💥': 'zap', '🔊': 'speaker', '🔇': 'mute', '▶': 'play', '⏹': 'stop', '⏸': 'pause', '⏮': 'vonvorn', '⏺': 'record', '🎙': 'mic', '🔁': 'repeat',
  '📜': 'award', '🏅': 'award', '🏆': 'trophy', '🔎': 'search', '🔍': 'search', '⚠': 'warn', '📄': 'file', '⏱': 'timer', '🗂': 'cards', '🗺': 'map', '💡': 'bulb',
  '🔒': 'lock', '🔓': 'unlock', '📓': 'notebook', '🐢': 'gauge', '🧭': 'compass', '📐': 'ruler', '🚀': 'rocket', '💯': 'checkCircle', '⬇': 'download', '⬆': 'upload',
  '🎉': 'sparkles', '🗑': 'trash', '☀': 'sun', '🖨': 'printer', '🛠': 'tool', '✔': 'check', '✘': 'x', '↻': 'refresh', '🌱': 'sprout', '🌿': 'leaf', '🌳': 'tree', '🏔': 'mountain', '☰': 'menu',
};
const NS = 'http://www.w3.org/2000/svg';
export function icon(name, cls = '') {
  const d = ICONS[name] || ICONS.star, voll = d[0] === '*';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('class', 'ic ic-' + name + (voll ? ' ic-voll' : '') + (cls ? ' ' + cls : '')); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', voll ? d.slice(1) : d); svg.append(p);
  return svg;
}
const RE = new RegExp('(' + Object.keys(EMOJI).join('|') + ')\\uFE0F?', 'gu');
// Zerlegt einen Text in Textknoten und Icons.
export function mitIcons(text) {
  if (!RE.test(text)) { RE.lastIndex = 0; return [document.createTextNode(text)]; }
  RE.lastIndex = 0;
  const teile = []; let pos = 0, m;
  while ((m = RE.exec(text))) {
    if (m.index > pos) teile.push(document.createTextNode(text.slice(pos, m.index)));
    teile.push(icon(EMOJI[m[1]])); pos = m.index + m[0].length;
  }
  if (pos < text.length) teile.push(document.createTextNode(text.slice(pos)));
  return teile;
}
