// Antwortkontrolle. Grundsatz: Niemals eine falsche Antwort als richtig zeigen.
// Status: 'richtig' | 'fast' | 'falsch' | 'selbst' (offene Aufgaben = Selbstkontrolle)
export const norm = (s) => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().replace(/[\s.!?,;:…]+$/u, '').replace(/[’`´]/g, "'");
const translit = (s) => s.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss');
export function lev(a, b) {
  const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
// Prüft eine Texteingabe gegen Lösung + Varianten.
export function checkText(eingabe, loesung, varianten = []) {
  const e = norm(eingabe);
  const ziele = [loesung, ...(varianten || [])].map(norm).filter(Boolean);
  if (!e) return { status: 'falsch', hinweise: ['Du hast nichts eingegeben.'] };
  if (ziele.includes(e)) return { status: 'richtig', hinweise: [] };
  const el = e.toLowerCase();
  for (const z of ziele) {
    if (z.toLowerCase() === el) return { status: 'fast', hinweise: [`Achte auf die Groß- und Kleinschreibung: „${z}“. Nomen und Satzanfänge schreibt man groß.`] };
  }
  for (const z of ziele) {
    if (translit(z) === translit(e) || translit(z).toLowerCase() === translit(e).toLowerCase()) {
      const h = [`Schreibe mit Umlaut bzw. ß: „${z}“ (ä, ö, ü, ß statt ae, oe, ue, ss).`];
      if (translit(z) !== translit(e)) h.push('Achte auch auf die Groß- und Kleinschreibung.');
      return { status: 'fast', hinweise: h };
    }
  }
  for (const z of ziele) {
    const zw = z.split(' '), ew = e.split(' ');
    if (zw.length !== ew.length) continue;
    let fehler = 0, ok = true;
    for (let i = 0; i < zw.length; i++) {
      const a = translit(zw[i]).toLowerCase(), b = translit(ew[i]).toLowerCase();
      if (a === b) continue;
      if (zw[i].length >= 5 && lev(a, b) <= 1) fehler++; else { ok = false; break; }
    }
    if (ok && fehler === 1) return { status: 'fast', hinweise: [`Kleiner Tippfehler. Richtig geschrieben: „${z}“.`] };
  }
  return { status: 'falsch', hinweise: [] };
}
const schlechter = (a, b) => { const r = { richtig: 0, fast: 1, falsch: 2 }; return r[a] >= r[b] ? a : b; };

export function loesungText(ex) {
  if (ex.loesungAnzeige) return ex.loesungAnzeige;
  switch (ex.typ) {
    case 'richtigFalsch': return ex.loesung ? 'Richtig' : 'Falsch';
    case 'lueckentext': { let i = 0; return ex.text.replace(/___/g, () => `【${[ex.loesung].flat()[i++]}】`); }
    case 'zuordnen': return ex.paare.map(([a, b]) => `${a} → ${b}`).join(' · ');
    case 'reihenfolge': return ex.elemente.map((x, i) => `${i + 1}. ${x}`).join('  ');
    case 'freiesSchreiben': case 'sprechaufgabe': return ex.musterloesung || ex.vorbild || '';
    default: return String(ex.loesung);
  }
}

export function checkExercise(ex, antwort) {
  const r = { status: 'falsch', hinweise: [], korrekt: loesungText(ex) };
  const fh = ex.fehlerHinweise || {};
  switch (ex.typ) {
    case 'multipleChoice':
      r.status = antwort === ex.loesung ? 'richtig' : 'falsch';
      if (r.status === 'falsch' && fh[antwort]) r.hinweise.push(fh[antwort]);
      break;
    case 'richtigFalsch':
      r.status = antwort === ex.loesung ? 'richtig' : 'falsch';
      if (r.status === 'falsch' && fh[String(antwort)]) r.hinweise.push(fh[String(antwort)]);
      break;
    case 'kurzantwort': {
      const c = checkText(antwort, ex.loesung, ex.akzeptierteVarianten);
      r.status = c.status; r.hinweise = c.hinweise;
      const k = Object.keys(fh).find((k) => norm(k).toLowerCase() === norm(antwort).toLowerCase());
      if (c.status === 'falsch' && k) r.hinweise.push(fh[k]);
      break;
    }
    case 'lueckentext': {
      const ls = [ex.loesung].flat(); let st = 'richtig'; r.teile = [];
      ls.forEach((l, i) => {
        const c = checkText(antwort?.[i], l, ex.akzeptierteVarianten?.[i]);
        st = schlechter(st, c.status); r.teile.push(c.status);
        c.hinweise.forEach((x) => r.hinweise.push(ls.length > 1 ? `Lücke ${i + 1}: ${x}` : x));
        const k = Object.keys(fh).find((k) => norm(k).toLowerCase() === norm(antwort?.[i]).toLowerCase());
        if (c.status === 'falsch' && k) r.hinweise.push(fh[k]);
      });
      r.status = st; break;
    }
    case 'zuordnen': {
      r.teile = ex.paare.map(([, b], i) => (antwort?.[i] === b ? 'richtig' : 'falsch'));
      r.status = r.teile.every((t) => t === 'richtig') ? 'richtig' : 'falsch';
      if (r.status === 'falsch') r.hinweise.push(`${r.teile.filter((t) => t === 'richtig').length} von ${ex.paare.length} Zuordnungen stimmen.`);
      break;
    }
    case 'reihenfolge':
      r.status = ex.elemente.every((x, i) => antwort?.[i] === x) ? 'richtig' : 'falsch';
      break;
    case 'satzbau': {
      const c = checkText((antwort || []).join(' '), satzWoerter(ex.loesung).join(' '), (ex.akzeptierteVarianten || []).map((v) => satzWoerter(v).join(' ')));
      r.status = c.status === 'richtig' ? 'richtig' : 'falsch';
      if (r.status === 'falsch' && ex.verb) {
        const pos = (antwort || []).indexOf(ex.verb), soll = satzWoerter(ex.loesung).indexOf(ex.verb);
        if (pos !== soll && pos >= 0) r.hinweise.push(`Das Verb „${ex.verb}“ steht bei dir an der falschen Stelle.`);
      }
      break;
    }
    case 'freiesSchreiben': case 'sprechaufgabe':
      r.status = 'selbst'; r.geschafft = !!antwort; break;
  }
  return r;
}
export const satzWoerter = (s) => String(s).replace(/[.!?]+$/, '').split(/\s+/).filter(Boolean);
export const punkte = (status, geschafft) => (status === 'richtig' ? 1 : status === 'fast' ? 0.5 : status === 'selbst' && geschafft ? 1 : 0);

// Buchstabengenauer Vergleich für das Diktat (LCS-Markierung)
export function diffZeichen(eingabe, ziel) {
  const a = [...eingabe], b = [...ziel], m = a.length, n = b.length;
  const t = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) { out.push({ z: b[j], art: 'ok' }); i++; j++; }
    else if (t[i + 1][j] >= t[i][j + 1]) { out.push({ z: a[i], art: 'zuviel' }); i++; }
    else { out.push({ z: b[j], art: 'fehlt' }); j++; }
  }
  while (i < m) out.push({ z: a[i++], art: 'zuviel' });
  while (j < n) out.push({ z: b[j++], art: 'fehlt' });
  return out;
}
