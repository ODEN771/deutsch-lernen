// Speicherschicht. Der Adapter ist austauschbar (später: API/Datenbank).
// Ein Adapter braucht nur: load(): object|null  und  save(state): void
import { dayKey } from './ui.js';

const KEY = 'deutschlernen.v1';
export const LocalAdapter = {
  load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
  save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { console.warn('Speichern fehlgeschlagen', e); } },
};
const leer = () => ({
  v: 1,
  profile: { name: '', avatar: 'p1', tagesziel: 10, hilfssprache: true, dark: false, tempo: 1, ton: true, eingestuft: false },
  xp: 0, streak: { count: 0, last: null }, tage: {},
  lektionen: {}, niveaus: {}, spiele: {}, srs: {}, fehler: [], abzeichen: {}, regeln: {},
  zaehler: { artikelRichtig: 0, artikelSerie: 0 }, pruefung: {}, grundlagen: {},
});

let adapter = LocalAdapter;
let state = null;
const listeners = new Set();

export const store = {
  useAdapter(a) { adapter = a; state = null; },
  get s() { if (!state) state = { ...leer(), ...(adapter.load() || {}) }; return state; },
  save() { adapter.save(this.s); listeners.forEach((f) => f(this.s)); },
  onChange(f) { listeners.add(f); return () => listeners.delete(f); },
  exportJSON() { return JSON.stringify(this.s, null, 2); },
  importJSON(text) {
    const o = JSON.parse(text);
    if (!o || o.v !== 1 || !o.profile) throw new Error('Ungültige Datei');
    state = { ...leer(), ...o }; this.save();
  },
  reset() { state = leer(); this.save(); },

  // ---- Aktivität, XP, Streak ----
  tag() { const k = dayKey(); return (this.s.tage[k] ||= { sek: 0, xp: 0 }); },
  addZeit(sek) { this.tag().sek += sek; this.touch(false); this.save(); },
  addXP(n) { if (!n) return; this.s.xp += n; this.tag().xp += n; this.touch(true); this.badges(); this.save(); },
  touch(aktiv) {
    if (!aktiv) return;
    const st = this.s.streak, heute = dayKey();
    if (st.last === heute) return;
    const g = new Date(); g.setDate(g.getDate() - 1);
    st.count = st.last === dayKey(g) ? st.count + 1 : 1;
    st.last = heute;
  },
  streakAktuell() {
    const st = this.s.streak; if (!st.last) return 0;
    const g = new Date(); g.setDate(g.getDate() - 1);
    return st.last === dayKey() || st.last === dayKey(g) ? st.count : 0;
  },
  lernzeit() { return Object.values(this.s.tage).reduce((a, t) => a + t.sek, 0); },

  // ---- Lektionsfortschritt ----
  lektion(id) { return (this.s.lektionen[id] ||= { bereiche: {}, test: null }); },
  setBereich(id, bereich, quote) {
    const b = (this.lektion(id).bereiche[bereich] ||= { best: 0, versuche: 0 });
    b.best = Math.max(b.best, quote); b.versuche++; this.badges(); this.save();
  },
  // Ein Bereich besteht aus Teilen (z. B. mehrere Lesetexte). best = Durchschnitt über alle Teile.
  setTeil(id, bereich, teil, quote, gesamt) {
    const b = (this.lektion(id).bereiche[bereich] ||= { best: 0, versuche: 0 });
    b.teile ||= {}; b.teile[teil] = Math.max(b.teile[teil] || 0, quote); b.versuche = (b.versuche || 0) + 1;
    b.best = Math.min(1, Object.values(b.teile).reduce((a, x) => a + x, 0) / Math.max(gesamt, 1));
    this.badges(); this.save();
  },
  teil(id, bereich, teil) { return this.s.lektionen[id]?.bereiche[bereich]?.teile?.[teil]; },
  setTest(id, quote, proBereich) {
    const l = this.lektion(id);
    const best = Math.max(l.test?.best || 0, quote);
    l.test = { best, bestanden: best >= 0.8, letzte: quote, proBereich, datum: dayKey() };
    this.badges(); this.save();
  },
  lektionQuote(id) {
    const l = this.s.lektionen[id]; if (!l) return 0;
    const bs = ['grammatik', 'wortschatz', 'sprechen', 'schreiben', 'lesen', 'hoeren'];
    return bs.reduce((a, b) => a + (l.bereiche[b]?.best || 0), 0) / bs.length;
  },
  setNiveauTest(niveau, quote) {
    const n = (this.s.niveaus[niveau] ||= {});
    const best = Math.max(n.best || 0, quote);
    Object.assign(n, { best, bestanden: best >= 0.8, datum: n.bestanden ? n.datum : dayKey() });
    this.badges(); this.save();
  },
  spiel(key) { return this.s.spiele[key]; },
  setSpiel(key, wert) { this.s.spiele[key] = { ...(this.s.spiele[key] || {}), ...wert }; this.badges(); this.save(); },

  // ---- Leitner-System (5 Fächer) ----
  srsAdd(ids) { let n = 0; for (const id of ids) if (!this.s.srs[id]) { this.s.srs[id] = { box: 1, due: dayKey() }; n++; } if (n) this.save(); return n; },
  srsDue() { const t = dayKey(); return Object.entries(this.s.srs).filter(([, v]) => v.due <= t).map(([k]) => k); },
  srsAnswer(id, gewusst) {
    const e = (this.s.srs[id] ||= { box: 1, due: dayKey() });
    e.box = gewusst ? Math.min(5, e.box + 1) : 1;
    const d = new Date(); d.setDate(d.getDate() + (gewusst ? [0, 1, 2, 4, 8, 16][e.box] : 1));
    e.due = dayKey(d);
    this.save();
  },

  // ---- Fehlerheft ----
  addFehler(eintrag) {
    const f = this.s.fehler.filter((x) => x.key !== eintrag.key);
    f.unshift({ ...eintrag, datum: dayKey() });
    this.s.fehler = f.slice(0, 200); this.save();
  },
  removeFehler(key) { this.s.fehler = this.s.fehler.filter((x) => x.key !== key); this.save(); },

  // ---- Abzeichen ----
  badges() {
    const s = this.s, neu = [];
    const gib = (id, ok) => { if (ok && !s.abzeichen[id]) { s.abzeichen[id] = dayKey(); neu.push(id); } };
    const tests = Object.values(s.lektionen).filter((l) => l.test?.bestanden).length;
    gib('start', s.xp > 0);
    gib('xp500', s.xp >= 500);
    gib('xp2000', s.xp >= 2000);
    gib('streak3', s.streak.count >= 3);
    gib('streak7', s.streak.count >= 7);
    gib('lektion1', tests >= 1);
    gib('perfekt', Object.values(s.lektionen).some((l) => l.test?.best === 1));
    gib('artikel100', s.zaehler.artikelRichtig >= 100);
    gib('hive', Object.entries(s.spiele).some(([k, v]) => k.startsWith('hive:') && v.fertig));
    gib('detektiv', Object.keys(s.regeln).length >= 5);
    gib('niveau', Object.values(s.niveaus).some((n) => n.bestanden));
    if (neu.length) window.dispatchEvent(new CustomEvent('abzeichen', { detail: neu }));
  },
};
export const ABZEICHEN = {
  start: ['🚀', 'Erster Schritt', 'Die ersten Punkte gesammelt'],
  xp500: ['⭐', '500 XP', '500 Punkte erreicht'],
  xp2000: ['🌟', '2000 XP', '2000 Punkte erreicht'],
  streak3: ['🔥', '3-Tage-Serie', 'Drei Tage hintereinander gelernt'],
  streak7: ['🏆', 'Wochenserie', 'Sieben Tage hintereinander gelernt'],
  lektion1: ['🎓', 'Lektion bestanden', 'Ersten Abschlusstest bestanden'],
  perfekt: ['💯', 'Fehlerfrei', 'Ein Abschlusstest mit 100 %'],
  artikel100: ['🎯', '100 Artikel', '100 Artikel richtig gewählt'],
  hive: ['🍯', 'Honigsammler', 'Eine Wabe komplett gefüllt'],
  detektiv: ['🔎', 'Artikel-Detektiv', 'Fünf Endungsregeln entdeckt'],
  niveau: ['📜', 'Niveau geschafft', 'Einen Niveau-Abschlusstest bestanden'],
};
