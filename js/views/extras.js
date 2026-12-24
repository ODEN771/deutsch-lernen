import { ladeJson } from '../tresor.js';
import { h, clear, btn, ar, pct, sample, shuffle, pick, nomenForm, bar } from '../ui.js';
import { store } from '../storage.js';
import { ladeNiveau, ladeScope, findeWort, lokalisiere } from '../content.js';
import { runExercises } from '../exercise.js';
import { vokabelUebungen, vokabelUebung, grammatikUebungen, diktatSaetze, ARTIKEL_REGELN, nomen, nachStufe } from '../gen.js';
import { speak } from '../audio.js';
import { werkzeugKopf } from '../fotos.js';
import { bildIndex, bildPfad } from '../bildwelt.js';
import { diffZeichen, norm } from '../check.js';

// ---- Mein Fehlerheft ----
export async function fehlerheft(seite) {
  const zeichne = () => {
    clear(seite); const f = store.s.fehler, gruppen = {};
    f.forEach((x) => (gruppen[x.thema] ||= []).push(x));
    seite.append(werkzeugKopf('fehlerheft', h('h1', {}, '📓 Mein Fehlerheft'), h('p', {}, 'Jede falsche Antwort landet automatisch hier – nach Thema sortiert. Wenn du eine Aufgabe hier richtig löst, verschwindet sie.')));
    if (!f.length) { seite.append(h('div', { class: 'karte-box' }, h('p', {}, '🎉 Dein Fehlerheft ist leer. Mach ein paar Übungen – Fehler sind zum Lernen da!'), h('a', { class: 'btn', href: '#/lernen' }, 'Zu den Lektionen'))); return; }
    const ueben = (liste, titel) => { const lauf = h('div', {}); clear(seite).append(lauf); runExercises(lauf, { titel, uebungen: shuffle(liste.map((x) => ({ ...x.ex, lektion: x.lektion }))), fehlerheft: true, zurueck: '#/fehlerheft', onFertig: () => {} }); };
    seite.append(h('div', { class: 'knopfreihe' }, btn(`Alle ${f.length} Fehler üben`, () => ueben(f, 'Fehlerheft – alles'), 'gross')));
    Object.entries(gruppen).sort((a, b) => b[1].length - a[1].length).forEach(([thema, liste]) => seite.append(h('div', { class: 'karte-box' }, h('h2', {}, `${thema} (${liste.length})`), btn('Jetzt gezielt üben', () => ueben(liste, `Fehlerheft – ${thema}`)),
      h('ul', { class: 'fehler-liste' }, liste.map((x) => h('li', {}, h('div', {}, x.ex.frage || x.ex.text || x.ex.loesung), h('div', { class: 'klein' }, h('span', { class: 'falsch' }, `✘ ${x.gegeben || '–'}`), '  ', h('span', { class: 'richtig' }, `✔ ${x.loesung}`), `  · ${x.datum}`), h('button', { type: 'button', class: 'chip', 'aria-label': 'Eintrag löschen', onclick: () => { store.removeFehler(x.key); zeichne(); } }, '🗑')))))));
  };
  zeichne();
}

// ---- Intelligente Wiederholung (Leitner) ----
export async function wiederholen(seite) {
  const faellig = store.srsDue(), s = store.s.srs, boxen = [1, 2, 3, 4, 5].map((b) => Object.values(s).filter((x) => x.box === b).length);
  seite.append(werkzeugKopf('wiederholen', h('h1', {}, '🗂️ Intelligente Wiederholung'), h('p', {}, 'Karteikasten mit 5 Fächern: Gewusste Wörter wandern ein Fach weiter und kommen später wieder (nach 1, 2, 4, 8, 16 Tagen). Nicht gewusste gehen zurück in Fach 1.')),
    h('div', { class: 'boxen', role: 'img', 'aria-label': 'Karten pro Fach: ' + boxen.map((n, i) => `Fach ${i + 1}: ${n}`).join(', ') }, boxen.map((n, i) => h('div', { class: 'box' }, h('strong', {}, n), h('span', { class: 'klein' }, `Fach ${i + 1}`)))));
  if (!Object.keys(s).length) { seite.append(h('div', { class: 'karte-box' }, h('p', {}, 'Dein Karteikasten ist noch leer. Öffne den Wortschatz einer Lektion und tippe auf „Alle in die Wiederholung“ – oder mach Wortschatzübungen.'), h('a', { class: 'btn', href: '#/bereich/wortschatz' }, 'Zum Wortschatz'))); return; }
  if (!faellig.length) { seite.append(h('div', { class: 'karte-box' }, h('p', { class: 'bestanden' }, '✔ Heute ist nichts mehr fällig. Bis morgen!'), h('a', { class: 'btn', href: '#/' }, 'Zur Startseite'))); return; }
  const karten = (await Promise.all(shuffle(faellig).slice(0, 30).map(findeWort))).filter(Boolean);
  const bild = bildIndex(await ladeNiveau(store.s.profile.niveau || 'A1').catch(() => []));
  const buehne = h('div', {}); seite.append(buehne); let i = 0, gewusst = 0;
  const zeige = () => {
    if (i >= karten.length) { clear(buehne).append(h('div', { class: 'karte-box ergebnis' }, h('h2', {}, 'Fertig für heute!'), h('p', { class: 'gross-zahl' }, `${gewusst} / ${karten.length}`), h('p', {}, 'gewusst'), h('a', { class: 'btn', href: '#/' }, 'Zur Startseite'))); return; }
    const w = karten[i], hinten = h('div', { hidden: true }, w.ar ? h('p', {}, ar(w.ar, 'gross')) : null, w.beispiel ? h('p', { lang: 'de' }, w.beispiel) : null,
      h('div', { class: 'knopfreihe' }, btn('✔ Gewusst', () => antwort(true), 'gross'), btn('✘ Nicht gewusst', () => antwort(false), 'sek gross')));
    const antwort = (ok) => { store.srsAnswer(w.id, ok); if (ok) { gewusst++; store.addXP(5); } i++; zeige(); };
    const um = btn('Umdrehen', () => { hinten.hidden = false; um.remove(); hinten.querySelector('button').focus(); }, 'gross');
    clear(buehne).append(h('p', { class: 'klein' }, `Karte ${i + 1} von ${karten.length} · Fach ${store.s.srs[w.id]?.box || 1}`), bar(i / karten.length, 'Fortschritt'),
      h('div', { class: 'karte-box lernkarte' }, bild(w.wort) ? h('img', { class: 'lernkarte-bild', src: bildPfad(bild(w.wort)), alt: 'Bild zum Wort', width: 224, height: 224 }) : null, h('p', { class: 'gross-wort', lang: 'de' }, nomenForm(w), ' ', h('button', { type: 'button', class: 'chip', 'aria-label': 'Vorlesen', onclick: () => speak(w.wort) }, '🔊')), h('p', { class: 'klein' }, 'Weißt du die Bedeutung?'), um, hinten));
    um.focus();
  };
  zeige();
}

// ---- Tägliche 5-Minuten-Mischung ----
export async function mix(seite) {
  const niveau = store.s.profile.niveau || 'A1', ls = await ladeNiveau(niveau), ws = ls.flatMap((l) => l.wortschatz);
  seite.append(werkzeugKopf('mix', h('h1', {}, '⏱️ Tägliche 5-Minuten-Mischung')));
  if (!ws.length) { seite.append(h('p', { class: 'karte-box' }, `Für ${niveau} gibt es noch kein Material.`)); return; }
  const faellig = (await Promise.all(store.srsDue().slice(0, 6).map(findeWort))).filter(Boolean);
  const woerter = faellig.length >= 4 ? faellig : [...faellig, ...sample(ws, 6 - faellig.length)];
  const vok = vokabelUebungen(woerter, { stufe: 2, anzahl: 6, pool: ws });
  const gram = sample(nachStufe(grammatikUebungen(ls), 2), 2);
  const saetze = diktatSaetze(ws), satz = pick(saetze);
  const hoer = satz ? [{ id: 'mix:hoeren', typ: 'multipleChoice', bereich: 'hoeren', thema: 'Mini-Hörtext', frage: 'Mini-Hörtext: Was hörst du?', vorlesen: satz, optionen: [satz, ...sample(saetze.filter((x) => x !== satz), 2)], loesung: satz, erklaerung: `Der Satz war: „${satz}“` }] : [];
  seite.append(h('p', {}, `Heute: ${vok.length} Wörter${faellig.length ? ' (fällige zuerst)' : ''}, ${gram.length} Grammatikfragen und ein Mini-Hörtext.`));
  const lauf = h('div', {}); seite.append(lauf);
  runExercises(lauf, { titel: '5-Minuten-Mischung', uebungen: [...vok, ...gram, ...hoer], srs: true, zurueck: '#/', onFertig: () => { store.tag().mix = true; store.addXP(20); } });
}

// ---- Diktat-Modus ----
export async function diktat(seite, p, q) {
  const scope = q.s || store.s.profile.niveau || 'A1', { woerter, titel } = await ladeScope(scope), saetze = shuffle(diktatSaetze(woerter)).slice(0, 8);
  seite.append(werkzeugKopf('diktat', h('h1', {}, '🎧 Diktat-Modus'), h('p', {}, `${titel}: Höre den Satz und schreibe ihn genau auf. Fehler werden Buchstabe für Buchstabe markiert.`)));
  if (!saetze.length) { seite.append(h('p', { class: 'karte-box' }, 'Dafür gibt es noch keine Sätze.')); return; }
  const buehne = h('div', {}); seite.append(buehne); let i = 0, perfekt = 0;
  const zeige = () => {
    if (i >= saetze.length) { clear(buehne).append(h('div', { class: 'karte-box ergebnis' }, h('h2', {}, 'Diktat fertig'), h('p', { class: 'gross-zahl' }, `${perfekt} / ${saetze.length}`), h('p', {}, 'Sätze ohne Fehler'), h('div', { class: 'knopfreihe' }, btn('Noch einmal', () => { i = 0; perfekt = 0; zeige(); }, 'sek'), h('a', { class: 'btn', href: '#/' }, 'Fertig')))); return; }
    const satz = saetze[i], f = h('input', { class: 'eingabe', type: 'text', lang: 'de', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Schreibe den Satz' }), erg = h('div', { 'aria-live': 'polite' });
    const pruefen = btn('Antwort überprüfen', () => {
      const e = norm(f.value), z = norm(satz); if (!e) return; f.disabled = true; pruefen.remove();
      const d = diffZeichen(e, z), ok = e === z; if (ok) { perfekt++; store.addXP(10); } else store.addXP(2);
      clear(erg).append(h('div', { class: 'feedback fb-' + (ok ? 'richtig' : 'falsch') }, h('h3', {}, ok ? '✔ Richtig!' : '✘ Noch nicht ganz'),
        ok ? null : h('p', { class: 'diktat-diff', lang: 'de' }, d.map((x) => h('span', { class: 'd-' + x.art, title: x.art === 'fehlt' ? 'fehlt' : x.art === 'zuviel' ? 'zu viel / falsch' : '' }, x.z === ' ' && x.art !== 'ok' ? '␣' : x.z))),
        ok ? null : h('p', { class: 'klein' }, h('span', { class: 'd-fehlt' }, 'a'), ' = fehlt bei dir · ', h('span', { class: 'd-zuviel' }, 'a'), ' = zu viel oder falsch'),
        h('p', {}, h('strong', {}, 'Richtig: '), satz)), h('div', { class: 'knopfreihe' }, btn('Weiter →', () => { i++; zeige(); }, 'gross')));
      erg.querySelector('.btn').focus();
    }, 'gross');
    f.addEventListener('keydown', (e) => { if (e.key === 'Enter') pruefen.click(); });
    clear(buehne).append(h('p', { class: 'klein' }, `Satz ${i + 1} von ${saetze.length}`), h('div', { class: 'karte-box' }, h('div', { class: 'knopfreihe' }, btn('🔊 Anhören', () => speak(satz)), btn('🐢 Langsam', () => speak(satz, { rate: 0.7 }), 'sek')), f, h('div', { class: 'knopfreihe' }, pruefen), erg));
    speak(satz);
  };
  zeige();
}

// ---- Artikel-Detektiv ----
export async function detektiv(seite) {
  const ws = nomen((await ladeNiveau(store.s.profile.niveau || 'A1')).flatMap((l) => l.wortschatz)), frei = store.s.regeln;
  seite.append(werkzeugKopf('detektiv', h('h1', {}, '🔎 Artikel-Detektiv'), h('p', {}, `Viele Endungen verraten den Artikel. Du schaltest eine Regel frei, wenn du im Artikeltraining oder im Spiel „Der, die oder das?“ ein passendes Wort triffst. Entdeckt: ${Object.keys(frei).length} von ${ARTIKEL_REGELN.length}.`)),
    h('div', { class: 'knopfreihe' }, h('a', { class: 'btn', href: '#/spiel/artikel' }, '🎯 Der, die oder das? spielen')),
    h('div', { class: 'gitter' }, ARTIKEL_REGELN.map(([end, art, text]) => { const offen = frei['-' + end], bsp = ws.filter((w) => w.wort.toLowerCase().endsWith(end) && w.artikel === art).slice(0, 3);
      return h('div', { class: 'kachel hinweis-karte' + (offen ? '' : ' gesperrt') }, h('span', { class: 'icon', 'aria-hidden': 'true' }, offen ? '🔓' : '🔒'), h('h3', {}, offen ? ['-' + end + ' → ', h('span', { class: 'art-' + art }, art)] : `Endung -${end} → ?`), h('p', { class: 'klein' }, offen ? text : 'Noch nicht entdeckt.'), offen && bsp.length ? h('p', { class: 'klein' }, 'Aus deinen Lektionen: ' + bsp.map(nomenForm).join(' · ')) : null); })));
}

// ---- Typische Fehler für Arabischsprachige + Minimalpaare ----
export async function stolpersteine(seite) {
  const d = lokalisiere(await ladeJson('content/stolpersteine.json'));
  seite.append(werkzeugKopf('stolpersteine', h('h1', {}, '⚠ Typische Fehler: Arabisch → Deutsch'), h('p', {}, 'Diese Stolpersteine sind für Arabischsprachige besonders häufig. Lies die Merkkästen und trainiere dein Ohr mit Minimalpaaren.')),
    h('div', { class: 'gitter' }, d.kaesten.map((k) => h('div', { class: 'karte-box merk' }, h('h2', {}, k.titel), h('p', {}, k.text), k.ar && store.s.profile.hilfssprache ? h('p', {}, ar(k.ar)) : null, k.beispiele ? h('ul', {}, k.beispiele.map((b) => h('li', { lang: 'de' }, b))) : null))));
  const buehne = h('div', { class: 'karte-box' }); seite.append(h('h2', {}, '👂 Minimalpaar-Hörübung'), buehne);
  let richtig = 0, runde = 0;
  const neu = () => {
    const paar = pick(d.minimalpaare), ziel = pick(paar.woerter), erg = h('div', { 'aria-live': 'polite' }); runde++;
    clear(buehne).append(h('p', {}, h('strong', {}, paar.thema), ` · Runde ${runde} · ${richtig} richtig`), h('div', { class: 'knopfreihe' }, btn('🔊 Wort hören', () => speak(ziel)), btn('🐢 Langsam', () => speak(ziel, { rate: 0.7 }), 'sek')), h('p', {}, 'Welches Wort hörst du?'),
      h('div', { class: 'optionen zwei' }, paar.woerter.map((w) => h('button', { type: 'button', class: 'option', lang: 'de', onclick: (e) => {
        buehne.querySelectorAll('.option').forEach((b) => (b.disabled = true)); const ok = w === ziel; if (ok) { richtig++; store.addXP(5); }
        e.currentTarget.classList.add(ok ? 'ist-richtig' : 'ist-falsch');
        clear(erg).append(h('div', { class: 'feedback fb-' + (ok ? 'richtig' : 'falsch') }, h('h3', {}, ok ? '✔ Richtig!' : `✘ Es war „${ziel}“`), h('p', {}, paar.tipp), h('div', { class: 'knopfreihe' }, paar.woerter.map((x) => btn(`🔊 ${x}`, () => speak(x), 'sek')), btn('Nächstes Paar →', neu))));
      } }, w))), erg);
    speak(ziel);
  };
  buehne.append(btn('Hörübung starten', neu, 'gross'));
}
