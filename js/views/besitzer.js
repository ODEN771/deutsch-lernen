// Besitzer-Bereich (#/besitzer): Kontrollzentrum der Seite.
// Zugang: mit dem eigenen Konto anmelden und einmal den Besitzer-Code eingeben. Geprüft wird auf dem Server
// (Cloudflare-Worker deutsch-pay): Der Code steht nirgends in der Website, und alle Besitzer-Aktionen
// (Nutzer, Premium, Einstellungen) prüft der Server bei jedem Aufruf am angemeldeten Konto.
import { h, btn, toast, clear } from '../ui.js';
import { store } from '../storage.js';
import { ladeIndex } from '../content.js';
import { ladeJson } from '../tresor.js';
import { auth } from '../auth.js';
import { adminAufruf, paypalAufruf } from '../cloud.js';
import { tx } from '../i18n.js';

export const istBesitzer = () => !!store.s.profile.besitzer;

const FB = 'https://console.firebase.google.com/project/deutsch-lernen-4ee0c';
const LINKS = [
  ['🌐', 'Website', 'https://deutschstepbystep.com/'],
  ['💳', 'Stripe: Zahlungen', 'https://dashboard.stripe.com/payments'],
  ['🔁', 'Stripe: Abos', 'https://dashboard.stripe.com/subscriptions'],
  ['🔗', 'Stripe: Zahlungslinks', 'https://dashboard.stripe.com/payment-links'],
  ['🅿️', 'PayPal: Abos', 'https://www.paypal.com/billing/subscriptions'],
  ['☁️', 'Cloudflare: Bezahldienst', 'https://dash.cloudflare.com/37b18b6e086d3258f35beada15ddfb98/workers/services/view/deutsch-pay/production'],
  ['👥', 'Firebase: Nutzerkonten', FB + '/authentication/users'],
  ['💻', 'Code auf GitHub', 'https://github.com/ODEN771/deutsch-lernen'],
  ['🌍', 'Domain (Namecheap)', 'https://ap.www.namecheap.com/domains/domaincontrolpanel/deutschstepbystep.com/domain'],
];
const kachel = (zahl, text) => h('div', { class: 'bs-zahl' }, h('strong', {}, String(zahl)), h('span', {}, text));
const datum = (sek) => (sek ? new Date(sek * 1000).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '–');

function anmeldenZuerst(seite) {
  seite.append(h('section', { class: 'karte-box gl-sperre' }, h('h1', {}, '🔑 Besitzer-Bereich'),
    h('p', {}, 'Melde dich zuerst mit deinem eigenen Konto an. Danach gibst du hier einmal deinen Besitzer-Code ein.'),
    h('div', { class: 'knopfreihe' }, h('a', { class: 'btn', href: '#/anmelden?weiter=besitzer' }, 'Anmelden'), h('a', { class: 'btn sek', href: '#/registrieren?weiter=besitzer' }, 'Konto erstellen'))));
}

function codeForm(seite) {
  const eingabe = h('input', { class: 'eingabe', type: 'password', autocomplete: 'off', 'aria-label': 'Besitzer-Code', placeholder: 'XXXXX-XXXXX-XXXXX-XXXXX', spellcheck: 'false' });
  const meldung = h('p', { class: 'auth-fehler', role: 'alert', hidden: true });
  const knopf = h('button', { class: 'btn', type: 'submit' }, 'Besitzer-Zugang aktivieren');
  const form = h('form', { class: 'konto-form', onsubmit: async (e) => {
    e.preventDefault(); meldung.hidden = true; knopf.disabled = true;
    try {
      await adminAufruf('anspruch', { code: eingabe.value });
      await auth.premiumNeuLaden();
      toast('Besitzer-Zugang aktiv.'); window.dispatchEvent(new CustomEvent('konto'));
    } catch (x) { meldung.textContent = x.message; meldung.hidden = false; eingabe.select(); }
    knopf.disabled = false;
  } }, eingabe, meldung, h('div', { class: 'knopfreihe' }, knopf));
  setTimeout(() => eingabe.focus(), 0);
  seite.append(h('section', { class: 'karte-box gl-sperre' }, h('h1', {}, '🔑 Besitzer-Bereich'),
    h('p', {}, 'Gib deinen Besitzer-Code ein. Er wird auf dem Server geprüft und verbindet den Besitzer-Zugang dauerhaft mit diesem Konto.'),
    h('p', { class: 'klein' }, 'Angemeldet als ', h('strong', { 'data-kein-i18n': '' }, auth.aktuell().email)), form));
}

export async function besitzer(seite) {
  const k = auth.aktuell();
  if (!k || k.gast) { anmeldenZuerst(seite); return; }
  await auth.premiumNeuLaden().catch(() => {});
  if (!istBesitzer()) { codeForm(seite); return; }

  seite.append(h('header', { class: 'bs-kopf' }, h('h1', {}, '🛠️ Kontrollzentrum'),
    h('p', {}, '✔ ', h('span', {}, 'Besitzer-Zugang aktiv.'), ' ', h('strong', { 'data-kein-i18n': '' }, k.email), ' · ', h('span', {}, 'Du hast vollen Zugang zu allen Inhalten.'))));

  // 1) Zahlungen & Nutzer (vom Server)
  const zahlen = h('div', { class: 'bs-zahlen' }, h('p', { class: 'klein' }, 'Lade …'));
  const suche = h('input', { class: 'eingabe', type: 'search', placeholder: 'Suche nach E-Mail oder Name …', 'aria-label': 'Nutzer suchen' });
  const tabelle = h('div', { class: 'bs-tabelle' });
  let daten = null;
  const zeichne = () => {
    if (!daten) return;
    const q = suche.value.trim().toLowerCase(), jetzt = daten.jetzt;
    const liste = daten.nutzer.filter((n) => !q || `${n.email} ${n.name}`.toLowerCase().includes(q))
      .sort((a, b) => (b.premium?.bis || 0) - (a.premium?.bis || 0) || (b.seit || 0) - (a.seit || 0));
    clear(tabelle).append(liste.length ? h('table', {},
      h('thead', {}, h('tr', {}, ['E-Mail', 'Seit', 'Premium bis', 'Quelle', 'Aktion'].map((t) => h('th', {}, t)))),
      h('tbody', {}, liste.slice(0, 300).map((n) => {
        const bis = n.premium?.bis || 0, aktiv = bis > jetzt;
        const aendern = async (body, text) => { try { await adminAufruf('premium', { uid: n.uid, ...body }); toast(text); await laden(); } catch (x) { toast(x.message); } };
        return h('tr', { class: aktiv ? 'bs-aktiv' : '' },
          h('td', { 'data-kein-i18n': '' }, n.email || n.uid, daten.besitzer.some((b) => b.uid === n.uid) ? h('span', { class: 'gl-gratis' }, ' Besitzer') : null),
          h('td', { 'data-label': tx('Seit') }, datum(n.seit)), h('td', { 'data-label': tx('Premium bis') }, aktiv ? datum(bis) : '–'), h('td', { 'data-label': tx('Quelle') }, n.premium?.quelle || '–'),
          h('td', { class: 'bs-aktionen' },
            btn('+1 Monat', () => aendern({ monate: 1 }, 'Premium verlängert.'), 'sek'),
            btn('+1 Jahr', () => aendern({ monate: 12 }, 'Premium verlängert.'), 'sek'),
            aktiv ? btn('Beenden', () => { if (confirm(`Premium für ${n.email || n.uid} jetzt beenden? Ein laufendes Stripe-Abo bitte zusätzlich in Stripe kündigen.`)) aendern({ aus: true }, 'Premium beendet.'); }, 'gefahr') : null));
      }))) : h('p', { class: 'klein' }, 'Keine Nutzer gefunden.'));
  };
  const laden = async () => {
    try {
      daten = await adminAufruf('uebersicht');
      const aktiv = daten.zahlungen.filter((z) => z.bis > daten.jetzt);
      clear(zahlen).append(kachel(daten.nutzer.length, 'Konten'), kachel(aktiv.length, 'mit Premium'),
        kachel(aktiv.filter((z) => String(z.quelle).startsWith('stripe')).length, 'zahlend (Stripe)'), kachel(aktiv.filter((z) => String(z.quelle).startsWith('paypal')).length, 'zahlend (PayPal)'), kachel(aktiv.filter((z) => z.quelle === 'manuell').length, 'manuell freigeschaltet'));
      einstellungenZeigen(daten.cfg);
      zeichne();
    } catch (x) { clear(zahlen).append(h('p', { class: 'warnung' }, 'Konnte nicht geladen werden: ' + x.message)); }
  };
  suche.addEventListener('input', zeichne);
  seite.append(h('section', { class: 'karte-box' }, h('h2', {}, '💳 Zahlungen & Nutzer'), zahlen,
    h('p', { class: 'klein' }, 'Konten erscheinen hier, sobald sie sich einmal angemeldet haben. Stripe-Zahlungen schalten Premium automatisch frei und verlängern es bei jeder Abo-Zahlung. Hier kannst du Premium zusätzlich von Hand schenken oder beenden.'),
    h('div', { class: 'knopfreihe' }, suche, btn('↻ Neu laden', () => laden(), 'sek'), h('a', { class: 'btn sek', href: 'https://dashboard.stripe.com/payments', target: '_blank', rel: 'noopener' }, 'Zahlungen in Stripe')),
    tabelle));

  // PayPal einrichten und ein-/ausschalten (die Zugangsdaten stehen nur als Secrets in Cloudflare)
  const ppText = h('p', { role: 'status' }, 'Einen Moment …'), ppKnoepfe = h('div', { class: 'knopfreihe' });
  const ppAktion = (text, body, sek) => btn(text, async (e) => { const b = e?.currentTarget; if (b) b.disabled = true; ppText.textContent = 'Einen Moment …'; await ppZeigen(body); }, sek);
  const ppZeigen = async (body) => {
    try {
      const d = await adminAufruf('paypal', body), test = d.umgebung === 'sandbox';
      ppText.textContent = !d.bereit ? 'PayPal ist noch nicht verbunden: In Cloudflare fehlen die Secrets PAYPAL_CLIENT_ID und PAYPAL_SECRET.'
        : !d.fertig ? 'PayPal ist verbunden. Lege jetzt die 4 Abos bei PayPal an.'
          : test ? 'Testmodus (Sandbox): Kunden sehen PayPal nicht. Mit einem Test-Abo kannst du alles ausprobieren.'
            : d.an ? 'PayPal ist an: Kunden können auf der Premium-Seite mit PayPal bezahlen.' : 'PayPal ist eingerichtet, aber noch ausgeschaltet.';
      ppKnoepfe.replaceChildren(...[!d.bereit ? ppAktion('↻ Neu laden', {}, 'sek') : !d.fertig ? ppAktion('Abos bei PayPal anlegen', { einrichten: true })
        : test ? btn('Test-Abo öffnen', async () => { try { location.href = (await paypalAufruf('abo', { id: 'm1', sprache: 'en' })).link; } catch (x) { toast(x.message); } })
          : d.an ? ppAktion('PayPal ausschalten', { an: false }, 'sek') : ppAktion('PayPal einschalten', { an: true })]);
    } catch (x) { ppText.textContent = x.message; ppKnoepfe.replaceChildren(ppAktion('↻ Neu laden', {}, 'sek')); }
  };
  seite.append(h('section', { class: 'karte-box' }, h('h2', {}, 'PayPal'), ppText, ppKnoepfe));
  ppZeigen({});

  // 2) Website-Einstellungen
  const hinweis = h('input', { class: 'eingabe', type: 'text', maxlength: '300', placeholder: 'z. B. Neu: Lektionen B2 sind da! (leer = kein Hinweis)', 'aria-label': 'Hinweis oben auf der Seite' });
  const alleFrei = h('input', { type: 'checkbox' });
  const einstellungenZeigen = (cfg) => { hinweis.value = cfg.hinweis || ''; alleFrei.checked = !!cfg.alleFrei; };
  const speichern = async (body, text) => { try { einstellungenZeigen(await adminAufruf('einstellungen', body)); toast(text); } catch (x) { toast(x.message); } };
  seite.append(h('section', { class: 'karte-box' }, h('h2', {}, '⚙️ Website-Einstellungen'),
    h('label', { class: 'bs-feld' }, h('span', {}, 'Hinweis oben auf der Seite (für alle Besucher)'), hinweis),
    h('div', { class: 'knopfreihe' }, btn('Hinweis speichern', () => speichern({ hinweis: hinweis.value }, 'Hinweis gespeichert.'))),
    h('label', { class: 'bs-schalter' }, alleFrei, h('span', {}, h('strong', {}, 'Aktion: Premium für alle angemeldeten Konten freischalten'), h('br'), h('span', { class: 'klein' }, 'Zum Beispiel für eine Gratis-Woche. Wieder ausschalten beendet die Aktion sofort.'))),
    h('div', { class: 'knopfreihe' }, btn('Aktion speichern', () => speichern({ alleFrei: alleFrei.checked }, alleFrei.checked ? 'Aktion aktiv: alles frei.' : 'Aktion beendet.')))));

  // 3) Inhalte (kostenlos / Premium)
  const inhalt = h('div', { class: 'bs-zahlen' }, h('p', { class: 'klein' }, 'Lade Übersicht …'));
  seite.append(h('section', { class: 'karte-box' }, h('h2', {}, '📚 Inhalte'), inhalt,
    h('p', { class: 'klein' }, 'Kostenlos für alle: die Grundkurs-Module „Alphabet“, „Zahlen“, „Aussprache“ und „Erste Wörter“. Alles andere ist Premium und wird nur an zahlende Konten und dich ausgeliefert (geprüft auf dem Server). Welche Module kostenlos sind, steht in den Inhaltsdaten („kostenlos“: true) und wird beim Veröffentlichen festgelegt.'),
    h('div', { class: 'knopfreihe' }, h('a', { class: 'btn sek', href: '#/admin' }, 'Inhaltsprüfung'), h('a', { class: 'btn sek', href: '#/studio' }, 'Audio-Studio'), h('a', { class: 'btn sek', href: '#/grundlagen' }, 'Grundkurs'), h('a', { class: 'btn sek', href: '#/lernen' }, 'Alle Niveaus'))));
  (async () => {
    try {
      const [idx, gk] = await Promise.all([ladeIndex(), ladeJson('content/grundlagen.json')]);
      const niv = idx.niveaus.map((n) => [n.id, n.lektionen.filter((l) => l.datei).length]);
      const gl = gk.module.flatMap((m) => m.lektionen), frei = gk.module.filter((m) => m.kostenlos).flatMap((m) => m.lektionen).length;
      clear(inhalt).append(kachel(frei, 'Grundkurs-Lektionen kostenlos'), kachel(gl.length - frei, 'Grundkurs-Lektionen Premium'),
        ...niv.map(([id, n]) => kachel(n, `Lektionen ${id}`)));
    } catch { clear(inhalt).append(h('p', { class: 'warnung' }, 'Übersicht konnte nicht geladen werden.')); }
  })();

  // 4) Dieses Gerät
  seite.append(h('section', { class: 'karte-box' }, h('h2', {}, '📱 Dieses Gerät'),
    h('div', { class: 'knopfreihe' },
      btn('🔄 App aktualisieren', async () => { try { for (const r of await navigator.serviceWorker?.getRegistrations?.() || []) await r.unregister(); for (const c of await caches.keys()) if (!c.startsWith('ki-')) await caches.delete(c); } catch { /* egal */ } location.reload(); }, 'sek'),
      btn('🗑️ Lernstand dieses Geräts zurücksetzen', () => { if (confirm('Den ganzen Lernstand auf diesem Gerät löschen? Das kann man nicht rückgängig machen.')) { store.reset(); toast('Zurückgesetzt.'); location.reload(); } }, 'gefahr'))));

  // 5) Links
  seite.append(h('section', { class: 'karte-box' }, h('h2', {}, '🔗 Links'),
    h('ul', { class: 'bs-links' }, LINKS.map(([i, t, u]) => h('li', {}, h('span', { 'aria-hidden': 'true' }, i + ' '), h('a', { href: u, target: '_blank', rel: 'noopener' }, t))))));
  laden();
}
