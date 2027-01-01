// Vorab erzeugte Aufnahmen („Konserven“): kleine, komprimierte Audiodateien für alle festen Kursinhalte.
// Sie liegen verschlüsselt bei den Inhalten (content/audio/…) und werden erst beim Abspielen geladen.
// Vorteil: Lernende brauchen kein 100-MB-Modell, der Ton startet sofort – auch auf alten Handys.
import { ladeJson, ladeBinaer } from './tresor.js';
import { schluessel } from './sprechplan.js';

const ORDNER = 'content/audio/';
export { schluessel };
export const pfad = (k, endung) => `${ORDNER}${k.slice(0, 2)}/${k}.${endung}`;

// Kurze Netzstörung: bis zu zweimal neu versuchen, bevor die Computerstimme einspringt (nicht bei „fehlt“ oder „Premium“)
async function nochmal(f) {
  for (const ms of [300, 900]) {
    try { return await f(); } catch (e) { if (e?.premium || /: 40[34]$/.test(String(e?.message)) || navigator.onLine === false) throw e; }
    await new Promise((r) => setTimeout(r, ms));
  }
  return f();
}

// Verzeichnis: { format: 'mp3', mime: 'audio/mpeg', schluessel: [...] }. Fehlt es, gibt es einfach keine Konserven.
let verzeichnis = null, status; // status: undefined = noch nicht geprüft, true/false = Aufnahmen vorhanden?
export const vorhanden = () => status;
export function lade() {
  return (verzeichnis ||= nochmal(() => ladeJson(ORDNER + 'index.json'))
    .then((j) => { const v = { mime: j.mime || 'audio/mpeg', menge: new Set(j.schluessel || []), frei: j.frei ? new Set(j.frei) : null }; status = v.menge.size > 0; return v; })
    .catch((e) => {
      // Datei fehlt (404) = keine Aufnahmen. Andere Fehler (noch gesperrt, offline): später noch einmal versuchen.
      if (/: 404$/.test(String(e?.message))) status = false; else verzeichnis = null;
      return { mime: 'audio/mpeg', menge: new Set() };
    }));
}
export const anzahl = async () => (await lade()).menge.size;
// Gibt es diese Aufnahme laut Verzeichnis? (ohne sie zu laden)
export const gibtEs = async (text, sid, marke) => (await lade()).menge.has(await schluessel(text, sid, marke));
// Adresse (Blob-URL) der Aufnahme oder null, wenn es keine gibt
export async function hole(text, sid, marke) {
  const v = await lade(); if (!v.menge.size) return null;
  const k = await schluessel(text, sid, marke); if (!v.menge.has(k)) return null;
  // Aufnahmen aus Premium-Inhalten liefert der Bezahldienst; ohne Premium gibt es sie nicht
  let daten;
  try { daten = await nochmal(() => ladeBinaer(pfad(k, 'bin'), !!v.frei && !v.frei.has(k))); } catch (e) { if (e?.premium) return null; throw e; }
  return URL.createObjectURL(new Blob([daten], { type: v.mime }));
}
