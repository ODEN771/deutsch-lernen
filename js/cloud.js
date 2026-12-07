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
export async function istPremium(uid) {
  const { db, F } = await verbinden();
  try { const s = await F.getDoc(F.doc(db, 'premium', uid)); return s.exists() && s.data().aktiv === true; } catch { return false; }
}
