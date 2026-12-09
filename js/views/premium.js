// Premium: die vier Abos (Stripe-Zahlungslinks). Die Konto-ID reist im Link mit,
// damit die Zahlung automatisch dem Konto zugeordnet wird (backend/functions).
import { h } from '../ui.js';
import { auth } from '../auth.js';
import { premium } from './grundlagen.js';

const ANGEBOTE = [
  { titel: '1 Monat', preis: '$5', takt: 'pro Monat', link: 'https://buy.stripe.com/28EeVc0H61ya5oi9sg7bW01' },
  { titel: '3 Monate', preis: '$12', takt: 'alle 3 Monate', link: 'https://buy.stripe.com/dRmfZgblKb8K4kecEs7bW02' },
  { titel: '6 Monate', preis: '$25', takt: 'alle 6 Monate', link: 'https://buy.stripe.com/bJebJ0fC0ccOg2W6g47bW03' },
  { titel: '1 Jahr', preis: '$50', takt: 'pro Jahr', link: 'https://buy.stripe.com/eVq4gy4Xm7Wy3ga7k87bW04' },
];

export function premiumSeite(seite) {
  const k = auth.aktuell(), konto = k && !k.gast;
  const status = h('p', { class: 'klein pr-status', role: 'status' });
  const pruefen = async () => {
    status.textContent = 'Zugang wird geprüft …';
    const ok = await auth.premiumNeuLaden();
    if (ok) { location.hash = '#/premium'; window.dispatchEvent(new CustomEvent('konto')); return; }
    status.textContent = 'Premium ist für dein Konto noch nicht freigeschaltet.';
  };
  seite.append(h('section', { class: 'karte-box pr-seite' },
    h('h1', {}, 'Premium'),
    h('p', {}, 'Alle Premium-Lektionen des Grundkurses, alle Prüfungssimulationen (Goethe, telc, ÖSD – A1 bis B1), Schreibprüfung mit Musterlösungen und Sprechtraining.')));
  if (premium()) { seite.append(h('p', { class: 'karte-box' }, '✔ Premium ist für dein Konto freigeschaltet.')); return; }
  if (!konto) {
    seite.append(h('div', { class: 'karte-box' }, h('p', {}, 'Premium gibt es nur mit einem Konto.'),
      h('div', { class: 'knopfreihe' }, h('a', { class: 'btn', href: '#/registrieren' }, 'Konto erstellen'), h('a', { class: 'btn sek', href: '#/anmelden' }, 'Anmelden'))));
  }
  seite.append(h('div', { class: 'pr-angebote' }, ANGEBOTE.map((a) => h('div', { class: 'karte-box pr-angebot' },
    h('h2', {}, a.titel),
    h('p', { class: 'pr-preis' }, h('strong', { 'data-kein-i18n': '' }, a.preis), ' ', h('span', { class: 'klein' }, a.takt)),
    konto ? h('a', { class: 'btn', href: `${a.link}?client_reference_id=${encodeURIComponent(k.id)}`, target: '_blank', rel: 'noopener' }, 'Abonnieren')
      : h('span', { class: 'btn sek', 'aria-disabled': 'true' }, 'Abonnieren')))));
  seite.append(h('div', { class: 'karte-box' },
    h('p', { class: 'klein' }, 'Das Abo verlängert sich automatisch und ist jederzeit kündbar. Bezahlt wird sicher über Stripe.'),
    konto ? h('p', { class: 'klein' }, 'Nach der Zahlung wird Premium automatisch für dieses Konto freigeschaltet. Das dauert meistens weniger als eine Minute.') : null,
    konto ? h('div', { class: 'knopfreihe' }, h('button', { type: 'button', class: 'btn sek', onclick: pruefen }, 'Ich habe bezahlt – Zugang prüfen')) : null,
    konto ? status : null));
  // Wer vom Bezahlen zurückkommt, sieht den Zugang ohne Klick
  if (konto) {
    const beiRueckkehr = () => { if (!seite.isConnected) { document.removeEventListener('visibilitychange', beiRueckkehr); return; } if (document.visibilityState === 'visible') pruefen(); };
    document.addEventListener('visibilitychange', beiRueckkehr);
  }
}
