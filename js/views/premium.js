// Premium – gleiche Bezahlung wie bei SQL Quest:
// 1. Wer nicht angemeldet ist, erstellt zuerst ein Konto oder meldet sich an; danach geht es automatisch zur Kasse.
// 2. Stripe-Zahlungslink mit prefilled_email + client_reference_id = Konto-ID (so gehört die Zahlung sicher zum Konto).
// PayPal (optional): Der Bezahldienst legt das Abo an und gibt den Link zu PayPal zurück; die Knöpfe erscheinen nur, wenn PayPal eingeschaltet ist.
// 3. Stripe schickt nach der Zahlung zurück auf ?paid=…; die Seite prüft beim Bezahldienst und schaltet frei.
import { h } from '../ui.js';
import { auth } from '../auth.js';
import { premium } from './grundlagen.js';
import { store } from '../storage.js';
import { paypalAn, paypalAufruf } from '../cloud.js';
import { sprache } from '../i18n.js';
import { themaBild } from '../titelbilder.js';
import { melde } from '../messung.js';

// einmalig: true = Zugang für den Zeitraum (wie SQL Quest), false = Abo mit automatischer Verlängerung
const ANGEBOTE = [
  { id: 'm1', titel: '1 Monat', preis: '$5', takt: 'pro Monat', link: 'https://buy.stripe.com/28EeVc0H61ya5oi9sg7bW01', einmalig: false },
  { id: 'm3', titel: '3 Monate', preis: '$12', takt: 'alle 3 Monate', link: 'https://buy.stripe.com/dRmfZgblKb8K4kecEs7bW02', einmalig: false, beliebt: true },
  { id: 'm6', titel: '6 Monate', preis: '$25', takt: 'alle 6 Monate', link: 'https://buy.stripe.com/bJebJ0fC0ccOg2W6g47bW03', einmalig: false },
  { id: 'j1', titel: '1 Jahr', preis: '$50', takt: 'pro Jahr', link: 'https://buy.stripe.com/eVq4gy4Xm7Wy3ga7k87bW04', einmalig: false },
];
const EINMALIG = ANGEBOTE.every((a) => a.einmalig);
// Stripe-Kundenportal: Abo kündigen, Karte ändern, Rechnungen – Anmeldung mit der E-Mail per Code von Stripe
const PORTAL = 'https://billing.stripe.com/p/login/28E28q0H6ccO3ga9sg7bW00';
const portalLink = () => { const k = auth.aktuell(), u = new URL(PORTAL); if (k?.email) u.searchParams.set('prefilled_email', k.email); u.searchParams.set('locale', sprache); return u.toString(); };
const aboVerwalten = (klasse = 'btn sek') => h('a', { class: klasse, href: portalLink(), target: '_blank', rel: 'noopener' }, 'Abo verwalten / kündigen');
let zurKasseUnterwegs = false;
const KAUF = 'dl-kauf-offen', BEZAHLT = 'dl-bezahlt', KASSE = 'dl-kasse', PPSUB = 'dl-paypal';
const merk = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* privat */ } };
const lies = (k) => { try { return localStorage.getItem(k); } catch { return null; } };

// Rückkehr von Stripe (…/?paid={CHECKOUT_SESSION_ID}): Adresse aufräumen und zur Premium-Seite
// Rückkehr von PayPal: …/?paypal=ok&subscription_id=I-… oder …/?paypal=abbruch
export function rueckkehrVonKasse() {
  const q = new URLSearchParams(location.search);
  if (!q.has('paid') && !q.has('paypal')) return false;
  if (q.get('paypal') === 'abbruch') merk(KASSE, null);
  else { melde('checkout_return'); merk(BEZAHLT, String(Date.now())); if (q.get('subscription_id')) merk(PPSUB, q.get('subscription_id')); }
  history.replaceState(null, '', location.pathname + '#/premium');
  return true;
}

function zurKasse(a) {
  const k = auth.aktuell();
  if (!k || k.gast) { // erst Konto, dann automatisch weiter zur Kasse
    merk(KAUF, a.id);
    location.hash = '#/registrieren?weiter=premium';
    return;
  }
  melde('begin_checkout');
  merk(KAUF, null); merk(KASSE, String(Date.now()));
  const u = new URL(a.link);
  if (k.email) u.searchParams.set('prefilled_email', k.email);
  u.searchParams.set('client_reference_id', k.id);
  u.searchParams.set('locale', sprache); // Stripe-Kasse in der gewählten Sprache
  location.href = u.toString();
}

// PayPal: Abo beim Bezahldienst anlegen lassen und zu PayPal weitergehen
async function zuPayPal(a, status) {
  const k = auth.aktuell();
  if (!k || k.gast) { merk(KAUF, 'pp:' + a.id); location.hash = '#/registrieren?weiter=premium'; return; }
  merk(KAUF, null);
  status.className = 'pr-status warte'; status.textContent = 'Weiter zu PayPal …';
  try {
    const { link } = await paypalAufruf('abo', { id: a.id, sprache });
    const u = new URL(link);
    if (u.protocol !== 'https:' || !/(^|\.)paypal\.com$/.test(u.hostname)) throw new Error('PayPal ist gerade nicht verfügbar.');
    merk(KASSE, String(Date.now())); location.href = u.toString();
  } catch (e) {
    status.className = 'pr-status'; status.textContent = /PayPal|melde/.test(e.message) ? e.message : 'PayPal ist gerade nicht verfügbar.';
    status.scrollIntoView({ block: 'center' });
  }
}
// PayPal-Abo kündigen: zwei Schritte, damit niemand aus Versehen kündigt
function paypalKuendigen() {
  const meldung = h('p', { class: 'klein', role: 'status' }), reihe = h('div', { class: 'knopfreihe' });
  const start = () => { reihe.replaceChildren(h('button', { type: 'button', class: 'btn sek', onclick: fragen }, 'PayPal-Abo kündigen')); };
  const fragen = () => {
    meldung.textContent = 'Möchtest du dein PayPal-Abo wirklich kündigen?';
    const ja = h('button', { type: 'button', class: 'btn', onclick: async () => {
      ja.disabled = true;
      try { await paypalAufruf('kuendigen'); await auth.premiumNeuLaden().catch(() => {}); window.dispatchEvent(new CustomEvent('konto')); }
      catch (e) { meldung.textContent = /PayPal/.test(e.message) ? e.message : 'PayPal ist gerade nicht verfügbar.'; start(); }
    } }, 'Ja, kündigen');
    reihe.replaceChildren(ja, h('button', { type: 'button', class: 'btn sek', onclick: () => { meldung.textContent = ''; start(); } }, 'Abbrechen'));
  };
  start();
  return h('div', {}, reihe, meldung);
}

const datum = (sek) => new Date(sek * 1000).toLocaleDateString(document.documentElement.lang || 'de', { day: 'numeric', month: 'long', year: 'numeric' });

export function premiumSeite(seite) {
  const k = auth.aktuell(), konto = !!(k && !k.gast);
  const status = h('p', { class: 'pr-status', role: 'status', 'aria-live': 'polite' });
  const kopf = h('section', { class: 'karte-box pr-seite' }, themaBild('premium', 'banner', 'pr-bild'),
    h('h1', {}, 'Premium'),
    h('p', {}, 'Alle Lektionen von A1 bis C1, der komplette Grundkurs mit Abschlusstest, alle Prüfungssimulationen (Goethe, telc, ÖSD), Lernspiele, Tests, Schreibtraining mit Musterlösungen und Sprechtraining.'));
  seite.append(kopf);

  const freigeschaltet = () => {
    const bis = (store.s.profile.premiumBis || 0) > Date.now() / 1000 ? store.s.profile.premiumBis : 0;
    return h('div', { class: 'karte-box pr-ok' },
      h('p', { class: 'pr-ok-titel' }, '✔ Premium ist für dein Konto freigeschaltet.'),
      bis ? h('p', { class: 'klein' }, h('span', {}, 'Gültig bis'), ' ', h('strong', { 'data-kein-i18n': '' }, datum(bis))) : null,
      h('div', { class: 'knopfreihe' }, h('a', { class: 'btn', href: '#/lernen' }, 'Jetzt lernen'), h('a', { class: 'btn sek', href: '#/simulation' }, 'Prüfungssimulationen')),
      store.s.profile.besitzer && !((store.s.profile.premiumBis || 0) > Date.now() / 1000) ? null
        : [store.s.profile.paypal ? h('div', { class: 'pr-portal' }, store.s.profile.paypal === 'aktiv' ? paypalKuendigen() : null,
            h('p', { class: 'klein' }, store.s.profile.paypal === 'aktiv' ? 'Du bezahlst mit PayPal. Nach einer Kündigung bleibt Premium bis zum Ende des bezahlten Zeitraums aktiv.'
              : 'Dein PayPal-Abo ist gekündigt. Premium bleibt bis zum Ende des bezahlten Zeitraums aktiv.')) : null,
          store.s.profile.paypal && !store.s.profile.stripeAbo ? null : h('div', { class: 'pr-portal' }, aboVerwalten(),
            h('p', { class: 'klein' }, 'Kündigen, Zahlungsart ändern oder Rechnungen ansehen – sicher bei Stripe. Nach einer Kündigung bleibt Premium bis zum Ende des bezahlten Zeitraums aktiv.'))]);
  };

  // Nach der Zahlung: bis zu 20-mal im Abstand von 2 Sekunden prüfen (wie SQL Quest)
  let laeuft = false;
  const pruefen = async (mal = 1) => {
    if (laeuft) return; laeuft = true;
    status.className = 'pr-status warte';
    status.textContent = 'Zahlung wird bestätigt …';
    for (let i = 0; i < mal; i++) {
      if (i > 0 && !seite.isConnected) { laeuft = false; return; } // Seite verlassen
      const sub = lies(PPSUB); // PayPal: direkt nachsehen, nicht auf die Nachricht von PayPal warten
      if (sub && (await paypalAufruf('pruefen', { sub }).catch(() => ({}))).ok) merk(PPSUB, null);
      const ok = await auth.premiumNeuLaden().catch(() => false);
      if (ok) {
        laeuft = false; merk(BEZAHLT, 'bestaetigt'); merk(KASSE, null); // die neu gezeichnete Seite zeigt die Bestätigung
        status.className = 'pr-status gut'; status.textContent = 'Zahlung bestätigt – Premium ist freigeschaltet. Viel Spaß!';
        window.dispatchEvent(new CustomEvent('konto'));
        return;
      }
      if (i < mal - 1) await new Promise((r) => setTimeout(r, 2000));
    }
    laeuft = false;
    status.className = 'pr-status';
    status.textContent = 'Die Zahlung ist noch nicht angekommen. Warte kurz und prüfe noch einmal. Hilft das nicht, schreib uns mit der E-Mail-Adresse deines Kontos.';
  };

  if (premium()) {
    if (konto && lies(PPSUB)) { // Rückkehr von PayPal, Konto war schon offen (z. B. Aktion „alles frei“): Zahlung trotzdem eintragen
      const sub = lies(PPSUB); merk(PPSUB, null);
      paypalAufruf('pruefen', { sub }).then((d) => d.ok && auth.premiumNeuLaden().then(() => window.dispatchEvent(new CustomEvent('konto')))).catch(() => {});
    }
    seite.append(freigeschaltet());
    if (lies(BEZAHLT)) { merk(BEZAHLT, null); seite.append(h('p', { class: 'pr-status gut', role: 'status' }, 'Zahlung bestätigt – Premium ist freigeschaltet. Viel Spaß!')); }
    return;
  }

  // Vorteile auf einen Blick
  seite.append(h('ul', { class: 'pr-vorteile' }, [
    ['📘', 'Alle Lektionen A1–C1'], ['📝', 'Prüfungen wie echt'], ['🎧', 'Hören & Sprechen'], ['✍️', 'Schreiben mit Musterlösung'],
  ].map(([i, t]) => h('li', {}, h('span', { 'aria-hidden': 'true' }, i), t))));

  if (!konto) {
    seite.append(h('div', { class: 'karte-box pr-hinweis' },
      h('p', {}, 'Premium gehört zu deinem Konto. Wähle ein Angebot – du erstellst kurz ein Konto oder meldest dich an, danach geht es direkt zur sicheren Kasse.'),
      h('div', { class: 'knopfreihe' }, h('a', { class: 'btn sek', href: '#/anmelden?weiter=premium' }, 'Ich habe schon ein Konto'))));
  }

  seite.append(h('div', { class: 'pr-angebote' }, ANGEBOTE.map((a) => h('div', { class: 'karte-box pr-angebot' + (a.beliebt ? ' beliebt' : '') },
    a.beliebt ? h('span', { class: 'pr-band' }, 'Beliebt') : null,
    h('h2', {}, a.titel),
    h('p', { class: 'pr-preis' }, h('strong', { 'data-kein-i18n': '' }, a.preis), ' ', h('span', { class: 'klein' }, a.einmalig ? 'einmalig' : a.takt)),
    h('button', { type: 'button', class: 'btn', onclick: () => zurKasse(a) }, a.einmalig ? 'Jetzt kaufen' : 'Abonnieren'),
    h('button', { type: 'button', class: 'btn pr-paypal', hidden: true, onclick: () => zuPayPal(a, status) }, 'Mit PayPal')))));

  const bezahlText = h('p', { class: 'klein' }, EINMALIG ? 'Einmalige Zahlung, kein Abo – nichts verlängert sich automatisch. Bezahlt wird sicher über Stripe (Karte, Apple Pay, Google Pay).'
      : 'Das Abo verlängert sich automatisch und ist jederzeit kündbar. Bezahlt wird sicher über Stripe.');
  paypalAn().then((an) => {
    if (!an) return;
    seite.querySelectorAll('.pr-paypal').forEach((b) => { b.hidden = false; });
    if (!EINMALIG) bezahlText.textContent = 'Das Abo verlängert sich automatisch und ist jederzeit kündbar. Bezahlt wird sicher über Stripe oder PayPal.';
  });
  seite.append(h('div', { class: 'karte-box pr-info' }, bezahlText,
    h('p', { class: 'klein' }, 'Nach der Zahlung wird Premium automatisch für dieses Konto freigeschaltet. Das dauert meistens weniger als eine Minute.'),
    konto ? h('div', { class: 'knopfreihe' }, h('button', { type: 'button', class: 'btn sek', onclick: () => pruefen(1) }, 'Ich habe bezahlt – Zugang prüfen'), aboVerwalten('btn sek')) : null,
    status));

  if (!konto) return;
  // Gerade angemeldet und vorher ein Angebot gewählt → direkt weiter zur Kasse (wie SQL Quest)
  const wahl = lies(KAUF) || '', perPayPal = wahl.startsWith('pp:');
  const offen = ANGEBOTE.find((a) => a.id === wahl.replace('pp:', ''));
  if (offen) { merk(KAUF, null); if (!zurKasseUnterwegs) { zurKasseUnterwegs = true; status.textContent = 'Weiter zur sicheren Kasse …'; setTimeout(() => (perPayPal ? zuPayPal(offen, status) : zurKasse(offen)), 600); } return; }
  // Zurück von Stripe → automatisch bestätigen
  const bezahlt = Number(lies(BEZAHLT) || 0);
  const kasse = Number(lies(KASSE) || 0);
  if (bezahlt && Date.now() - bezahlt < 30 * 60e3) setTimeout(() => pruefen(20), 300);
  // Zurück ohne Weiterleitung (z. B. über „Zurück“): kurz nachsehen, ob die Zahlung schon da ist
  else if (kasse && Date.now() - kasse < 2 * 3600e3) setTimeout(() => pruefen(5), 300);
  if (bezahlt && Date.now() - bezahlt >= 30 * 60e3) merk(BEZAHLT, null);
}

// Sperrseite für Premium-Bereiche (Direktlinks ohne Premium landen hier)
export function premiumSperre(seite) {
  const k = auth.aktuell(), konto = !!(k && !k.gast);
  seite.append(h('section', { class: 'karte-box pr-sperre' },
    h('p', { class: 'pr-sperre-symbol', 'aria-hidden': 'true' }, '🔒'),
    h('h1', {}, 'Dieser Bereich gehört zu Premium'),
    h('p', {}, 'Mit Premium lernst du alle Lektionen von A1 bis C1, übst mit allen Prüfungssimulationen (Goethe, telc, ÖSD), spielst alle Lernspiele und machst alle Tests.'),
    h('p', { class: 'klein' }, 'Der Grundkurs mit Alphabet, Zahlen, Aussprache und ersten Wörtern bleibt kostenlos.'),
    h('div', { class: 'knopfreihe' },
      h('a', { class: 'btn', href: '#/premium' }, 'Premium ansehen'),
      h('a', { class: 'btn sek', href: '#/grundlagen' }, 'Kostenlosen Grundkurs öffnen')),
    konto && (store.s.profile.premiumBis || 0) > Date.now() / 1000 ? h('p', { class: 'klein' }, 'Du hast schon bezahlt? ', h('a', { href: '#/premium' }, 'Zugang prüfen')) : null));
}
