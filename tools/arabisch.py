#!/usr/bin/env python3
"""Arabische Erklärungen (arabisch-geführtes Lernen) in die Lektionen einbauen.

Die arabischen Texte liegen NICHT im Repository, sondern im privaten Ordner neben inhalt-klar:
  arabisch/a1/lektion-01.txt   (eine Datei je Lektion, einfaches Textformat, siehe unten)

  python3 tools/arabisch.py auszug   ../inhalt-klar a1/lektion-01      # deutsche Texte einer Lektion im Textformat zeigen
  python3 tools/arabisch.py pruefen  ../inhalt-klar ../arabisch        # alle Schlüssel prüfen
  python3 tools/arabisch.py einbauen ../inhalt-klar ../arabisch ../inhalt-mit-ar   # zusammenführen (Kopie, Quelle bleibt unverändert)

Danach wie immer veröffentlichen, aber mit dem zusammengeführten Ordner:
  NUR_INHALT=1 FREI_KEY=… SITE_SECRET=… python3 tools/tresor.py veroeffentlichen ../inhalt-mit-ar ../audio-klar freie.json

Textformat: Ein Block beginnt mit "@schlüssel", der Text folgt in den nächsten Zeilen.
  @lk.titel / @lk.text            Landeskunde
  @g0.thema                       arabischer Untertitel des Grammatikthemas 0
  @g0.erkl                        Erklärung (Absätze durch Leerzeile)
  @g0.regeln                      Regeln, je Zeile "- …"
  @g0.merk                        Merkkasten
  @g0.f1                          Hinweis zu typischem Fehler 1
  @g0.u2                          Erklärung zu Übung 2
  @g0.u2.h:kommst                 Hinweis, wenn die Antwort "kommst" gewählt wurde
  @sp1.sit / @sp1.a0              Sprechen: Situation / Anleitung zur Sprechaufgabe 0
  @sw3                            Schreiben: Anleitung zu Aufgabe 3
  @ho0.sit / @le0.titel           Hören: Situation / Lesen: Titel
"""
import json, os, re, sys, glob, shutil

def bloecke(pfad):
    erg, schl, zeilen = {}, None, []
    def ende():
        if schl is not None: erg[schl] = '\n'.join(zeilen).strip()
    for z in open(pfad, encoding='utf-8').read().split('\n'):
        m = re.match(r'^@((?:lk|g\d+|sp\d+|sw\d+|ho\d+|le\d+)(?:\.\S.*?)?)\s*$', z)
        if m: ende(); schl, zeilen = m.group(1), []
        elif schl is not None: zeilen.append(z)
    ende()
    return {k: v for k, v in erg.items() if v}

def ziel(lek, schl):
    """Liefert (objekt, feld, wert-umwandlung) für einen Schlüssel oder wirft KeyError."""
    t = schl.split('.')
    if t[0] == 'lk':
        o = lek['landeskunde']
        return o, {'titel': 'titelAr', 'text': 'textAr'}[t[1]], str
    m = re.fullmatch(r'g(\d+)', t[0])
    if m:
        g = lek['grammatik'][int(m.group(1))]
        if t[1] in ('thema', 'erkl', 'regeln', 'merk'):
            g.setdefault('ar', {})
            feld = {'thema': 'thema', 'erkl': 'erklaerung', 'regeln': 'regeln', 'merk': 'merkkasten'}[t[1]]
            if t[1] == 'regeln' and not g.get('regeln'): raise KeyError(schl)
            return g['ar'], feld, (lambda v: [re.sub(r'^-\s*', '', x).strip() for x in v.split('\n') if x.strip()]) if t[1] == 'regeln' else str
        f = re.fullmatch(r'f(\d+)', t[1])
        if f: return g['typischeFehler'][int(f.group(1))], 'hinweisAr', str
        u = re.fullmatch(r'u(\d+)', t[1])
        if u:
            ue = g['uebungen'][int(u.group(1))]
            if len(t) == 2: return ue, 'erklaerungAr', str
            if t[2].startswith('h:'):
                opt = schl.split('.h:', 1)[1]
                if opt not in (ue.get('fehlerHinweise') or {}): raise KeyError(schl)
                ue.setdefault('fehlerHinweiseAr', {})
                return ue['fehlerHinweiseAr'], opt, str
    m = re.fullmatch(r'sp(\d+)', t[0])
    if m:
        s = lek['sprechen'][int(m.group(1))]
        if t[1] == 'sit': return s, 'situationAr', str
        if t[1] == 'titel': return s, 'titelAr', str
        a = re.fullmatch(r'a(\d+)', t[1])
        if a: return s['aufgaben'][int(a.group(1))], 'anleitungAr', str
    m = re.fullmatch(r'sw(\d+)', t[0])
    if m: return lek['schreiben'][int(m.group(1))], 'anleitungAr', str
    m = re.fullmatch(r'ho(\d+)', t[0])
    if m and t[1] == 'sit': return lek['hoeren'][int(m.group(1))], 'situationAr', str
    m = re.fullmatch(r'le(\d+)', t[0])
    if m and t[1] == 'titel': return lek['lesen'][int(m.group(1))], 'titelAr', str
    raise KeyError(schl)

def anwenden(lek, texte):
    fehler = []
    for schl, wert in texte.items():
        try:
            o, feld, um = ziel(lek, schl)
            o[feld] = um(wert)
        except (KeyError, IndexError, TypeError):
            fehler.append(schl)
    return fehler

def auszug(klar, name, modus=''):
    kurz = modus in ('kurz', 'mittel')
    lek = json.load(open(os.path.join(klar, name + '.json'), encoding='utf-8'))
    out = []
    lk = lek.get('landeskunde')
    if lk: out += ['@lk.titel', lk['titel'], '@lk.text', lk['text']]
    for i, g in enumerate(lek.get('grammatik', [])):
        out += [f'@g{i}.thema', g['thema'], f'@g{i}.erkl', g['erklaerung']]
        if g.get('regeln') and not kurz: out += [f'@g{i}.regeln'] + ['- ' + r for r in g['regeln']]
        if g.get('merkkasten'): out += [f'@g{i}.merk', g['merkkasten']]
        for j, f in enumerate(g.get('typischeFehler', [])):
            if f.get('hinweis'): out += [f'@g{i}.f{j}', f"[{f['falsch']} → {f['richtig']}] {f['hinweis']}"]
        for j, u in enumerate([] if kurz else g.get('uebungen', [])):
            if u.get('erklaerung'): out += [f'@g{i}.u{j}', f"[{u.get('frage') or u.get('text') or ''} | Lösung: {u.get('loesung')}] {u['erklaerung']}"]
            for k, v in (u.get('fehlerHinweise') or {}).items(): out += [f'@g{i}.u{j}.h:{k}', v]
    if modus == 'kurz': print('\n'.join(out)); return
    for i, s in enumerate(lek.get('sprechen', [])):
        out += [f'@sp{i}.titel', s['titel']]
        if s.get('situation'): out += [f'@sp{i}.sit', s['situation']]
        for j, a in enumerate(s.get('aufgaben', []) or []):
            if a.get('aufgabe'): out += [f'@sp{i}.a{j}', a['aufgabe']]
    for i, s in enumerate(lek.get('schreiben', [])):
        t = s.get('aufgabe') or s.get('frage')
        if t: out += [f'@sw{i}', f"({s['typ']}) {t}"]
    for i, s in enumerate(lek.get('hoeren', [])):
        if s.get('situation'): out += [f'@ho{i}.sit', s['situation']]
    for i, s in enumerate(lek.get('lesen', [])):
        out += [f'@le{i}.titel', s['titel']]
    print('\n'.join(out))

def alle(ar):
    return sorted(glob.glob(os.path.join(ar, '*', '*.txt')))

def pruefen(klar, ar):
    gesamt, fehl = 0, 0
    for p in alle(ar):
        rel = os.path.relpath(p, ar)[:-4] + '.json'
        lek = json.load(open(os.path.join(klar, rel), encoding='utf-8'))
        texte = bloecke(p); f = anwenden(lek, texte)
        gesamt += len(texte); fehl += len(f)
        latein = [k for k, v in texte.items() if not re.search('[؀-ۿ]', v)]
        if f or latein: print(rel, 'unbekannt:', f, 'ohne Arabisch:', latein)
    print(f'{len(alle(ar))} Dateien, {gesamt} Texte, {fehl} Fehler')
    return fehl == 0

def allgemein(ar):
    """Häufige Arbeitsanweisungen (arabisch/_allgemein.txt: „Deutsch = Arabisch“) für A1–B1."""
    p = os.path.join(ar, '_allgemein.txt'); d = {}
    if os.path.exists(p):
        for z in open(p, encoding='utf-8'):
            if '=' in z and not z.startswith('#'):
                de, a = z.split(' = ', 1); d[de.strip()] = a.strip()
    return d

def anweisungen(o, d):
    n = 0
    if isinstance(o, dict):
        if 'typ' in o and isinstance(o.get('frage'), str) and o['frage'] in d and not o.get('anleitungAr'):
            o['anleitungAr'] = d[o['frage']]; n += 1
        for v in o.values(): n += anweisungen(v, d)
    elif isinstance(o, list):
        for v in o: n += anweisungen(v, d)
    return n

def skizzen(ar, aus):
    """_skizzen.txt: je Zeile "b2-11.1 paar kann > …" → Feld skizze im Grammatikthema (Darstellung: js/regelbild.js)"""
    n = 0
    for z in open(os.path.join(ar, '_skizzen.txt'), encoding='utf-8'):
        if not z.strip(): continue
        k, text = z.strip().split(' ', 1); niv, l, i = re.fullmatch(r'(\w\d)-(\d+)\.(\d)', k).groups()
        p = os.path.join(aus, niv, f'lektion-{l}.json'); lek = json.load(open(p, encoding='utf-8'))
        lek['grammatik'][int(i)]['skizze'] = text; n += 1
        json.dump(lek, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    return n

def einbauen(klar, ar, aus):
    if os.path.exists(aus): shutil.rmtree(aus)
    shutil.copytree(klar, aus)
    for p in alle(ar):
        rel = os.path.relpath(p, ar)[:-4] + '.json'
        z = os.path.join(aus, rel)
        lek = json.load(open(z, encoding='utf-8'))
        f = anwenden(lek, bloecke(p))
        if f: sys.exit(f'{rel}: unbekannte Schlüssel {f}')
        json.dump(lek, open(z, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(skizzen(ar, aus), 'Regelgrafiken')
    d, n = allgemein(ar), 0
    for z in sorted(glob.glob(os.path.join(aus, '[ab][12]', '*.json'))):
        if os.path.basename(os.path.dirname(z)) == 'b2': continue
        lek = json.load(open(z, encoding='utf-8')); k = anweisungen(lek, d)
        if k: json.dump(lek, open(z, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); n += k
    print(f'{len(alle(ar))} Lektionen mit arabischen Erklärungen nach {aus} (+ {n} arabische Arbeitsanweisungen)')

if __name__ == '__main__':
    befehl = sys.argv[1]
    if befehl == 'auszug': auszug(sys.argv[2], sys.argv[3], sys.argv[4] if len(sys.argv) > 4 else '')
    elif befehl == 'pruefen': sys.exit(0 if pruefen(sys.argv[2], sys.argv[3]) else 1)
    elif befehl == 'einbauen': einbauen(sys.argv[2], sys.argv[3], sys.argv[4])
