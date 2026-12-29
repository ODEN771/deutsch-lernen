#!/usr/bin/env python3
"""Inhalte ver- und entschlüsseln (AES-256-GCM, Schlüssel per PBKDF2-SHA256 aus dem Passwort).

  TRESOR_PASSWORT=... python3 tools/tresor.py entschluesseln  ../inhalt-klar   # content/ -> Klartext-Ordner
  TRESOR_PASSWORT=... python3 tools/tresor.py verschluesseln  ../inhalt-klar   # Klartext-Ordner -> content/
  TRESOR_PASSWORT=... python3 tools/tresor.py neu             ../inhalt-klar   # neues Salz (= neues Passwort) + verschlüsseln
  TRESOR_PASSWORT=... python3 tools/tresor.py audio           ../audio-klar    # vorab erzeugte Aufnahmen (MP3) -> content/audio/

Aufnahmen: Das Audio-Studio (#/besitzer → Audio-Studio) oder tools/audio-studio.mjs legt MP3-Dateien in einen Ordner
audio-klar/xx/<schlüssel>.mp3. "audio" verschlüsselt sie nach content/audio/xx/<schlüssel>.bin und schreibt das
Verzeichnis content/audio/index.json. "verschluesseln" und "neu" nehmen den Ordner audio-klar neben dem Klartext-Ordner
automatisch mit, wenn es ihn gibt.

Den Klartext-Ordner NIE ins Repository legen.

Öffentliche Seite (seit Dezember 2026): zwei Schlüssel statt Passwort.
  FREI_KEY=… SITE_SECRET=… python3 tools/tresor.py veroeffentlichen ../inhalt-klar ../audio-klar freie.json
    (mit NUR_INHALT=1 bleiben die Aufnahmen unverändert, z. B. wenn sich nur Texte geändert haben)
    - kostenlos (Grundkurs-Module mit "kostenlos": true, index.json, Hörproben): Schlüssel FREI_KEY, steht offen in js/tresor.js
      -> {"tresor": 1, …} bzw. b"DSA1"
    - alles andere: Inhaltsschlüssel = HMAC-SHA256(SITE_SECRET, "inhalt-v1"); nur der Cloudflare-Worker deutsch-pay kennt
      SITE_SECRET und gibt entschlüsselte Inhalte nur an zahlende Konten und den Besitzer heraus -> {"tresor": 2, …} bzw. b"DSA2"
    - neue Aufnahmen NACHTRAGEN, ohne die vorhandenen anzufassen (braucht nur SITE_SECRET):
        SITE_SECRET=… python3 tools/tresor.py ergaenzen ../audio-klar
    - dasselbe OHNE SITE_SECRET (öffentlicher Schlüssel von https://<worker>/aufnahmen-schluessel; Dateien b"DSA3"):
        OEFFENTLICH=… python3 tools/tresor.py nachtragen ../audio-klar
    - freie.json: Liste der freien Aufnahmen (node tools/freie-aufnahmen.mjs ../inhalt-klar > freie.json)
"""
import base64, json, os, re, sys, glob, hmac, hashlib
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

HIER = os.path.dirname(os.path.abspath(__file__))
CONTENT = os.path.join(HIER, '..', 'content')
INFO = os.path.join(CONTENT, 'tresor.json')
b64 = lambda b: base64.b64encode(b).decode()

def schluessel(pw, info):
    kdf = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=base64.b64decode(info['salz']), iterations=info['runden'])
    return kdf.derive(pw.encode())

def dateien(wurzel):
    return sorted(p for p in glob.glob(os.path.join(wurzel, '**', '*.json'), recursive=True)
                  if os.path.basename(p) not in ('tresor.json', 'dateien.json', 'alle-dateien.json') and os.sep + 'audio' + os.sep not in p)

def audio(pw, klar):
    """MP3-Aufnahmen verschlüsseln: Datei = b'DSA1' + 12 Byte IV + AES-GCM-Daten. Unveränderte Dateien bleiben stehen."""
    k = AESGCM(schluessel(pw, json.load(open(INFO))))
    ziel = os.path.join(CONTENT, 'audio'); os.makedirs(ziel, exist_ok=True)
    marke = os.path.join(ziel, '.salz'); salz = json.load(open(INFO))['salz']
    frisch = not os.path.exists(marke) or open(marke).read() != salz   # neues Passwort: alles neu verschlüsseln
    quellen = sorted(glob.glob(os.path.join(klar, '**', '*.mp3'), recursive=True)) if os.path.isdir(klar) else []
    namen, neu = [], 0
    for p in quellen:
        name = os.path.splitext(os.path.basename(p))[0]; namen.append(name)
        z = os.path.join(ziel, name[:2], name + '.bin')
        if not frisch and os.path.exists(z) and os.path.getmtime(z) >= os.path.getmtime(p): continue
        os.makedirs(os.path.dirname(z), exist_ok=True)
        iv = os.urandom(12)
        open(z, 'wb').write(b'DSA1' + iv + k.encrypt(iv, open(p, 'rb').read(), None)); neu += 1
    # Aufnahmen entfernen, die es im Klartext-Ordner nicht mehr gibt
    weg = 0
    if quellen:
        for z in glob.glob(os.path.join(ziel, '**', '*.bin'), recursive=True):
            if os.path.splitext(os.path.basename(z))[0] not in set(namen): os.remove(z); weg += 1
    iv = os.urandom(12)
    daten = json.dumps({'format': 'mp3', 'mime': 'audio/mpeg', 'schluessel': namen}, separators=(',', ':')).encode()
    json.dump({'tresor': 1, 'iv': b64(iv), 'ct': b64(k.encrypt(iv, daten, None))}, open(os.path.join(ziel, 'index.json'), 'w'))
    open(marke, 'w').write(salz)
    print(f'{len(namen)} Aufnahmen im Verzeichnis ({neu} neu verschlüsselt, {weg} entfernt)')

def verschluesseln(pw, klar, neu=False):
    if neu or not os.path.exists(INFO):
        json.dump({'salz': b64(os.urandom(16)), 'runden': 250000}, open(INFO, 'w'))
    k = AESGCM(schluessel(pw, json.load(open(INFO))))
    liste = []
    for p in dateien(klar):
        rel = os.path.relpath(p, klar)
        daten = json.dumps(json.load(open(p, encoding='utf-8')), ensure_ascii=False, separators=(',', ':')).encode()
        iv = os.urandom(12)
        ziel = os.path.join(CONTENT, rel)
        os.makedirs(os.path.dirname(ziel), exist_ok=True)
        json.dump({'tresor': 1, 'iv': b64(iv), 'ct': b64(k.encrypt(iv, daten, None))}, open(ziel, 'w'))
        liste.append('content/' + rel.replace(os.sep, '/'))
    json.dump(liste, open(os.path.join(CONTENT, 'dateien.json'), 'w'))
    print(f'{len(liste)} Dateien verschlüsselt')
    audio(pw, os.path.join(os.path.dirname(os.path.abspath(klar)), 'audio-klar'))

def veroeffentlichen(klar, audio_klar, freie_liste):
    frei = AESGCM(base64.b64decode(os.environ['FREI_KEY']))
    premium = AESGCM(hmac.new(os.environ['SITE_SECRET'].strip().encode(), b'inhalt-v1', hashlib.sha256).digest())
    def schreibe(rel, obj, ist_frei):
        daten = json.dumps(obj, ensure_ascii=False, separators=(',', ':')).encode()
        iv = os.urandom(12); k = frei if ist_frei else premium
        ziel = os.path.join(CONTENT, rel); os.makedirs(os.path.dirname(ziel), exist_ok=True)
        json.dump({'tresor': 1 if ist_frei else 2, 'iv': b64(iv), 'ct': b64(k.encrypt(iv, daten, None))}, open(ziel, 'w'))
        return 'content/' + rel.replace(os.sep, '/')
    frei_liste, premium_liste = [], []
    for p in dateien(klar):
        rel = os.path.relpath(p, klar); obj = json.load(open(p, encoding='utf-8'))
        if rel == 'grundlagen.json':
            # frei: kostenlose Module vollständig; Premium-Module nur als Gerüst (Titel, Ziel, Dauer) für die Übersicht
            gerüst = lambda l: {k: l[k] for k in ('id', 'titel', 'ziel', 'dauer') if k in l}
            offen = {**obj, 'module': [m if m.get('kostenlos') else {**m, 'lektionen': [gerüst(l) for l in m['lektionen']], 'premium': True} for m in obj['module']]}
            offen['abschluss'] = {k: v for k, v in (obj.get('abschluss') or {}).items() if k in ('titel', 'hinweis', 'dauer')}
            frei_liste.append(schreibe(rel, offen, True))
            voll = {'module': [m for m in obj['module'] if not m.get('kostenlos')], 'abschluss': obj.get('abschluss')}
            premium_liste.append(schreibe('grundlagen-premium.json', voll, False))
        elif rel == 'index.json':
            frei_liste.append(schreibe(rel, obj, True))
        else:
            premium_liste.append(schreibe(rel, obj, False))
    json.dump(frei_liste, open(os.path.join(CONTENT, 'dateien.json'), 'w'))   # vorab im Browser gespeichert
    json.dump(frei_liste + premium_liste, open(os.path.join(CONTENT, 'alle-dateien.json'), 'w'))
    if os.path.exists(INFO): os.remove(INFO)
    if os.environ.get('NUR_INHALT'):   # nur Texte geändert: Aufnahmen bleiben unverändert (kein riesiger Upload)
        print(f'{len(frei_liste)} freie Dateien, {len(premium_liste)} Premium-Dateien (Aufnahmen unverändert)'); return
    # Aufnahmen
    freie = set(json.load(open(freie_liste)))
    ziel = os.path.join(CONTENT, 'audio')
    for alt in glob.glob(os.path.join(ziel, '**', '*.bin'), recursive=True): os.remove(alt)
    if os.path.exists(os.path.join(ziel, '.salz')): os.remove(os.path.join(ziel, '.salz'))
    namen, nf = [], 0
    for p in sorted(glob.glob(os.path.join(audio_klar, '**', '*.mp3'), recursive=True)):
        name = os.path.splitext(os.path.basename(p))[0]; namen.append(name)
        ist_frei = name in freie; nf += ist_frei
        z = os.path.join(ziel, name[:2], name + '.bin'); os.makedirs(os.path.dirname(z), exist_ok=True)
        iv = os.urandom(12)
        open(z, 'wb').write((b'DSA1' if ist_frei else b'DSA2') + iv + (frei if ist_frei else premium).encrypt(iv, open(p, 'rb').read(), None))
    iv = os.urandom(12)
    daten = json.dumps({'format': 'mp3', 'mime': 'audio/mpeg', 'schluessel': namen, 'frei': sorted(freie & set(namen))}, separators=(',', ':')).encode()
    json.dump({'tresor': 1, 'iv': b64(iv), 'ct': b64(frei.encrypt(iv, daten, None))}, open(os.path.join(ziel, 'index.json'), 'w'))
    print(f'{len(frei_liste)} freie Dateien, {len(premium_liste)} Premium-Dateien, {len(namen)} Aufnahmen ({nf} frei)')

def ergaenzen(audio_klar):
    """Neue Premium-Aufnahmen hinzufügen. Vorhandene Dateien bleiben unverändert; bricht vor dem Schreiben ab, wenn SITE_SECRET nicht passt."""
    geheim = os.environ.get('SITE_SECRET', '').strip() or sys.exit('SITE_SECRET fehlt')
    premium = AESGCM(hmac.new(geheim.encode(), b'inhalt-v1', hashlib.sha256).digest())
    frei = AESGCM(base64.b64decode(re.search(r"const FREI = '([^']+)'", open(os.path.join(HIER, '..', 'js', 'tresor.js'), encoding='utf-8').read()).group(1)))
    ziel = os.path.join(CONTENT, 'audio'); verz = os.path.join(ziel, 'index.json')
    o = json.load(open(verz)); stand = json.loads(frei.decrypt(base64.b64decode(o['iv']), base64.b64decode(o['ct']), None))
    # Passt der Schlüssel zu den vorhandenen Premium-Inhalten?
    probe = json.load(open(os.path.join(CONTENT, 'stolpersteine.json')))
    try: premium.decrypt(base64.b64decode(probe['iv']), base64.b64decode(probe['ct']), None)
    except Exception: sys.exit('SITE_SECRET passt nicht zu den vorhandenen Inhalten – nichts geändert.')
    quellen = sorted(glob.glob(os.path.join(audio_klar, '**', '*.mp3'), recursive=True)) or sys.exit(f'Keine MP3-Dateien in {audio_klar}')
    namen, neu, da = set(stand['schluessel']), 0, 0
    for p in quellen:
        name = os.path.splitext(os.path.basename(p))[0]
        if not re.fullmatch(r'[0-9a-f]{16}', name): continue
        z = os.path.join(ziel, name[:2], name + '.bin'); namen.add(name)
        if os.path.exists(z): da += 1; continue
        os.makedirs(os.path.dirname(z), exist_ok=True); iv = os.urandom(12)
        with open(z + '.teil', 'wb') as f: f.write(b'DSA2' + iv + premium.encrypt(iv, open(p, 'rb').read(), None))
        os.replace(z + '.teil', z); neu += 1
    stand['schluessel'] = sorted(namen); iv = os.urandom(12)
    daten = json.dumps(stand, separators=(',', ':')).encode()
    json.dump({'tresor': 1, 'iv': b64(iv), 'ct': b64(frei.encrypt(iv, daten, None))}, open(verz, 'w'))
    print(f'{neu} neue Aufnahmen verschlüsselt, {da} waren schon da, {len(namen)} im Verzeichnis')

def nachtragen(audio_klar):
    """Neue Premium-Aufnahmen ohne SITE_SECRET hinzufügen. Jeder Aufruf ist ein Stapel mit eigenem Zufallsschlüssel, der nur für
    den Worker verpackt wird (X25519). Vorhandene Dateien bleiben unverändert."""
    from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey, X25519PublicKey
    from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat
    t = os.environ['OEFFENTLICH'].strip(); pub = X25519PublicKey.from_public_bytes(base64.urlsafe_b64decode(t + '=' * (-len(t) % 4)))
    frei = AESGCM(base64.b64decode(re.search(r"const FREI = '([^']+)'", open(os.path.join(HIER, '..', 'js', 'tresor.js'), encoding='utf-8').read()).group(1)))
    ziel = os.path.join(CONTENT, 'audio'); verz = os.path.join(ziel, 'index.json')
    o = json.load(open(verz)); stand = json.loads(frei.decrypt(base64.b64decode(o['iv']), base64.b64decode(o['ct']), None))
    quellen = [p for p in sorted(glob.glob(os.path.join(audio_klar, '**', '*.mp3'), recursive=True)) if re.fullmatch(r'[0-9a-f]{16}\.mp3', os.path.basename(p))]
    offen = [p for p in quellen if not os.path.exists(os.path.join(ziel, os.path.basename(p)[:2], os.path.basename(p)[:-4] + '.bin'))]
    if not offen: sys.exit('Keine neuen Aufnahmen.')
    n = 1
    while os.path.exists(os.path.join(ziel, f'schluessel-{n}.json')): n += 1
    if n > 255: sys.exit('Zu viele Stapel')
    roh = os.urandom(32); k = AESGCM(roh); eph = X25519PrivateKey.generate(); iv = os.urandom(12)
    huelle = hmac.new(eph.exchange(pub), b'huelle-v1', hashlib.sha256).digest()
    json.dump({'stapel': n, 'epk': b64(eph.public_key().public_bytes(Encoding.Raw, PublicFormat.Raw)), 'iv': b64(iv), 'ct': b64(AESGCM(huelle).encrypt(iv, roh, None))},
              open(os.path.join(ziel, f'schluessel-{n}.json'), 'w'))
    for p in offen:
        name = os.path.basename(p)[:-4]; z = os.path.join(ziel, name[:2], name + '.bin'); os.makedirs(os.path.dirname(z), exist_ok=True); iv = os.urandom(12)
        with open(z, 'wb') as f: f.write(b'DSA3' + bytes([n]) + iv + k.encrypt(iv, open(p, 'rb').read(), None))
    stand['schluessel'] = sorted(set(stand['schluessel']) | {os.path.basename(p)[:-4] for p in offen}); iv = os.urandom(12)
    json.dump({'tresor': 1, 'iv': b64(iv), 'ct': b64(frei.encrypt(iv, json.dumps(stand, separators=(',', ':')).encode(), None))}, open(verz, 'w'))
    print(f'Stapel {n}: {len(offen)} neue Aufnahmen verschlüsselt, {len(stand["schluessel"])} im Verzeichnis')

def ersetzen(audio_klar, entfernen=None):
    """Vorhandene Aufnahmen durch neue ersetzen (gleicher Dateiname), ohne SITE_SECRET. Freie Aufnahmen bleiben frei (DSA1), alle anderen
    werden als neuer Stapel (DSA3) nur für den Worker verschlüsselt. entfernen: JSON-Liste alter Schlüssel, z. B. langsame Fassungen."""
    from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey, X25519PublicKey
    from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat
    t = os.environ['OEFFENTLICH'].strip(); pub = X25519PublicKey.from_public_bytes(base64.urlsafe_b64decode(t + '=' * (-len(t) % 4)))
    frei = AESGCM(base64.b64decode(re.search(r"const FREI = '([^']+)'", open(os.path.join(HIER, '..', 'js', 'tresor.js'), encoding='utf-8').read()).group(1)))
    ziel = os.path.join(CONTENT, 'audio'); verz = os.path.join(ziel, 'index.json')
    o = json.load(open(verz)); stand = json.loads(frei.decrypt(base64.b64decode(o['iv']), base64.b64decode(o['ct']), None))
    fk = next(k for k in ('frei', 'freie') if k in stand); offen_frei = set(stand[fk]); alle = set(stand['schluessel'])
    q = [p for p in sorted(glob.glob(os.path.join(audio_klar, '**', '*.mp3'), recursive=True)) if re.fullmatch(r'[0-9a-f]{16}\.mp3', os.path.basename(p))]
    n = 1
    while os.path.exists(os.path.join(ziel, f'schluessel-{n}.json')): n += 1
    if n > 255: sys.exit('Zu viele Stapel')
    roh = os.urandom(32); k = AESGCM(roh); f = p3 = 0
    for p in q:
        name = os.path.basename(p)[:-4]; z = os.path.join(ziel, name[:2], name + '.bin'); os.makedirs(os.path.dirname(z), exist_ok=True); iv = os.urandom(12); d = open(p, 'rb').read()
        if name in offen_frei: b = b'DSA1' + iv + frei.encrypt(iv, d, None); f += 1
        else: b = b'DSA3' + bytes([n]) + iv + k.encrypt(iv, d, None); p3 += 1
        with open(z, 'wb') as h: h.write(b)
    if p3:
        eph = X25519PrivateKey.generate(); iv = os.urandom(12); huelle = hmac.new(eph.exchange(pub), b'huelle-v1', hashlib.sha256).digest()
        json.dump({'stapel': n, 'epk': b64(eph.public_key().public_bytes(Encoding.Raw, PublicFormat.Raw)), 'iv': b64(iv), 'ct': b64(AESGCM(huelle).encrypt(iv, roh, None))}, open(os.path.join(ziel, f'schluessel-{n}.json'), 'w'))
    neu = {os.path.basename(p)[:-4] for p in q}; weg = (set(json.load(open(entfernen))) if entfernen else set()) & alle - neu
    for w in weg:
        z = os.path.join(ziel, w[:2], w + '.bin')
        if os.path.exists(z): os.remove(z)
    stand['schluessel'] = sorted((alle | neu) - weg); stand[fk] = sorted(offen_frei - weg); iv = os.urandom(12)
    json.dump({'tresor': 1, 'iv': b64(iv), 'ct': b64(frei.encrypt(iv, json.dumps(stand, separators=(',', ':')).encode(), None))}, open(verz, 'w'))
    print(f'ersetzt: {f} frei, {p3} Premium (Stapel {n if p3 else "-"}); neu im Verzeichnis: {len(neu - alle)}; entfernt: {len(weg)}; gesamt: {len(stand["schluessel"])}')

def entschluesseln(pw, klar):
    k = AESGCM(schluessel(pw, json.load(open(INFO))))
    n = 0
    for p in dateien(CONTENT):
        obj = json.load(open(p))
        rel = os.path.relpath(p, CONTENT)
        ziel = os.path.join(klar, rel)
        os.makedirs(os.path.dirname(ziel), exist_ok=True)
        daten = json.loads(k.decrypt(base64.b64decode(obj['iv']), base64.b64decode(obj['ct']), None)) if obj.get('tresor') == 1 else obj
        json.dump(daten, open(ziel, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); n += 1
    print(f'{n} Dateien entschlüsselt nach {klar}')

if __name__ == '__main__':
    if sys.argv[1] == 'veroeffentlichen':
        veroeffentlichen(sys.argv[2], sys.argv[3], sys.argv[4]); sys.exit()
    if sys.argv[1] == 'ersetzen':
        ersetzen(*sys.argv[2:4]); sys.exit()
    if sys.argv[1] == 'nachtragen':
        nachtragen(sys.argv[2]); sys.exit()
    if sys.argv[1] == 'ergaenzen':
        ergaenzen(sys.argv[2]); sys.exit()
    pw = os.environ.get('TRESOR_PASSWORT') or sys.exit('TRESOR_PASSWORT fehlt')
    befehl, klar = sys.argv[1], sys.argv[2]
    {'verschluesseln': lambda: verschluesseln(pw, klar), 'neu': lambda: verschluesseln(pw, klar, True), 'entschluesseln': lambda: entschluesseln(pw, klar), 'audio': lambda: audio(pw, klar)}[befehl]()
