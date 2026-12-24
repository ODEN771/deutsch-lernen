// Öffentliche Startseite und Anmeldung (für Besucher ohne Konto)
import { h, clear, toast, ar } from '../ui.js';
import { ladeIndex } from '../content.js';
import { auth, AuthFehler, staerke } from '../auth.js';
import { foto } from '../fotos.js';

const logo = (href = '#/') => h('a', { class: 'logo lp-logo', href }, h('span', { class: 'logo-bild', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('span', { class: 'logo-text' }, h('b', {}, 'Deutsch'), h('small', { class: 'logo-stufen' }, h('span', {}, 'STEP'), h('span', {}, 'BY'), h('span', {}, 'STEP'))));
const MUSTER = '<svg viewBox="0 0 600 600" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor"><g stroke-opacity=".10"><circle cx="430" cy="150" r="260"/><circle cx="430" cy="150" r="190"/><circle cx="430" cy="150" r="120"/><circle cx="430" cy="150" r="56"/></g><g stroke-opacity=".5" stroke-width="1.4"><path d="M0 560h110v-70h110v-70h110v-70h110v-70h160"/></g><g class="lp-gold" stroke-width="2.6" stroke-linecap="round"><path d="M30 540c60-4 62-66 132-70s62-66 118-70 62-66 116-70 70-58 128-68"/></g></svg>';

// kleine Vorschau der App im Kopfbereich (nur Dekoration)
function vorschau() {
  const zeile = (name, w) => h('div', { class: 'lp-vz' }, h('span', {}, name), h('i', {}, h('b', { style: { width: w + '%' } })), h('em', {}, w + ' %'));
  return h('div', { class: 'lp-vorschau', 'aria-hidden': 'true' },
    h('div', { class: 'lp-karte lp-k1' }, h('p', { class: 'lp-kopfzeile' }, 'B1 · Lektion 3'), h('h3', {}, 'Stadt erleben'),
      zeile('Grammatik', 100), zeile('Wortschatz', 82), zeile('Lesen', 64), zeile('Hören', 45), h('div', { class: 'lp-knopf' }, 'Weiterlernen')),
    h('div', { class: 'lp-karte lp-k2' }, h('p', { class: 'lp-kopfzeile' }, 'Wort des Tages'), h('h3', {}, 'die Erfahrung, -en'), h('p', { class: 'lp-ar', lang: 'ar', dir: 'rtl' }, 'التجربة · الخبرة'), h('p', { class: 'lp-bsp' }, '„Ich habe gute Erfahrungen gemacht.“')),
    h('div', { class: 'lp-karte lp-k3' }, h('strong', {}, '7'), h('span', {}, 'Tage Lernserie')),
    h('div', { class: 'lp-karte lp-k4' }, h('span', { class: 'lp-haken' }, '✓'), h('span', {}, 'Richtig! ', h('b', {}, 'weil'), ' + Verb am Ende')));
}

export async function landing(seite) {
  const idx = await ladeIndex();
  const lektionen = idx.niveaus.reduce((a, n) => a + n.lektionen.filter((l) => l.datei).length, 0);
  const zu = (id) => () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  const FUNKTIONEN = [
    ['bloecke', 'Sechs Blöcke pro Lektion', 'Grammatik, Wortschatz, Lesen, Hören, Schreiben und Sprechen – jede Lektion trainiert alle Fertigkeiten und endet mit einem Abschlusstest.'],
    ['kontrolle', 'Antwort sofort geprüft', 'Neun Übungstypen mit direkter Rückmeldung und einer Erklärung, warum eine Antwort richtig oder falsch ist.'],
    ['arabisch', 'Arabisch als Hilfssprache', 'Bedeutungen, Erklärungen und typische Stolpersteine auf Arabisch – zuschaltbar, wenn du sie brauchst.'],
    ['karteikasten', 'Wiederholen mit System', 'Der Karteikasten zeigt dir jeden Tag genau die Wörter, die du gerade zu vergessen beginnst.'],
    ['spiele', 'Acht Lernspiele', 'Artikel, Wortschatz und Rechtschreibung spielerisch festigen – in kurzen Runden zwischendurch.'],
    ['fortschritt', 'Fortschritt im Blick', 'Lernserie, Punkte, Abzeichen und ein Fehlerheft, das deine Schwächen gezielt wieder vorlegt.'],
  ];
  seite.classList.add('lp');
  seite.append(
    h('header', { class: 'lp-held' },
      h('div', { class: 'lp-bild', role: 'img', 'aria-label': 'Ein junger Mann schreibt am Abend an einem Schreibtisch am offenen Fenster; draußen leuchten die Dächer und der Kirchturm einer deutschen Altstadt.' }),
      h('div', { class: 'lp-schleier', 'aria-hidden': 'true' }),
      h('nav', { class: 'lp-top', 'aria-label': 'Seitennavigation' }, logo(),
        h('div', { class: 'lp-links' }, h('button', { type: 'button', onclick: zu('lp-funktionen') }, 'Funktionen'), h('button', { type: 'button', onclick: zu('lp-niveaus') }, 'Niveaus'), h('button', { type: 'button', onclick: zu('lp-ablauf') }, 'So geht’s')),
        h('div', { class: 'lp-konto' }, h('a', { class: 'lp-text', href: '#/anmelden' }, 'Anmelden'), h('a', { class: 'btn', href: '#/registrieren' }, 'Konto erstellen'))),
      h('div', { class: 'lp-held-innen' },
        h('div', { class: 'lp-held-text' },
          h('p', { class: 'lp-zeile' }, 'Deutsch · A1 bis C1 · mit Arabisch als Hilfssprache'),
          h('h1', {}, 'Deutsch lernen. ', h('em', {}, 'Schritt für Schritt'), ' bis C1.'),
          h('p', { class: 'lp-unter' }, `${lektionen} Lektionen mit durchgehender Geschichte, sofortiger Antwortkontrolle und Erklärungen, die auf arabischsprachige Lernende zugeschnitten sind.`),
          h('p', { class: 'lp-unter-ar', lang: 'ar', dir: 'rtl' }, 'تعلَّم الألمانية خطوةً بخطوة، من A1 إلى C1، مع الشرح بالعربية.'),
          h('div', { class: 'knopfreihe' }, h('a', { class: 'btn gross', href: '#/registrieren' }, 'Jetzt starten'), h('a', { class: 'btn sek gross', href: '#/anmelden' }, 'Ich habe ein Konto')),
          h('p', { class: 'lp-klein' }, 'Läuft im Browser · auch offline · auf Handy und Computer')),
        vorschau())),
    h('section', { class: 'lp-zahlen', 'aria-label': 'Die Plattform in Zahlen' }, [[String(lektionen), 'Lektionen'], ['5', 'Niveaus A1–C1'], ['5.000+', 'Wörter mit Beispielsatz'], ['9', 'Übungstypen'], ['8', 'Lernspiele']].map(([z, t]) => h('div', {}, h('strong', {}, z), h('span', {}, t)))),
    h('section', { class: 'lp-abschnitt', id: 'lp-funktionen' }, h('p', { class: 'lp-zeile' }, 'Funktionen'), h('h2', {}, 'Alles, was du zum Lernen brauchst – an einem Ort'),
      h('div', { class: 'lp-gitter' }, FUNKTIONEN.map(([i, t, x]) => h('article', { class: 'lp-merkmal' }, foto('merkmal', i, 'neben', 'lp-motiv'), h('h3', {}, t), h('p', {}, x))))),
    h('section', { class: 'lp-abschnitt lp-duo' },
      h('figure', { class: 'lp-foto' }, h('img', { src: 'bilder/altstadt.jpg', width: 1168, height: 880, loading: 'lazy', alt: 'Illustration: Ein junger Mann mit Rucksack steht auf einem herbstlichen Altstadtplatz und schaut auf Giebelhäuser, einen Kirchturm und eine Straßenbahn.' })),
      h('div', {}, h('p', { class: 'lp-zeile' }, 'Die Geschichte'), h('h2', {}, 'Du lernst nicht allein – du begleitest Karim'),
        h('p', { class: 'lp-einleitung' }, 'Karim kommt aus Damaskus nach Leipzig. Er sucht ein Zimmer, findet Freunde, studiert, arbeitet – und steht am Ende vor der C1-Prüfung. Jede Lektion ist ein Kapitel seines Weges.'),
        h('ul', { class: 'lp-liste' }, ['Dialoge und Texte aus echten Situationen: Amt, Arzt, Uni, Beruf', 'Landeskunde zu jedem Kapitel', 'Wörter und Grammatik genau dann, wenn die Geschichte sie braucht'].map((x) => h('li', {}, x))))),
    h('section', { class: 'lp-abschnitt lp-duo lp-umgekehrt' },
      h('figure', { class: 'lp-foto' }, h('img', { src: 'bilder/schreibtisch.jpg', width: 1168, height: 880, loading: 'lazy', alt: 'Illustration: Ein Schreibtisch von oben mit offenem Heft, Füller, Kopfhörern, Tee, Büchern und einem Handy mit Fortschrittsbalken.' })),
      h('div', {}, h('p', { class: 'lp-zeile' }, 'Dein Lernalltag'), h('h2', {}, 'Zehn Minuten am Tag reichen für den nächsten Schritt'),
        h('p', { class: 'lp-einleitung' }, 'Lies, hör zu, schreib und sprich – am Schreibtisch oder unterwegs auf dem Handy. Die Plattform merkt sich, was du kannst und was du wiederholen solltest.'),
        h('ul', { class: 'lp-liste' }, ['Hörtexte und Wörter zum Anhören, im Tempo deiner Wahl', 'Schreibaufgaben mit Musterlösung zum Vergleichen', 'Funktioniert auch ohne Internet, sobald die Seite einmal geladen ist'].map((x) => h('li', {}, x))))),
    h('section', { class: 'lp-abschnitt lp-ton', id: 'lp-niveaus' }, h('p', { class: 'lp-zeile' }, 'Der Weg'), h('h2', {}, 'Fünf Niveaus, ein roter Faden'),
      h('p', { class: 'lp-einleitung' }, 'Du begleitest Karim von den ersten Wörtern bis zur C1-Prüfung. Jede Lektion baut auf der vorherigen auf.'),
      h('ol', { class: 'lp-weg' }, idx.niveaus.map((n) => h('li', { style: { '--nf': n.farbe } }, foto('niveau', n.id.toLowerCase(), 'neben', 'lp-niveau'), h('span', { class: 'lp-stufe' }, n.id), h('h3', {}, n.titel), h('p', {}, n.beschreibung), h('p', { class: 'lp-klein' }, `${n.lektionen.filter((l) => l.datei).length} Lektionen`))))),
    h('section', { class: 'lp-abschnitt', id: 'lp-ablauf' }, h('p', { class: 'lp-zeile' }, 'So geht’s'), h('h2', {}, 'In drei Schritten loslegen'),
      h('div', { class: 'lp-schritte' }, [['1', 'Konto erstellen', 'Name, E-Mail-Adresse, Passwort – in einer Minute erledigt.'], ['2', 'Niveau finden', 'Der Einstufungstest zeigt dir, bei welcher Lektion du am besten einsteigst.'], ['3', 'Täglich zehn Minuten', 'Setz dir ein Tagesziel. Die Startseite zeigt dir fällige Wörter und deine nächste Lektion.']].map(([n, t, x]) => h('div', { class: 'lp-schritt' }, foto('schritt', n, 'neben'), h('span', { class: 'lp-nr', 'aria-hidden': 'true' }, n), h('h3', {}, t), h('p', {}, x))))),
    h('section', { class: 'lp-schluss' }, h('div', { class: 'lp-muster', 'aria-hidden': 'true', html: MUSTER }), h('h2', {}, 'Dein nächster Satz auf Deutsch beginnt heute.'), h('p', {}, ar('ابدأ اليوم – عشر دقائق تكفي.')),
      h('div', { class: 'knopfreihe' }, h('a', { class: 'btn gross', href: '#/registrieren' }, 'Konto erstellen'), h('a', { class: 'btn sek gross', href: '#/anmelden' }, 'Anmelden'))),
    h('footer', { class: 'lp-fuss' }, logo(), h('p', {}, 'Mit Konto wird dein Lernstand sicher online gespeichert. Ohne Konto bleibt er nur auf diesem Gerät.'), h('button', { type: 'button', class: 'lp-text', onclick: () => { auth.alsGast(); location.hash = '#/'; } }, 'Ohne Konto ausprobieren')));
}

// ---------- Anmelden / Registrieren ----------
function feld(id, label, attrs, hinweis) {
  const eingabe = h('input', { id, name: id, class: 'eingabe', required: true, ...attrs });
  const fehler = h('p', { class: 'auth-fehler', id: id + '-fehler', role: 'alert', hidden: true });
  eingabe.setAttribute('aria-describedby', id + '-fehler');
  const kiste = h('div', { class: 'auth-feld' }, h('label', { for: id }, label), eingabe, hinweis || null, fehler);
  if (attrs.type === 'password') {
    const knopf = h('button', { type: 'button', class: 'auth-zeigen', 'aria-label': 'Passwort anzeigen', 'aria-pressed': 'false', onclick: () => { const z = eingabe.type === 'password'; eingabe.type = z ? 'text' : 'password'; knopf.textContent = z ? 'Verbergen' : 'Anzeigen'; knopf.setAttribute('aria-pressed', String(z)); } }, 'Anzeigen');
    eingabe.after(knopf); kiste.classList.add('mit-knopf');
  }
  return { kiste, eingabe, zeige(text) { fehler.textContent = text || ''; fehler.hidden = !text; eingabe.setAttribute('aria-invalid', String(!!text)); } };
}
function rahmen(seite, titel, unter, inhalt) {
  seite.classList.add('auth');
  seite.append(
    h('aside', { class: 'auth-bild' + (location.hash.startsWith('#/registrieren') ? ' auth-foto' : '') }, h('div', { class: 'lp-muster', 'aria-hidden': 'true', html: MUSTER }), logo(),
      h('blockquote', {}, h('p', {}, '„Mit jeder neu gelernten Sprache erwirbst du eine neue Seele.“'), h('footer', {}, 'Sprichwort')),
      h('ul', {}, ['Eigener Lernstand für jedes Konto', 'Fortschritt, Lernserie und Fehlerheft bleiben erhalten', 'Von A1 bis C1 in einer durchgehenden Geschichte'].map((x) => h('li', {}, x)))),
    h('div', { class: 'auth-seite' }, h('div', { class: 'auth-mobil' }, logo()), h('div', { class: 'auth-karte' }, h('h1', {}, titel), h('p', { class: 'auth-unter' }, unter), inhalt),
      h('p', { class: 'auth-hinweis' }, 'Dein Konto und dein Lernstand werden sicher gespeichert und sind auf allen deinen Geräten verfügbar.')));
}
const nachAnmeldung = (q) => { location.hash = '#/' + (q.weiter && !/^(anmelden|registrieren)/.test(q.weiter) ? q.weiter : ''); };

export async function anmelden(seite, p, q) {
  const mail = feld('email', 'E-Mail-Adresse', { type: 'email', autocomplete: 'username', inputmode: 'email', placeholder: 'name@beispiel.de' });
  const pw = feld('passwort', 'Passwort', { type: 'password', autocomplete: 'current-password' });
  const merken = h('input', { type: 'checkbox', id: 'merken', checked: true });
  const senden = h('button', { class: 'btn gross auth-senden', type: 'submit' }, 'Anmelden');
  const vergessen = h('div', { class: 'auth-vergessen', hidden: true }, h('p', {}, 'Wir schicken dir eine E-Mail mit einem Link, mit dem du ein neues Passwort festlegst.'),
    h('button', { type: 'button', class: 'btn sek', onclick: async (e) => { const b = e.currentTarget; mail.zeige(); b.disabled = true; try { await auth.passwortVergessen(mail.eingabe.value); toast('E-Mail gesendet. Schau auch im Spam-Ordner nach.'); } catch (x) { mail.zeige(x.message); } b.disabled = false; } }, 'Link zum Zurücksetzen senden'));
  const form = h('form', { class: 'auth-form', novalidate: true, onsubmit: async (e) => {
    e.preventDefault(); mail.zeige(); pw.zeige(); senden.disabled = true;
    try { await auth.anmelden(mail.eingabe.value, pw.eingabe.value, merken.checked); nachAnmeldung(q); }
    catch (x) { if (!(x instanceof AuthFehler)) console.error(x); pw.zeige(x instanceof AuthFehler ? x.message : 'Die Anmeldung hat nicht geklappt. Bitte versuch es noch einmal.'); pw.eingabe.focus(); pw.eingabe.select(); }
    senden.disabled = false;
  } }, mail.kiste, pw.kiste,
    h('div', { class: 'auth-reihe' }, h('label', { class: 'auth-merken' }, merken, ' Angemeldet bleiben'), h('button', { type: 'button', class: 'lp-text', onclick: () => { vergessen.hidden = !vergessen.hidden; } }, 'Passwort vergessen?')),
    vergessen, senden,
    h('p', { class: 'auth-wechsel' }, 'Noch kein Konto? ', h('a', { href: '#/registrieren' + (q.weiter ? '?weiter=' + encodeURIComponent(q.weiter) : '') }, 'Jetzt erstellen')),
    h('p', { class: 'auth-wechsel' }, h('a', { href: '#/' }, '← Zur Startseite')));
  rahmen(seite, 'Willkommen zurück', 'Melde dich an und lerne dort weiter, wo du aufgehört hast – auf jedem Gerät.', form);
  setTimeout(() => mail.eingabe.focus(), 0);
}

export async function registrieren(seite, p, q) {
  const name = feld('name', 'Dein Name', { type: 'text', autocomplete: 'name', maxlength: 40 });
  const mail = feld('email', 'E-Mail-Adresse', { type: 'email', autocomplete: 'username', inputmode: 'email', placeholder: 'name@beispiel.de' });
  const balken = h('div', { class: 'auth-staerke', 'aria-hidden': 'true' }, [1, 2, 3, 4].map(() => h('i')));
  const wort = h('span', { class: 'auth-staerke-text', 'aria-live': 'polite' }, 'Mindestens 8 Zeichen');
  const pw = feld('passwort', 'Passwort', { type: 'password', autocomplete: 'new-password', minlength: 8 }, h('div', { class: 'auth-staerke-zeile' }, balken, wort));
  const pw2 = feld('passwort2', 'Passwort wiederholen', { type: 'password', autocomplete: 'new-password' });
  pw.eingabe.addEventListener('input', () => { const s = staerke(pw.eingabe.value); balken.dataset.s = s; wort.textContent = !pw.eingabe.value ? 'Mindestens 8 Zeichen' : pw.eingabe.value.length < 8 ? `Noch ${8 - pw.eingabe.value.length} Zeichen` : ['Schwach', 'Schwach', 'In Ordnung', 'Gut', 'Sehr gut'][s]; });
  const merken = h('input', { type: 'checkbox', id: 'merken', checked: true });
  const senden = h('button', { class: 'btn gross auth-senden', type: 'submit' }, 'Konto erstellen');
  const felder = { name, email: mail, passwort: pw };
  const form = h('form', { class: 'auth-form', novalidate: true, onsubmit: async (e) => {
    e.preventDefault(); [name, mail, pw, pw2].forEach((f) => f.zeige());
    if (pw.eingabe.value !== pw2.eingabe.value) { pw2.zeige('Die beiden Passwörter sind nicht gleich.'); pw2.eingabe.focus(); return; }
    senden.disabled = true;
    try {
      const r = await auth.registrieren({ name: name.eingabe.value, email: mail.eingabe.value, passwort: pw.eingabe.value, merken: merken.checked });
      toast(r.uebernommen ? 'Konto erstellt. Dein bisheriger Lernstand wurde übernommen.' : 'Konto erstellt. Willkommen!');
      nachAnmeldung(q);
    } catch (x) { const f = felder[x.feld] || pw; if (!(x instanceof AuthFehler)) console.error(x); f.zeige(x instanceof AuthFehler ? x.message : 'Das Konto konnte nicht erstellt werden. Bitte versuch es noch einmal.'); f.eingabe.focus(); }
    senden.disabled = false;
  } }, name.kiste, mail.kiste, pw.kiste, pw2.kiste, h('div', { class: 'auth-reihe' }, h('label', { class: 'auth-merken' }, merken, ' Auf diesem Gerät angemeldet bleiben')), senden,
    h('p', { class: 'auth-wechsel' }, 'Schon ein Konto? ', h('a', { href: '#/anmelden' + (q.weiter ? '?weiter=' + encodeURIComponent(q.weiter) : '') }, 'Anmelden')),
    h('p', { class: 'auth-wechsel' }, h('a', { href: '#/' }, '← Zur Startseite')));
  rahmen(seite, 'Konto erstellen', 'In einer Minute startklar – dein Lernstand gehört dann nur dir.', form);
  setTimeout(() => name.eingabe.focus(), 0);
}

// ---------- Link aus der E-Mail: neues Passwort festlegen (in der gewählten Sprache) ----------
export async function passwortNeu(seite) {
  let aktion = null;
  try { aktion = JSON.parse(sessionStorage.getItem('dl-aktion') || 'null'); } catch { /* egal */ }
  const inhalt = h('div', { class: 'auth-form' });
  const zurAnmeldung = (text = 'Zur Anmeldung') => h('a', { class: 'btn gross auth-senden', href: '#/anmelden' }, text);
  const fertig = (titel, text) => { clear(inhalt).append(h('div', { class: 'auth-erfolg', role: 'status' }, h('p', { class: 'auth-erfolg-titel' }, '✔ ', h('span', {}, titel)), h('p', {}, text)), zurAnmeldung('Jetzt anmelden')); };
  const fehlerAnzeigen = (text) => { clear(inhalt).append(h('p', { class: 'auth-fehler', role: 'alert' }, text),
    h('p', { class: 'klein' }, 'Auf der Anmeldeseite findest du unter „Passwort vergessen?“ einen neuen Link.'), zurAnmeldung()); };
  rahmen(seite, 'Neues Passwort festlegen', 'Wähle ein neues Passwort für dein Konto.', inhalt);

  if (!aktion?.code) { fehlerAnzeigen('Dieser Link ist ungültig oder unvollständig.'); return; }
  if (aktion.mode !== 'resetPassword') { // E-Mail bestätigen / E-Mail-Änderung rückgängig
    inhalt.append(h('p', { class: 'klein' }, 'Einen Moment …'));
    try {
      await auth.aktionAnwenden(aktion.code); sessionStorage.removeItem('dl-aktion');
      fertig(aktion.mode === 'verifyEmail' ? 'E-Mail-Adresse bestätigt.' : 'Erledigt.', aktion.mode === 'verifyEmail' ? 'Danke! Du kannst dich jetzt anmelden.' : 'Deine E-Mail-Adresse wurde zurückgesetzt. Ändere zur Sicherheit auch dein Passwort.');
    } catch (x) { fehlerAnzeigen(x.message); }
    return;
  }

  inhalt.append(h('p', { class: 'klein' }, 'Link wird geprüft …'));
  let email;
  try { email = await auth.resetCodePruefen(aktion.code); } catch (x) { fehlerAnzeigen(x.message); return; }

  const neu = feld('neu', 'Neues Passwort', { type: 'password', autocomplete: 'new-password', minlength: 8, placeholder: 'Mindestens 8 Zeichen' });
  const noch = feld('noch', 'Neues Passwort wiederholen', { type: 'password', autocomplete: 'new-password', placeholder: 'Noch einmal eingeben' });
  const senden = h('button', { class: 'btn gross auth-senden', type: 'submit' }, 'Passwort speichern');
  const form = h('form', { class: 'auth-form', novalidate: true, onsubmit: async (e) => {
    e.preventDefault(); neu.zeige(); noch.zeige();
    if (neu.eingabe.value.length < 8) { neu.zeige('Das neue Passwort braucht mindestens 8 Zeichen.'); neu.eingabe.focus(); return; }
    if (neu.eingabe.value !== noch.eingabe.value) { noch.zeige('Die beiden Passwörter sind nicht gleich.'); noch.eingabe.focus(); return; }
    senden.disabled = true;
    try {
      await auth.resetAbschliessen(aktion.code, neu.eingabe.value);
      sessionStorage.removeItem('dl-aktion');
      fertig('Dein Passwort wurde geändert.', 'Melde dich jetzt mit deinem neuen Passwort an.');
    } catch (x) {
      if (x?.feld === 'code') fehlerAnzeigen(x.message); else neu.zeige(x?.message || 'Das hat nicht geklappt. Bitte versuch es noch einmal.');
    }
    senden.disabled = false;
  } },
    h('p', { class: 'klein' }, 'Konto: ', h('strong', { 'data-kein-i18n': '' }, email)),
    neu.kiste, noch.kiste, senden);
  clear(inhalt).append(form);
  setTimeout(() => neu.eingabe.focus(), 0);
}
