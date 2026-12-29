// Bildwelt: macht aus den Bild-Daten einer Lektion (l.bildwelt) fertige Übungen für Lesen, Hören und Schreiben.
// Reine Funktionen ohne DOM – dieselben Texte nutzt das Audio-Studio (sprechplan.js), damit jede Aufnahme vorab entsteht.
// Neue Lektion? Nur "bildwelt" in der Lektionsdatei ergänzen (Szene mit Punkten, Dinge, Geschichten, Dokumente,
// Bildbeschreibung, Postkarten, Formular) – die Übungen entstehen von selbst.

export const FIGUREN = ['lena', 'karim', 'mia', 'elif', 'jonas', 'omar'];
// Wiederkehrende Personen (für Formulare und Steckbriefe)
export const PERSONEN = [
  { id: 'lena', g: 'f', vorname: 'Lena', familienname: 'Kowalska', land: 'Polen', wohnort: 'Leipzig', strasse: 'Lindenstraße 12', plz: '04107', telefon: '0341 550127', beruf: 'Studentin', geburtsjahr: '2001', personen: '4', tag: 'Samstag', sport: 'Volleyball', einzug: '1. Oktober', groesse: 'S', naechte: '2' },
  { id: 'karim', g: 'm', vorname: 'Karim', familienname: 'Haddad', land: 'Syrien', wohnort: 'Leipzig', strasse: 'Gartenstraße 5', plz: '04109', telefon: '0176 20455', beruf: 'Student', geburtsjahr: '1999', personen: '2', tag: 'Freitag', sport: 'Fußball', einzug: '15. September', groesse: 'L', naechte: '3' },
  { id: 'mia', g: 'f', vorname: 'Mia', familienname: 'Keller', land: 'Deutschland', wohnort: 'Leipzig', strasse: 'Gartenstraße 5', plz: '04109', telefon: '0176 304050', beruf: 'Informatikerin', geburtsjahr: '1997', personen: '3', tag: 'Sonntag', sport: 'Yoga', einzug: '1. März', groesse: 'M', naechte: '1' },
  { id: 'elif', g: 'f', vorname: 'Elif', familienname: 'Yilmaz', land: 'Türkei', wohnort: 'Halle', strasse: 'Marktplatz 3', plz: '06108', telefon: '0345 221190', beruf: 'Ärztin', geburtsjahr: '1995', personen: '6', tag: 'Donnerstag', sport: 'Schwimmen', einzug: '1. April', groesse: 'M', naechte: '4' },
  { id: 'jonas', g: 'm', vorname: 'Jonas', familienname: 'Becker', land: 'Deutschland', wohnort: 'Dresden', strasse: 'Bergstraße 27', plz: '01069', telefon: '0351 778899', beruf: 'Verkäufer', geburtsjahr: '2000', personen: '5', tag: 'Mittwoch', sport: 'Basketball', einzug: '1. Juli', groesse: 'XL', naechte: '2' },
  { id: 'omar', g: 'm', vorname: 'Omar', familienname: 'Said', land: 'Marokko', wohnort: 'Berlin', strasse: 'Rosenweg 8', plz: '10115', telefon: '030 445566', beruf: 'Koch', geburtsjahr: '1970', personen: '8', tag: 'Dienstag', sport: 'Tischtennis', einzug: '1. Januar', groesse: 'L', naechte: '5' },
];
const FELDER = {
  vorname: ['Vorname', () => null], familienname: ['Familienname', () => null], land: ['Herkunftsland', () => null], wohnort: ['Wohnort', () => null],
  strasse: ['Straße und Hausnummer', () => null], plz: ['Postleitzahl', () => null], telefon: ['Telefon', () => null], beruf: ['Beruf', () => null], geburtsjahr: ['Geburtsjahr', () => null],
  personen: ['Anzahl Personen', (p, er) => `${er} möchte einen Tisch für ${p.personen} Personen.`], tag: ['Tag', (p, er) => `${er} kommt am ${p.tag}.`],
  sport: ['Sportart', (p, er) => `${er} möchte ${p.sport} machen.`], einzug: ['Einzug am', (p, er) => `${er} zieht am ${p.einzug} ein.`],
  groesse: ['Größe', (p, er) => `${er} trägt Größe ${p.groesse}.`], naechte: ['Anzahl Nächte', (p, er) => `${er} bleibt ${p.naechte} Nächte.`],
};
export function steckbrief(p, felder) {
  const er = p.g === 'f' ? 'Sie' : 'Er', sein = p.g === 'f' ? 'Ihre' : 'Seine';
  const s = [`Das ist ${p.vorname} ${p.familienname}.`, `${er} kommt aus ${p.land === 'Türkei' ? 'der Türkei' : p.land} und ist ${p.geburtsjahr} geboren.`,
    `${er} wohnt in ${p.wohnort}, ${p.strasse}. Die Postleitzahl ist ${p.plz}.`, `${er} ist ${p.beruf} von Beruf. ${sein} Telefonnummer ist ${p.telefon}.`];
  for (const f of felder) { const x = FELDER[f]?.[1](p, er); if (x) s.push(x); }
  return s.join(' ');
}

const EIN = { der: 'einen', die: 'eine', das: 'ein' };
const AKK = { Name: 'Namen', Student: 'Studenten', Kollege: 'Kollegen', Kunde: 'Kunden' }; // schwache Nomen
const ein = (d) => `${EIN[d.artikel]} ${AKK[d.wort] || d.wort}`;
export const mitArtikel = (d) => `${d.artikel} ${d.wort}`;
const dreh = (a, n) => a.map((_, i) => a[(i + n) % a.length]);

// ---- Stadtplan: eine Hauptstraße mit zwei Kreuzungen, sechs Gebäude ----
export const ORTE = [['die', 'Bäckerei', 'brot'], ['das', 'Kino', 'kino'], ['die', 'Kirche', 'kirche'], ['die', 'Universität', 'universitaet'], ['das', 'Büro', 'buero'], ['die', 'Sporthalle', 'sporthalle']];
// Plätze: 0 links unten, 1 links Mitte, 2 links oben, 3 rechts unten, 4 rechts Mitte, 5 rechts oben
const WEGE = [[1, 'links', 'linken', 0], [1, 'links', 'rechten', 1], [2, 'links', 'linken', 1], [2, 'links', 'rechten', 2], [1, 'rechts', 'linken', 4], [1, 'rechts', 'rechten', 3], [2, 'rechts', 'linken', 5], [2, 'rechts', 'rechten', 4]];
export function wege(nr) {
  const orte = dreh(ORTE, nr % ORTE.length);
  return [0, 1, 2].map((i) => {
    const [k, richtung, seite, platz] = WEGE[(nr + [0, 3, 5][i]) % WEGE.length];
    return { orte, platz, kreuzung: k, richtung, text: `Gehen Sie geradeaus. An der ${k === 1 ? 'ersten' : 'zweiten'} Kreuzung gehen Sie nach ${richtung}. Ihr Ziel ist auf der ${seite} Seite.` };
  });
}

// ---- Gespräche der Lektion (für Dialog-Szenen und Comics) ----
function gespraeche(l) {
  const g = [];
  for (const s of l.sprechen || []) if (s.typ === 'dialog' && s.zeilen?.length >= 3) g.push(s.zeilen.map((z) => ({ rolle: z.rolle, text: z.text, sid: z.sid })));
  for (const t of l.hoeren || []) if (t.skript?.length >= 3 && t.skript.every((z) => z.rolle)) g.push(t.skript.map((z) => ({ rolle: z.rolle, text: z.text, sid: z.sid })));
  return g;
}
const kurz = (t) => t.length <= 70;

export function bildUebungen(l) {
  const b = l.bildwelt; if (!b) return null;
  const basis = (bereich, typ, i, rest) => ({ typ, id: `${l.id}:bild:${typ}:${i}`, bereich, lektion: l.id, bild: true, ...rest });
  const P = b.szene.punkte, D = b.dinge, n = l.nummer || 1;
  const lesen = [], hoeren = [], schreiben = [];

  // LESEN 1: Bild entdecken (Wörter mit Artikel-Farbe, Ton und Übersetzung) – drei Gruppen
  const gruppe = Math.ceil(P.length / 3);
  for (let i = 0; i < 3; i++) lesen.push(basis('lesen', 'bildHotspots', i, { szene: b.szene, punkte: P.map((_, k) => k).slice(i * gruppe, (i + 1) * gruppe), loesungAnzeige: P.slice(i * gruppe, (i + 1) * gruppe).map(mitArtikel).join(', ') }));
  // LESEN 2: Im Bild finden – drei Wörter lesen und antippen
  for (let i = 0; i < 3; i++) { const z = [0, 1, 2].map((k) => (i * 4 + k * 3 + 1) % P.length).filter((v, k, a) => a.indexOf(v) === k); lesen.push(basis('lesen', 'bildFinden', i, { szene: b.szene, ziele: z, loesungAnzeige: z.map((k) => mitArtikel(P[k])).join(', ') })); }
  // LESEN 3: Bild und Wort zuordnen (ziehen oder tippen)
  for (let i = 0; i < 3; i++) { const d = D.slice(i * 4, i * 4 + 4); lesen.push(basis('lesen', 'bildText', i, { paare: d.map((x) => ({ bild: x.id, ding: x, text: mitArtikel(x) })), loesungAnzeige: d.map(mitArtikel).join(', ') })); }
  // LESEN 4: Bildergeschichte – Satz zum Bild
  b.geschichten.forEach((g, i) => lesen.push(basis('lesen', 'bildGeschichte', i, { titel: g.titel, paare: g.bilder.map((id, k) => ({ bild: id, ding: D.find((x) => x.id === id), text: g.saetze[k] })), loesungAnzeige: g.saetze.join(' ') })));
  // LESEN 5: Alltagsdokumente (Fahrkarte, Speisekarte, Schild …)
  b.dokumente.forEach((d, i) => d.fragen.forEach((f, k) => lesen.push(basis('lesen', 'multipleChoice', `dok${i}-${k}`, { art: 'dokument', dokument: d, frage: f.frage, optionen: f.optionen, loesung: f.loesung, deutsch: true }))));

  // HÖREN 1: Hören und das richtige Bild antippen
  for (let i = 0; i < 4; i++) { const ziel = D[(i * 3 + 1) % D.length], andere = dreh(D.filter((x) => x !== ziel), i * 2).slice(0, 3); hoeren.push(basis('hoeren', 'hoerBild', i, { hoertext: mitArtikel(ziel), ziel: ziel.id, auswahl: [ziel, ...andere], loesungAnzeige: mitArtikel(ziel) })); }
  // HÖREN 2: Geschichte hören und die Bilder ordnen
  b.geschichten.forEach((g, i) => hoeren.push(basis('hoeren', 'hoerReihenfolge', i, { titel: g.titel, hoertext: g.saetze.join(' '), bilder: g.bilder.map((id) => D.find((x) => x.id === id)), loesungAnzeige: g.bilder.map((id) => mitArtikel(D.find((x) => x.id === id))).join(' → ') })));
  // HÖREN 3: Dem Weg auf dem Stadtplan folgen
  wege(n).forEach((w, i) => hoeren.push(basis('hoeren', 'hoerKarte', i, { ...w, hoertext: w.text, loesungAnzeige: `${w.orte[w.platz][0]} ${w.orte[w.platz][1]}` })));
  // HÖREN 4: Hören und alle genannten Bilder auswählen
  for (let i = 0; i < 3; i++) { const z = [D[i * 4 % D.length], D[(i * 4 + 5) % D.length], D[(i * 4 + 10) % D.length]], andere = D.filter((x) => !z.includes(x)).slice(i, i + 3);
    hoeren.push(basis('hoeren', 'hoerWahl', i, { hoertext: `Ich sehe ${ein(z[0])}, ${ein(z[1])} und ${ein(z[2])}.`, ziele: z.map((x) => x.id), auswahl: [...z, ...andere], loesungAnzeige: z.map(mitArtikel).join(', ') })); }
  // HÖREN 5: Gesprächsszene mit Sprechblasen – wer sagt was?
  const G = gespraeche(l), lang = G.find((g) => g.length >= 9) || G[0];
  if (lang) for (let i = 0; i < 3; i++) {
    const teil = lang.slice(i * 3, i * 3 + 4); if (teil.length < 3) break;
    const frage = teil.find((z, k) => k > 0 && kurz(z.text)) || teil[teil.length - 1], rollen = [...new Set(lang.map((z) => z.rolle))];
    hoeren.push(basis('hoeren', 'dialogSzene', i, { zeilen: teil, zitat: frage.text, optionen: rollen, loesung: frage.rolle, loesungAnzeige: `${frage.rolle}: ${frage.text}` }));
  }

  // SCHREIBEN 1: Bild beschreiben (Hilfsfragen, Wortbank, Prüfung, Musterlösung)
  b.beschreiben.forEach((x, i) => schreiben.push(basis('schreiben', 'bildBeschreiben', i, { szene: b.szene, frage: x.frage, woerter: x.woerter, brauche: x.brauche || Math.min(2, x.woerter.length), min: x.min || 6, muster: x.muster, wortbank: P.map(mitArtikel), loesungAnzeige: x.muster })));
  // SCHREIBEN 2: Postkarte
  b.postkarten.forEach((x, i) => schreiben.push(basis('schreiben', 'postkarte', i, { an: x.an, aufgabe: x.aufgabe, punkte: x.punkte, muster: x.muster, loesungAnzeige: x.muster })));
  // SCHREIBEN 3: Formular ausfüllen (drei Personen)
  if (b.formular) for (let i = 0; i < 3; i++) { const p = PERSONEN[(n + i * 2) % PERSONEN.length];
    schreiben.push(basis('schreiben', 'formular', i, { titel: b.formular.titel, person: p.id, text: steckbrief(p, b.formular.felder), felder: b.formular.felder.map((f) => ({ name: FELDER[f][0], loesung: p[f] })), loesungAnzeige: b.formular.felder.map((f) => `${FELDER[f][0]}: ${p[f]}`).join(' · ') })); }
  // SCHREIBEN 4: Comic – die letzte Sprechblase schreiben
  const dlg = G.find((g) => g.length >= 6) || G[0];
  if (dlg) for (let i = 0, k = 0; i < 3 && k + 2 < dlg.length; k++) {
    const teil = dlg.slice(k, k + 3); if (!kurz(teil[2].text) || teil[2].text.split(' ').length < 2) continue;
    schreiben.push(basis('schreiben', 'comic', i, { zeilen: teil, loesung: teil[2].text, loesungAnzeige: teil[2].text })); i++; k++;
  }
  return { lesen, hoeren, schreiben };
}

// Alle Texte, die in den Bild-Übungen vorgelesen werden: [{ text, rolle? }] (rolle fehlt = Erzählstimme)
export function bildTexte(l) {
  const u = bildUebungen(l); if (!u) return [];
  const t = [], b = l.bildwelt;
  for (const p of b.szene.punkte) t.push({ text: mitArtikel(p) });
  for (const d of b.dinge) t.push({ text: mitArtikel(d) });
  for (const g of b.geschichten) for (const s of g.saetze) t.push({ text: s });
  for (const x of [...u.lesen, ...u.hoeren, ...u.schreiben]) {
    if (x.hoertext) t.push({ text: x.hoertext });
    if (x.typ === 'dialogSzene' || x.typ === 'comic') t.push({ zeilen: x.zeilen });
    if (x.muster) t.push({ text: x.muster.replace(/\n/g, ' ') });
  }
  return t;
}

// ---- Prüfung der Schreibaufgaben (ohne DOM) ----
const klein = (s) => ' ' + String(s).toLowerCase().replace(/\s+/g, ' ') + ' ';
export const wortzahl = (s) => (String(s).match(/[\p{L}\d-]+/gu) || []).length;
// Kriterien: [{ text, ok }] → Status
export function bewerte(kriterien) {
  const ok = kriterien.filter((k) => k.ok).length, q = ok / kriterien.length;
  return q === 1 ? 'richtig' : q >= 0.5 ? 'fast' : 'falsch';
}
export function pruefeBeschreibung(ex, text) {
  const t = klein(text), treffer = ex.woerter.filter((w) => t.includes(w.toLowerCase())).length, n = wortzahl(text);
  return [{ text: `Mindestens ${ex.min} Wörter (du hast ${n})`, ok: n >= ex.min }, { text: `Passende Wörter zum Bild oder zur Frage: mindestens ${ex.brauche} (du hast ${treffer})`, ok: treffer >= ex.brauche },
    { text: 'Satzanfang groß, am Ende ein Punkt, Fragezeichen oder Ausrufezeichen', ok: /^\s*["„]?\p{Lu}/u.test(text) && /[.!?]["“]?\s*$/.test(text) }];
}
export function pruefePostkarte(ex, text) {
  const t = klein(text), n = wortzahl(text);
  return [{ text: 'Anrede (Liebe …, Lieber …, Hallo …)', ok: /^\s*(liebe[rs]?|hallo|hi|guten tag|sehr geehrte)/i.test(text) },
    ...ex.punkte.map((p) => ({ text: p.frage, ok: p.woerter.some((w) => t.includes(w.toLowerCase())) })),
    { text: 'Gruß am Ende (Viele Grüße, Bis bald …) und dein Name', ok: /(gr(ü|ue)(ß|ss)e?|bis bald|dein[e]?\s|tschüs)/i.test(text) }, { text: `Mindestens 12 Wörter (du hast ${n})`, ok: n >= 12 }];
}
const nurZiffern = (s) => String(s).replace(/\D/g, '');
export function feldRichtig(eingabe, loesung) {
  const e = String(eingabe).trim(), l = String(loesung);
  if (!e) return 'falsch';
  if (/^[\d\s/+-]+$/.test(l)) return nurZiffern(e) === nurZiffern(l) ? 'richtig' : 'falsch';
  if (e === l) return 'richtig';
  return e.toLowerCase().replace(/\s+/g, ' ') === l.toLowerCase() || e.toLowerCase().replace(/strasse/g, 'straße') === l.toLowerCase() ? 'fast' : 'falsch';
}

// Wort → Bild (für Karteikarten, Memory, Wort des Tages). Liefert eine Funktion: wort → Bild-Kennung oder undefined.
export function bildIndex(lektionen) {
  const m = new Map();
  for (const l of lektionen || []) for (const d of l.bildwelt?.dinge || []) m.set(d.wort, d.id);
  return (wort) => m.get(wort);
}
export const bildPfad = (id) => `bilder/dinge/${id}.webp`;
