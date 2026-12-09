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
"""
import base64, json, os, sys, glob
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
                  if os.path.basename(p) not in ('tresor.json', 'dateien.json') and os.sep + 'audio' + os.sep not in p)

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
    pw = os.environ.get('TRESOR_PASSWORT') or sys.exit('TRESOR_PASSWORT fehlt')
    befehl, klar = sys.argv[1], sys.argv[2]
    {'verschluesseln': lambda: verschluesseln(pw, klar), 'neu': lambda: verschluesseln(pw, klar, True), 'entschluesseln': lambda: entschluesseln(pw, klar), 'audio': lambda: audio(pw, klar)}[befehl]()
