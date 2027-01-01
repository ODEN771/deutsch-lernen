// Grundkurs „Deutsch von null“ (A1-Grundlagen): kostenlos, der erste Kurs der Plattform.
// Erklärungen in der Sprache der Lernenden (Arabisch oder Englisch), Deutsch immer mit lang="de".
import { h, clear, btn, bar, pct } from '../ui.js';
import { store } from '../storage.js';
import { ladeJson } from '../tresor.js';
import { lade as ladeAufnahmen } from '../konserve.js';
import { sprache } from '../i18n.js';
import { speak, speakDialog, stopSpeak, resetRollen, speakZeile } from '../audio.js';
import { runExercises } from '../exercise.js';
import { runPruefung } from '../pruefung.js';
import { steuerung } from '../steuerung.js';
import { kruemel, fehlt } from './lernen.js';
import { themaBild } from '../titelbilder.js';
import { auth } from '../auth.js';
import { bildKontext, mitBild, bannerBild, szeneBild, dingeIn, dingBild, rollenBild } from '../bilder.js';
// Deutscher Text einer Lektion/eines Schritts (für die Bildauswahl)
const deText = (x) => { const o = []; const lauf = (v, k) => { if (v == null) return; if (Array.isArray(v)) v.forEach((y) => lauf(y, k)); else if (typeof v === 'object') for (const [kk, vv] of Object.entries(v)) { if (['de', 'wort', 'zeilen', 'beispiele', 'items', 'karten', 'schritte', 'rolle'].includes(kk)) lauf(vv, kk); } else if (typeof v === 'string' && ['de', 'wort', 'rolle'].includes(k)) o.push(v); }; lauf(x); return o.join(' \n '); };

// Erklärungssprache: Arabisch, Französisch oder sonst Englisch. Französisch gibt es für die kostenlosen Lektionen
// (content/grundlagen-fr.json: Englisch → Französisch); was dort fehlt (Premium), erscheint auf Arabisch.
const KS = sprache === 'ar' || sprache === 'fr' ? sprache : 'en';
let FR = null;
const spr = (text) => (KS === 'fr' && /[\u0600-\u06FF]/.test(String(text)) ? 'ar' : KS);
const istT = (o) => o && typeof o === 'object' && !Array.isArray(o) && typeof o.ar === 'string' && typeof o.en === 'string' && Object.keys(o).every((k) => k === 'ar' || k === 'en');
const w = (o) => {
  if (istT(o)) return KS === 'fr' ? FR?.[o.en] || o.ar : o[KS];
  if (Array.isArray(o)) return o.map(w);
  if (o && typeof o === 'object') {
    const r = {}; for (const [k, v] of Object.entries(o)) r[k] = w(v);
    if (o.typ === 'tabelle') { r._ue = o.zeilen.map((z) => z.map(istT)); r._kopfUe = o.kopf.map(istT); }
    return r;
  }
  return o;
};
// Im arabischen Text eingebettete deutsche Wörter isolieren, damit die Schreibrichtung stimmt
const LATEIN = /([A-Za-zÄÖÜäöüß„"(][^\u0600-\u06FF،؛؟«»]*[A-Za-zÄÖÜäöüß0-9.!?“")…])/g;
const mix = (text) => (spr(text) !== 'ar' ? String(text) : String(text).split(LATEIN).map((t, i) => (i % 2 ? h('bdi', { lang: 'de', dir: 'ltr' }, t) : t)));
const ue = (text, cls = '') => h('span', { class: 'gl-ue ' + cls, lang: spr(text), dir: spr(text) === 'ar' ? 'rtl' : 'ltr' }, mix(text));
const absaetze = (text) => String(text).split('\n').map((z) => h('p', spr(z) === KS ? { lang: KS } : { lang: 'ar', dir: 'rtl' }, mix(z)));

let kurs = null, voll = false;
// Frei: content/grundlagen.json (Premium-Module dort nur mit Titel). Mit Premium kommen die vollständigen Module
// und der Abschlusstest vom Bezahldienst dazu (content/grundlagen-premium.json).
async function laden() {
  ladeAufnahmen(); // Verzeichnis der Aufnahmen schon jetzt holen, damit der erste Buchstabe sofort klingt (iPhone erlaubt Ton nur kurz nach dem Tippen)
  if (KS === 'fr' && !FR) { try { FR = await ladeJson('content/grundlagen-fr.json'); } catch (e) { console.warn(e); } }
  if (!kurs) kurs = w(await ladeJson('content/grundlagen.json'));
  if (!voll && premium()) {
    try {
      const p = w(await ladeJson('content/grundlagen-premium.json')), m = new Map(p.module.map((x) => [x.id, x]));
      kurs = { ...kurs, module: kurs.module.map((x) => m.get(x.id) || x), abschluss: p.abschluss };
      voll = true;
    } catch (e) { if (!e?.premium) console.warn(e); }
  }
  return kurs;
}
const alleLektionen = () => kurs.module.flatMap((m) => m.lektionen.map((l) => ({ ...l, modul: m })));
const stand = (id) => (store.s.grundlagen ||= {})[id] || null;
const bestanden = (id) => (stand(id)?.best || 0) >= 0.8;
// Kostenlos: Module mit kostenlos=true. Premium: alles andere. Ob ein Konto Premium hat, sagt der Bezahldienst
// (Zahlung, Besitzer oder Aktion „alles frei“) – das Flag hier steuert nur die Anzeige.
export const premium = () => !!auth.aktuell() && !auth.aktuell().gast && !!(store.s.profile.premium || store.s.profile.besitzer);
// Ein Premium-Modul ist erst offen, wenn sein Inhalt wirklich geladen ist
const frei = (m) => !!m.kostenlos || (premium() && !m.premium);
const badge = (m) => (m.kostenlos ? h('span', { class: 'gl-gratis' }, 'Kostenlos') : h('span', { class: 'gl-premium' }, '🔒 Premium'));
const premiumSchalter = () => {
  const k = auth.aktuell();
  if (store.s.profile.besitzer) return h('p', { class: 'klein gl-besitzer' }, '✔ Besitzer-Zugang: alles freigeschaltet. ', h('a', { href: '#/besitzer' }, 'Verwalten'));
  if (premium()) return h('p', { class: 'klein gl-besitzer' }, '✔ Premium ist für dein Konto freigeschaltet.');
  if (!k || k.gast) return h('p', { class: 'klein gl-besitzer' }, 'Premium gibt es nur mit einem Konto. ', h('a', { href: '#/registrieren' }, 'Konto erstellen'));
  return h('p', { class: 'klein gl-besitzer' }, 'Premium ist für dein Konto noch nicht freigeschaltet. ', h('a', { href: '#/premium' }, 'Premium ansehen'));
};

// Langsam-Modus für alle Tonknöpfe
let langsam = false;
const sag = (text) => { stopSpeak(); return speak(text, langsam ? { rate: 0.65 } : {}); };
const tonKnopf = (text, label = 'Anhören') => h('button', { type: 'button', class: 'gl-ton', 'aria-label': `${label}: ${text}`, onclick: (e) => { e.stopPropagation(); sag(text); } }, '🔊');
const langsamSchalter = () => h('label', { class: 'gl-langsam' }, h('input', { type: 'checkbox', checked: langsam, onchange: (e) => { langsam = e.target.checked; } }), ' 🐢 Langsam sprechen');

// ---------------- Kursübersicht ----------------
export async function grundlagen(seite) {
  try { await laden(); } catch { seite.append(fehlt('Der Grundkurs konnte nicht geladen werden.')); return; }
  const ls = alleLektionen(), fertig = ls.filter((l) => bestanden(l.id)).length;
  const naechste = ls.find((l) => !bestanden(l.id)) || ls[0];
  const t = store.s.pruefung['grundlagen-test'];
  seite.append(
    kruemel(['Deutsch lernen', '#/lernen'], ['Grundkurs']),
    h('header', { class: 'gl-kopf mit-titelbild' }, themaBild('grundkurs', 'banner', 'gl-kopf-bild'),
      h('span', { class: 'gl-gratis' }, 'Erste Module kostenlos'),
      h('h1', {}, kurs.titel), h('p', { lang: KS, dir: 'auto' }, kurs.untertitel),
      h('div', { class: 'gl-gesamt' }, bar(fertig / ls.length, 'Fortschritt im Grundkurs'), h('span', {}, `${fertig} von ${ls.length} Lektionen geschafft`)),
      h('div', { class: 'knopfreihe' }, h('a', { class: 'btn gross', href: `#/grundlagen/${naechste.id}` }, fertig ? '▶ Weiterlernen' : '▶ Jetzt starten'))),
  );
  let nr = 0; const bx = bildKontext('grundkurs');
  kurs.module.forEach((m, mi) => {
    seite.append(h('section', { class: 'gl-modul' },
      h('div', { class: 'gl-modul-kopf' }, themaBild('gl-' + m.id, 'kachel', 'gl-modul-bild'), h('div', {},
        h('h2', {}, h('span', { 'aria-hidden': 'true' }, m.icon + ' '), `Modul ${mi + 1}: `, h('span', { lang: KS }, m.titel), ' ', badge(m)),
        h('p', { class: 'klein' }, `${m.lektionen.filter((l) => bestanden(l.id)).length} von ${m.lektionen.length} Lektionen geschafft`), bar(m.lektionen.filter((l) => bestanden(l.id)).length / m.lektionen.length, 'Fortschritt'))),
      h('div', { class: 'gitter gl-gitter' }, m.lektionen.map((l) => {
        nr++; const s = stand(l.id);
        const bild = themaBild(l.id);
        return h('a', { class: 'kachel gl-kachel mit-bild' + (bestanden(l.id) ? ' fertig' : '') + (frei(m) ? '' : ' gesperrt'), href: `#/grundlagen/${l.id}` }, bild,
          h('span', { class: 'gl-nr' }, bestanden(l.id) ? '✔' : frei(m) ? nr : '🔒'),
          h('h3', { lang: KS }, l.titel), h('p', { class: 'klein', lang: KS, dir: 'auto' }, l.ziel),
          h('p', { class: 'klein gl-meta' }, `ca. ${l.dauer} Min.`, s ? ` · Mini-Test: ${pct(s.best)} %` : ''));
      }))));
  });
  seite.append(h('section', { class: 'karte-box gl-abschluss' },
    h('h2', {}, '🎓 ', h('span', { lang: KS }, kurs.abschluss?.titel || 'Abschlusstest')),
    kurs.abschluss?.hinweis ? h('p', { lang: KS, dir: 'auto' }, kurs.abschluss.hinweis) : null,
    t ? h('p', { class: t.bestanden ? 'bestanden' : 'offen' }, t.bestanden ? `✔ Bestanden – Bestwert ${pct(t.best)} %` : `Noch offen – Bestwert ${pct(t.best)} %`) : null,
    h('a', { class: 'btn', href: '#/grundlagen/test' }, premium() ? 'Abschlusstest starten' : '🔒 Abschlusstest (Premium)')), premiumSchalter());
}

function gesperrt(seite, zurueck) {
  seite.append(h('section', { class: 'karte-box gl-sperre' },
    h('h1', {}, '🔒 Premium'),
    h('p', {}, 'Diese Lektion gehört zum Premium-Bereich. Kostenlos sind die Module Alphabet, Zahlen, Aussprache und Erste Wörter.'),
    h('div', { class: 'knopfreihe' }, h('a', { class: 'btn', href: '#/premium' }, 'Premium ansehen'), h('a', { class: 'btn sek', href: '#/grundlagen' }, 'Zur Kursübersicht'), zurueck ? h('a', { class: 'btn sek', href: zurueck }, 'Vorherige Lektion') : null),
    premiumSchalter()));
}

// ---------------- Lernschritte ----------------
function schritt(s, i, bx) {
  const box = h('section', { class: 'karte-box gl-schritt gl-' + s.typ });
  const kopf = h('h2', {}, h('span', { class: 'gl-schritt-nr' }, i + 1), h('span', { lang: KS }, s.titel));
  const art = { erklaerung, kacheln, tabelle, karten, dialog, tipp }[s.typ];
  // Erklärungen, Tipps, Tabellen und Dialoge: Text und Bild nebeneinander (Kacheln und Karten haben ihre Bilder in sich)
  if (['erklaerung', 'tipp', 'tabelle', 'dialog'].includes(s.typ)) {
    const innen = h('div', {});
    if (s.text && s.typ !== 'tipp') innen.append(...absaetze(s.text));
    if (art) art(innen, s);
    box.append(kopf, innen);
    return box;
  }
  box.append(kopf);
  if (s.text) box.append(...absaetze(s.text));
  if (art) art(box, s);
  return box;
}
const dingZu = (wort) => (wort ? dingeIn(String(wort).replace(/^(der|die|das)\s+/i, ''))[0] : null);
function erklaerung(box, s) {
  if (s.beispiele) box.append(h('ul', { class: 'gl-beispiele' }, s.beispiele.map((b) => h('li', {},
    tonKnopf(b.laut || b.de), h('strong', { lang: 'de' }, b.de), ue(b.ue)))));
}
function tipp(box, s) { box.append(h('div', { class: 'gl-tippbox' }, h('span', { 'aria-hidden': 'true' }, '💡 '), ...absaetze(s.text))); }
function kacheln(box, s) {
  const detail = h('div', { class: 'gl-detail', 'aria-live': 'polite' });
  const zeige = (k) => {
    const d = !k.farbe ? dingZu(k.wort) : null;
    clear(detail).append(
      d ? dingBild(d, 'gl-detail-bild') : k.farbe ? h('span', { class: 'gl-farbe gross', style: { background: k.farbe } }) : h('span', { class: 'gl-buchstabe', lang: 'de' }, k.gross, k.klein !== k.gross && k.klein.length === 1 ? ' ' + k.klein : ''),
      h('div', {},
        k.bild ? h('p', {}, h('strong', { lang: 'de' }, k.wort), ' = ', ue(k.ue)) : h('p', {}, h('strong', { lang: 'de' }, k.farbe ? k.wort : k.laut), ' – ', ue(k.aussprache)),
        k.bild && k.aussprache !== k.ue ? h('p', { class: 'klein' }, '🗨 ', ue(k.aussprache)) : null,
        k.farbe || k.bild ? null : h('p', {}, h('strong', { lang: 'de' }, k.wort), ' = ', ue(k.ue)),
        k.hinweis ? h('p', { class: 'klein' }, '💡 ', ue(k.hinweis)) : null,
        h('div', { class: 'knopfreihe' }, k.farbe || k.bild ? btn('🔊 Wort', () => sag(k.wort), 'sek') : [btn('🔊 Buchstabe', () => sag(k.laut), 'sek'), btn('🔊 Wort', () => sag(k.wort), 'sek')])));
  };
  const raster = h('div', { class: 'gl-raster', dir: 'ltr' }, s.items.map((k) => h('button', { type: 'button', class: 'gl-kachel-b' + (k.hinweis ? ' wichtig' : ''), lang: 'de',
    onclick: async () => { zeige(k); const zuEnde = await sag(k.laut); if (zuEnde && !k.farbe && !k.bild) sag(k.wort); /* inzwischen woanders getippt? Dann nicht dazwischenreden */ } },
    k.farbe ? h('span', { class: 'gl-farbe', style: { background: k.farbe } }) : dingZu(k.wort) && k.bild ? h('img', { class: 'gl-kachel-bild', src: `bilder/dinge/${dingZu(k.wort)}.webp`, width: 224, height: 224, loading: 'lazy', alt: '' }) : h('span', { class: 'gl-gross' }, k.gross),
    h('span', { class: 'gl-klein' }, k.farbe ? k.wort : k.klein))));
  zeige(s.items[0]);
  box.append(detail, raster);
}
function tabelle(box, s) {
  const tonSp = s.audio == null ? [] : [s.audio].flat();
  // Deutsche Zellen: lang="de", in Ton-Spalten mit 🔊; übersetzte Zellen (aus T(…)) in der Hilfssprache
  const zelle = (c, j, istUe) => (istUe ? h('td', { lang: KS, dir: 'auto' }, c)
    : h('td', { lang: 'de' }, tonSp.includes(j) ? [tonKnopf(c.replace(/\(.*?\)/g, '')), ' ', c] : c));
  box.append(h('div', { class: 'tabelle-scroll' }, h('table', { class: 'gl-tabelle' },
    h('thead', {}, h('tr', {}, s.kopf.map((k, j) => h('th', s._kopfUe[j] ? { lang: KS } : {}, k)))),
    h('tbody', {}, s.zeilen.map((z, zi) => h('tr', {}, z.map((c, j) => zelle(c, j, s._ue[zi][j]))))))));
}
function karten(box, s) {
  let stapel = [...s.karten], i = 0, umgedreht = false, richtung = 'de', gewusst = 0;
  const flaeche = h('div', { class: 'gl-karte', role: 'button', tabindex: 0, 'aria-label': 'Karte umdrehen' });
  const info = h('p', { class: 'klein gl-karten-info' });
  const knoepfe = h('div', { class: 'knopfreihe' });
  const zeichne = () => {
    if (i >= stapel.length) {
      clear(flaeche).append(h('p', { class: 'gl-karte-fertig' }, `🎉 Fertig! ${gewusst} von ${s.karten.length} Karten gewusst.`));
      clear(knoepfe).append(btn('Noch einmal', () => { stapel = [...s.karten].sort(() => Math.random() - 0.5); i = 0; gewusst = 0; zeichne(); }, 'sek'));
      info.textContent = ''; return;
    }
    const k = stapel[i], deVorne = (richtung === 'de') !== umgedreht;
    const d = dingZu(k.de);
    clear(flaeche).append(d ? h('img', { class: 'gl-karte-bild', src: `bilder/dinge/${d}.webp`, width: 224, height: 224, alt: '' }) : null, deVorne ? h('span', { class: 'gl-karte-de', lang: 'de' }, k.de) : ue(k.ue, 'gl-karte-ue'), h('span', { class: 'klein gl-karte-hinweis' }, umgedreht ? '' : 'Tippen zum Umdrehen'));
    flaeche.classList.toggle('umgedreht', umgedreht);
    info.textContent = `Karte ${i + 1} von ${stapel.length}`;
    clear(knoepfe).append(tonKnopf(k.laut || k.de), ...(umgedreht
      ? [btn('✔ Gewusst', () => { gewusst++; i++; umgedreht = false; zeichne(); }), btn('✘ Noch nicht', () => { stapel.push(k); i++; umgedreht = false; zeichne(); }, 'sek')]
      : [btn('Umdrehen', drehe, 'sek')]));
    if (deVorne && !umgedreht) sag(k.laut || k.de);
  };
  const drehe = () => { umgedreht = !umgedreht; zeichne(); };
  flaeche.onclick = drehe;
  flaeche.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); drehe(); } };
  const wahl = h('div', { class: 'tabs gl-richtung', role: 'tablist' },
    ['de', 'ue'].map((r) => h('button', { type: 'button', class: 'tab', role: 'tab', 'aria-selected': String(r === richtung), onclick: (e) => {
      richtung = r; i = 0; umgedreht = false; [...e.currentTarget.parentElement.children].forEach((b) => b.setAttribute('aria-selected', String(b === e.currentTarget))); zeichne(); } },
      r === 'de' ? 'Deutsch zuerst' : 'Bedeutung zuerst')));
  box.append(wahl, flaeche, info, knoepfe);
  // erste Karte ohne automatischen Ton anzeigen
  const k = stapel[0];
  const d0 = dingZu(k.de);
  flaeche.append(d0 ? h('img', { class: 'gl-karte-bild', src: `bilder/dinge/${d0}.webp`, width: 224, height: 224, alt: '' }) : null, h('span', { class: 'gl-karte-de', lang: 'de' }, k.de), h('span', { class: 'klein gl-karte-hinweis' }, 'Tippen zum Umdrehen'));
  info.textContent = `Karte 1 von ${stapel.length}`;
  knoepfe.append(tonKnopf(k.laut || k.de), btn('Umdrehen', drehe, 'sek'));
}
function dialog(box, s) {
  let abbruch = false; const st = steuerung({ onStopp: () => { abbruch = true; } });
  const zeilen = h('div', { class: 'gl-dialog' }, s.zeilen.map((z, j) => h('div', { class: 'gl-zeile' + (j % 2 ? ' rechts' : '') },
    h('span', { class: 'gl-rolle', lang: 'de' }, rollenBild(z.rolle), h('span', {}, z.rolle)),
    h('div', {}, h('p', { lang: 'de' }, h('button', { type: 'button', class: 'gl-ton', 'aria-label': `Anhören: ${z.de}`, onclick: (e) => { e.stopPropagation(); stopSpeak(); speakZeile(s.zeilen.map((x) => ({ rolle: x.rolle, text: x.de })), j, langsam ? { rate: 0.65 } : {}); } }, '🔊'), ' ', z.de), h('p', { class: 'gl-zeile-ue' }, ue(z.ue))))));
  const alle = btn('▶ Ganzen Dialog hören', async () => {
    abbruch = false; resetRollen(); alle.disabled = true; st.an();
    await speakDialog(s.zeilen.map((z) => ({ rolle: z.rolle, text: z.de })), { rate: langsam ? 0.65 : undefined, abbruch: () => abbruch });
    st.aus(); alle.disabled = false;
  }, 'sek');
  const ueKnopf = h('label', { class: 'gl-langsam' }, h('input', { type: 'checkbox', checked: true, onchange: (e) => zeilen.classList.toggle('ohne-ue', !e.target.checked) }), ' Übersetzung zeigen');
  box.append(h('div', { class: 'knopfreihe' }, alle, st.el, ueKnopf), zeilen);
}

// ---------------- Lektionsseite ----------------
export async function grundlagenLektion(seite, p) {
  try { await laden(); } catch { seite.append(fehlt('Der Grundkurs konnte nicht geladen werden.')); return; }
  const ls = alleLektionen(), idx = ls.findIndex((l) => l.id === p.id), l = ls[idx];
  if (!l) { seite.append(fehlt('Diese Lektion gibt es nicht.')); return; }
  if (!frei(l.modul)) { seite.append(kruemel(['Grundkurs', '#/grundlagen'], [`Lektion ${idx + 1}`])); gesperrt(seite, ls[idx - 1] ? `#/grundlagen/${ls[idx - 1].id}` : null); return; }
  const ex = (liste, art) => liste.map((e, i) => ({ ...e, id: `${l.id}:${art}:${i}`, bereich: e.vorlesen ? 'hoeren' : (l.modul.id === 'grammatik' ? 'grammatik' : 'wortschatz'), thema: l.titel }));
  const bx = bildKontext(l.id, deText(l)), held = bx.szene(deText(l));
  seite.append(
    kruemel(['Grundkurs', '#/grundlagen'], [`Lektion ${idx + 1}`]),
    h('header', { class: 'gl-lkopf mit-held' },
      h('div', {}, h('p', { class: 'klein' }, badge(l.modul), ' ', l.modul.icon, ' ', h('span', { lang: KS }, l.modul.titel), ` · Lektion ${idx + 1} von ${ls.length} · ca. ${l.dauer} Min.`),
        h('h1', { lang: KS }, l.titel), h('p', { lang: KS, dir: 'auto' }, l.ziel), langsamSchalter()),
      themaBild(l.id, 'banner', 'gl-held-bild') || szeneBild(held, 'gl-held-bild')),
    ...l.schritte.map((s, i) => schritt(s, i, bx)));
  // Üben
  const uebLauf = h('div', { class: 'gl-lauf' });
  seite.append(h('section', { class: 'karte-box gl-ueben' },
    h('h2', {}, h('span', { class: 'gl-schritt-nr' }, l.schritte.length + 1), 'Üben'),
    h('p', { class: 'klein' }, `${l.uebung.length} Übungen mit Hören, Auswahl, Lücken und Zuordnen. Du bekommst sofort eine Erklärung.`),
    h('div', { class: 'knopfreihe' }, btn('▶ Übungen starten', (e) => { e.currentTarget.parentElement.remove(); runExercises(uebLauf, { titel: 'Üben', uebungen: ex(l.uebung, 'u'), onFertig: (r) => { const s = (store.s.grundlagen ||= {})[l.id] ||= { best: 0 }; s.uebung = Math.max(s.uebung || 0, r.quote); store.save(); } }); }, 'gross')),
    uebLauf));
  // Mini-Test
  const s0 = stand(l.id), testLauf = h('div', { class: 'gl-lauf' });
  const status = h('p', { class: s0 && bestanden(l.id) ? 'bestanden' : 'offen' }, s0 ? (bestanden(l.id) ? `✔ Bestanden – Bestwert ${pct(s0.best)} %` : `Noch offen – Bestwert ${pct(s0.best)} %`) : '');
  seite.append(h('section', { class: 'karte-box gl-minitest' },
    h('h2', {}, h('span', { class: 'gl-schritt-nr' }, l.schritte.length + 2), '📝 Mini-Test'),
    h('p', { class: 'klein' }, `${l.test.length} neue Aufgaben. Ab 80 % ist die Lektion geschafft.`), status,
    h('div', { class: 'knopfreihe' }, btn('Mini-Test starten', (e) => { e.currentTarget.parentElement.remove(); runExercises(testLauf, { titel: 'Mini-Test', uebungen: ex(l.test, 't'), bestehen: true, onFertig: (r) => {
      const s = (store.s.grundlagen ||= {})[l.id] ||= { best: 0 }; s.best = Math.max(s.best, r.quote); s.datum = new Date().toISOString().slice(0, 10); store.addXP(r.quote >= 0.8 ? 30 : 5); store.save();
    } }); }, 'gross')),
    testLauf));
  const vor = ls[idx - 1], nach = ls[idx + 1];
  seite.append(h('div', { class: 'knopfreihe kb-weiter' },
    vor ? h('a', { class: 'btn sek', href: `#/grundlagen/${vor.id}` }, '← Vorherige Lektion') : h('a', { class: 'btn sek', href: '#/grundlagen' }, 'Zur Kursübersicht'),
    nach ? h('a', { class: 'btn', href: `#/grundlagen/${nach.id}` }, 'Nächste Lektion →') : h('a', { class: 'btn', href: '#/grundlagen/test' }, 'Zum Abschlusstest →')));
  return () => stopSpeak();
}

// ---------------- Abschlusstest ----------------
export async function grundlagenTest(seite) {
  try { await laden(); } catch { seite.append(fehlt('Der Grundkurs konnte nicht geladen werden.')); return; }
  if (!premium()) { seite.append(kruemel(['Grundkurs', '#/grundlagen'], ['Abschlusstest'])); gesperrt(seite, null); return; }
  const P = structuredClone(kurs.abschluss);
  P.teile.forEach((t) => t.abschnitte.forEach((a, ai) => a.uebungen.forEach((e, i) => { e.id = `gl-abschluss:${t.id}:${ai}:${i}`; e.bereich = t.id; e.thema = t.titel; })));
  seite.append(kruemel(['Grundkurs', '#/grundlagen'], ['Abschlusstest']));
  const root = h('div', { class: 'gl-pruefung' }); seite.append(root);
  return runPruefung(root, P, { zurueck: '#/grundlagen' });
}
