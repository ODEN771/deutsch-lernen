import { SPRACHEN, sprache, setSprache } from '../i18n.js';
import { bandKopf } from '../fotos.js';
import { h, clear, btn, bar, pct, dayKey, toast } from '../ui.js';
import { auth, ANBIETER_NAME, istRelay } from '../auth.js';
import { anbieterBekannt, anbieterLaden } from '../cloud.js';
import { AVATARE, avatarId, avatarBild } from '../avatars.js';
import { rahmenWahl } from './motiv.js';
import { themaWahl } from '../themes.js';
import { store, ABZEICHEN } from '../storage.js';
import { ladeIndex } from '../content.js';
import { BEREICHE } from '../exercise.js';
import { deutscheStimmen, setStimme, speak, stimmenWert, tonHilfe } from '../audio.js';
import * as neuro from '../neuro.js';
import * as konserve from '../konserve.js';
import { SPIELE } from './home.js';

const zeit = (sek) => (sek >= 3600 ? `${Math.floor(sek / 3600)} Std. ${Math.round((sek % 3600) / 60)} Min.` : `${Math.round(sek / 60)} Min.`);
export async function fortschritt(seite) {
  const idx = await ladeIndex(), s = store.s;
  const tage = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return { d, t: s.tage[dayKey(d)] || { sek: 0, xp: 0 } }; });
  const maxSek = Math.max(60, ...tage.map((x) => x.t.sek));
  seite.append(bandKopf('fortschritt', h('h1', {}, '📈 Mein Lernfortschritt')), h('div', { class: 'knopfreihe' }, h('a', { class: 'btn sek', href: '#/pfad' }, '🗺️ Mein Lernpfad'), h('a', { class: 'btn sek', href: '#/urkunde' }, '📜 Meine Lernurkunde')), h('div', { class: 'gitter klein-gitter' },
    h('div', { class: 'kachel' }, h('span', { class: 'icon' }, '⭐'), h('h3', {}, `${s.xp} Punkte`)), h('div', { class: 'kachel' }, h('span', { class: 'icon' }, '🔥'), h('h3', {}, `${store.streakAktuell()} Tage Serie`)),
    h('div', { class: 'kachel' }, h('span', { class: 'icon' }, '⏱️'), h('h3', {}, zeit(store.lernzeit())), h('p', { class: 'klein' }, 'Lernzeit gesamt')), h('div', { class: 'kachel' }, h('span', { class: 'icon' }, '🗂️'), h('h3', {}, `${Object.keys(s.srs).length} Wörter`), h('p', { class: 'klein' }, 'im Karteikasten'))),
  h('div', { class: 'karte-box' }, h('h2', {}, 'Die letzten 7 Tage'), h('div', { class: 'woche', role: 'img', 'aria-label': 'Lernzeit der letzten sieben Tage: ' + tage.map((x) => `${x.d.toLocaleDateString('de-DE', { weekday: 'long' })} ${Math.round(x.t.sek / 60)} Minuten`).join(', ') },
    tage.map((x) => h('div', { class: 'tag' }, h('span', { class: 'klein' }, `${Math.round(x.t.sek / 60)}′`), h('div', { class: 'saeule', style: { height: Math.max(4, (x.t.sek / maxSek) * 80) + 'px' } }), h('span', { class: 'klein' }, x.d.toLocaleDateString('de-DE', { weekday: 'short' })))))));
  idx.niveaus.filter((n) => n.lektionen.some((l) => l.datei)).forEach((n) => {
    const nt = s.niveaus[n.id];
    seite.append(h('div', { class: 'karte-box' }, h('h2', {}, `${n.symbol} ${n.id} – ${n.titel}`), h('p', { class: nt?.bestanden ? 'bestanden' : 'offen' }, nt ? (nt.bestanden ? `✔ Niveautest bestanden (${pct(nt.best)} %)` : `Niveautest: Bestwert ${pct(nt.best)} %`) : 'Niveautest noch offen'),
      n.lektionen.filter((l) => l.datei).map((l) => { const st = s.lektionen[l.id];
        return h('details', { class: 'lektion-fortschritt' }, h('summary', {}, h('span', {}, `Lektion ${l.nummer}: ${l.titel}`), bar(store.lektionQuote(l.id), 'Fortschritt'), h('span', { class: st?.test?.bestanden ? 'bestanden' : 'offen' }, st?.test?.bestanden ? '✔ bestanden' : 'offen')),
          h('ul', { class: 'bereich-liste' }, Object.entries(BEREICHE).map(([b, [name, icon]]) => { const q = st?.bereiche[b]?.best || 0; return h('li', {}, h('a', { href: `#/lektion/${l.id}/${b}` }, `${icon} ${name}`), bar(q, name), h('span', {}, `${pct(q)} %`)); })),
          h('p', { class: 'klein' }, st?.test ? `Abschlusstest: Bestwert ${pct(st.test.best)} %, zuletzt ${pct(st.test.letzte)} %` : 'Abschlusstest noch nicht versucht')); })));
  });
  const best = Object.entries(s.spiele);
  seite.append(h('div', { class: 'karte-box' }, h('h2', {}, '🎮 Spiele-Bestwerte'), best.length ? h('ul', {}, best.map(([k, v]) => { const [spiel, scope] = k.split(':'); const sp = SPIELE.find((x) => x[0] === spiel); return h('li', {}, `${sp?.[1] || ''} ${sp?.[2] || spiel} (${scope}): `, h('strong', {}, v.text || `${v.punkte ?? 0} Punkte`)); })) : h('p', {}, 'Noch keine Spiele gespielt.')),
    h('div', { class: 'karte-box' }, h('h2', {}, '🏅 Abzeichen'), h('div', { class: 'gitter klein-gitter' }, Object.entries(ABZEICHEN).map(([id, [icon, name, text]]) => h('div', { class: 'kachel abzeichen' + (s.abzeichen[id] ? '' : ' gesperrt') }, h('span', { class: 'icon', 'aria-hidden': 'true' }, s.abzeichen[id] ? icon : '🔒'), h('h3', {}, name), h('p', { class: 'klein' }, text), h('p', { class: 'klein' }, s.abzeichen[id] ? `✔ erhalten am ${s.abzeichen[id]}` : 'noch nicht erreicht'))))));
}

function kontoKarte() {
  const k = auth.aktuell();
  if (!k || k.gast) return h('div', { class: 'karte-box' }, h('h2', {}, 'Mein Konto'), h('p', {}, 'Du lernst gerade als Gast. Mit einem Konto ist dein Lernstand durch ein Passwort geschützt; dein bisheriger Fortschritt wird übernommen.'), h('div', { class: 'knopfreihe' }, h('a', { class: 'btn', href: '#/registrieren' }, 'Konto erstellen'), h('a', { class: 'btn sek', href: '#/anmelden' }, 'Anmelden')));
  const alt = h('input', { class: 'eingabe', type: 'password', autocomplete: 'current-password', 'aria-label': 'Aktuelles Passwort', placeholder: 'Aktuelles Passwort' });
  const neu = h('input', { class: 'eingabe', type: 'password', autocomplete: 'new-password', 'aria-label': 'Neues Passwort', placeholder: 'Neues Passwort (mindestens 8 Zeichen)' });
  const meldung = h('p', { class: 'auth-fehler', role: 'alert', hidden: true });
  const zeige = (t) => { meldung.textContent = t; meldung.hidden = !t; };
  const mitPasswort = k.arten.includes('password');
  // Anmeldearten: Passwort, Google, Apple – was noch fehlt, lässt sich verbinden
  const wege = h('ul', { class: 'konto-wege' });
  const zeichneWege = (an) => wege.replaceChildren(
    ...(mitPasswort ? [h('li', {}, h('span', {}, 'E-Mail und Passwort'), h('span', { class: 'klein' }, '✔ verbunden'))] : []),
    ...Object.entries(ANBIETER_NAME).filter(([id]) => k.arten.includes(id) || an[id]).map(([id, name]) => h('li', {}, h('span', { 'data-kein-i18n': '' }, name), k.arten.includes(id) ? h('span', { class: 'klein' }, '✔ verbunden') : h('a', { class: 'btn sek', href: '#/verbinden' }, 'Verbinden'))));
  zeichneWege(anbieterBekannt()); anbieterLaden().then(zeichneWege);
  return h('div', { class: 'karte-box' }, h('h2', {}, 'Mein Konto'), h('div', { class: 'konto-kopf' }, k.foto && /^https:\/\/[\w.-]+\.googleusercontent\.com\//.test(k.foto) ? h('img', { src: k.foto, alt: '', width: 48, height: 48, referrerpolicy: 'no-referrer', onerror: (e) => e.target.remove() }) : null,
      h('p', {}, h('strong', {}, k.name), h('br'), h('span', { class: 'klein' }, `${istRelay(k.email) ? 'Private Apple-Adresse' : k.email} · Konto seit ${new Date(k.erstellt).toLocaleDateString('de-DE')}`))),
    h('p', {}, h('strong', {}, 'Anmeldung')), wege,
    !mitPasswort ? h('div', {}, h('p', { class: 'klein' }, 'Du kannst zusätzlich ein Passwort festlegen. Wir schicken dir dafür einen Link per E-Mail.'),
      h('div', { class: 'knopfreihe' }, btn('Passwort festlegen', async (e) => { const b = e.currentTarget; b.disabled = true; try { await auth.passwortVergessen(k.email); toast('E-Mail gesendet. Schau auch im Spam-Ordner nach.'); } catch (x) { toast(x.message); } b.disabled = false; }, 'sek'))) : h('form', { class: 'konto-form', onsubmit: async (e) => { e.preventDefault(); zeige(''); try { await auth.passwortAendern(alt.value, neu.value); alt.value = neu.value = ''; toast('Passwort geändert.'); } catch (x) { zeige(x.message); } } },
      h('p', {}, h('strong', {}, 'Passwort ändern')), alt, neu, meldung, h('div', { class: 'knopfreihe' }, h('button', { class: 'btn sek', type: 'submit' }, 'Passwort ändern'))),
    h('div', { class: 'knopfreihe' }, btn('Abmelden', () => { auth.abmelden(); location.hash = '#/'; }, 'sek'),
      btn('Konto löschen', async () => { let pw = ''; if (mitPasswort) { pw = prompt('Konto und ganzen Lernstand endgültig löschen? Gib zur Bestätigung dein Passwort ein.'); if (pw == null) return; } else if (!confirm('Konto und ganzen Lernstand endgültig löschen?')) return; try { await auth.kontoLoeschen(pw); toast('Konto gelöscht.'); location.hash = '#/'; } catch (x) { toast(x.message); } }, 'gefahr')));
}
export async function profil(seite) {
  const idx = await ladeIndex();
  const zeichne = () => {
    const p = store.s.profile; clear(seite);
    const setze = (k, v) => { p[k] = v; store.save(); zeichne(); };
    const schalter = (k, text, hilfe) => h('label', { class: 'schalter' }, h('input', { type: 'checkbox', checked: p[k], onchange: (e) => setze(k, e.target.checked) }), h('span', {}, h('strong', {}, text), hilfe ? h('span', { class: 'klein' }, ' – ' + hilfe) : null));
    const wahl = (k, optionen, label) => h('div', { class: 'tabs', role: 'group', 'aria-label': label }, optionen.map(([v, t]) => h('button', { type: 'button', class: 'tab', 'aria-pressed': String(p[k] === v), onclick: () => setze(k, v) }, t)));
    const datei = h('input', { type: 'file', accept: 'application/json', hidden: true, onchange: async (e) => { try { store.importJSON(await e.target.files[0].text()); toast('Fortschritt importiert.'); zeichne(); } catch { toast('Diese Datei konnte nicht gelesen werden.'); } } });
    seite.append(bandKopf('profil', h('h1', {}, '👤 Mein Profil')),
      h('div', { class: 'karte-box' }, h('label', { for: 'name' }, h('strong', {}, 'Name')), h('input', { id: 'name', class: 'eingabe', type: 'text', value: p.name, maxlength: 40, autocomplete: 'given-name', onchange: (e) => { p.name = e.target.value.trim(); store.save(); } }),
        h('p', {}, h('strong', {}, 'Avatar')), h('div', { class: 'avatar-raster', role: 'group', 'aria-label': 'Avatar wählen' }, Object.entries(AVATARE).map(([a, [n]]) => h('button', { type: 'button', class: 'avatar-wahl', 'aria-pressed': String(avatarId(p.avatar) === a), 'aria-label': `Avatar ${n}`, title: n, onclick: () => setze('avatar', a) }, avatarBild(a)))),
        h('p', {}, h('strong', {}, 'Rahmen für den Avatar'), h('span', { class: 'klein' }, ' – Belohnungen für Stufen, Lernserie und Tagesaufgaben')), rahmenWahl(zeichne),
        h('p', {}, h('strong', {}, 'Mein Niveau')), wahl('niveau', idx.niveaus.map((n) => [n.id, `${n.symbol} ${n.id}`]), 'Niveau'),
        h('p', {}, h('strong', {}, 'Tagesziel')), wahl('tagesziel', [[5, '5 Minuten'], [10, '10 Minuten'], [20, '20 Minuten']], 'Tagesziel'),
        h('p', {}, h('strong', {}, 'Vorlese-Tempo')), wahl('tempo', [[0.75, '0,75×'], [1, '1×'], [1.25, '1,25×']], 'Vorlese-Tempo')),
      stimmenKarte(),
      h('div', { class: 'karte-box' }, h('h2', {}, 'Sprache der Oberfläche'), h('p', { class: 'klein' }, 'Menüs, Erklärungen und Übersetzungen erscheinen in dieser Sprache. Deutsch lernst du in jeder Version.'),
        h('div', { class: 'tabs', role: 'group', 'aria-label': 'Sprache' }, SPRACHEN.map(([id, name]) => h('button', { type: 'button', class: 'tab', lang: id, 'aria-pressed': String(sprache === id), onclick: () => setSprache(id) }, name)))),
      h('div', { class: 'karte-box' }, h('h2', {}, 'Design'), h('p', { class: 'klein' }, 'Wähle ein Design. Du kannst es jederzeit auch oben über das Paletten-Symbol wechseln.'), themaWahl(() => zeichne())),
      h('div', { class: 'karte-box' }, schalter('hilfssprache', 'Hilfssprache Arabisch', 'arabische Bedeutungen anzeigen'), schalter('ton', 'Soundeffekte', 'Töne in Übungen und Spielen'), h('label', { class: 'schalter' }, h('input', { type: 'checkbox', checked: p.animation !== false, onchange: (e) => setze('animation', e.target.checked) }), h('span', {}, h('strong', {}, 'Animationen'), h('span', { class: 'klein' }, ' – Konfetti, Flamme und Bewegungen (aus, wenn dein Gerät „Bewegung reduzieren“ verlangt)')))),
      kontoKarte(),
      h('div', { class: 'karte-box' }, h('h2', {}, 'Meine Daten'), h('p', {}, 'Dein Fortschritt wird nur auf diesem Gerät gespeichert. Mit Export und Import kannst du ihn sichern oder auf ein anderes Gerät mitnehmen.'),
        h('div', { class: 'knopfreihe' }, btn('⬇ Fortschritt exportieren', () => { const a = h('a', { href: URL.createObjectURL(new Blob([store.exportJSON()], { type: 'application/json' })), download: `deutsch-fortschritt-${dayKey()}.json` }); document.body.append(a); a.click(); a.remove(); }, 'sek'),
          btn('⬆ Fortschritt importieren', () => datei.click(), 'sek'), datei, btn('Alles zurücksetzen', () => { if (confirm('Wirklich den ganzen Fortschritt löschen? Das kann man nicht rückgängig machen.')) { store.reset(); zeichne(); } }, 'gefahr'))));
  };
  if (!store.s.profile.niveau) store.s.profile.niveau = 'A1';
  zeichne();
}

// Auswahl der deutschen Vorlesestimme (Stimmen des Geräts/Browsers; die beste wird automatisch gewählt)
// KI-Stimme (läuft im Browser) mit Status, Fortschritt und Schaltern
function kiTeil() {
  const box = h('div', { class: 'ki-stimme' });
  const z = neuro.neuroZustand(), st = z.stand;
  const status = {
    unmoeglich: ['warnung', 'Dieser Browser unterstützt die KI-Stimme nicht – es wird die Gerätestimme genutzt.'],
    aus: ['klein', 'Ausgeschaltet – es wird die Gerätestimme genutzt.'],
    fehlt: ['klein', 'Noch nicht geladen – bis dahin wird die Gerätestimme genutzt.'],
    pruefen: ['klein', 'Wird geprüft …'],
    laedt: ['klein', `Lädt … ${Math.round((z.anteil || 0) * 100)} %`],
    aufwaermen: ['klein', 'Wird vorbereitet …'],
    bereit: ['erfolg', '✅ KI-Stimmen sind aktiv.'],
    fehler: ['warnung', '⚠ Die KI-Stimme konnte nicht gestartet werden – es wird die Gerätestimme genutzt.'],
  }[st] || ['klein', ''];
  const speicher = h('p', { class: 'klein', 'aria-live': 'polite' });
  // Größe und Status des Downloads; fertige Aufnahmen der Kurstexte brauchen keinen Download
  Promise.all([neuro.speicherMB(), konserve.anzahl().catch(() => 0)]).then(([mb, n]) => {
    if (!speicher.isConnected) return;
    speicher.append(h('span', {}, `Download-Größe: ca. ${neuro.GROESSE_MB} MB`), ' · ', h('span', {}, mb ? `Auf diesem Gerät gespeichert: ${mb} MB` : 'Auf diesem Gerät gespeichert: nichts'),
      n ? [' · ', h('span', {}, `Fertige Aufnahmen der Kurstexte: ${n}`)] : null);
  });
  box.append(h('h2', {}, '🎙 KI-Stimmen (beste Qualität)'),
    h('p', { class: 'klein' }, 'Weiche, freundliche Stimmen – Frauen sprechen mit einer Frauenstimme, Männer mit einer Männerstimme. Die Kurstexte sind schon fertig aufgenommen und spielen sofort. Für eigene Texte läuft die KI direkt in deinem Browser – kostenlos und nach dem Laden auch offline. Klappt es auf einem Gerät nicht, wird automatisch die Gerätestimme genutzt.'),
    h('p', { class: status[0] }, status[1]), speicher);
  if (st === 'laedt') box.append(h('progress', { max: 100, value: Math.round((z.anteil || 0) * 100), class: 'ki-balken' }));
  if (st === 'fehler' && z.fehler) box.append(h('p', { class: 'klein', lang: 'en', dir: 'ltr' }, z.fehler));
  box.append(stimmenWahl());
  const knoepfe = [];
  if (st === 'fehlt' || st === 'aus') knoepfe.push(btn(`⬇ KI-Stimmen laden (ca. ${neuro.GROESSE_MB} MB)`, () => neuro.einschalten()));
  if (st === 'fehler') knoepfe.push(btn('↻ Erneut versuchen', () => neuro.einschalten()));
  if (st === 'bereit') knoepfe.push(btn('Ausschalten', () => neuro.ausschalten(), 'sek'));
  if (['bereit', 'aus', 'fehler'].includes(st) && neuro.merk.get()) knoepfe.push(btn('🗑 Download löschen', () => neuro.loeschen(), 'sek'));
  if (knoepfe.length) box.append(h('div', { class: 'knopfreihe' }, ...knoepfe));
  box.append(h('p', { class: 'klein' }, 'Stimmen: Supertonic 3 (Supertone Inc., Lizenz OpenRAIL-M) – computererzeugte Stimmen, keine echten Personen.'));
  return box;
}

// Alle Stimmen anhören; mit ✓ festlegen, welche benutzt werden, und die Erzählstimme wählen
export const STIMMPROBE = { frau: 'Hallo! Schön, dass du da bist. Wie geht es dir heute?', mann: 'Hallo! Schön, dich kennenzulernen. Wie geht es dir?' };
function stimmenWahl() {
  const wrap = h('div', { class: 'ki-wahl' });
  const hinweis = h('p', { class: 'klein warnung', role: 'status', hidden: true }, 'Diese Stimme ist noch nicht geladen. Tippe unten auf „KI-Stimmen laden“.');
  const probe = async (satz, sid) => {
    // erst prüfen, ob es die Stimme gibt (fertige Aufnahme oder geladenes Modell) – sonst würde die Gerätestimme sprechen
    const da = await neuro.clip(satz, sid, 1).catch(() => null);
    hinweis.hidden = !!da;
    if (da) speak(satz, { sid, rate: 1 });
  };
  const zeichne = () => {
    const b = neuro.besetzung();
    const gruppe = (g, titel) => h('div', { class: 'ki-gruppe' }, h('h3', {}, titel),
      ...neuro.KANDIDATEN[g].map((sid) => {
        const an = b[g].includes(sid), info = neuro.STIMMEN[sid];
        return h('div', { class: 'ki-zeile' + (an ? ' an' : '') },
          h('button', { type: 'button', class: 'btn sek', 'aria-label': `Stimme ${info.name} anhören`, onclick: () => probe(STIMMPROBE[g], sid) }, '▶ ', h('span', { 'data-kein-i18n': '' }, info.name)),
          h('span', { class: 'klein ki-art' }, info.art),
          h('label', {}, h('input', { type: 'checkbox', checked: an, onchange: (e) => {
            const neu = e.target.checked ? [...b[g], sid] : b[g].filter((x) => x !== sid);
            if (!neu.length) { e.target.checked = true; return; }
            neuro.setzeBesetzung({ [g]: neu }); zeichne();
          } }), ' benutzen'),
          h('label', {}, h('input', { type: 'radio', name: 'ki-erzaehler', checked: b.erzaehler === sid, onchange: () => { neuro.setzeBesetzung({ erzaehler: sid }); zeichne(); } }), ' Erzählstimme'));
      }));
    clear(wrap).append(h('p', { class: 'klein' }, 'Hör dir die Stimmen an und wähle deine Lieblingsstimmen. Personen im Gespräch bekommen immer eine passende Stimme (Frau/Mann).'),
      gruppe('frau', 'Frauenstimmen'), gruppe('mann', 'Männerstimmen'), hinweis,
      h('p', { class: 'klein' }, 'Die fertigen Aufnahmen der Kurstexte nutzen die vorausgewählten Stimmen. Wählst du andere Stimmen, spricht die KI die Texte neu (dafür müssen die KI-Stimmen geladen sein).'));
  };
  zeichne();
  return wrap;
}

function stimmenKarte() {
  const box = h('div', { class: 'karte-box' });
  const ki = h('div');
  const zeichneKi = () => clear(ki).append(kiTeil());
  zeichneKi();
  const weg = neuro.aufNeuro(() => { if (!box.isConnected) return weg(); zeichneKi(); });
  const geraet = h('div');
  box.append(ki, h('hr'), geraet);
  const zeichne = () => {
    const vs = deutscheStimmen(), gewaehlt = store.s.profile.stimme || '';
    clear(geraet).append(h('h2', {}, '🔊 Gerätestimme'),
      h('p', { class: 'klein' }, 'Die Stimme kommt von deinem Gerät und wird genutzt, wenn die KI-Stimme nicht verfügbar ist. Die natürlichste Stimme wird automatisch gewählt. Tipp: Microsoft Edge hat sehr natürliche deutsche Stimmen (z. B. Katja, Conrad, Amala).'));
    if (!vs.length) { geraet.append(h('p', { class: 'warnung' }, 'Auf diesem Gerät wurde keine deutsche Stimme gefunden. Installiere eine deutsche Sprachausgabe in den Systemeinstellungen oder nutze Chrome oder Edge.'), h('p', { class: 'klein' }, '💡 ', tonHilfe())); return; }
    const sel = h('select', { class: 'eingabe', 'aria-label': 'Stimme wählen', onchange: (e) => { setStimme(e.target.value); speak('Hallo! So klinge ich.', { geraet: true }); } },
      h('option', { value: '', selected: !gewaehlt }, `Automatisch (${vs[0].name})`),
      vs.map((v) => h('option', { value: v.name, selected: v.name === gewaehlt }, `${v.name} · ${v.lang}${stimmenWert(v) >= 40 ? ' ★' : ''}`)));
    geraet.append(sel, h('div', { class: 'knopfreihe' }, btn('▶ Stimme testen', () => speak('Hallo! Ich bin deine Stimme zum Deutschlernen. Wie gefällt dir meine Aussprache?', { geraet: true }), 'sek')),
      h('p', { class: 'klein' }, `${vs.length} deutsche Stimmen gefunden. ★ = besonders natürlich.`), h('p', { class: 'klein' }, '💡 ', tonHilfe()));
  };
  zeichne();
  window.speechSynthesis?.addEventListener?.('voiceschanged', () => { if (box.isConnected) zeichne(); });
  return box;
}
