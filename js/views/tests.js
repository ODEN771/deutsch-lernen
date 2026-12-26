import { ladeJson } from '../tresor.js';
import { lektionBild } from '../titelbilder.js';
import { foto, bandKopf, werkzeugKopf } from '../fotos.js';
import { szeneBild, bildKontext } from '../bilder.js';
const bx = bildKontext('tests');
import { h, btn, pct, sample, shuffle, dayKey } from '../ui.js';
import { MARKE } from '../logo.js';
import { store } from '../storage.js';
import { ladeIndex, ladeNiveau, niveauInfo, lokalisiere } from '../content.js';
import { runExercises } from '../exercise.js';
import { vokabelUebungen } from '../gen.js';
import { niveauTabs, fehlt } from './lernen.js';
import { simKarten } from './simulation.js';

export async function tests(seite, p, q) {
  await ladeIndex(); const niveau = q.n || store.s.profile.niveau || 'A1', n = niveauInfo(niveau), nt = store.s.niveaus[niveau];
  const da = n.lektionen.filter((l) => l.datei);
  seite.append(bandKopf('tests', h('h1', {}, '📝 Prüfungen & Tests')), await niveauTabs(niveau, (x) => `#/tests?n=${x}`),
    h('div', { class: 'karte-box mit-motiv' }, foto('werkzeug', 'einstufung', 'neben'), h('h2', {}, '🧭 Einstufungstest'), h('p', {}, 'Ein kurzer Test schlägt dir das passende Niveau vor. Freiwillig und jederzeit wiederholbar.'), h('a', { class: 'btn sek', href: '#/einstufung' }, 'Einstufungstest starten')));
  const sim = store.s.pruefung[`pruefung-${niveau}`];
  // Prüfungssimulation nur anzeigen, wenn es sie für dieses Niveau gibt
  let gibtSim = false;
  try { gibtSim = (await (await fetch('content/alle-dateien.json')).json()).includes(`content/pruefungen/${niveau.toLowerCase()}.json`); } catch { /* offline: aus dem Cache */ }
  if (gibtSim) seite.append(h('div', { class: 'karte-box kb-test' }, h('h2', {}, `⏱ Prüfungssimulation ${niveau}`),
    h('p', {}, `Eine komplette Prüfung im Format der Sprachprüfungen auf Niveau ${niveau}: Hören, Lesen, Schreiben und Sprechen – mit Zeitlimit, Abgabe, Punktzahl und ausführlicher Korrektur. Alle Texte und Aufgaben sind neu geschrieben.`),
    sim ? h('p', { class: sim.bestanden ? 'bestanden' : 'offen' }, sim.bestanden ? `✔ Bestanden · Bestwert ${pct(sim.best)} %` : `Bestwert ${pct(sim.best)} %`) : null,
    h('a', { class: 'btn', href: `#/pruefung/${niveau}` }, 'Prüfungssimulation starten')));
  const karten = simKarten(niveau);
  if (karten) seite.append(h('h2', {}, `🎓 Prüfungssimulationen ${niveau}`), h('p', {}, 'Komplette Modellsätze im Format von Goethe, telc und ÖSD – mit Prüfungs- und Übungsmodus, Antwortbogen und Punkten wie in der Prüfung. Übungssimulationen, keine offiziellen Prüfungen.'), karten,
    h('div', { class: 'knopfreihe' }, h('a', { class: 'btn sek', href: '#/simulation' }, 'Alle Prüfungssimulationen'), h('a', { class: 'btn sek', href: '#/simulation/vergleich' }, '⚖ Prüfungen vergleichen')));
  if (!da.length) { seite.append(fehlt(`Für ${niveau} gibt es noch keine Tests, weil das Material fehlt.`)); return; }
  seite.append(h('h2', {}, `Abschlusstests der Lektionen (${niveau})`), h('div', { class: 'gitter' }, da.map((l) => {
    const t = store.s.lektionen[l.id]?.test;
    return h('div', { class: 'kachel mit-bild' }, lektionBild(l.id) || szeneBild(bx.szene(`${l.titel} ${l.themen || ''}`), 'kachel-bild'), h('span', { class: 'nummer' }, `Lektion ${l.nummer}`), h('h3', {}, l.titel), h('p', { class: t?.bestanden ? 'bestanden' : 'offen' }, t ? (t.bestanden ? `✔ Bestanden · ${pct(t.best)} %` : `✘ Offen · Bestwert ${pct(t.best)} %`) : 'Noch nicht versucht'),
      h('div', { class: 'knopfreihe' }, h('a', { class: 'btn', href: `#/lektion/${l.id}/test` }, 'Test'), h('a', { class: 'btn sek', href: `#/lektion/${l.id}/test?boss=1` }, '🐲 Boss-Kampf')));
  })),
  h('div', { class: 'karte-box mit-motiv' }, foto('werkzeug', nt?.bestanden ? 'zertifikat' : 'niveautest', 'neben'), h('h2', {}, `🎓 Niveau-Abschlusstest ${niveau}`), h('p', {}, `Gemischte Aufgaben aus allen ${da.length} verfügbaren Lektionen. Ab 80 % bekommst du ein Zertifikat zum Ausdrucken.`),
    nt ? h('p', { class: nt.bestanden ? 'bestanden' : 'offen' }, nt.bestanden ? `✔ Bestanden · ${pct(nt.best)} %` : `Bestwert ${pct(nt.best)} %`) : null,
    h('div', { class: 'knopfreihe' }, h('a', { class: 'btn', href: `#/niveautest/${niveau}` }, 'Niveautest starten'), nt?.bestanden ? h('a', { class: 'btn sek', href: `#/zertifikat/${niveau}` }, '📜 Zertifikat ansehen') : null)));
}

export async function niveautest(seite, p) {
  const ls = await ladeNiveau(p.niveau);
  if (!ls.length) { seite.append(fehlt('Für dieses Niveau gibt es noch kein Material.')); return; }
  const proLektion = Math.max(4, Math.ceil(20 / ls.length));
  const uebungen = shuffle([...ls.flatMap((l) => sample(l.abschlusstest.filter((e) => !['freiesSchreiben', 'sprechaufgabe'].includes(e.typ)), proLektion)), ...vokabelUebungen(ls.flatMap((l) => l.wortschatz), { stufe: 2, anzahl: 6 })]);
  const lauf = h('div', {}), danach = h('div', {}); seite.append(lauf, danach);
  runExercises(lauf, { titel: `Niveau-Abschlusstest ${p.niveau}`, uebungen, bestehen: true, zeigeBereiche: true, zurueck: `#/tests?n=${p.niveau}`,
    onFertig: (e) => { store.setNiveauTest(p.niveau, e.quote); store.addXP(e.quote >= 0.8 ? 100 : 20); if (e.quote >= 0.8) danach.replaceChildren(h('div', { class: 'karte-box' }, h('h2', {}, '📜 Glückwunsch!'), h('a', { class: 'btn gross', href: `#/zertifikat/${p.niveau}` }, 'Zertifikat ansehen und drucken'))); } });
}

export async function einstufung(seite) {
  const daten = lokalisiere(await ladeJson('content/einstufung.json'));
  const uebungen = daten.aufgaben.map((a, i) => ({ id: `einstufung:${i}`, bereich: a.niveau, thema: 'Einstufung', ...a }));
  seite.append(werkzeugKopf('einstufung', h('h1', {}, '🧭 Einstufungstest'), h('p', {}, `${uebungen.length} kurze Fragen von leicht bis schwer. Wenn du eine Antwort nicht weißt, rate nicht lange. Danach schlagen wir dir ein Niveau vor.`)));
  const lauf = h('div', {}), danach = h('div', {}); seite.append(lauf, danach);
  runExercises(lauf, { titel: 'Einstufungstest', uebungen, zurueck: '#/lernen',
    onFertig: (e) => {
      const reihen = ['A1', 'A2', 'B1', 'B2', 'C1']; let vorschlag = 'A1';
      for (const n of reihen) { if (e.proBereich[n] == null) break; if (e.proBereich[n] >= 0.75) vorschlag = reihen[Math.min(reihen.indexOf(n) + 1, reihen.length - 1)]; else break; }
      store.s.profile.eingestuft = true; store.s.profile.niveau = vorschlag; store.save();
      const hat = niveauInfo(vorschlag)?.lektionen.some((l) => l.datei);
      danach.replaceChildren(h('div', { class: 'karte-box' }, h('h2', {}, `Unser Vorschlag: Niveau ${vorschlag}`), h('p', {}, hat ? `Starte am besten mit ${vorschlag}. Du kannst das Niveau jederzeit im Profil ändern.` : `Du könntest mit ${vorschlag} starten. Dafür gibt es hier aber noch kein Material – wiederhole bis dahin die verfügbaren Lektionen.`), h('a', { class: 'btn gross', href: hat ? `#/lernen/${vorschlag}` : '#/lernen' }, 'Zu den Lektionen')));
    } });
}

export async function zertifikat(seite, p) {
  await ladeIndex(); const n = niveauInfo(p.niveau), nt = store.s.niveaus[p.niveau];
  if (!nt?.bestanden) { seite.append(h('div', { class: 'karte-box mit-motiv' }, foto('werkzeug', 'zertifikat', 'neben'), h('h1', {}, 'Zertifikat'), h('p', {}, `Das Zertifikat bekommst du, wenn du den Niveau-Abschlusstest ${p.niveau} mit mindestens 80 % bestehst.`), h('a', { class: 'btn', href: `#/niveautest/${p.niveau}` }, 'Zum Niveautest'))); return; }
  const datum = new Date(nt.datum || dayKey()).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
  seite.append(h('div', { class: 'zertifikat', style: { '--nf': n.farbe } }, h('div', { class: 'z-logo', 'aria-hidden': 'true', html: MARKE }), h('p', { class: 'z-klein' }, 'Deutsch Schritt für Schritt'), h('h1', {}, 'Zertifikat'),
    h('p', {}, 'Hiermit wird bestätigt, dass'), h('p', { class: 'z-name' }, store.s.profile.name || 'Lernende/r'), h('p', {}, 'den Niveau-Abschlusstest'), h('p', { class: 'z-niveau' }, `${n.symbol} Deutsch ${n.id} – ${n.titel}`),
    h('p', {}, `mit ${pct(nt.best)} % erfolgreich bestanden hat.`), h('p', { class: 'z-klein' }, datum), h('p', { class: 'z-klein' }, 'Lernzertifikat dieser Plattform – kein offizielles Sprachzertifikat.')),
  h('div', { class: 'knopfreihe nicht-drucken' }, btn('🖨 Drucken', () => window.print()), h('a', { class: 'btn sek', href: '#/profil' }, 'Namen im Profil ändern')));
}
