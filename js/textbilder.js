// Von Hand ausgesuchte Bilder zu den Lese- und Hörtexten (keine automatische Auswahl nach Wörtern).
// F = Foto der Lektion · G = Bild zur Geschichte (Karim, Lena, Mia) · K = Landeskunde-Bild · T-x = Kursbuch-Teil a/b/c
// Mit Lektion dahinter ("F:b1-l09") ein Bild aus einer anderen Lektion, "Thema:x" ein Themenbild. Leer = kein Bild passt wirklich.
import { lektionBild, geschichteBild, kulturBild, teilBild, themaBild } from './titelbilder.js';

const WAHL = { // Lektion: [Lesetext, Hörtext]
  'a1-l01': ['T-a', 'T-c'], 'a1-l02': ['T-b', 'T-c'], 'a1-l03': ['T-a', ''], 'a1-l04': ['F', ''], 'a1-l05': ['G', ''], 'a1-l06': ['G', 'F'], 'a1-l07': ['T-a', 'F'], 'a1-l08': ['F', 'T-c'],
  'a2-l01': ['K', 'G'], 'a2-l02': ['G', 'K'], 'a2-l03': ['F', 'K'], 'a2-l04': ['K', 'F'], 'a2-l05': ['G', 'F'], 'a2-l06': ['F', 'F:a1-l07'], 'a2-l07': ['G:b1-l09', 'F:b1-l09'], 'a2-l08': ['G', ''], 'a2-l09': ['G:b1-l08', 'G'], 'a2-l10': ['K', 'G'],
  'b1-l01': ['F', 'K'], 'b1-l02': ['F', 'K'], 'b1-l03': ['K', 'F:b1-l04'], 'b1-l04': ['F', ''], 'b1-l05': ['K', 'F'], 'b1-l06': ['G:b1-l07', 'Thema:niveau-b2'], 'b1-l07': ['K', 'F'], 'b1-l08': ['G', 'F'], 'b1-l09': ['F', 'K'], 'b1-l10': ['F', 'G'], 'b1-l11': ['G', 'F'], 'b1-l12': ['G', 'Thema:niveau-b2'],
  'b2-l01': ['F', 'F:c1-l01'], 'b2-l02': ['G', 'F'], 'b2-l03': ['', ''], 'b2-l04': ['K', 'K'], 'b2-l05': ['Thema:gl-aussprache', 'G:c1-l01'], 'b2-l06': ['F', 'G'], 'b2-l07': ['F', 'Thema:niveau-b2'], 'b2-l08': ['G', 'F'], 'b2-l09': ['G', ''], 'b2-l10': ['G', 'F:a2-l09'], 'b2-l11': ['G', ''], 'b2-l12': ['Thema:niveau-a1', 'F:b1-l03'],
  'c1-l01': ['K', 'F:b2-l07'], 'c1-l02': ['F', ''], 'c1-l03': ['F', 'F:c1-l01'], 'c1-l04': ['K', 'K'], 'c1-l05': ['F', 'G'], 'c1-l06': ['G', 'K'], 'c1-l07': ['G', 'F'], 'c1-l08': ['F', 'K'], 'c1-l09': ['K', 'Thema:niveau-c1'], 'c1-l10': ['K', 'F'], 'c1-l11': ['G', 'F'], 'c1-l12': ['G', 'F'],
};
export function textBild(lektion, art) {
  const w = WAHL[lektion]?.[art === 'lesen' ? 0 : 1]; if (!w) return null;
  const [k, id = lektion] = w.split(':');
  const el = k === 'F' ? lektionBild(id, 'neben') : k === 'G' ? geschichteBild(id) : k === 'K' ? kulturBild(id) : k === 'Thema' ? themaBild(id, 'neben') : teilBild(id, k.slice(2), 'neben');
  return el ? { art: 'lese', el } : null;
}
