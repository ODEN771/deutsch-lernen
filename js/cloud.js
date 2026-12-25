// Verbindung zu Firebase (Konten + Datenbank). Wird erst bei Bedarf geladen; ohne Internet läuft die Seite weiter.
// Die Web-Konfiguration ist öffentlich (kein Geheimnis) – geschützt wird über Firestore-Regeln.
export const FIREBASE = {
  apiKey: 'AIzaSyC1HD7CqhyxrTAqzZWvOigud6LWp59boRM',
  authDomain: 'deutsch-lernen-4ee0c.firebaseapp.com',
  projectId: 'deutsch-lernen-4ee0c',
  storageBucket: 'deutsch-lernen-4ee0c.firebasestorage.app',
  messagingSenderId: '340012834845',
  appId: '1:340012834845:web:87c1ff75daa03e024da6f4',
};
const SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
let laden = null;

export function verbinden() {
  return (laden ||= (async () => {
    const [app, A, F] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]);
    const fbApp = app.initializeApp(FIREBASE);
    const auth = A.getAuth(fbApp);
    const db = F.getFirestore(fbApp);
    // erster Anmeldezustand (aus dem Speicher des Browsers, funktioniert auch offline)
    const bereit = new Promise((r) => { const stop = A.onAuthStateChanged(auth, (u) => { stop(); r(u); }); });
    return { auth, db, A, F, bereit };
  })().catch((e) => { laden = null; throw e; }));
}

// Welche Anmelde-Anbieter sind in Firebase eingeschaltet? Der Knopf erscheint von selbst, sobald der Anbieter dort eingerichtet ist.
const ANB = 'dl-anbieter';
export const anbieterBekannt = () => { try { return JSON.parse(localStorage.getItem(ANB)) || {}; } catch { return {}; } };
let anbLauf = null;
export const anbieterLaden = () => (anbLauf ||= Promise.all(['google.com', 'apple.com'].map(async (id) => {
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:createAuthUri?key=' + FIREBASE.apiKey, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ providerId: id, continueUri: `https://${FIREBASE.authDomain}/__/auth/handler` }) });
  if (r.status >= 500 || r.status === 429) throw new Error('Anbieter ' + r.status);
  return [id, r.ok];
})).then((l) => { const o = Object.fromEntries(l); try { localStorage.setItem(ANB, JSON.stringify(o)); } catch { /* privat */ } return o; }).catch(() => { anbLauf = null; return anbieterBekannt(); }));

// Lernstand eines Kontos in der Datenbank
export async function holeStand(uid) {
  const { db, F } = await verbinden();
  const snap = await F.getDoc(F.doc(db, 'nutzer', uid));
  if (!snap.exists()) return null;
  try { return { ...snap.data(), stand: JSON.parse(snap.data().stand) }; } catch { return null; }
}
export async function speichereStand(uid, name, stand) {
  const { db, F } = await verbinden();
  await F.setDoc(F.doc(db, 'nutzer', uid), { name: name || '', stand: JSON.stringify(stand), aktualisiert: Date.now() });
}
export async function loescheStand(uid) {
  const { db, F } = await verbinden();
  await F.deleteDoc(F.doc(db, 'nutzer', uid));
}
// Premium wird vom Besitzer in der Firebase-Konsole gesetzt: Sammlung „premium“, Dokument = Konto-ID, Feld aktiv = true
// Premium: Dokument premium/{uid} mit aktiv: true; optional bis: 'JJJJ-MM-TT' = letzter Tag des Zugangs (leer = ohne Ende)
export async function istPremium(uid) {
  const { db, F } = await verbinden();
  try { const s = await F.getDoc(F.doc(db, 'premium', uid)); if (!s.exists() || s.data().aktiv !== true) return false; const bis = s.data().bis; return !bis || String(bis) >= new Date().toISOString().slice(0, 10); } catch { return false; }
}

// Bezahlung wie bei SQL Quest: Stripe-Zahlungslink mit client_reference_id = Konto-ID.
// Der Stripe-Webhook vermerkt jede Zahlung; dieser kleine Dienst sagt, ob und bis wann das Konto bezahlt hat.
export const BEZAHL_DIENST = 'https://deutsch-pay.zaidelkarim7.workers.dev';
// { paid, bis (Sekunden) } oder null, wenn der Dienst nicht erreichbar ist
export async function bezahlStatus() {
  const v = await verbinden(); await v.bereit;
  const u = v.auth.currentUser; if (!u) return null;
  const stopp = new AbortController(), t = setTimeout(() => stopp.abort(), 8000);
  try {
    const r = await fetch(BEZAHL_DIENST + '/check', { method: 'POST', headers: { Authorization: 'Bearer ' + (await u.getIdToken()) }, signal: stopp.signal });
    if (!r.ok) return null;
    const d = await r.json();
    return d && typeof d.paid === 'boolean' ? d : null;
  } catch { return null; } finally { clearTimeout(t); }
}

// Gestaltete Bestätigungs-E-Mail über den eigenen Dienst: { ok } | { warten } (zu früh) | { ersatz } (Dienst nicht eingerichtet → Firebase schickt sie)
export async function bestaetigungsMail(u) {
  const stopp = new AbortController(), t = setTimeout(() => stopp.abort(), 12000);
  try {
    const r = await fetch(BEZAHL_DIENST + '/konto/bestaetigen', { method: 'POST', headers: { Authorization: 'Bearer ' + (await u.getIdToken(true)), 'Content-Type': 'application/json' }, body: '{}', signal: stopp.signal });
    const d = await r.json().catch(() => ({}));
    return d.ok || d.warten ? d : { ersatz: true };
  } catch { return { ersatz: true }; } finally { clearTimeout(t); }
}

// Besitzer-Bereich: Aufrufe an den Bezahldienst (nur mit dem angemeldeten Besitzer-Konto erlaubt – geprüft auf dem Server)
export const adminAufruf = (was, body) => dienstAufruf('admin/' + was, body);
async function dienstAufruf(pfad, body) {
  const v = await verbinden(); await v.bereit;
  const u = v.auth.currentUser; if (!u) throw new Error('Bitte melde dich an.');
  const r = await fetch(`${BEZAHL_DIENST}/${pfad}`, { method: 'POST', headers: { Authorization: 'Bearer ' + (await u.getIdToken()), 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Fehler ' + r.status);
  return d;
}
// Öffentlicher Hinweis (vom Besitzer gesetzt)
export async function seitenHinweis() {
  return (await info()).hinweis || '';
}
let infoLauf = null;
const info = () => (infoLauf ||= fetch(`${BEZAHL_DIENST}/info`).then((r) => (r.ok ? r.json() : {})).catch(() => { infoLauf = null; return {}; }));
// PayPal: nur sichtbar, wenn der Besitzer es eingerichtet und eingeschaltet hat
export const paypalAn = async () => (await info()).paypal === true;
// was: 'abo' { id, sprache } → { link } | 'pruefen' { sub } → { ok } | 'kuendigen' → { ok, bis }
export const paypalAufruf = (was, body) => dienstAufruf('paypal/' + was, body);

// ---- Freunde-Rangliste (freiwillig, standardmäßig aus) ----
// Sammlung „rangliste“, Dokument = Konto-ID: { name, code, xp, woche, serie, stufe, aktualisiert }.
// Gelesen wird nur über den Freundescode – es gibt keine öffentliche Liste aller Lernenden.
export async function ranglisteSetzen(uid, eintrag) {
  const { db, F } = await verbinden();
  await F.setDoc(F.doc(db, 'rangliste', uid), { ...eintrag, aktualisiert: Date.now() });
}
export async function ranglisteLoeschen(uid) {
  const { db, F } = await verbinden();
  await F.deleteDoc(F.doc(db, 'rangliste', uid));
}
export async function ranglisteHolen(codes) {
  const { db, F } = await verbinden(), out = [];
  for (let i = 0; i < codes.length; i += 10) {
    const snap = await F.getDocs(F.query(F.collection(db, 'rangliste'), F.where('code', 'in', codes.slice(i, i + 10))));
    snap.forEach((d) => out.push(d.data()));
  }
  return out;
}
