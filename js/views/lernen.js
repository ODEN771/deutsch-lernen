import { h, clear, btn, bar, ar, pct, nomenForm, wa, WORTARTEN, shuffle, toast } from '../ui.js';
import { bildUebungen } from '../bildwelt.js';
import { BILDNAMEN } from '../bilduebung.js';
import { store } from '../storage.js';
import { ladeIndex, ladeLektion, lektionInfo, niveauInfo } from '../content.js';
import { runExercises, BEREICHE, recorderWidget, satzGrafik } from '../exercise.js';
import { speak, speakDialog, stopSpeak, resetRollen, speakZeile } from '../audio.js';
import { steuerung } from '../steuerung.js';
import { vokabelUebungen } from '../gen.js';
import { kursbuchBereich, teilQuote } from './kursbuch.js';
import { lektionBild, geschichteBild, kulturBild } from '../titelbilder.js';
import { foto, bandKopf, KULTUR } from '../fotos.js';
import { AR, stufe, arText, arZeile, deutschOriginal } from '../arabisch.js';
import { regelBild } from '../regelbild.js';
import { bildKontext, mitBild, bannerBild, textVon, szeneBild, dingBild, dingeIn, figurenIn, figurBild, rollenBild } from '../bilder.js';

export const kruemel = (...teile) => h('nav', { class: 'kruemel', 'aria-label': 'Pfad' }, teile.map(([t, href], i) => [i ? ' › ' : '', href ? h('a', { href }, t) : h('span', {}, t)]));
export const niveauTabs = (aktiv, basis) => ladeIndex().then((idx) => h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Niveau wählen' }, idx.niveaus.map((n) =>
  h('a', { class: 'tab niveau-' + n.id, role: 'tab', 'aria-selected': String(n.id === aktiv), href: basis(n.id), style: { '--nf': n.farbe } }, h('span', { 'aria-hidden': 'true' }, n.symbol + ' '), n.id))));
export const fehlt = (text) => h('div', { class: 'karte-box todo' }, h('strong', {}, 'TODO: Material fehlt'), h('p', {}, text));

export async function lernen(seite, p) {
  const idx = await ladeIndex(); const nid = p.niveau || store.s.profile.niveau || 'A1'; const n = niveauInfo(nid) || idx.niveaus[0];
  seite.append(bandKopf('lernen', h('h1', {}, 'Deutsch lernen'), h('p', {}, 'Wähle dein Niveau und dann eine Lektion. Jede Lektion ist wie im Kursbuch in die Teile A, B und C gegliedert und endet mit einem Lektionstest.')), await niveauTabs(n.id, (x) => `#/lernen/${x}`),
    ...(n.id !== 'A1' ? [] : [h('a', { class: 'karte-box gl-start', href: '#/grundlagen' }, h('span', { class: 'gl-gratis' }, 'Kostenlos starten'), h('h3', {}, '🌱 Neu hier? Starte mit dem Grundkurs „Deutsch von null“'), h('p', { class: 'klein' }, 'Alphabet, Zahlen, Aussprache, erste Wörter und Grundgrammatik – bevor du mit Lektion 1 beginnst.'))]),
    niveauKopf(n));
  if (!n.lektionen.length) seite.append(fehlt(`Für ${n.id} gibt es noch keine Lektionen. Sobald Material geliefert wird, erscheinen sie hier automatisch (nur neue Datendateien, kein Code).`));
  const bx = bildKontext(n.id);
  seite.append(h('div', { class: 'gitter' }, n.lektionen.map((l) => {
    const q = store.lektionQuote(l.id), t = store.s.lektionen[l.id]?.test;
    if (!l.datei) return h('div', { class: 'kachel gesperrt' }, h('span', { class: 'nummer' }, `Lektion ${l.nummer}`), h('h3', {}, l.titel), h('p', { class: 'klein' }, 'TODO: Material fehlt'));
    return h('a', { class: 'kachel mit-bild', href: `#/lektion/${l.id}`, style: { '--nf': n.farbe } }, lektionBild(l.id) || szeneBild(bx.szene(`${l.titel} ${l.themen || ''}`), 'kachel-bild'), h('span', { class: 'nummer' }, `Lektion ${l.nummer}`), h('h3', {}, l.titel), h('p', { class: 'klein' }, l.themen || ''), bar(q, 'Fortschritt'),
      h('p', { class: 'klein' }, `${pct(q)} % geübt · `, t?.bestanden ? '✔ Test bestanden' : 'Test offen'));
  })));
  const k = KULTUR[n.id];
  if (k) seite.append(h('aside', { class: 'karte-box landeskunde kultur-karte' }, mitBild({ art: 'szene', el: foto('kultur', n.id.toLowerCase(), 'neben') }, [h('p', { class: 'nummer' }, 'So lebt man in Deutschland'), h('h2', {}, k[0]), h('p', {}, k[1])])));
}

// Kopf eines Niveaus: Bild, Beschreibung und Gesamtfortschritt
function niveauKopf(n) {
  const da = n.lektionen.filter((l) => l.datei), q = da.length ? da.reduce((a, l) => a + store.lektionQuote(l.id), 0) / da.length : 0;
  const fertig = da.filter((l) => store.s.lektionen[l.id]?.test?.bestanden).length;
  return h('section', { class: 'karte-box niveau-kopf', style: { '--nf': n.farbe } }, mitBild({ art: 'szene', el: foto('niveau', n.id.toLowerCase(), 'neben') }, [
    h('h2', {}, `${n.symbol} ${n.id} – ${n.titel}`), h('p', {}, n.beschreibung || ''),
    bar(q, `Fortschritt ${n.id}`), h('p', { class: 'klein' }, `${fertig} von ${da.length} Lektionen bestanden`)]));
}
// Einstieg in eine Lektion: Lernziele, Stand und der nächste sinnvolle Schritt
function lektionStart(l, n, st) {
  const teile = l.kursbuch?.teile || [], bs = Object.keys(BEREICHE).filter((b) => l[b]?.length);
  const ziele = [...new Set(teile.flatMap((T) => T.ziele || []))].slice(0, 4);
  const liste = ziele.length ? ziele : l.grammatik.map((g) => g.thema).slice(0, 4);
  const fertig = bs.filter((b) => (st?.bereiche[b]?.best || 0) >= 0.8).length, q = store.lektionQuote(l.id);
  const teil = teile.find((T) => teilQuote(l, T) < 0.8), offen = bs.find((b) => (st?.bereiche[b]?.best || 0) < 0.8);
  const schritt = st?.test?.bestanden ? null : teil ? [`#/lektion/${l.id}/teil/${teil.id}`, h('span', {}, `Teil ${teil.id}`)] : offen ? [`#/lektion/${l.id}/${offen}`, h('span', {}, BEREICHE[offen][0])] : [`#/lektion/${l.id}/test`, h('span', {}, 'Abschlusstest')];
  return h('section', { class: 'karte-box lektion-start', style: { '--nf': n.farbe } },
    h('div', { class: 'ls-ziele' }, h('h2', {}, '🎯 Das lernst du in dieser Lektion'),
      h('ul', { class: 'ziel-liste', lang: 'de', 'data-kein-i18n': '' }, liste.map((z) => h('li', {}, z))),
      h('p', { class: 'klein' }, h('span', {}, `${l.wortschatz.length} Wörter`), ' · ', h('span', {}, `${l.grammatik.length} Themen`), ' · ', h('span', {}, `${l.lesen.length} Text(e)`), ' · ', h('span', {}, `${l.hoeren.length} Hörtext(e)`))),
    h('div', { class: 'ls-stand' },
      h('div', { class: 'ziel-ring', style: { '--q': q }, role: 'progressbar', 'aria-valuenow': pct(q), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': 'Fortschritt' }, h('span', {}, `${pct(q)} %`)),
      h('p', { class: 'klein' }, `${fertig} von ${bs.length} Bereichen geschafft`),
      schritt ? [h('p', { class: 'klein ls-naechster' }, h('span', {}, 'Nächster Schritt:'), ' ', h('strong', {}, schritt[1])), h('a', { class: 'btn', href: schritt[0] }, q > 0 ? 'Lektion fortsetzen →' : 'Lektion starten →')]
        : h('p', { class: 'bestanden' }, '✔ Lektion bestanden – stark!')));
}

export const lektionLaden = (seite, id) => hole(seite, id);
async function hole(seite, id) {
  const l = await ladeLektion(id);
  if (!l) { seite.append(h('h1', {}, lektionInfo(id)?.titel || 'Lektion'), fehlt('Diese Lektion hat noch kein Material.'), h('a', { class: 'btn', href: '#/lernen' }, 'Zurück')); return null; }
  return l;
}

export async function lektion(seite, p) {
  const l = await hole(seite, p.id); if (!l) return;
  const n = niveauInfo(l.niveau), st = store.s.lektionen[l.id], bx = bildKontext(l.id, textVon(l.titel, l.story?.text, l.lesen?.map((t) => t.titel)));
  const held = l.bildwelt?.szene?.datei || bx.szene(textVon(l.titel, l.story?.text, l.lesen?.map((t) => t.titel), l.wortschatz?.slice(0, 20).map((w) => w.wort)));
  seite.append(kruemel(['Deutsch lernen', '#/lernen'], [l.niveau, `#/lernen/${l.niveau}`], [`Lektion ${l.nummer}`]),
    h('header', { class: 'lektion-held' }, lektionBild(l.id, 'banner') || bannerBild(held), h('div', { class: 'lektion-held-text' },
      h('h1', {}, h('span', { class: 'badge', style: { '--nf': n.farbe } }, `${n.symbol} ${l.niveau}`), ` Lektion ${l.nummer}: ${l.titel}`),
      l.themen ? h('p', {}, l.themen) : null)));
  seite.append(lektionStart(l, n, st));
  if (l.story) { const b = geschichteBild(l.id); seite.append(h('section', { class: 'karte-box story-karte' }, mitBild(b ? { art: 'szene', el: b } : null, [h('h2', {}, `📖 ${l.story.kapitel}`), h('p', { lang: 'de' }, l.story.text), h('p', { class: 'klein' }, 'Story-Modus: Karims Geschichte ist der rote Faden durch alle Lektionen.')], 'links'))); }
  const kbb = kursbuchBereich(l); if (kbb) seite.append(kbb);
  seite.append(h('h2', {}, kbb ? 'Training nach Fertigkeiten' : 'Die sechs Blöcke'), h('div', { class: 'gitter bereich-gitter' }, Object.entries(BEREICHE).map(([b, [name, icon]]) => {
    const q = st?.bereiche[b]?.best || 0;
    return h('a', { class: 'kachel mit-bild', href: `#/lektion/${l.id}/${b}`, style: { '--nf': n.farbe } }, foto('bereich', b), h('h3', {}, h('span', { 'aria-hidden': 'true' }, icon + ' '), h('span', {}, name)), h('p', { class: 'klein' }, inhaltInfo(l, b)), bar(q, name), h('p', { class: 'klein' }, q >= 0.8 ? '✔ geschafft' : q > 0 ? `${pct(q)} %` : 'offen'));
  })));
  seite.append(h('div', { class: 'karte-box' }, h('h2', {}, '📝 Abschlusstest'), h('p', {}, `${l.abschlusstest.length} gemischte Aufgaben aus allen sechs Bereichen. Ab 80 % ist die Lektion bestanden.`),
    st?.test ? h('p', { class: st.test.bestanden ? 'bestanden' : 'offen' }, st.test.bestanden ? `✔ Bestanden – Bestwert ${pct(st.test.best)} %` : `Noch offen – Bestwert ${pct(st.test.best)} %`) : null,
    h('div', { class: 'knopfreihe' }, h('a', { class: 'btn', href: `#/lektion/${l.id}/test` }, 'Test starten'), h('a', { class: 'btn sek', href: `#/lektion/${l.id}/test?boss=1` }, '🐲 Als Boss-Kampf spielen'))));
  seite.append(h('div', { class: 'karte-box' }, h('h2', {}, '🎮 Spiele zu dieser Lektion'), h('div', { class: 'knopfreihe' }, [['hive', '🍯 Hive'], ['artikel', '🎯 Der, die, das'], ['falling', '🌧 Falling Words'], ['connect', '🔗 Word Connection'], ['stack', '🧱 Word Stack']].map(([k, t]) => h('a', { class: 'btn sek', href: `#/spiel/${k}?s=${l.id}` }, t)))));
  if (l.landeskunde) {
    const lk = l.landeskunde, mitAr = AR && lk.textAr, de = h('p', { lang: 'de' }, lk.text);
    const inhaltLk = !mitAr ? [h('h2', {}, `🗺️ Landeskunde: ${lk.titel}`), h('p', {}, lk.text)]
      : [h('h2', {}, `🗺️ Landeskunde: ${lk.titel}`), lk.titelAr ? arText(lk.titelAr, 'ar-untertitel') : null,
        ...(stufe(l.niveau) >= 4 ? [de, h('div', { class: 'ar-hilfe' }, arText(lk.textAr))] : [arText(lk.textAr), deutschOriginal(de, l.niveau, '🇩🇪 النص بالألمانية – Auf Deutsch')])];
    seite.append(h('aside', { class: 'karte-box landeskunde' }, mitBild((() => { const k = kulturBild(l.id); return k ? { art: 'szene', el: k } : bx.hauptbild(textVon(lk.titel, lk.text)); })(), inhaltLk)));
  }
}
function inhaltInfo(l, b) {
  return { grammatik: `${l.grammatik.length} Themen`, wortschatz: `${l.wortschatz.length} Wörter`, sprechen: `${l.sprechen.length} Aufgaben`, schreiben: `${l.schreiben.length} Aufgaben`, lesen: `${l.lesen.length} Text(e)`, hoeren: `${l.hoeren.length} Hörtext(e)` }[b];
}

export async function lektionTest(seite, p, q) {
  const l = await hole(seite, p.id); if (!l) return;
  seite.append(kruemel(['Deutsch lernen', '#/lernen'], [`Lektion ${l.nummer}`, `#/lektion/${l.id}`], ['Abschlusstest']));
  const lauf = h('div', {}); seite.append(lauf);
  runExercises(lauf, { titel: q.boss ? `🐲 Boss-Kampf: Lektion ${l.nummer}` : `Abschlusstest Lektion ${l.nummer}`, uebungen: shuffle(l.abschlusstest), boss: !!q.boss, bestehen: true, zeigeBereiche: true, zurueck: `#/lektion/${l.id}`,
    onFertig: (e) => { store.setTest(l.id, e.quote, e.proBereich); store.addXP(e.quote >= 0.8 ? 50 : 10); } });
}

export async function lektionBereich(seite, p) {
  const l = await hole(seite, p.id); if (!l) return;
  const b = p.bereich; if (!BEREICHE[b]) { seite.append(h('p', {}, 'Diesen Bereich gibt es nicht.')); return; }
  seite.append(kruemel(['Deutsch lernen', '#/lernen'], [`Lektion ${l.nummer}`, `#/lektion/${l.id}`], [BEREICHE[b][0]]), h('h1', {}, `${BEREICHE[b][1]} ${BEREICHE[b][0]} – Lektion ${l.nummer}`));
  const inhalt = h('div', {}); seite.append(inhalt);
  const zurueck = `#/lektion/${l.id}/${b}`;
  const neu = () => { clear(inhalt); BLOECKE[b](inhalt, l, zurueck, neu, bildKontext(l.id + b, textVon(l.titel, l.lesen?.map((t) => [t.titel, t.text]), l.hoeren?.map((t) => [t.titel, t.situation])))); };
  neu();
  return () => { stopSpeak(); };
}
// Situation einer Aufgabe: in der arabischen Version Arabisch zuerst, das Deutsche klein darunter (ab B2 umgekehrt)
const situation = (t, n) => !t.situation ? [] : !(AR && t.situationAr) ? [h('p', {}, t.situation)]
  : stufe(n) >= 4 ? [h('p', { lang: 'de' }, t.situation), arText(t.situationAr, 'ar-hilfe-kurz')] : [arText(t.situationAr), h('p', { class: 'de-klein', lang: 'de' }, t.situation)];
const erledigt = (l, b, teil) => { const q = store.teil(l.id, b, teil); return q != null ? h('span', { class: q >= 0.8 ? 'bestanden' : 'offen' }, q >= 0.8 ? ` ✔ ${pct(q)} %` : ` ${pct(q)} %`) : null; };
const ttsKnopf = (text, rolle) => h('button', { type: 'button', class: 'chip', 'aria-label': `Vorlesen: ${text}`, onclick: () => speak(text, { rolle }) }, '🔊');
// Übungen mit Bildern (aus l.bildwelt): eine Karte je Bereich mit allen Übungsarten
function bildKarte(inhalt, l, b, zurueck, bx) {
  const alle = bildUebungen(l)?.[b]; if (!alle?.length) return null;
  const arten = [...new Set(alle.map((x) => x.art || x.typ))], q = store.bild(l.id, b);
  const los = (titel, uebungen, merken) => starte(inhalt, { titel, uebungen, zurueck, onFertig: (e) => { if (merken) store.setBild(l.id, b, e.quote); } });
  const sz0 = l.bildwelt?.szene?.datei, sz = null; // das Szenenbild erscheint nur noch in der Übung selbst
  return h('section', { class: 'karte-box bild-karte' }, h('h2', {}, '🖼 Übungen mit Bildern', q != null ? h('span', { class: q >= 0.8 ? 'bestanden' : 'offen' }, q >= 0.8 ? ` ✔ ${pct(q)} %` : ` ${pct(q)} %`) : null),
    sz0 ? mitBild(sz ? { art: 'szene', el: szeneBild(sz) } : null, h('div', { class: 'bild-woerter' }, (l.bildwelt.dinge || []).slice(0, sz ? 6 : 8).map((d) => dingBild(d.id, 'klein')))) : null,
    h('p', {}, { lesen: 'Wörter im Bild entdecken, Bilder und Sätze zuordnen, Alltagstexte lesen.', hoeren: 'Hören und das richtige Bild antippen, Bilder ordnen, dem Weg auf dem Stadtplan folgen.', schreiben: 'Ein Bild beschreiben, eine Postkarte schreiben, ein Formular ausfüllen, einen Comic ergänzen.' }[b]),
    h('div', { class: 'knopfreihe' }, btn(`Alle Bild-Übungen (${alle.length})`, () => los(`Bild-Übungen Lektion ${l.nummer}`, alle, true)),
      arten.map((a) => h('button', { type: 'button', class: 'btn sek', onclick: () => los(BILDNAMEN[a], alle.filter((x) => (x.art || x.typ) === a)) }, h('span', {}, BILDNAMEN[a]), ` (${alle.filter((x) => (x.art || x.typ) === a).length})`))));
}
function starte(inhalt, opts) { const lauf = h('div', {}); clear(inhalt).append(lauf); runExercises(lauf, opts); }

export function grammatikKarte(g, i = 0, niveau = 'A1') {
  const bild = regelBild(g.skizze); // kleine Grafik zur Regel, kein Foto
  const a = AR ? g.ar || {} : {}, st = stufe(niveau), arZuerst = AR && a.erklaerung && st <= 3;
  // Kopf und Erklärung: A1–B1 Arabisch zuerst, B2–C1 Deutsch zuerst mit arabischer Hilfe
  const kopf = [h('h2', {}, a.thema ? h('span', { lang: 'de' }, g.thema) : g.thema), a.thema ? arText(a.thema, 'ar-untertitel') : null];
  const erkl = !a.erklaerung ? [h('p', {}, g.erklaerung)]
    : arZuerst ? [arText(a.erklaerung)] : [h('p', { lang: 'de' }, g.erklaerung), h('div', { class: 'ar-hilfe' }, h('p', { class: 'ar-hilfe-titel' }, '🔎 توضيح بالعربية'), arText(a.erklaerung))];
  const box = h('article', { class: 'karte-box grammatik' + (AR && a.erklaerung ? ' mit-ar' : '') }, mitBild(bild, [...kopf, ...erkl], i % 2 ? 'links' : 'rechts'));
  const deListe = (xs) => h('ul', { lang: 'de' }, xs.map((r) => h('li', {}, r)));
  if (g.regeln?.length) {
    if (a.regeln?.length) box.append(h('h3', {}, 'Regeln'), h('ul', { class: 'ar-liste', dir: 'rtl' }, a.regeln.map((r) => h('li', {}, arZeile(r)))));
    else box.append(h('h3', {}, 'Regeln'), h('ul', {}, g.regeln.map((r) => h('li', {}, r))));
  }
  (g.struktur || []).forEach((s) => box.append(h('figure', { class: 'struktur' }, h('figcaption', {}, s.titel), h('div', { class: 'satzgrafik' }, s.felder.map((f) => h('span', { class: 'sg-wort' + (f.verb ? ' sg-verb' : '') }, h('small', {}, f.label), f.text))))));
  if (g.tabelle) box.append(h('div', { class: 'tabelle-rahmen' }, h('table', {}, h('thead', {}, h('tr', {}, g.tabelle.kopf.map((k) => h('th', { scope: 'col' }, k)))), h('tbody', {}, g.tabelle.zeilen.map((z) => h('tr', {}, z.map((c, i) => h(i ? 'td' : 'th', i ? {} : { scope: 'row' }, c))))))));
  if (g.beispiele?.length) box.append(h('h3', {}, 'Beispiele'), h('ul', { class: 'beispiele' }, g.beispiele.map((x) => h('li', {}, ttsKnopf(x.de), ' ', h('span', { lang: 'de' }, x.de), x.ar && store.s.profile.hilfssprache ? [' ', ar(x.ar)] : null))));
  if (g.typischeFehler?.length) box.append(h('h3', {}, '⚠ Typische Fehler (besonders für Arabischsprachige)'), h('ul', { class: 'fehler-typisch' }, g.typischeFehler.map((f) => h('li', {}, h('span', { class: 'falsch', lang: AR ? 'de' : null }, '✘ ' + f.falsch), ' → ', h('span', { class: 'richtig', lang: AR ? 'de' : null }, '✔ ' + f.richtig),
    AR && f.hinweisAr ? h('div', { class: 'klein' }, arZeile(f.hinweisAr), st >= 3 && f.hinweis ? h('div', { class: 'de-klein', lang: 'de' }, f.hinweis) : null) : f.hinweis ? h('div', { class: 'klein' }, f.hinweis) : null))));
  if (g.merkkasten) {
    if (a.merkkasten) box.append(h('div', { class: 'merkkasten' }, h('strong', {}, '💡 ', h('span', { lang: 'de' }, 'Merke!'), ' – تذكّر: '), arText(a.merkkasten), st >= 3 ? h('p', { class: 'de-klein', lang: 'de' }, g.merkkasten) : null));
    else box.append(h('div', { class: 'merkkasten' }, h('strong', {}, '💡 Merke: '), g.merkkasten));
  }
  // Deutscher Originaltext: A1–B1 (wenn Arabisch zuerst kam) als eigener Block, damit nichts verloren geht
  if (arZuerst) box.append(deutschOriginal([h('p', {}, g.erklaerung), a.regeln?.length ? deListe(g.regeln) : null, a.merkkasten && st <= 2 ? h('p', {}, h('strong', {}, 'Merke: '), g.merkkasten) : null], niveau));
  return box;
}

const BLOECKE = {
  grammatik(inhalt, l, zurueck, neu, bx) {
    l.grammatik.forEach((g, i) => {
      const box = grammatikKarte(g, i, l.niveau);
      box.append(h('div', { class: 'knopfreihe' }, btn(`Übungen starten (${g.uebungen.length})`, () => starte(inhalt, { titel: g.thema, uebungen: g.uebungen, zurueck, onFertig: (e) => store.setTeil(l.id, 'grammatik', g.id, e.quote, l.grammatik.length) })), erledigt(l, 'grammatik', g.id)));
      inhalt.append(box);
    });
  },
  wortschatz(inhalt, l, zurueck) {
    let filter = 'alle';
    const liste = h('div', { class: 'vokabelliste' });
    const zeichne = () => {
      clear(liste);
      l.wortschatz.filter((w) => filter === 'alle' || w.wortart === filter).forEach((w) => liste.append(vokabelKarte(w)));
    };
    const arten = ['alle', ...new Set(l.wortschatz.map((w) => w.wortart))];
    const filterLeiste = h('div', { class: 'tabs', role: 'group', 'aria-label': 'Nach Wortart filtern' }, arten.map((a) => h('button', { type: 'button', class: 'tab', 'aria-pressed': String(a === filter), onclick: (e) => { filter = a; filterLeiste.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', 'false')); e.currentTarget.setAttribute('aria-pressed', 'true'); zeichne(); } }, a === 'alle' ? `Alle (${l.wortschatz.length})` : `${WORTARTEN[a]?.symbol || ''} ${WORTARTEN[a]?.name || a}`)));
    const ueben = (stufe) => starte(inhalt, { titel: `Wortschatz Lektion ${l.nummer}`, uebungen: vokabelUebungen(l.wortschatz, { stufe, anzahl: 12 }), zurueck, onFertig: (e) => store.setTeil(l.id, 'wortschatz', 'training', e.quote, 1) });
    inhalt.append(h('div', { class: 'karte-box' }, h('p', {}, `Diese Lektion hat ${l.wortschatz.length} Wörter. Nomen stehen immer mit Artikel und Plural: `, h('code', {}, 'der Mann, ¨-er'), '.'),
      h('div', { class: 'knopfreihe' }, btn('Üben: leicht', () => ueben(1)), btn('mittel', () => ueben(2), 'sek'), btn('schwer', () => ueben(3), 'sek'),
        btn('＋ Alle in die Wiederholung', () => { const n = store.srsAdd(l.wortschatz.map((w) => w.id)); toast(n ? `${n} Wörter in die Wiederholung aufgenommen.` : 'Alle Wörter sind schon in der Wiederholung.'); }, 'sek'), erledigt(l, 'wortschatz', 'training'))),
      filterLeiste, liste);
    zeichne();
  },
  sprechen(inhalt, l, zurueck, neu, bx) {
    const fertig = (t) => { store.setTeil(l.id, 'sprechen', t.id, 1, l.sprechen.length); store.addXP(10); toast('Gut gemacht! Aufgabe als erledigt markiert.'); neu(); };
    l.sprechen.forEach((t) => {
      const box = h('article', { class: 'karte-box' }, mitBild(bx.hauptbild(textVon(t.titel, t.situation, t.zeilen, t.figur), { titel: t.titel }), [h('h2', {}, AR && t.titelAr ? h('span', { lang: 'de' }, t.titel) : t.titel, erledigt(l, 'sprechen', t.id)), AR && t.titelAr ? arText(t.titelAr, 'ar-untertitel') : null, ...situation(t, l.niveau)]));
      if (t.typ === 'dialog') {
        resetRollen();
        box.append(h('div', { class: 'knopfreihe' }, ...(() => { const st = steuerung(); return [btn('▶ Ganzen Dialog hören', async () => { st.an(); await speakDialog(t.zeilen); st.aus(); }), st.el]; })()),
          h('ol', { class: 'dialog' }, t.zeilen.map((z) => {
            const li = h('li', { class: 'mit-figur' }, rollenBild(z.rolle), h('strong', {}, z.rolle + ': '), h('span', { lang: 'de' }, z.text), ' ', h('button', { type: 'button', class: 'chip', 'aria-label': `Vorlesen: ${z.text}`, onclick: () => speakZeile(t.zeilen, t.zeilen.indexOf(z)) }, '🔊'), z.ar && store.s.profile.hilfssprache ? h('div', {}, ar(z.ar)) : null);
            li.append(h('details', {}, h('summary', {}, 'Nachsprechen (Shadowing)'), recorderWidget(z.text)));
            return li;
          })), btn('✔ Dialog geübt', () => fertig(t), 'sek'));
      } else if (t.typ === 'rollenspiel') {
        box.append(rollenspiel(t, () => fertig(t)));
      } else {
        box.append(btn(`Sprechen üben (${t.aufgaben.length})`, () => starte(inhalt, { titel: t.titel, uebungen: t.aufgaben.map((a, i) => ({ typ: 'sprechaufgabe', id: `${t.id}:${i}`, bereich: 'sprechen', lektion: l.id, ...a })), zurueck, onFertig: (e) => store.setTeil(l.id, 'sprechen', t.id, e.quote, l.sprechen.length) })));
      }
      inhalt.append(box);
    });
  },
  schreiben(inhalt, l, zurueck, neu, bx) {
    inhalt.append(bildKarte(inhalt, l, 'schreiben', zurueck, bx));
    inhalt.append(h('div', { class: 'karte-box' }, h('p', {}, `${l.schreiben.length} Schreibaufgaben: Satzbau, Lückentexte, Dialoge und freie Texte. Offene Aufgaben haben eine Musterlösung und eine Checkliste zur Selbstkontrolle.`),
      h('div', { class: 'knopfreihe' }, btn('Schreiben üben', () => starte(inhalt, { titel: `Schreiben Lektion ${l.nummer}`, uebungen: l.schreiben, zurueck, onFertig: (e) => store.setTeil(l.id, 'schreiben', 'alle', e.quote, 1) })), erledigt(l, 'schreiben', 'alle'))));
  },
  lesen(inhalt, l, zurueck, neu, bx) {
    l.lesen.forEach((t, i) => inhalt.append(h('article', { class: 'karte-box' }, h('h2', {}, t.titel, ' ', h('span', { class: 'badge' }, t.niveau || l.niveau), erledigt(l, 'lesen', t.id)), AR && t.titelAr ? arText(t.titelAr, 'ar-untertitel') : null,
      mitBild(bx.hauptbild(textVon(t.titel, t.text), { titel: t.titel }), [h('p', { class: 'klein' }, 'Tippe auf unterstrichene Wörter für eine Worthilfe.'), lesetext(t, { figuren: true })], i % 2 ? 'links' : 'rechts'),
      bx.woerter(t.text, 6),
      h('div', { class: 'knopfreihe' }, btn(`Aufgaben zum Text (${t.aufgaben.length})`, () => {
        const lauf = h('div', {}); clear(inhalt).append(h('details', { class: 'karte-box', open: true }, h('summary', {}, `Text: ${t.titel}`), lesetext(t)), lauf);
        runExercises(lauf, { titel: t.titel, uebungen: t.aufgaben, zurueck, onFertig: (e) => store.setTeil(l.id, 'lesen', t.id, e.quote, l.lesen.length) });
      })))));
    inhalt.append(bildKarte(inhalt, l, 'lesen', zurueck, bx));
  },
  hoeren(inhalt, l, zurueck, neu, bx) {
    l.hoeren.forEach((t, i) => {
      let versucht = store.teil(l.id, 'hoeren', t.id) != null;
      const skript = h('div', { class: 'skript', hidden: true }, h('ol', { class: 'dialog' }, t.skript.map((z) => h('li', { class: z.rolle ? 'mit-figur' : '' }, z.rolle ? [rollenBild(z.rolle), h('strong', {}, z.rolle + ': ')] : null, z.text))));
      const tKnopf = btn('📄 Transkript anzeigen', () => {
        if (!versucht && !confirm('Tipp: Versuche zuerst die Aufgaben ohne Transkript. Trotzdem jetzt anzeigen?')) return;
        skript.hidden = !skript.hidden; tKnopf.textContent = skript.hidden ? '📄 Transkript anzeigen' : '📄 Transkript verbergen';
      }, 'sek');
      const player = hoerPlayer(t);
      const aufgaben = h('div', {});
      // Bild nur aus Titel und Situation (der Hörtext selbst bleibt ein Hörtext)
      const box = h('article', { class: 'karte-box' }, mitBild(bx.hauptbild(textVon(t.titel, t.situation), { titel: t.titel }), [h('h2', {}, t.titel, erledigt(l, 'hoeren', t.id)), ...situation(t, l.niveau), player], i % 2 ? 'links' : 'rechts'),
        h('div', { class: 'knopfreihe' }, btn(`Aufgaben starten (${t.aufgaben.length})`, (e) => { e.currentTarget.remove(); runExercises(aufgaben, { titel: t.titel, uebungen: t.aufgaben, zurueck, onFertig: (r) => { versucht = true; store.setTeil(l.id, 'hoeren', t.id, r.quote, l.hoeren.length); } }); }), tKnopf),
        h('p', { class: 'klein' }, 'Das Transkript ist erst nach deinem Versuch gedacht.'), skript, aufgaben);
      inhalt.append(box);
    });
    inhalt.append(bildKarte(inhalt, l, 'hoeren', zurueck, bx));
  },
};

export function vokabelKarte(w) {
  const a = wa(w), pers = { ich: 'ich', du: 'du', er: 'er/sie/es', wir: 'wir', ihr: 'ihr', sie: 'sie/Sie', perfekt: 'Perfekt' };
  const ding = w.wortart === 'nomen' ? dingeIn(w.wort)[0] : null;
  return h('div', { class: 'vokabel ' + a.farbe + (ding ? ' mit-bild' : '') }, ding ? h('img', { class: 'v-bild', src: `bilder/dinge/${ding}.webp`, width: 224, height: 224, loading: 'lazy', decoding: 'async', alt: '' }) : null, h('div', { class: 'v-kopf' }, h('span', { class: 'wortart', title: a.name }, h('span', { 'aria-hidden': 'true' }, a.symbol), ' ', a.name),
    h('button', { type: 'button', class: 'chip', 'aria-label': `Aussprache: ${w.wort}`, onclick: () => speak(w.wortart === 'nomen' && w.artikel ? `${w.artikel} ${w.wort}` : w.wort) }, '🔊')),
    h('div', { class: 'v-wort', lang: 'de' }, w.wortart === 'nomen' && w.artikel ? h('span', { class: 'art-' + w.artikel }, w.artikel + ' ') : null, h('strong', {}, w.wort), w.wortart === 'nomen' && w.plural != null ? h('span', { class: 'plural' }, w.plural === '' ? ' (kein Plural)' : `, ${w.plural}`) : null),
    w.pluralVoll ? h('div', { class: 'klein' }, `Plural: ${w.pluralVoll}`) : null,
    w.formen ? h('div', { class: 'klein' }, Object.entries(w.formen).map(([k, v]) => `${pers[k] || k} ${v}`).join(' · ')) : null,
    w.ar && store.s.profile.hilfssprache ? h('div', {}, ar(w.ar, 'gross')) : null,
    w.beispiel ? h('div', { class: 'v-beispiel', lang: 'de' }, h('button', { type: 'button', class: 'chip', 'aria-label': 'Beispielsatz vorlesen', onclick: () => speak(w.beispiel) }, '🔊'), ' ', w.beispiel) : null);
}

export function lesetext(t, { figuren = false } = {}) {
  const gezeigt = new Set();
  const keys = Object.keys(t.hilfen || {}).sort((a, b) => b.length - a.length);
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = keys.length ? new RegExp(`(${keys.map(esc).join('|')})`, 'g') : null;
  const box = h('div', { class: 'lesetext', lang: 'de' });
  t.text.split(/\n+/).forEach((abs) => {
    const p = h('p', {});
    // Person im Absatz: kleines Bild am Absatzanfang (jede Person einmal)
    const f = figuren ? figurenIn(abs).find((x) => !gezeigt.has(x)) : null;
    if (f) { gezeigt.add(f); p.classList.add('mit-figur'); p.append(figurBild(f, 'rund absatz')); }
    (re ? abs.split(re) : [abs]).forEach((teil) => {
      if (t.hilfen?.[teil]) {
        const hilfe = t.hilfen[teil], tip = h('span', { class: 'glossar-tip', role: 'tooltip', hidden: true }, /[؀-ۿ]/.test(hilfe) ? ar(hilfe) : hilfe);
        p.append(h('span', { class: 'glossar-rahmen' }, h('button', { type: 'button', class: 'glossar', 'aria-expanded': 'false', onclick: (e) => { tip.hidden = !tip.hidden; e.currentTarget.setAttribute('aria-expanded', String(!tip.hidden)); }, onblur: () => setTimeout(() => { tip.hidden = true; }, 150) }, teil), tip));
      } else p.append(teil);
    });
    box.append(p);
  });
  return box;
}

export function hoerPlayer(t) {
  const max = t.maxWiederholungen || 3; let uebrig = max, laeuft = false, abbruch = false, rate = store.s.profile.tempo || 1;
  const info = h('span', { class: 'klein', 'aria-live': 'polite' }, `Noch ${uebrig}× hören möglich`);
  const play = btn('▶ Anhören', async () => {
    if (laeuft || uebrig <= 0) return;
    laeuft = true; abbruch = false; uebrig--; play.disabled = true; info.textContent = 'Läuft …';
    if (t.audioUrl) { await new Promise((res) => { const a = new Audio(t.audioUrl); a.playbackRate = rate; a.onended = res; a.onerror = res; st.an(a); a.play().catch(res); }); }
    else { st.an(); resetRollen(); await speakDialog(t.skript, { rate, abbruch: () => abbruch }); }
    st.aus(); laeuft = false; play.disabled = uebrig <= 0; info.textContent = uebrig > 0 ? `Noch ${uebrig}× hören möglich` : 'Keine Wiederholung mehr. Jetzt die Aufgaben lösen!';
  });
  const st = steuerung({ onStopp: () => { abbruch = true; } });
  const tempo = h('select', { class: 'eingabe schmal', 'aria-label': 'Geschwindigkeit', onchange: (e) => { rate = +e.target.value; } }, [0.75, 1, 1.25].map((r) => h('option', { value: r, selected: r === rate }, `${String(r).replace('.', ',')}×`)));
  return h('div', { class: 'player' }, play, st.el, h('label', { class: 'klein' }, 'Tempo ', tempo), info, t.audioUrl ? null : h('span', { class: 'klein' }, '(Computerstimme)'));
}

// Verzweigtes Rollenspiel
function rollenspiel(t, fertig) {
  const box = h('div', { class: 'rollenspiel' }); let fehler = 0;
  const zeige = (id) => {
    const k = t.knoten[id]; clear(box);
    box.append(h('div', { class: 'sprechblase' }, h('strong', {}, `${t.figurSymbol || '🧑'} ${t.figur}: `), k.text, ' ', ttsKnopf(k.text, t.figur)));
    if (!k.optionen?.length) { box.append(h('p', { class: 'bestanden' }, `Geschafft! ${fehler ? `(${fehler} unpassende Antworten)` : 'Ohne Fehler!'}`), btn('✔ Rollenspiel abschließen', fertig)); return; }
    const reaktion = h('div', { 'aria-live': 'polite' });
    box.append(h('p', { class: 'klein' }, 'Was sagst du?'), h('div', { class: 'optionen' }, shuffle(k.optionen).map((o) => h('button', { type: 'button', class: 'option', lang: 'de', onclick: (e) => {
      if (o.weiter) { speak(o.text, { rolle: 'ich' }); zeige(o.weiter); }
      else { fehler++; e.currentTarget.classList.add('ist-falsch'); e.currentTarget.disabled = true; clear(reaktion).append(h('div', { class: 'sprechblase lustig' }, h('strong', {}, `${t.figurSymbol || '🧑'} ${t.figur}: `), o.reaktion), h('p', { class: 'warum' }, h('strong', {}, 'Warum passt das nicht? '), o.erklaerung)); }
    } }, o.text))), reaktion);
  };
  zeige(t.start);
  return box;
}
