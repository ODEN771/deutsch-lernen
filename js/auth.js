// Konten und Anmeldung über Firebase: Konto in Firebase Authentication, Lernstand in Firestore (Sammlung „nutzer“).
// Der Lernstand liegt zusätzlich im Browser (schnell, funktioniert offline) und wird im Hintergrund abgeglichen.
// Gäste lernen nur lokal auf diesem Gerät.
import { store, LocalAdapter } from './storage.js';
import { verbinden, holeStand, speichereStand, loescheStand, istPremium, bezahlStatus, bestaetigungsMail } from './cloud.js';
import { setzePass } from './tresor.js';
import { sprache } from './i18n.js';

const SITZUNG = 'deutschlernen.sitzung', PRE = 'deutschlernen.v1.u.', KONTEN_ALT = 'deutschlernen.konten', ALT = 'deutschlernen.v1';
const norm = (mail) => String(mail || '').trim().toLowerCase();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

// Konten ab diesem Zeitpunkt müssen ihre E-Mail-Adresse bestätigen (gleicher Wert im Bezahldienst). Ältere Konten laufen unverändert weiter.
const STICHTAG = Date.parse('2026-12-25T18:40:00Z');
const FREMD = ['google.com', 'apple.com'];
export const ANBIETER_NAME = { 'google.com': 'Google', 'apple.com': 'Apple' };
const arten = (u) => (u.providerData || []).map((p) => p.providerId);
const istOffen = (u) => !u.emailVerified && !arten(u).some((a) => FREMD.includes(a)) && Date.parse(u.metadata?.creationTime || 0) >= STICHTAG;
export const istRelay = (mail) => /@privaterelay\.appleid\.com$/i.test(mail || '');

export class AuthFehler extends Error { constructor(feld, text) { super(text); this.feld = feld; } }
export const mailOk = (m) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(norm(m));
// 0–4: Länge, Groß/Klein, Ziffer, Sonderzeichen
export function staerke(pw) {
  let n = 0; if (pw.length >= 8) n++; if (pw.length >= 12) n++;
  if (/[a-zäöü]/.test(pw) && /[A-ZÄÖÜ]/.test(pw)) n++; if (/\d/.test(pw) && /[^\wäöüÄÖÜß]/.test(pw)) n++;
  return pw.length < 8 ? Math.min(n, 1) : n;
}

// ---- Sitzung (dieses Gerät) ----
function sitzung() {
  const v = sessionStorage.getItem(SITZUNG) || localStorage.getItem(SITZUNG);
  if (!v) return null; if (v === 'gast') return 'gast';
  try { const o = JSON.parse(v); return o && typeof o === 'object' && o.uid ? o : null; } catch { return null; }
}
function setzeSitzung(s, merken = true) {
  sessionStorage.removeItem(SITZUNG); localStorage.removeItem(SITZUNG);
  if (s) (merken ? localStorage : sessionStorage).setItem(SITZUNG, s === 'gast' ? 'gast' : JSON.stringify(s));
  store.useAdapter(s && s !== 'gast' ? cloudAdapter(s) : LocalAdapter);
  window.dispatchEvent(new CustomEvent('konto'));
}

// ---- Speicher: lokal sofort, Datenbank verzögert (spart Schreibzugriffe) ----
const lokal = (uid) => ({
  load() { try { return JSON.parse(localStorage.getItem(PRE + uid)); } catch { return null; } },
  save(s) { try { localStorage.setItem(PRE + uid, JSON.stringify(s)); } catch (e) { console.warn('Speichern fehlgeschlagen', e); } },
});
let ausstehend = null, timer = null;
async function hochladen() {
  clearTimeout(timer); timer = null;
  const a = ausstehend; ausstehend = null; if (!a) return;
  try { await speichereStand(a.uid, a.name, a.stand); }
  catch (e) { console.warn('Abgleich mit der Datenbank später', e?.code || e); ausstehend ||= a; timer = setTimeout(hochladen, 60000); }
}
function cloudAdapter(s) {
  const l = lokal(s.uid);
  return {
    load: () => l.load(),
    save(stand) {
      stand._gespeichert = Date.now(); l.save(stand);
      ausstehend = { uid: s.uid, name: s.name, stand };
      if (!timer) timer = setTimeout(hochladen, 20000);
    },
  };
}
// Beim Verlassen der Seite sofort hochladen
addEventListener('pagehide', () => { if (ausstehend) hochladen(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && ausstehend) hochladen(); });

// Premium = Freischaltung in der Datenbank (vom Besitzer) ODER bezahlter Zugang (Stripe, wie bei SQL Quest)
async function premiumHolen() {
  return { pay: await bezahlStatus().catch(() => null) };
}
function premiumAnwenden({ pay }) {
  const p = store.s.profile, jetzt = Date.now() / 1000;
  if (pay) { p.premiumBis = pay.bis || 0; p.besitzer = !!pay.besitzer; p.alleFrei = !!pay.alleFrei; p.paypal = pay.paypal || ''; p.stripeAbo = !!pay.stripeAbo; setzePass(pay.zugang); }
  // Ist der Bezahldienst gerade nicht erreichbar, gilt das zuletzt bekannte Ablaufdatum weiter
  // Premium-Inhalte liefert nur der Bezahldienst – er entscheidet (Zahlung, Besitzer, Aktion „alles frei“)
  const aktiv = pay ? !!(pay.paid || pay.besitzer || pay.alleFrei) : (p.premiumBis || 0) > jetzt;
  const vorher = !!p.premium;
  p.premium = aktiv; store.save();
  return vorher !== aktiv;
}

// Stand aus der Datenbank holen: der neuere Stand gewinnt; Premium aus der Datenbank übernehmen
async function abgleich(s, { neuZeichnen = true } = {}) {
  const l = lokal(s.uid), hier = l.load();
  const [dort, pr] = await Promise.all([holeStand(s.uid), premiumHolen(s.uid)]);
  let geaendert = false;
  if (dort?.stand && (!hier || (dort.stand._gespeichert || 0) > (hier._gespeichert || 0))) { l.save(dort.stand); geaendert = true; }
  else if (hier && (!dort || (hier._gespeichert || 0) > (dort.stand?._gespeichert || 0))) { ausstehend = { uid: s.uid, name: s.name, stand: hier }; hochladen(); }
  store.useAdapter(cloudAdapter(s));
  if (premiumAnwenden(pr)) geaendert = true;
  if (geaendert && neuZeichnen) window.dispatchEvent(new CustomEvent('konto'));
}

// Firebase-Fehler in verständliche Meldungen übersetzen
function fehler(e) {
  const c = e?.code || '';
  if (c === 'auth/email-already-in-use') return new AuthFehler('email', 'Für diese E-Mail-Adresse gibt es schon ein Konto. Melde dich an.');
  if (c === 'auth/invalid-email') return new AuthFehler('email', 'Bitte gib eine gültige E-Mail-Adresse ein.');
  if (c === 'auth/weak-password') return new AuthFehler('passwort', 'Das Passwort ist zu schwach. Nimm mindestens 8 Zeichen.');
  if (c === 'auth/too-many-requests') return new AuthFehler('passwort', 'Zu viele Versuche. Bitte warte ein paar Minuten.');
  if (c === 'auth/network-request-failed') return new AuthFehler('passwort', 'Keine Internetverbindung. Bitte versuch es noch einmal.');
  if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-login-credentials'].includes(c)) return new AuthFehler('passwort', 'E-Mail-Adresse oder Passwort stimmt nicht.');
  if (c === 'auth/expired-action-code' || c === 'auth/invalid-action-code') return new AuthFehler('code', 'Dieser Link ist abgelaufen oder wurde schon benutzt. Fordere bitte einen neuen Link an.');
  if (c === 'auth/user-disabled') return new AuthFehler('code', 'Dieses Konto ist gesperrt.');
  if (c === 'auth/requires-recent-login') return new AuthFehler('passwort', 'Bitte melde dich neu an und versuch es dann noch einmal.');
  if (c === 'auth/popup-blocked') return new AuthFehler('anbieter', 'Dein Browser hat das Anmeldefenster blockiert. Erlaube Pop-ups für diese Seite und versuch es noch einmal.');
  if (c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request' || c === 'auth/user-cancelled') return new AuthFehler('abbruch', 'Die Anmeldung wurde abgebrochen.');
  if (c === 'auth/credential-already-in-use' || c === 'auth/email-already-exists') return new AuthFehler('anbieter', 'Diese Anmeldung gehört schon zu einem anderen Konto.');
  if (c === 'auth/operation-not-allowed' || c === 'auth/unauthorized-domain') return new AuthFehler('anbieter', 'Diese Anmeldung ist gerade nicht verfügbar. Bitte nimm eine andere.');
  if (e instanceof AuthFehler) return e;
  if (/Failed to fetch|import|NetworkError/i.test(String(e?.message || e))) return new AuthFehler('passwort', 'Keine Verbindung zum Server. Prüfe dein Internet und versuch es noch einmal.');
  console.error(e); return new AuthFehler('passwort', 'Das hat nicht geklappt. Bitte versuch es noch einmal.');
}
async function fb(merken) {
  const v = await verbinden();
  if (merken != null) await v.A.setPersistence(v.auth, merken ? v.A.browserLocalPersistence : v.A.browserSessionPersistence);
  return v;
}
const sitzungAus = (u, name) => ({ uid: u.uid, name: name || u.displayName || (istRelay(u.email) || !u.email ? 'Deutsch-Fan' : norm(u.email).split('@')[0]), email: u.email || '', arten: arten(u), offen: istOffen(u), foto: (u.providerData || []).find((p) => p.photoURL)?.photoURL || '', erstellt: u.metadata?.creationTime ? new Date(u.metadata.creationTime).toISOString() : new Date().toISOString() });

// Neues Konto: der bisherige Lernstand (Gast) geht an das Konto über
async function kontoBeginnen(u, name, merken) {
  const alt = LocalAdapter.load();
  const uebernommen = !!(alt && (alt.xp > 0 || Object.keys(alt.lektionen || {}).length || Object.keys(alt.grundlagen || {}).length));
  const s = sitzungAus(u, name);
  if (uebernommen) lokal(s.uid).save(alt);
  setzeSitzung(s, merken);
  if (!store.s.profile.name && s.name !== 'Deutsch-Fan') store.s.profile.name = s.name.split(/\s+/)[0];
  store.s.profile.premium = false;
  store.save(); await hochladen();
  return { uebernommen, offen: s.offen };
}
// Sitzung nach einer Änderung am Konto (bestätigt, verknüpft) neu schreiben, ohne die Speicherart zu ändern
function sitzungAuffrischen(u) {
  const alt = sitzung(); if (!alt || alt === 'gast' || alt.uid !== u.uid) return;
  const neu = { ...sitzungAus(u, alt.name), erstellt: alt.erstellt };
  if (JSON.stringify(neu) !== JSON.stringify(alt)) (localStorage.getItem(SITZUNG) ? localStorage : sessionStorage).setItem(SITZUNG, JSON.stringify(neu));
}
// Anmeldung mit Google/Apple trifft auf ein bestehendes Konto mit derselben E-Mail-Adresse: Die Verknüpfung wartet,
// bis sich die Person einmal wie bisher angemeldet hat – so kann niemand fremde Konten übernehmen.
let wartend = null, v0 = null;
async function verknuepfen(v, u) {
  const w = wartend; wartend = null;
  if (!w || !w.cred || norm(w.email) !== norm(u.email)) return null;
  try { await v.A.linkWithCredential(u, w.cred); await u.reload(); return ANBIETER_NAME[w.id]; } catch (e) { console.warn('Verknüpfen', e?.code || e); return null; }
}
const anbieterObjekt = (v, id) => {
  if (id === 'google.com') { const p = new v.A.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return p; }
  const p = new v.A.OAuthProvider('apple.com'); p.addScope('email'); p.addScope('name'); p.setCustomParameters({ locale: { de: 'de_DE', en: 'en_US', ar: 'ar_SA', fr: 'fr_FR' }[sprache] || 'en_US' }); return p;
};
async function mailSenden(v, u) {
  const d = await bestaetigungsMail(u);
  if (!d.ersatz) return d;
  v.auth.languageCode = 'en'; // wie die Passwort-Mail: immer Englisch
  await v.A.sendEmailVerification(u, { url: `https://deutschstepbystep.com/?sprache=${sprache}`, handleCodeInApp: true });
  return { ok: true, warten: 60 };
}

// Alte, nur lokal gespeicherte Konten (vor Firebase): Lernstand beim ersten Anmelden übernehmen
const kontenAlt = () => { try { return JSON.parse(localStorage.getItem(KONTEN_ALT)) || {}; } catch { return {}; } };
async function hashAlt(passwort, salz) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(passwort), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salz), iterations: 120000, hash: 'SHA-256' }, key, 256));
}

export const auth = {
  start() {
    const s = sitzung();
    store.useAdapter(s && s !== 'gast' ? cloudAdapter(s) : LocalAdapter);
    if (s && s !== 'gast') {
      // im Hintergrund: Anmeldung prüfen und Lernstand abgleichen
      verbinden().then(async (v) => {
        const u = await v.bereit;
        if (!u || u.uid !== s.uid) { setzeSitzung(null); return; } // abgemeldet oder Konto gelöscht
        if (s.offen) await u.reload().catch(() => {});
        sitzungAuffrischen(u);
        if (s.offen && !istOffen(u)) { await u.getIdToken(true).catch(() => {}); window.dispatchEvent(new CustomEvent('konto')); }
        await abgleich(s);
      }).catch((e) => console.warn('Datenbank gerade nicht erreichbar – Lernstand bleibt auf diesem Gerät', e?.code || e?.message || e));
    }
  },
  aktuell() {
    const s = sitzung(); if (!s) return null;
    if (s === 'gast') return { id: 'gast', gast: true, name: 'Gast' };
    return { id: s.uid, name: s.name, email: s.email, erstellt: s.erstellt, offen: !!s.offen, arten: s.arten || ['password'], foto: s.foto || '' };
  },
  anzahl() { return 1; },
  // Premium neu aus der Datenbank lesen (z. B. nach dem Bezahlen)
  async premiumNeuLaden() {
    const s = sitzung(); if (!s || s === 'gast') return false;
    premiumAnwenden(await premiumHolen(s.uid));
    return !!store.s.profile.premium;
  },
  async registrieren({ name, email, passwort, merken = true }) {
    name = String(name || '').trim(); email = norm(email);
    if (name.length < 2) throw new AuthFehler('name', 'Bitte gib deinen Namen ein (mindestens 2 Zeichen).');
    if (!mailOk(email)) throw new AuthFehler('email', 'Bitte gib eine gültige E-Mail-Adresse ein.');
    if (passwort.length < 8) throw new AuthFehler('passwort', 'Das Passwort braucht mindestens 8 Zeichen.');
    let u;
    try {
      const v = await fb(merken);
      u = (await v.A.createUserWithEmailAndPassword(v.auth, email, passwort)).user;
      await v.A.updateProfile(u, { displayName: name });
      // Bestätigungs-E-Mail sofort; klappt es gerade nicht, bietet die nächste Seite „Noch einmal senden“ an
      if (istOffen(u)) this.mailLauf = mailSenden(v, u).then(() => true).catch((e) => { console.warn('Bestätigungs-E-Mail', e?.code || e); return false; });
    } catch (e) { throw fehler(e); }
    return kontoBeginnen(u, name, merken);
  },
  mailLauf: null,
  // Beim Öffnen der Anmeldeseite: SDK vorab laden, damit das Fenster direkt beim Klick aufgeht (sonst blockieren es Handys)
  vorbereiten(merken) { return fb(merken).then((v) => { v0 = v; }).catch(() => {}); },
  // Google/Apple: Anmelden und Registrieren in einem. Ohne await vor signInWithPopup, damit der Klick noch gilt.
  async mitAnbieter(id) {
    let v = v0, r;
    try {
      if (!v) v = await fb(true);
      r = await v.A.signInWithPopup(v.auth, anbieterObjekt(v, id));
    } catch (e) {
      if (e?.code === 'auth/account-exists-with-different-credential') {
        const P = id === 'google.com' ? v.A.GoogleAuthProvider : v.A.OAuthProvider;
        wartend = { id, cred: P.credentialFromError(e), email: e.customData?.email || '' };
        const f = new AuthFehler('verknuepfen', 'Für diese E-Mail-Adresse gibt es schon ein Konto. Melde dich einmal so an wie bisher – danach funktionieren beide Wege.');
        f.email = wartend.email; throw f;
      }
      throw fehler(e);
    }
    const u = r.user;
    if (v.A.getAdditionalUserInfo(r)?.isNewUser) return { neu: true, ...(await kontoBeginnen(u, u.displayName, true)) };
    const verknuepft = await verknuepfen(v, u);
    setzeSitzung(sitzungAus(u), true);
    try { await abgleich(sitzungAus(u), { neuZeichnen: false }); } catch (e) { console.warn('Abgleich später', e?.code || e); }
    window.dispatchEvent(new CustomEvent('konto'));
    return { neu: false, verknuepft };
  },
  // Google/Apple zusätzlich mit dem angemeldeten Konto verbinden (z. B. bei verborgener Apple-Adresse)
  async verbinden(id) {
    try {
      const v = v0 || await fb(); const u = v.auth.currentUser;
      if (!u) throw new AuthFehler('anbieter', 'Bitte melde dich neu an.');
      await v.A.linkWithPopup(u, anbieterObjekt(v, id)); sitzungAuffrischen(u);
    } catch (e) { if (e?.code === 'auth/provider-already-linked') return; throw fehler(e); }
  },
  // Bestätigungs-E-Mail noch einmal senden → Sekunden bis zum nächsten Versuch
  async bestaetigungSenden() {
    try {
      const v = await fb(); await v.bereit; const u = v.auth.currentUser;
      if (!u) throw new AuthFehler('mail', 'Bitte melde dich neu an.');
      const d = await mailSenden(v, u);
      return { gesendet: !!d.ok, bestaetigt: !!d.bestaetigt, warten: d.warten || 60, tag: !!d.tag };
    } catch (e) { throw fehler(e); }
  },
  // Ist die Adresse inzwischen bestätigt (auch auf einem anderen Gerät)?
  async bestaetigungPruefen() {
    const v = await fb(); await v.bereit; const u = v.auth.currentUser;
    if (!u) return false;
    await u.reload();
    if (istOffen(u)) return false;
    await u.getIdToken(true); // der Bezahldienst sieht die Bestätigung im neuen Ausweis
    sitzungAuffrischen(u); premiumAnwenden(await premiumHolen(u.uid));
    return true;
  },
  async anmelden(email, passwort, merken = true) {
    email = norm(email);
    let u, v, verknuepft = null;
    try {
      v = await fb(merken);
      try { u = (await v.A.signInWithEmailAndPassword(v.auth, email, passwort)).user; }
      catch (e) {
        // Altes lokales Konto mit diesem Passwort? Dann jetzt in Firebase anlegen und den Lernstand mitnehmen.
        const alt = Object.entries(kontenAlt()).find(([, x]) => x.email === email);
        if (!alt || !crypto.subtle || (await hashAlt(passwort, alt[1].salz)) !== alt[1].hash) throw e;
        u = (await v.A.createUserWithEmailAndPassword(v.auth, email, passwort)).user;
        await v.A.updateProfile(u, { displayName: alt[1].name });
        const stand = (() => { try { return JSON.parse(localStorage.getItem(PRE + alt[0])); } catch { return null; } })();
        if (stand) lokal(u.uid).save(stand);
        if (istOffen(u)) this.mailLauf = mailSenden(v, u).then(() => true).catch(() => false);
      }
      verknuepft = await verknuepfen(v, u);
    } catch (e) { throw fehler(e); }
    const s = sitzungAus(u);
    setzeSitzung(s, merken);
    try { await abgleich(s, { neuZeichnen: false }); } catch (e) { console.warn('Abgleich später', e?.code || e); }
    window.dispatchEvent(new CustomEvent('konto'));
    return { verknuepft, offen: s.offen };
  },
  alsGast() { setzeSitzung('gast', false); },
  abmelden() {
    if (ausstehend) hochladen();
    setzePass(null);
    verbinden().then((v) => v.A.signOut(v.auth)).catch(() => {});
    setzeSitzung(null);
  },
  async passwortVergessen(email) {
    email = norm(email);
    if (!mailOk(email)) throw new AuthFehler('email', 'Bitte gib zuerst deine E-Mail-Adresse ein.');
    // E-Mails immer auf Englisch. Der Link führt auf unsere eigene Seite (#/passwort-neu) und trägt die
    // gewählte Sprache mit, damit die Seite auch auf einem anderen Gerät in dieser Sprache erscheint.
    try {
      const v = await fb(); v.auth.languageCode = 'en';
      // handleCodeInApp: Firebase leitet den Link direkt auf unsere Seite weiter (mit mode/oobCode), statt eine eigene Seite zu zeigen
      await v.A.sendPasswordResetEmail(v.auth, email, { url: `https://deutschstepbystep.com/?sprache=${sprache}`, handleCodeInApp: true });
    }
    catch (e) { if (e?.code !== 'auth/user-not-found') throw fehler(e); }
  },
  // Link aus der E-Mail: Code prüfen (liefert die E-Mail-Adresse) und neues Passwort setzen
  async resetCodePruefen(code) {
    try { const v = await fb(); return await v.A.verifyPasswordResetCode(v.auth, code); } catch (e) { throw fehler(e); }
  },
  async resetAbschliessen(code, neu) {
    if (neu.length < 8) throw new AuthFehler('neu', 'Das neue Passwort braucht mindestens 8 Zeichen.');
    try { const v = await fb(); await v.A.confirmPasswordReset(v.auth, code, neu); } catch (e) { throw fehler(e); }
  },
  async aktionAnwenden(code) {
    try { const v = await fb(); await v.A.applyActionCode(v.auth, code); } catch (e) { throw fehler(e); }
  },
  async passwortAendern(alt, neu) {
    if (neu.length < 8) throw new AuthFehler('neu', 'Das neue Passwort braucht mindestens 8 Zeichen.');
    try {
      const v = await fb(); await v.bereit; const u = v.auth.currentUser;
      if (!u) throw new AuthFehler('alt', 'Bitte melde dich neu an.');
      await v.A.reauthenticateWithCredential(u, v.A.EmailAuthProvider.credential(u.email, alt));
      await v.A.updatePassword(u, neu);
    } catch (e) { const f = fehler(e); if (['auth/invalid-credential', 'auth/wrong-password'].includes(e?.code)) throw new AuthFehler('alt', 'Das aktuelle Passwort stimmt nicht.'); throw f; }
  },
  async kontoLoeschen(passwort) {
    const s = sitzung(); if (!s || s === 'gast') return;
    try {
      const v = await fb(); await v.bereit; const u = v.auth.currentUser;
      if (!u) throw new AuthFehler('passwort', 'Bitte melde dich neu an.');
      // Mit Passwort: Passwort prüfen. Nur Google/Apple: die Anmeldung muss frisch sein (sonst lehnt Firebase das Löschen ab).
      if (arten(u).includes('password')) await v.A.reauthenticateWithCredential(u, v.A.EmailAuthProvider.credential(u.email, passwort));
      else if (Date.now() - Date.parse(u.metadata.lastSignInTime) > 4 * 60e3) throw new AuthFehler('passwort', 'Melde dich zur Sicherheit ab und neu an. Danach kannst du dein Konto innerhalb von 4 Minuten löschen.');
      ausstehend = null; clearTimeout(timer); timer = null;
      await loescheStand(u.uid);
      await v.A.deleteUser(u);
    } catch (e) { if (['auth/invalid-credential', 'auth/wrong-password'].includes(e?.code)) throw new AuthFehler('passwort', 'Das Passwort stimmt nicht.'); throw fehler(e); }
    localStorage.removeItem(PRE + s.uid); setzeSitzung(null);
  },
};
// alte Aufrufe ohne Server (nicht mehr nötig)
export const ALTER_SPEICHER = ALT;
