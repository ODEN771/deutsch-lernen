// Prüft die Modellsätze der Prüfungssimulationen gegen ihre Konfiguration (js/sim/<prüfung>.js).
//   node site/tools/sim-pruefen.mjs content-source-PRIVATE/inhalt-klar [prüfung]
// Meldet: fehlende Teile, falsche Anzahl Aufgaben, falsches Aufgabenformat, Lösungen, die nicht in den Optionen stehen,
// ungleich verteilte Lösungen, fehlende Erklärungen, Schreib-/Sprechaufgaben ohne Musterlösung.
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const hier = path.dirname(fileURLToPath(import.meta.url)), [klar, nur] = process.argv.slice(2);
if (!klar) { console.error('Aufruf: node sim-pruefen.mjs <inhalt-klar> [prüfung]'); process.exit(1); }
const dir = path.join(hier, '..', 'js', 'sim'); let fehler = 0, saetze = 0;
const melde = (wo, was) => { fehler++; console.log(`✘ ${wo}: ${was}`); };
const TYP = { mc: 'multipleChoice', rf: 'richtigFalsch', zuordnung: 'multipleChoice', luecke: 'multipleChoice', formular: 'kurzantwort', notiz: 'kurzantwort', text: 'freiesSchreiben', sprechen: 'sprechaufgabe' };
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js') && x !== 'index.js')) {
  const K = (await import(pathToFileURL(path.join(dir, f)))).default; if (nur && K.id !== nur) continue;
  for (let nr = 1; nr <= K.saetze; nr++) {
    const p = path.join(klar, 'pruefungen', `${K.id}-${nr}.json`), wo = `${K.id}-${nr}`;
    if (!fs.existsSync(p)) { melde(wo, 'Datei fehlt'); continue; }
    let S; try { S = JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { melde(wo, 'kein gültiges JSON: ' + e.message); continue; }
    saetze++; if (S.exam !== K.id || S.satz !== nr) melde(wo, `exam/satz stimmen nicht (${S.exam}/${S.satz})`);
    for (const m of K.module) for (const t of m.teile) {
      const ab = S.module?.[m.id]?.[t.id], w = `${wo} ${m.id}.${t.id}`;
      if (!Array.isArray(ab) || !ab.length) { melde(w, 'Teil fehlt'); continue; }
      const ex = ab.flatMap((a) => a.uebungen || []), soll = t.items || 1;
      if (ex.length !== soll) melde(w, `${ex.length} Aufgaben statt ${soll}`);
      const typ = TYP[t.form];
      for (const [i, e] of ex.entries()) {
        const x = `${w} #${i + 1}`;
        if (typ && e.typ !== typ) melde(x, `Typ ${e.typ} statt ${typ}`);
        if (e.typ === 'multipleChoice') { if (!e.optionen?.includes(e.loesung)) melde(x, 'Lösung steht nicht in den Optionen'); if (t.optionen && e.optionen.length !== t.optionen) melde(x, `${e.optionen.length} Optionen statt ${t.optionen}`); if (new Set(e.optionen).size !== e.optionen.length) melde(x, 'doppelte Option'); }
        if (e.typ === 'richtigFalsch' && typeof e.loesung !== 'boolean') melde(x, 'Lösung muss true/false sein');
        if (['multipleChoice', 'richtigFalsch', 'kurzantwort'].includes(e.typ) && !e.erklaerung) melde(x, 'Erklärung fehlt');
        if (e.typ === 'freiesSchreiben') { if (!e.loesung || !e.aufgabe) melde(x, 'Aufgabe oder Musterlösung fehlt'); if (!e.punkte?.length || e.punkte.some((q) => !q.woerter?.length)) melde(x, 'Inhaltspunkte mit Schlüsselwörtern fehlen'); if (!Array.isArray(e.woerter)) melde(x, 'Wortzahl [min, max] fehlt');
          const n = (e.loesung.match(/[\p{L}\d-]+/gu) || []).length; if (e.woerter && (n < e.woerter[0] * 0.8 || n > e.woerter[1] * 1.5)) melde(x, `Musterlösung hat ${n} Wörter (Vorgabe ${e.woerter})`);
          const klein = ' ' + e.loesung.toLowerCase().replace(/\s+/g, ' ') + ' '; for (const q of e.punkte || []) if (!q.woerter?.some((s) => klein.includes(s.toLowerCase()))) melde(x, `Musterlösung trifft Inhaltspunkt nicht: ${q.text}`); }
        if (e.typ === 'sprechaufgabe' && (!e.aufgabe || !e.vorbild)) melde(x, 'Aufgabe oder Beispiel fehlt');
      }
      if (m.id === 'hoeren' || t.hoeren) for (const a of ab) { if (a.material?.art !== 'hoeren' || !a.material.skript?.length) melde(w, `Abschnitt „${a.titel}“ ohne Hörtext`); else if (t.hoeren && a.material.maxWiederholungen !== t.hoeren) melde(w, `Hörtext ${a.material.maxWiederholungen}× statt ${t.hoeren}×`); }
      // Verteilung der Lösungen (nicht immer „a“ oder immer „richtig“)
      const rf = ex.filter((e) => e.typ === 'richtigFalsch'); if (rf.length >= 4) { const wahr = rf.filter((e) => e.loesung).length; if (wahr === 0 || wahr === rf.length) melde(w, 'alle Aussagen gleich (nur richtig oder nur falsch)'); }
    }
  }
}
console.log(`${saetze} Modellsätze geprüft, ${fehler} Meldungen`); process.exit(fehler ? 1 : 0);
