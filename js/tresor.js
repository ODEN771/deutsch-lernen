// Privater Zugang: Alle Lerninhalte liegen verschlüsselt (AES-256-GCM) auf dem Server.
// Ohne Passwort lässt sich nichts lesen. Der Schlüssel wird aus dem Passwort abgeleitet (PBKDF2-SHA256).
const KEY = 'deutschlernen.schluessel';
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const zuB64 = (u8) => btoa(String.fromCharCode(...new Uint8Array(u8)));
let schluessel = null;

async function rohLaden() {
  let roh = null;
  try { roh = localStorage.getItem(KEY) || sessionStorage.getItem(KEY); } catch { /* egal */ }
  if (!roh) return null;
  try { return await crypto.subtle.importKey('raw', b64(roh), 'AES-GCM', false, ['decrypt']); } catch { return null; }
}

async function entschluesseln(obj, k = schluessel) {
  if (!obj || obj.tresor !== 1) return obj; // unverschlüsselte Datei
  const klar = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(obj.iv) }, k, b64(obj.ct));
  return JSON.parse(new TextDecoder().decode(klar));
}

// Ersetzt fetch(...).json() für alle Inhaltsdateien
export async function ladeJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return entschluesseln(await r.json());
}

// Binärdateien (vorab erzeugte Audio-Aufnahmen): „DSA1“ + 12 Byte IV + AES-GCM-Daten. Andere Dateien bleiben unverändert.
export async function ladeBinaer(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const u = new Uint8Array(await r.arrayBuffer());
  if (u.length < 17 || u[0] !== 68 || u[1] !== 83 || u[2] !== 65 || u[3] !== 49) return u.buffer;
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(4, 16) }, schluessel, u.subarray(16));
}

export async function istOffen() {
  if (schluessel) return true;
  const k = await rohLaden();
  if (!k) return false;
  try { await entschluesseln(await (await fetch('content/index.json')).json(), k); schluessel = k; return true; } catch { return false; }
}

export async function entsperren(passwort, merken) {
  const info = await (await fetch('content/tresor.json')).json();
  const basis = await crypto.subtle.importKey('raw', new TextEncoder().encode(passwort), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: b64(info.salz), iterations: info.runden }, basis, 256);
  const k = await crypto.subtle.importKey('raw', bits, 'AES-GCM', false, ['decrypt']);
  try { await entschluesseln(await (await fetch('content/index.json')).json(), k); } catch { return false; }
  schluessel = k;
  try { (merken ? localStorage : sessionStorage).setItem(KEY, zuB64(bits)); } catch { /* egal */ }
  return true;
}

export function sperren() {
  schluessel = null;
  try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); } catch { /* egal */ }
  location.reload();
}

// Sperrbildschirm – blockiert, bis das richtige Passwort eingegeben wurde
export function sperrBildschirm() {
  return new Promise((fertig) => {
    const box = document.createElement('div');
    box.className = 'tresor';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'tresor-titel');
    box.innerHTML = `<form class="tresor-karte" autocomplete="on">
      <div class="tresor-logo" aria-hidden="true">D</div>
      <h1 id="tresor-titel">Privater Bereich</h1>
      <p class="klein">Diese Lernplattform ist privat. Gib dein Zugangspasswort ein.</p>
      <label class="tresor-feld"><span>Passwort</span><input type="password" name="passwort" autocomplete="current-password" required></label>
      <label class="tresor-merken"><input type="checkbox" name="merken" checked> Auf diesem Gerät merken</label>
      <p class="tresor-fehler" role="alert" hidden>Das Passwort stimmt nicht.</p>
      <button class="btn" type="submit">Öffnen</button>
    </form>`;
    const f = box.querySelector('form'), fehler = box.querySelector('.tresor-fehler'), knopf = box.querySelector('button');
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      knopf.disabled = true; fehler.hidden = true;
      const ok = await entsperren(f.passwort.value, f.merken.checked).catch(() => false);
      knopf.disabled = false;
      if (ok) { box.remove(); fertig(); } else { fehler.hidden = false; f.passwort.select(); }
    });
    document.body.append(box);
    f.passwort.focus();
  });
}
