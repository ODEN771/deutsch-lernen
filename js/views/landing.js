// Öffentliche Startseite und Anmeldung (für Besucher ohne Konto)
import { melde } from '../messung.js';
import { h, clear, toast, ar } from '../ui.js';
import { ladeIndex } from '../content.js';
import { auth, AuthFehler, staerke, ANBIETER_NAME } from '../auth.js';
import { anbieterBekannt, anbieterLaden } from '../cloud.js';
import { sprache } from '../i18n.js';
import { foto } from '../fotos.js';
import { logo as logoLink } from '../logo.js';

const logo = (href = '#/') => logoLink(href, 'lp-logo');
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
      h('figure', { class: 'lp-foto' }, h('img', { src: 'bilder/altstadt.webp', srcset: 'bilder/altstadt-k.webp 900w, bilder/altstadt.webp 1168w', sizes: '(min-width: 921px) 46vw, 92vw', width: 1168, height: 880, loading: 'lazy', alt: 'Illustration: Ein junger Mann mit Rucksack steht auf einem herbstlichen Altstadtplatz und schaut auf Giebelhäuser, einen Kirchturm und eine Straßenbahn.' })),
      h('div', {}, h('p', { class: 'lp-zeile' }, 'Die Geschichte'), h('h2', {}, 'Du lernst nicht allein – du begleitest Karim'),
        h('p', { class: 'lp-einleitung' }, 'Karim kommt aus Damaskus nach Leipzig. Er sucht ein Zimmer, findet Freunde, studiert, arbeitet – und steht am Ende vor der C1-Prüfung. Jede Lektion ist ein Kapitel seines Weges.'),
        h('ul', { class: 'lp-liste' }, ['Dialoge und Texte aus echten Situationen: Amt, Arzt, Uni, Beruf', 'Landeskunde zu jedem Kapitel', 'Wörter und Grammatik genau dann, wenn die Geschichte sie braucht'].map((x) => h('li', {}, x))))),
    h('section', { class: 'lp-abschnitt lp-duo lp-umgekehrt' },
      h('figure', { class: 'lp-foto' }, h('img', { src: 'bilder/schreibtisch.webp', srcset: 'bilder/schreibtisch-k.webp 900w, bilder/schreibtisch.webp 1168w', sizes: '(min-width: 921px) 46vw, 92vw', width: 1168, height: 880, loading: 'lazy', alt: 'Illustration: Ein Schreibtisch von oben mit offenem Heft, Füller, Kopfhörern, Tee, Büchern und einem Handy mit Fortschrittsbalken.' })),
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
    const huelle = h('div', { class: 'auth-eingabe' }); eingabe.replaceWith(huelle); huelle.append(eingabe, knopf); kiste.classList.add('mit-knopf');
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
const nachAnmeldung = (q) => {
  const ziel = '#/' + (q.weiter && !/^(anmelden|registrieren|bestaetigen|verbinden)/.test(q.weiter) ? q.weiter : '');
  // Von der Anmeldeseite (?login) zurück auf die normale Adresse
  if (new URLSearchParams(location.search).has('login') && !auth.aktuell()?.offen) location.replace(location.pathname + ziel); else location.hash = ziel;
};

// ---------- Google und Apple ----------
const G_LOGO = '<svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const A_LOGO = '<svg viewBox="0 0 814 1000" width="17" height="20" aria-hidden="true"><path fill="currentColor" d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.6-57-155.5-127C46.7 790.7 0 663 0 541.8c0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z"/></svg>';
const MIT = { de: (n) => 'Weiter mit ' + n, en: (n) => 'Continue with ' + n, ar: (n) => 'المتابعة باستخدام ' + n, fr: (n) => 'Continuer avec ' + n };
// Google erlaubt keine Anmeldung in den eingebauten Browsern von Instagram, Facebook, TikTok …
const inApp = () => /Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok|Snapchat|; wv\)/i.test(navigator.userAgent);
// klick(id) darf vor dem Öffnen des Fensters nichts abwarten
function anbieterKnoepfe({ klick, trenner = true, ohne = [], merken = true }) {
  const reihe = h('div', { class: 'auth-anbieter' }), fehler = h('p', { class: 'auth-fehler', role: 'alert', hidden: true });
  const linie = h('div', { class: 'auth-oder', role: 'separator' }, h('span', {}, 'oder mit E-Mail'));
  const kiste = h('div', { class: 'auth-anbieter-kiste', hidden: true }, reihe, fehler, trenner ? linie : null);
  const zeige = (t) => { fehler.textContent = t || ''; fehler.hidden = !t; };
  const zeichne = (an) => {
    const da = ['google.com', 'apple.com'].filter((id) => an[id] && !ohne.includes(id));
    kiste.hidden = !da.length;
    if (!da.length) return;
    // Die KI-Stimme braucht eine isolierte Seite, das Anmeldefenster eine normale: Anmeldeseite einmal ohne Isolation laden
    if (window.crossOriginIsolated && !inApp()) {
      const schon = new URLSearchParams(location.search).has('login');
      if (!schon) { location.replace(location.pathname + '?login' + location.hash); return; }
      if (!sessionStorage.getItem('dl-login-neu')) { sessionStorage.setItem('dl-login-neu', '1'); navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {}).finally(() => setTimeout(() => location.reload(), 1500)); }
    }
    auth.vorbereiten(merken);
    reihe.replaceChildren(...da.map((id) => h('button', { type: 'button', class: 'auth-mit ' + (id === 'google.com' ? 'mit-google' : 'mit-apple'), 'data-kein-i18n': '', dir: sprache === 'ar' ? 'rtl' : 'ltr', onclick: async () => {
      zeige('');
      if (inApp()) { zeige('In diesem App-Browser geht das leider nicht. Öffne deutschstepbystep.com in Chrome oder Safari (Menü ⋯ → „Im Browser öffnen“).'); return; }
      const alle = [...reihe.children]; alle.forEach((b) => { b.disabled = true; });
      try { await klick(id); }
      catch (x) { if (!(x instanceof AuthFehler)) console.error(x); if (x?.feld !== 'abbruch') zeige(x instanceof AuthFehler ? x.message : 'Die Anmeldung hat nicht geklappt. Bitte versuch es noch einmal.'); }
      alle.forEach((b) => { b.disabled = false; });
    } }, h('span', { class: 'auth-mit-logo', html: id === 'google.com' ? G_LOGO : A_LOGO }), h('span', {}, (MIT[sprache] || MIT.en)(ANBIETER_NAME[id])))));
  };
  const bekannt = anbieterBekannt(); zeichne(bekannt);
  anbieterLaden().then((neu) => { if (kiste.isConnected && JSON.stringify(neu) !== JSON.stringify(bekannt)) zeichne(neu); });
  return kiste;
}
const mitAnbieter = (q, mail) => async (id) => {
  try {
    const r = await auth.mitAnbieter(id);
    toast(r.neu ? (r.uebernommen ? 'Konto erstellt. Dein bisheriger Lernstand wurde übernommen.' : 'Konto erstellt. Willkommen!') : 'Willkommen zurück!');
    nachAnmeldung(q);
  } catch (x) { if (x?.email && mail) mail.eingabe.value = x.email; throw x; }
};

export async function anmelden(seite, p, q) {
  const mail = feld('email', 'E-Mail-Adresse', { type: 'email', autocomplete: 'username', inputmode: 'email', placeholder: 'name@beispiel.de' });
  const pw = feld('passwort', 'Passwort', { type: 'password', autocomplete: 'current-password' });
  const merken = h('input', { type: 'checkbox', id: 'merken', checked: true });
  const senden = h('button', { class: 'btn gross auth-senden', type: 'submit' }, 'Anmelden');
  const vergessen = h('div', { class: 'auth-vergessen', hidden: true }, h('p', {}, 'Wir schicken dir eine E-Mail mit einem Link, mit dem du ein neues Passwort festlegst.'),
    h('button', { type: 'button', class: 'btn sek', onclick: async (e) => { const b = e.currentTarget; mail.zeige(); b.disabled = true; try { await auth.passwortVergessen(mail.eingabe.value); toast('E-Mail gesendet. Schau auch im Spam-Ordner nach.'); } catch (x) { mail.zeige(x.message); } b.disabled = false; } }, 'Link zum Zurücksetzen senden'));
  const form = h('form', { class: 'auth-form', novalidate: true, onsubmit: async (e) => {
    e.preventDefault(); mail.zeige(); pw.zeige(); senden.disabled = true;
    try { const r = await auth.anmelden(mail.eingabe.value, pw.eingabe.value, merken.checked); if (r?.verknuepft) toast('Verbunden. Du kannst dich jetzt auf beiden Wegen anmelden.'); nachAnmeldung(q); }
    catch (x) { if (!(x instanceof AuthFehler)) console.error(x); pw.zeige(x instanceof AuthFehler ? x.message : 'Die Anmeldung hat nicht geklappt. Bitte versuch es noch einmal.'); pw.eingabe.focus(); pw.eingabe.select(); }
    senden.disabled = false;
  } }, mail.kiste, pw.kiste,
    h('div', { class: 'auth-reihe' }, h('label', { class: 'auth-merken' }, merken, ' Angemeldet bleiben'), h('button', { type: 'button', class: 'lp-text', onclick: () => { vergessen.hidden = !vergessen.hidden; } }, 'Passwort vergessen?')),
    vergessen, senden,
    h('p', { class: 'auth-wechsel' }, 'Noch kein Konto? ', h('a', { href: '#/registrieren' + (q.weiter ? '?weiter=' + encodeURIComponent(q.weiter) : '') }, 'Jetzt erstellen')),
    h('p', { class: 'auth-wechsel' }, h('a', { href: '#/' }, '← Zur Startseite')));
  rahmen(seite, 'Willkommen zurück', 'Melde dich an und lerne dort weiter, wo du aufgehört hast – auf jedem Gerät.', h('div', {}, anbieterKnoepfe({ klick: mitAnbieter(q, mail) }), form));
  setTimeout(() => mail.eingabe.focus(), 0);
}

export async function registrieren(seite, p, q) {
  const name = feld('name', 'Vor- und Nachname', { type: 'text', autocomplete: 'name', maxlength: 40 });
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
      melde('sign_up'); if (!r.offen) toast(r.uebernommen ? 'Konto erstellt. Dein bisheriger Lernstand wurde übernommen.' : 'Konto erstellt. Willkommen!');
      nachAnmeldung(q);
    } catch (x) { const f = felder[x.feld] || pw; if (!(x instanceof AuthFehler)) console.error(x); f.zeige(x instanceof AuthFehler ? x.message : 'Das Konto konnte nicht erstellt werden. Bitte versuch es noch einmal.'); f.eingabe.focus(); }
    senden.disabled = false;
  } }, name.kiste, mail.kiste, pw.kiste, pw2.kiste, h('div', { class: 'auth-reihe' }, h('label', { class: 'auth-merken' }, merken, ' Auf diesem Gerät angemeldet bleiben')), senden,
    h('p', { class: 'auth-wechsel' }, 'Schon ein Konto? ', h('a', { href: '#/anmelden' + (q.weiter ? '?weiter=' + encodeURIComponent(q.weiter) : '') }, 'Anmelden')),
    h('p', { class: 'auth-wechsel' }, h('a', { href: '#/' }, '← Zur Startseite')));
  rahmen(seite, 'Konto erstellen', 'In einer Minute startklar – dein Lernstand gehört dann nur dir.', h('div', {}, anbieterKnoepfe({ klick: mitAnbieter(q, mail) }), form));
  setTimeout(() => name.eingabe.focus(), 0);
}

// ---------- Link aus der E-Mail: neues Passwort festlegen (in der gewählten Sprache) ----------
export async function passwortNeu(seite) {
  let aktion = null;
  try { aktion = JSON.parse(sessionStorage.getItem('dl-aktion') || 'null'); } catch { /* egal */ }
  const inhalt = h('div', { class: 'auth-form' });
  const zurAnmeldung = (text = 'Zur Anmeldung') => h('a', { class: 'btn gross auth-senden', href: '#/anmelden' }, text);
  const fertig = (titel, text) => { clear(inhalt).append(h('div', { class: 'auth-erfolg', role: 'status' }, h('p', { class: 'auth-erfolg-titel' }, '✔ ', h('span', {}, titel)), h('p', {}, text)), zurAnmeldung('Jetzt anmelden')); };
  const bestaetigt = async () => { // gleiches Gerät: direkt weiterlernen, anderes Gerät: anmelden
    seite.querySelector('.auth-unter')?.remove();
    const drin = auth.aktuell() && !auth.aktuell().gast && await auth.bestaetigungPruefen().catch(() => false);
    clear(inhalt).append(h('div', { class: 'auth-erfolg', role: 'status' }, h('p', { class: 'auth-erfolg-titel' }, '✔ ', h('span', {}, 'E-Mail-Adresse bestätigt.')), h('p', {}, drin ? 'Danke! Dein Konto ist jetzt aktiv. Viel Spaß beim Deutschlernen!' : 'Danke! Du kannst dich jetzt anmelden.')),
      drin ? h('a', { class: 'btn gross auth-senden', href: '#/' }, 'Jetzt lernen') : zurAnmeldung('Jetzt anmelden'));
  };
  const fehlerAnzeigen = (text) => { clear(inhalt).append(h('p', { class: 'auth-fehler', role: 'alert' }, text),
    h('p', { class: 'klein' }, 'Auf der Anmeldeseite findest du unter „Passwort vergessen?“ einen neuen Link.'), zurAnmeldung()); };
  if (aktion?.mode === 'verifyEmail') rahmen(seite, 'E-Mail bestätigen', 'Wir prüfen deinen Link.', inhalt);
  else if (aktion && aktion.mode !== 'resetPassword') rahmen(seite, 'Mein Konto', 'Wir prüfen deinen Link.', inhalt);
  else rahmen(seite, 'Neues Passwort festlegen', 'Wähle ein neues Passwort für dein Konto.', inhalt);

  if (!aktion?.code) { fehlerAnzeigen('Dieser Link ist ungültig oder unvollständig.'); return; }
  if (aktion.mode !== 'resetPassword') { // E-Mail bestätigen / E-Mail-Änderung rückgängig
    inhalt.append(h('p', { class: 'klein' }, 'Einen Moment …'));
    try {
      await auth.aktionAnwenden(aktion.code); sessionStorage.removeItem('dl-aktion');
      if (aktion.mode === 'verifyEmail') await bestaetigt();
      else fertig('Erledigt.', 'Deine E-Mail-Adresse wurde zurückgesetzt. Ändere zur Sicherheit auch dein Passwort.');
    } catch (x) {
      if (aktion.mode !== 'verifyEmail') { fehlerAnzeigen(x.message); return; }
      const k = auth.aktuell(), drin = k && !k.gast;
      // Link zum zweiten Mal geöffnet, Adresse aber schon bestätigt? Dann ist alles gut.
      if (drin && await auth.bestaetigungPruefen().catch(() => false)) { sessionStorage.removeItem('dl-aktion'); await bestaetigt(); return; }
      seite.querySelector('.auth-unter')?.remove();
      clear(inhalt).append(h('p', { class: 'auth-fehler', role: 'alert' }, x.message),
        h('p', { class: 'klein' }, 'Hast du deine Adresse schon bestätigt? Dann melde dich einfach an. Sonst bekommst du nach der Anmeldung einen neuen Link.'),
        drin && k.offen ? h('a', { class: 'btn gross auth-senden', href: '#/bestaetigen' }, 'Neuen Link anfordern') : zurAnmeldung());
    }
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

// ---------- Neues Konto: E-Mail-Adresse bestätigen ----------
const MAIL_AB = 'dl-mail-ab'; // Zeitpunkt, ab dem die nächste E-Mail möglich ist
export async function bestaetigen(seite, p, q) {
  const k = auth.aktuell();
  const status = h('p', { class: 'auth-mail-status', role: 'status', 'aria-live': 'polite' }), warte = h('p', { class: 'klein', 'aria-live': 'off' });
  const nochmal = h('button', { type: 'button', class: 'btn sek auth-senden' }, 'E-Mail noch einmal senden');
  const pruefen = h('button', { type: 'button', class: 'btn gross auth-senden' }, 'Ich habe bestätigt – weiter');
  const lies = () => { try { const [uid, t] = (localStorage.getItem(MAIL_AB) || '').split('|'); return uid === k.id ? Number(t) || 0 : 0; } catch { return 0; } };
  const setze = (sek) => { try { localStorage.setItem(MAIL_AB, k.id + '|' + (Date.now() + sek * 1000)); } catch { /* privat */ } uhr(); };
  const uhr = () => {
    const rest = Math.ceil((lies() - Date.now()) / 1000);
    nochmal.disabled = rest > 0; warte.hidden = rest <= 0;
    if (rest > 0) warte.replaceChildren(h('span', {}, 'Nächste E-Mail möglich in'), ' ', h('strong', { 'data-kein-i18n': '' }, rest > 3600 ? Math.ceil(rest / 3600) + ' h' : `${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')}`));
  };
  const zeige = (text, schlecht) => { status.className = schlecht ? 'auth-fehler' : 'auth-mail-status'; status.textContent = text; };
  let weg = false;
  const weiter = () => { weg = true; toast('E-Mail-Adresse bestätigt.'); nachAnmeldung(q); window.dispatchEvent(new CustomEvent('konto')); };
  nochmal.onclick = async () => {
    nochmal.disabled = true; zeige('Einen Moment …');
    try {
      const r = await auth.bestaetigungSenden();
      if (r.bestaetigt && await auth.bestaetigungPruefen()) { weiter(); return; }
      zeige(r.gesendet ? 'Wir haben dir eine neue E-Mail geschickt. Benutze bitte den neuesten Link.' : r.tag ? 'Für heute sind genug E-Mails unterwegs. Schau bitte im Spam-Ordner nach oder versuch es morgen noch einmal.' : 'Wir haben dir gerade erst eine E-Mail geschickt. Bitte warte kurz.', !r.gesendet);
      setze(r.warten);
    } catch (x) { zeige(x.message, true); setze(30); }
  };
  pruefen.onclick = async () => {
    pruefen.disabled = true; zeige('Einen Moment …');
    try { if (await auth.bestaetigungPruefen()) { weiter(); return; } zeige('Deine E-Mail-Adresse ist noch nicht bestätigt. Klicke zuerst auf den Knopf in der E-Mail.', true); }
    catch { zeige('Keine Verbindung zum Server. Prüfe dein Internet und versuch es noch einmal.', true); }
    pruefen.disabled = false;
  };
  rahmen(seite, 'Bestätige deine E-Mail-Adresse', 'Nur noch ein Schritt, dann ist dein Konto aktiv.', h('div', { class: 'auth-form auth-mail' },
    h('p', {}, 'Wir haben eine E-Mail mit einem Bestätigungslink geschickt an:', ' ', h('br'), h('strong', { 'data-kein-i18n': '', dir: 'ltr' }, k.email)),
    h('p', { class: 'auth-spam' }, 'Keine E-Mail da? Schau bitte auch im Spam- oder Junk-Ordner nach.'),
    status, pruefen, nochmal, warte,
    h('p', { class: 'auth-wechsel' }, 'Falsche Adresse? ', h('a', { href: '#/registrieren', onclick: (e) => { e.preventDefault(); weg = true; auth.abmelden(); location.hash = '#/registrieren'; } }, 'Mit einer anderen E-Mail registrieren')),
    h('p', { class: 'auth-wechsel' }, h('a', { href: '#/', onclick: (e) => { e.preventDefault(); weg = true; auth.abmelden(); location.hash = '#/'; } }, 'Abmelden'))));
  // Gerade registriert: Ergebnis des ersten Versands anzeigen
  if (auth.mailLauf) { const l = auth.mailLauf; auth.mailLauf = null; if (!lies() || lies() < Date.now()) setze(60); l.then((ok) => { if (!ok) { zeige('Die E-Mail konnte gerade nicht gesendet werden. Bitte sende sie noch einmal.', true); setze(0); } }); }
  uhr();
  const t = setInterval(uhr, 1000), start = Date.now();
  // Auf einem anderen Gerät bestätigt? Alle 6 Sekunden nachsehen (höchstens 15 Minuten, nur wenn die Seite sichtbar ist)
  const n = setInterval(async () => {
    if (weg || document.hidden || Date.now() - start > 15 * 60e3) return;
    if (await auth.bestaetigungPruefen().catch(() => false) && !weg) weiter();
  }, 6000);
  return () => { weg = true; clearInterval(t); clearInterval(n); };
}

// ---------- Google/Apple mit dem angemeldeten Konto verbinden ----------
export async function verbinden(seite) {
  const k = auth.aktuell(), zurueck = () => { location.replace(location.pathname + '#/profil'); };
  const da = ['google.com', 'apple.com'].filter((id) => k.arten.includes(id));
  rahmen(seite, 'Anmeldung verbinden', 'Danach kannst du dich auf jedem dieser Wege bei demselben Konto anmelden.', h('div', { class: 'auth-form' },
    h('p', { class: 'klein' }, 'Konto: ', h('strong', { 'data-kein-i18n': '', dir: 'ltr' }, k.email)),
    anbieterKnoepfe({ trenner: false, merken: null, ohne: da, klick: async (id) => { await auth.verbinden(id); toast('Verbunden. Du kannst dich jetzt auf beiden Wegen anmelden.'); setTimeout(zurueck, 900); } }),
    h('p', { class: 'auth-wechsel' }, h('a', { href: '#/profil', onclick: (e) => { e.preventDefault(); zurueck(); } }, '← Zurück zum Profil'))));
}
