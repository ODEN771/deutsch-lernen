// Lädt Inhalte. Neue Lektion = neue JSON-Datei + Eintrag in content/index.json. Kein Code nötig.
import { hilfeSprache } from './i18n.js';
let index = null;
// Englische Version: Übersetzungsfelder "en" ersetzen "ar" (falls vorhanden), "hilfenEn" ersetzt "hilfen"
export function lokalisiere(o) {
  if (hilfeSprache !== 'en' || !o || typeof o !== 'object') return o;
  if (Array.isArray(o)) { o.forEach(lokalisiere); return o; }
  if (typeof o.en === 'string' && o.en && 'ar' in o) o.ar = o.en;
  if (o.hilfenEn && o.hilfen) o.hilfen = o.hilfenEn;
  for (const v of Object.values(o)) if (v && typeof v === 'object') lokalisiere(v);
  return o;
}
const cache = new Map();
import { ladeJson } from './tresor.js';
import { mitStimmen } from './sprechplan.js';
const json = ladeJson;

export async function ladeIndex() { return (index ||= await json('content/index.json')); }
export const niveauInfo = (id) => index.niveaus.find((n) => n.id === id);
export function lektionInfo(id) {
  for (const n of index.niveaus) { const l = n.lektionen.find((l) => l.id === id); if (l) return { ...l, niveau: n.id }; }
  return null;
}
export async function ladeLektion(id) {
  if (cache.has(id)) return cache.get(id);
  const info = lektionInfo(id);
  if (!info?.datei) return null;
  const l = mitStimmen(lokalisiere(await json('content/' + info.datei)));
  // IDs ergänzen, damit Fortschritt und Fehlerheft stabil bleiben
  l.wortschatz.forEach((w) => { w.id = `${l.id}:${w.wort}`; w.lektion = l.id; w.niveau = l.niveau; });
  const tag = (list, bereich, thema) => (list || []).forEach((ex, i) => { ex.id ||= `${l.id}:${bereich}:${thema || ''}:${i}`; ex.bereich ||= bereich; ex.thema ||= thema || bereich; ex.lektion = l.id; });
  l.grammatik.forEach((g, gi) => { g.id ||= `${l.id}:g${gi}`; tag(g.uebungen, 'grammatik', g.thema); });
  tag(l.schreiben, 'schreiben', 'Schreiben');
  l.lesen.forEach((t, i) => { t.id ||= `${l.id}:lesen${i}`; tag(t.aufgaben, 'lesen', t.titel); });
  l.hoeren.forEach((t, i) => { t.id ||= `${l.id}:hoeren${i}`; tag(t.aufgaben, 'hoeren', t.titel); });
  l.sprechen.forEach((t, i) => { t.id ||= `${l.id}:sprechen${i}`; });
  // Kursbuch-Teile A/B/C und Lektionstest
  const ART = { lesen: 'lesen', hoeren: 'hoeren', grammatik: 'grammatik', wortschatz: 'wortschatz', sprechen: 'sprechen', schreiben: 'schreiben' };
  (l.kursbuch?.teile || []).forEach((T) => T.aufgaben.forEach((a) => { tag(a.uebungen, ART[a.art] || 'grammatik', `Teil ${T.id}: ${a.titel}`); a.uebungen.forEach((ex) => { ex.deutsch = true; }); }));
  (l.kursbuch?.test?.teile || []).forEach((t) => t.abschnitte.forEach((a, ai) => (a.uebungen || []).forEach((ex, i) => { ex.id ||= `${l.id}:kbtest:${t.id}:${ai}:${i}`; ex.bereich ||= ART[t.id] || 'grammatik'; ex.thema ||= t.titel; ex.lektion = l.id; })));
  (l.abschlusstest || []).forEach((ex, i) => { ex.id ||= `${l.id}:test:${i}`; ex.lektion = l.id; ex.thema ||= ex.bereich; });
  cache.set(id, l);
  return l;
}
export async function ladeNiveau(niveau) {
  const n = niveauInfo(niveau); if (!n) return [];
  const ls = await Promise.all(n.lektionen.filter((l) => l.datei).map((l) => ladeLektion(l.id)));
  return ls.filter(Boolean);
}
// scope: 'a1-l01' (Lektion) oder 'A1' (ganzes Niveau)
export async function ladeScope(scope) {
  if (niveauInfo(scope)) { const ls = await ladeNiveau(scope); return { titel: `Niveau ${scope}`, lektionen: ls, woerter: ls.flatMap((l) => l.wortschatz) }; }
  const l = await ladeLektion(scope);
  return l ? { titel: `Lektion ${l.nummer}: ${l.titel}`, lektionen: [l], woerter: l.wortschatz } : { titel: '', lektionen: [], woerter: [] };
}
export async function findeWort(id) { const l = await ladeLektion(id.split(':')[0]); return l?.wortschatz.find((w) => w.id === id); }
export const verfuegbareNiveaus = () => index.niveaus.filter((n) => n.lektionen.some((l) => l.datei));
