// Google Analytics 4 – nur wenn in tools/web/einstellungen.json eine Mess-ID steht UND der Besucher zustimmt. Sonst wird nichts geladen und nichts gespeichert.
const KEY = 'dsbs-messung'; let bereit = false; const warten = [];
const meta = () => document.querySelector('meta[name=messung]');
const lies = () => { try { return localStorage.getItem(KEY); } catch { return 'nein'; } };
export const erlaubt = () => lies() === 'ja'; // in der Plattform nur messen, wenn auf der öffentlichen Seite zugestimmt wurde
function laden(id) {
  if (bereit) return; bereit = true; window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date()); window.gtag('config', id, { anonymize_ip: true });
  const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id); document.head.append(s);
  warten.splice(0).forEach(([n, d]) => window.gtag('event', n, d));
}
// Ereignisse der Plattform: melde('sign_up'), melde('purchase')
export function melde(name, daten = {}) { if (!meta() || lies() !== 'ja') return; if (bereit) window.gtag('event', name, daten); else warten.push([name, daten]); }
export function messungStarten() {
  const m = meta(); if (!m?.content) return; const w = lies();
  if (w === 'ja') return laden(m.content); if (w === 'nein') return;
  const box = document.createElement('div'), p = document.createElement('p'); box.className = 'einwilligung'; box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'Analytics'); p.textContent = m.dataset.frage;
  const knopf = (t, v) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sek'; b.textContent = t; b.onclick = () => { try { localStorage.setItem(KEY, v); } catch { /* egal */ } box.remove(); if (v === 'ja') laden(m.content); }; return b; };
  box.append(p, knopf(m.dataset.nein, 'nein'), knopf(m.dataset.ja, 'ja')); document.body.append(box);
}
