// Übungen mit Bildern: Darstellung der Übungstypen aus bildwelt.js (Lesen, Hören, Schreiben).
// Jede Funktion liefert { el-Inhalt, antwort(), sperren(), zeige(r), pruefe(a) } – runExercises (exercise.js) nutzt das wie bei allen Übungen.
import { h, clear, shuffle, btn, ar } from './ui.js';
import { speak, speakDialog, stopSpeak } from './audio.js';
import { sprache, hilfeSprache } from './i18n.js';
import { store } from './storage.js';
import { checkText } from './check.js';
import { FIGUREN, mitArtikel, bewerte, pruefeBeschreibung, pruefePostkarte, feldRichtig } from './bildwelt.js';

export const BILDNAMEN = { bildHotspots: 'Bild entdecken', bildFinden: 'Im Bild finden', bildText: 'Bild und Wort', bildGeschichte: 'Bildergeschichte', dokument: 'Alltagstext',
  hoerBild: 'Hören und antippen', hoerReihenfolge: 'Hören und ordnen', hoerKarte: 'Dem Weg folgen', hoerWahl: 'Hören und auswählen', dialogSzene: 'Gesprächsszene',
  bildBeschreiben: 'Bild beschreiben', postkarte: 'Postkarte', formular: 'Formular', comic: 'Comic' };

// Übersetzung eines Wortes in der Sprache der Oberfläche (für Alternativtexte und Hilfen)
const inUi = (d) => (sprache === 'de' ? d.wort : d[sprache] || (sprache === 'fr' && d.ar) || d.wort);
const hilfe = (d) => d[hilfeSprache] || d.en || d.ar;
const dingBild = (d, cls = '') => h('img', { class: 'ding ' + cls, src: `bilder/dinge/${d.id}.webp`, alt: inUi(d), width: 224, height: 224, loading: 'lazy', decoding: 'async', draggable: 'false', 'data-kein-i18n': '' });
export const figur = (rolle) => {
  const id = String(rolle || '').trim().toLowerCase().split(/\s+/)[0];
  return FIGUREN.includes(id) ? h('img', { class: 'figur', src: `bilder/figuren/${id}.webp`, alt: '', width: 200, height: 200, loading: 'lazy' })
    : h('span', { class: 'figur figur-ersatz', 'aria-hidden': 'true' }, String(rolle || '?').replace(/^(Frau|Herr|Dr\.)\s+/, '').slice(0, 1));
};
const hoerKnoepfe = (text, opts = {}) => h('div', { class: 'knopfreihe' }, btn('🔊 Anhören', () => speak(text, opts)), btn('🐢 Langsam', () => speak(text, { ...opts, rate: 0.65 }), 'sek'));
const wortFarbe = (d) => h('span', { class: 'bw-' + d.artikel, lang: 'de' }, h('b', {}, d.artikel), ' ', d.wort);
const erg = (status, korrekt, extra = {}) => ({ status, hinweise: [], korrekt, ...extra });
const anteil = (teile) => { const ok = teile.filter((t) => t === 'richtig').length; return ok === teile.length ? 'richtig' : ok >= teile.length / 2 ? 'fast' : 'falsch'; };

// Szene mit Punkten. punkte: Indizes, die als Knöpfe erscheinen; beiTipp(index, knopf)
function szene(sz, punkte, beiTipp, beschriftung) {
  const ebene = h('div', { class: 'szene-punkte' });
  const knoepfe = new Map();
  punkte.forEach((k, nr) => {
    const p = sz.punkte[k];
    const b = h('button', { type: 'button', class: 'punkt', style: { left: p.x + '%', top: p.y + '%' }, 'aria-label': beschriftung ? beschriftung(p, nr) : `Punkt ${nr + 1}`, onclick: () => beiTipp(k, b) }, beschriftung ? String(nr + 1) : '');
    knoepfe.set(k, b); ebene.append(b);
  });
  const el = h('div', { class: 'szene' }, h('img', { src: `bilder/szenen/${sz.datei}.webp`, alt: sz.alt?.[sprache] || sz.alt?.de || '', width: 1024, height: 688, 'data-kein-i18n': '' }), ebene);
  return { el, knoepfe };
}

// Karten in Fächer legen: tippen (Karte, dann Fach) oder ziehen. faecher: [{ kopf: Element }], karten: [Text]
function legen(faecher, karten, deutsch = true) {
  let wahl = null, gesperrt = false; const platz = faecher.map(() => null);
  const bank = h('div', { class: 'leg-bank', 'aria-label': 'Karten' }), reihe = h('div', { class: 'leg-faecher' });
  const setze = (fach, karte) => { if (gesperrt || karte == null) return; const alt = platz.indexOf(karte); if (alt >= 0) platz[alt] = null; platz[fach] = karte; wahl = null; zeichne(); };
  const karteEl = (i, imFach) => h('button', { type: 'button', class: 'karte leg-karte' + (wahl === i ? ' gewaehlt' : ''), lang: deutsch ? 'de' : null, draggable: !gesperrt, disabled: gesperrt, 'aria-pressed': String(wahl === i),
    ondragstart: (e) => { e.dataTransfer.setData('text/plain', String(i)); wahl = i; },
    onclick: (e) => { e.stopPropagation(); if (imFach != null) { platz[imFach] = null; wahl = null; } else wahl = wahl === i ? null : i; zeichne(); } }, karten[i]);
  const zeichne = () => {
    clear(bank); clear(reihe);
    faecher.forEach((f, k) => reihe.append(h('div', { class: 'leg-fach' + (platz[k] != null ? ' voll' : ''), ondragover: (e) => e.preventDefault(), ondrop: (e) => { e.preventDefault(); setze(k, +e.dataTransfer.getData('text/plain')); } },
      f.kopf, platz[k] != null ? karteEl(platz[k], k) : h('button', { type: 'button', class: 'leg-ziel', disabled: gesperrt, 'aria-label': `Fach ${k + 1}: gewählte Karte hier ablegen`, onclick: () => setze(k, wahl) }, wahl != null ? 'Hier ablegen' : '…'))));
    karten.forEach((_, i) => { if (!platz.includes(i)) bank.append(karteEl(i, null)); });
    if (!bank.children.length) bank.append(h('span', { class: 'klein' }, 'Alle Karten sind gelegt.'));
  };
  zeichne();
  return { el: h('div', { class: 'legen' }, reihe, h('p', { class: 'klein' }, 'Tippe eine Karte an und dann das passende Bild – oder ziehe die Karte.'), bank),
    antwort: () => (platz.every((x) => x != null) ? platz.map((i) => karten[i]) : null), sperren: () => { gesperrt = true; zeichne(); },
    zeige: (teile) => [...reihe.children].forEach((f, k) => f.classList.add('ist-' + teile[k])) };
}

const RENDER = {
  // ---------- LESEN ----------
  bildHotspots(ex, el) {
    const gesehen = new Set(), karte = h('div', { class: 'wortkarte', 'aria-live': 'polite' }, h('p', { class: 'klein' }, 'Tippe auf die Punkte im Bild. Du hörst das Wort und siehst die Bedeutung.'));
    const stand = h('p', { class: 'klein' });
    const s = szene(ex.szene, ex.punkte, (k, b) => {
      const p = ex.szene.punkte[k]; gesehen.add(k); b.classList.add('gesehen', 'art-bg-' + p.artikel); b.textContent = '✓';
      clear(karte).append(h('p', { class: 'wort-gross' }, wortFarbe(p), ' ', h('button', { type: 'button', class: 'chip', 'aria-label': 'Wort anhören', onclick: () => speak(mitArtikel(p)) }, '🔊')), h('p', {}, ar(hilfe(p), 'gross')));
      stand.textContent = `${gesehen.size} von ${ex.punkte.length} Wörtern entdeckt`; speak(mitArtikel(p));
    }, (p, nr) => `Punkt ${nr + 1}`);
    el.append(h('p', { class: 'frage' }, 'Entdecke die Wörter im Bild.'), h('p', { class: 'legende klein' }, h('span', { class: 'bw-der' }, 'der'), ' · ', h('span', { class: 'bw-die' }, 'die'), ' · ', h('span', { class: 'bw-das' }, 'das')), s.el, karte, stand);
    return { antwort: () => gesehen.size || null, sperren: () => s.knoepfe.forEach((b) => (b.disabled = true)),
      pruefe: () => (gesehen.size === ex.punkte.length ? erg('richtig', ex.loesungAnzeige) : { ...erg('fast', ex.loesungAnzeige), hinweise: ['Du hast noch nicht alle Punkte angetippt.'] }) };
  },
  bildFinden(ex, el) {
    const wahl = [], alle = ex.szene.punkte.map((_, k) => k); let nr = 0, gesperrt = false;
    const auftrag = h('p', { class: 'frage', 'aria-live': 'polite' });
    const zeig = () => { clear(auftrag); if (nr < ex.ziele.length) auftrag.append('Tippe im Bild auf: ', wortFarbe(ex.szene.punkte[ex.ziele[nr]]), ` (${nr + 1}/${ex.ziele.length})`); else auftrag.append('Fertig! Jetzt überprüfen.'); };
    const s = szene(ex.szene, alle, (k, b) => { if (gesperrt || nr >= ex.ziele.length) return; wahl.push(k); b.classList.add('gewaehlt'); b.textContent = String(wahl.length); nr++; zeig(); });
    zeig(); el.append(auftrag, s.el, btn('↺ Neu anfangen', () => { if (gesperrt) return; wahl.length = 0; nr = 0; s.knoepfe.forEach((b) => { b.classList.remove('gewaehlt'); b.textContent = ''; }); zeig(); }, 'sek'));
    return { antwort: () => (wahl.length === ex.ziele.length ? [...wahl] : null), sperren: () => { gesperrt = true; },
      zeige: () => ex.ziele.forEach((z, i) => { s.knoepfe.get(z).classList.add('ist-richtig'); if (wahl[i] !== z) s.knoepfe.get(wahl[i])?.classList.add('ist-falsch'); }),
      pruefe: (a) => erg(anteil(ex.ziele.map((z, i) => (a[i] === z ? 'richtig' : 'falsch'))), ex.loesungAnzeige) };
  },
  bildText(ex, el) { return zuordnung(ex, el, 'Welches Wort passt zu welchem Bild?'); },
  bildGeschichte(ex, el) { el.append(h('h3', { lang: 'de' }, ex.titel)); return zuordnung(ex, el, 'Lies die Sätze. Welcher Satz passt zu welchem Bild?'); },

  // ---------- HÖREN ----------
  hoerBild(ex, el) {
    const opts = shuffle(ex.auswahl); let wahl = null;
    const bs = opts.map((d) => h('button', { type: 'button', class: 'bildwahl', role: 'radio', 'aria-checked': 'false', onclick: () => { wahl = d.id; bs.forEach((b, i) => b.setAttribute('aria-checked', String(opts[i].id === wahl))); } }, dingBild(d)));
    el.append(h('p', { class: 'frage' }, 'Höre zu. Welches Bild passt?'), hoerKnoepfe(ex.hoertext), h('div', { class: 'bildgitter', role: 'radiogroup', 'aria-label': 'Bilder zur Auswahl' }, bs));
    return { antwort: () => wahl, sperren: () => bs.forEach((b) => (b.disabled = true)),
      zeige: () => bs.forEach((b, i) => { if (opts[i].id === ex.ziel) b.classList.add('ist-richtig'); else if (opts[i].id === wahl) b.classList.add('ist-falsch'); b.append(h('span', { class: 'bild-wort' }, wortFarbe(opts[i]))); }),
      pruefe: (a) => erg(a === ex.ziel ? 'richtig' : 'falsch', ex.loesungAnzeige) };
  },
  hoerWahl(ex, el) {
    const opts = shuffle(ex.auswahl), wahl = new Set();
    const bs = opts.map((d) => h('button', { type: 'button', class: 'bildwahl', role: 'checkbox', 'aria-checked': 'false', onclick: (e) => { wahl.has(d.id) ? wahl.delete(d.id) : wahl.add(d.id); e.currentTarget.setAttribute('aria-checked', String(wahl.has(d.id))); } }, dingBild(d)));
    el.append(h('p', { class: 'frage' }, 'Höre zu. Wähle alle Bilder, die du hörst.'), hoerKnoepfe(ex.hoertext), h('div', { class: 'bildgitter drei', role: 'group', 'aria-label': 'Bilder zur Auswahl' }, bs));
    return { antwort: () => (wahl.size ? [...wahl] : null), sperren: () => bs.forEach((b) => (b.disabled = true)),
      zeige: () => bs.forEach((b, i) => { const soll = ex.ziele.includes(opts[i].id), ist = wahl.has(opts[i].id); if (soll) b.classList.add('ist-richtig'); else if (ist) b.classList.add('ist-falsch'); b.append(h('span', { class: 'bild-wort' }, wortFarbe(opts[i]))); }),
      pruefe: (a) => { const fehler = ex.ziele.filter((z) => !a.includes(z)).length + a.filter((x) => !ex.ziele.includes(x)).length; return { ...erg(fehler === 0 ? 'richtig' : fehler === 1 ? 'fast' : 'falsch', ex.loesungAnzeige), hinweise: [ex.hoertext] }; } };
  },
  hoerReihenfolge(ex, el) {
    let liste = shuffle(ex.bilder); if (liste.every((x, i) => x === ex.bilder[i])) liste.reverse();
    let gesperrt = false, marken = null; const reihe = h('ol', { class: 'bildreihe' });
    const tausch = (i, j) => { [liste[i], liste[j]] = [liste[j], liste[i]]; zeichne(j, j > i ? 1 : 0); };
    const zeichne = (fokus, welcher) => {
      clear(reihe);
      liste.forEach((d, i) => reihe.append(h('li', { class: marken ? 'ist-' + marken[i] : '' }, h('span', { class: 'nummer' }, String(i + 1)), dingBild(d),
        h('span', { class: 'pfeile' }, h('button', { type: 'button', class: 'chip', 'aria-label': `Bild ${i + 1} nach vorn`, disabled: gesperrt || i === 0, onclick: () => tausch(i, i - 1) }, '←'),
          h('button', { type: 'button', class: 'chip', 'aria-label': `Bild ${i + 1} nach hinten`, disabled: gesperrt || i === liste.length - 1, onclick: () => tausch(i, i + 1) }, '→')))));
      if (fokus != null) { const b = reihe.children[fokus]?.querySelectorAll('button')[welcher]; (b && !b.disabled ? b : reihe.children[fokus]?.querySelector('button:not([disabled])'))?.focus(); }
    };
    zeichne(); el.append(h('p', { class: 'frage' }, 'Höre die Geschichte. Bringe die Bilder in die richtige Reihenfolge.'), hoerKnoepfe(ex.hoertext), reihe);
    return { antwort: () => liste.map((d) => d.id), sperren: () => { gesperrt = true; zeichne(); },
      zeige: () => { marken = liste.map((d, i) => (d === ex.bilder[i] ? 'richtig' : 'falsch')); zeichne(); },
      pruefe: (a) => ({ ...erg(anteil(ex.bilder.map((d, i) => (a[i] === d.id ? 'richtig' : 'falsch'))), ex.loesungAnzeige), hinweise: [ex.hoertext] }) };
  },
  hoerKarte(ex, el) {
    let wahl = null; const PLATZ = [[23, 82], [23, 48], [23, 14], [77, 82], [77, 48], [77, 14]];
    const bs = ex.orte.map((o, i) => h('button', { type: 'button', class: 'ort', role: 'radio', 'aria-checked': 'false', style: { left: PLATZ[i][0] + '%', top: PLATZ[i][1] + '%' }, onclick: () => { wahl = i; bs.forEach((b, k) => b.setAttribute('aria-checked', String(k === i))); } },
      h('img', { src: `bilder/dinge/${o[2]}.webp`, alt: '', width: 224, height: 224, loading: 'lazy' }), h('span', { lang: 'de' }, o[1])));
    const plan = h('div', { class: 'stadtplan', role: 'radiogroup', 'aria-label': 'Stadtplan: Gebäude zur Auswahl' },
      h('div', { class: 'sp-strasse sp-haupt' }), h('div', { class: 'sp-strasse sp-quer1' }), h('div', { class: 'sp-strasse sp-quer2' }),
      h('span', { class: 'sp-kreuz sp-k1' }, '1'), h('span', { class: 'sp-kreuz sp-k2' }, '2'), h('span', { class: 'sp-start' }, '▲ ', h('span', {}, 'Sie sind hier')), bs);
    el.append(h('p', { class: 'frage' }, 'Höre die Wegbeschreibung. Wo ist das Ziel? Tippe auf das Gebäude.'), hoerKnoepfe(ex.hoertext), plan);
    return { antwort: () => wahl, sperren: () => bs.forEach((b) => (b.disabled = true)),
      zeige: () => bs.forEach((b, i) => { if (i === ex.platz) b.classList.add('ist-richtig'); else if (i === wahl) b.classList.add('ist-falsch'); }),
      pruefe: (a) => ({ ...erg(a === ex.platz ? 'richtig' : 'falsch', ex.loesungAnzeige), hinweise: [ex.text] }) };
  },
  dialogSzene(ex, el) {
    let wahl = null, offen = false;
    const blasen = ex.zeilen.map((z, i) => h('li', { class: 'blase-zeile' + (i % 2 ? ' rechts' : '') }, figur(z.rolle), h('div', { class: 'blase' }, h('strong', { 'data-kein-i18n': '' }, z.rolle), h('span', { class: 'blase-text', lang: 'de' }, '…'))));
    const licht = (i) => blasen.forEach((b, k) => b.classList.toggle('spricht', k === i));
    const spiele = async (rate) => { await speakDialog(ex.zeilen, { rate, beiZeile: licht }); licht(-1); };
    const rollen = ex.optionen.map((r) => h('button', { type: 'button', class: 'option rolle-wahl', role: 'radio', 'aria-checked': 'false', onclick: () => { wahl = r; rollen.forEach((b, k) => b.setAttribute('aria-checked', String(ex.optionen[k] === r))); } }, figur(r), h('span', { 'data-kein-i18n': '' }, r)));
    el.append(h('p', { class: 'frage' }, 'Höre das Gespräch. Die Sprechblase leuchtet, wenn die Person spricht.'),
      h('div', { class: 'knopfreihe' }, btn('▶ Gespräch hören', () => spiele()), btn('🐢 Langsam', () => spiele(0.65), 'sek'), btn('⏹ Stopp', () => { stopSpeak(); licht(-1); }, 'sek')),
      h('ol', { class: 'blasen' }, blasen), h('p', { class: 'frage' }, 'Wer sagt das? ', h('q', { lang: 'de' }, ex.zitat)), h('div', { class: 'optionen zwei', role: 'radiogroup', 'aria-label': 'Antwortmöglichkeiten' }, rollen));
    return { antwort: () => wahl, sperren: () => rollen.forEach((b) => (b.disabled = true)),
      zeige: () => { if (!offen) { offen = true; blasen.forEach((b, i) => { b.querySelector('.blase-text').textContent = ex.zeilen[i].text; }); } rollen.forEach((b, k) => { if (ex.optionen[k] === ex.loesung) b.classList.add('ist-richtig'); else if (ex.optionen[k] === wahl) b.classList.add('ist-falsch'); }); },
      pruefe: (a) => erg(a === ex.loesung ? 'richtig' : 'falsch', ex.loesungAnzeige) };
  },

  // ---------- SCHREIBEN ----------
  bildBeschreiben(ex, el, w) {
    const t = w.textfeld(5), s = szene(ex.szene, [], () => {});
    el.append(s.el, h('p', { class: 'frage', lang: 'de' }, ex.frage), wortbank(ex.wortbank, t), t, w.umlautLeiste());
    return schreibErgebnis(ex, t, pruefeBeschreibung);
  },
  postkarte(ex, el, w) {
    const t = w.textfeld(7); t.classList.add('pk-text');
    el.append(h('p', { class: 'frage', lang: 'de' }, ex.aufgabe), h('ul', { class: 'pk-punkte', lang: 'de' }, ex.punkte.map((p) => h('li', {}, p.frage))),
      h('div', { class: 'postkarte' }, h('div', { class: 'pk-links' }, t), h('div', { class: 'pk-rechts', 'aria-hidden': 'true' }, h('div', { class: 'pk-marke' }, figur(ex.an)), h('div', { class: 'pk-adresse', lang: 'de' }, h('span', {}, 'An'), h('span', {}, ex.an), h('span', {}, ''), h('span', {}, '')))), w.umlautLeiste());
    return schreibErgebnis(ex, t, pruefePostkarte);
  },
  formular(ex, el, w) {
    const felder = ex.felder.map((f) => w.feld({ 'aria-label': f.name }));
    el.append(h('p', { class: 'frage' }, 'Lies den Text und fülle das Formular aus.'), h('div', { class: 'steckbrief' }, figur(ex.person), h('p', { lang: 'de' }, ex.text)),
      h('div', { class: 'dokument dok-formular' }, h('div', { class: 'dok-titel', lang: 'de' }, ex.titel), ex.felder.map((f, i) => h('label', { class: 'form-zeile' }, h('span', { lang: 'de' }, f.name), felder[i]))), w.umlautLeiste());
    return { antwort: () => (felder.some((f) => f.value.trim()) ? felder.map((f) => f.value) : null), sperren: () => felder.forEach((f) => (f.disabled = true)),
      zeige: (r) => felder.forEach((f, i) => f.classList.add('ist-' + r.teile[i])),
      pruefe: (a) => { const teile = ex.felder.map((f, i) => feldRichtig(a[i], f.loesung)), gut = teile.filter((x) => x !== 'falsch').length;
        return { ...erg(teile.every((x) => x === 'richtig') ? 'richtig' : gut >= teile.length * 0.6 ? 'fast' : 'falsch', ex.loesungAnzeige), teile, hinweise: teile.includes('fast') ? ['Achte auf die Groß- und Kleinschreibung.'] : [] }; } };
  },
  comic(ex, el, w) {
    const f = w.feld({ 'aria-label': 'Text für die letzte Sprechblase' });
    const bilder = ex.zeilen.map((z, i) => h('li', { class: 'comic-bild' }, figur(z.rolle), h('div', { class: 'blase' }, h('strong', { 'data-kein-i18n': '' }, z.rolle), i < 2 ? h('span', { lang: 'de' }, z.text) : f), i < 2 ? h('button', { type: 'button', class: 'chip', 'aria-label': 'Sprechblase anhören', onclick: () => speak(z.text, { rolle: z.rolle }) }, '🔊') : null));
    el.append(h('p', { class: 'frage' }, 'Was sagt die Person im letzten Bild? Schreibe den Satz mit den Wörtern.'), h('ol', { class: 'comic' }, bilder), wortbank(shuffle(ex.loesung.replace(/[.!?,]/g, '').split(/\s+/)), f), w.umlautLeiste());
    return { antwort: () => f.value, sperren: () => (f.disabled = true), zeige: (r) => f.classList.add('ist-' + r.status), pruefe: (a) => ({ ...checkText(a, ex.loesung), korrekt: ex.loesung }) };
  },
};

function zuordnung(ex, el, frage) {
  const karten = shuffle(ex.paare.map((p) => p.text));
  const l = legen(ex.paare.map((p) => ({ kopf: dingBild(p.ding) })), karten);
  el.append(h('p', { class: 'frage' }, frage), l.el);
  let letzte = null;
  return { antwort: l.antwort, sperren: l.sperren, zeige: () => l.zeige(letzte),
    pruefe: (a) => { letzte = ex.paare.map((p, i) => (a[i] === p.text ? 'richtig' : 'falsch')); return erg(anteil(letzte), ex.typ === 'bildText' ? ex.loesungAnzeige : ex.paare.map((p, i) => `${i + 1}. ${p.text}`).join(' ')); } };
}
// Wortbank: Tippen fügt das Wort an der Schreibstelle ein
function wortbank(woerter, feld) {
  return h('p', { class: 'wortbank' }, 'Wörter: ', woerter.map((x) => h('button', { type: 'button', class: 'chip', lang: 'de', onclick: () => { if (feld.disabled) return; const s = feld.selectionStart ?? feld.value.length, vor = feld.value.slice(0, s), lz = vor && !/\s$/.test(vor) ? ' ' : ''; feld.value = vor + lz + x + ' ' + feld.value.slice(feld.selectionEnd ?? s); feld.focus(); const p = (vor + lz + x + ' ').length; feld.setSelectionRange(p, p); } }, x)));
}
function schreibErgebnis(ex, t, pruefer) {
  return { antwort: () => t.value, sperren: () => (t.disabled = true),
    pruefe: (a) => { const kriterien = pruefer(ex, a); return { status: bewerte(kriterien), hinweise: [], korrekt: '', kriterien, muster: ex.muster }; } };
}

// Alltagsdokument (Fahrkarte, Speisekarte, Schild, Zettel, Plan, Anzeige, Quittung, Nachricht, Ausweis)
export function dokument(d) {
  return h('div', { class: 'dokument dok-' + d.art, lang: 'de', role: 'group', 'aria-label': d.titel }, h('div', { class: 'dok-titel' }, d.titel),
    h('dl', {}, d.zeilen.map(([a, b]) => h('div', { class: 'dok-zeile' + (b ? '' : ' allein') }, h('dt', {}, a), b ? h('dd', {}, b) : null))));
}
export const istBildTyp = (typ) => typ in RENDER;
export function renderBild(ex, el, werkzeug) { return RENDER[ex.typ](ex, el, werkzeug); }
export function sagMuster(text) { return speak(String(text).replace(/\n/g, ' ')); }
export const merkeBild = (id, bereich, quote) => store.setBild(id, bereich, quote);
