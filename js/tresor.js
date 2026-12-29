// Inhalte laden. Zwei Arten verschlüsselter Dateien (AES-256-GCM):
//  {"tresor": 1} / "DSA1": kostenloser Teil – der Schlüssel steht hier offen, jeder kann ihn lesen.
//  {"tresor": 2} / "DSA2": Premium – nur der Bezahldienst (Cloudflare-Worker) kennt den Schlüssel. Er prüft das Konto
//                          und liefert den Inhalt entschlüsselt nur an zahlende Konten und den Besitzer.
// Direkte Links auf Premium-Dateien zeigen deshalb nur unlesbare Daten.
import { BEZAHL_DIENST } from './cloud.js';

const FREI = 'N4peBgDPXqrxwfu/DzbVAitxrvf64Omwfn1ULlxTKPE=';
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
let frei = null;
const freiKey = () => (frei ||= crypto.subtle.importKey('raw', b64(FREI), 'AES-GCM', false, ['decrypt']));

export class PremiumFehler extends Error { constructor(pfad) { super('Premium: ' + pfad); this.name = 'PremiumFehler'; this.premium = true; } }

// Premium-Pass vom Bezahldienst (kommt mit der Konto-Prüfung, gilt 2 Stunden)
let pass = null, passHolen = null;
export function setzePass(p) { pass = p || null; }
async function aktuellerPass(neu = false) {
  if (pass && !neu) return pass;
  passHolen ||= import('./auth.js').then(({ auth }) => auth.premiumNeuLaden()).catch(() => false).finally(() => { passHolen = null; });
  await passHolen;
  return pass;
}
// Dateien, die immer Premium sind – sie werden gleich beim Bezahldienst angefragt
const PREMIUM = /^content\/(a1|a2|b1|b2|c1|pruefungen)\/|^content\/(einstufung|stolpersteine|grundlagen-premium)\.json$/;
export const istPremiumPfad = (url) => PREMIUM.test(url);

async function vomDienst(url, art) {
  for (let versuch = 0; versuch < 2; versuch++) {
    const p = await aktuellerPass(versuch > 0);
    if (!p) throw new PremiumFehler(url);
    const r = await fetch(`${BEZAHL_DIENST}/inhalt?pfad=${encodeURIComponent(url)}`, { headers: { 'X-Zugang': p } });
    if (r.ok) return art === 'json' ? r.json() : r.arrayBuffer();
    if (r.status !== 403) throw new Error(`${url}: ${r.status}`);
    pass = null; // abgelaufen: einmal neu holen
  }
  throw new PremiumFehler(url);
}

// Ersetzt fetch(...).json() für alle Inhaltsdateien
export async function ladeJson(url) {
  if (istPremiumPfad(url)) return vomDienst(url, 'json');
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const obj = await r.json();
  if (!obj || !obj.tresor) return obj; // unverschlüsselte Datei
  if (obj.tresor === 2) return vomDienst(url, 'json');
  const klar = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(obj.iv) }, await freiKey(), b64(obj.ct));
  return JSON.parse(new TextDecoder().decode(klar));
}

// Aufnahmen: „DSA1“ + 12 Byte IV + Daten (frei) oder „DSA2“/„DSA3“ (Premium, über den Bezahldienst).
// premium = true: gleich beim Dienst anfragen (aus dem Verzeichnis bekannt).
export async function ladeBinaer(url, premium = false) {
  if (premium) return vomDienst(url, 'bin');
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const u = new Uint8Array(await r.arrayBuffer());
  if (u.length < 17 || u[0] !== 68 || u[1] !== 83 || u[2] !== 65) return u.buffer;
  if (u[3] === 50 || u[3] === 51) return vomDienst(url, 'bin');
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(4, 16) }, await freiKey(), u.subarray(16));
}
