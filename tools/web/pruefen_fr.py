#!/usr/bin/env python3
"""Prüft die französischen Texte: python3 tools/web/pruefen_fr.py"""
import glob,os,re,sys
D=os.path.dirname(os.path.abspath(__file__))+'/franzoesisch/';ids={os.path.basename(p)[:-4] for p in glob.glob(D+'*.txt')};err=0
def f(i,m):
    global err;err+=1;print(i+': '+m)
for i in sorted(ids):
    t=open(D+i+'.txt',encoding='utf-8').read();k,r=t.split('=== fr\n');h=dict(re.findall(r'^(\w+): (.+)$',k+r.split('\n---\n')[0],flags=re.M));x=r.split('\n---\n',1)[1]
    for n in('name','adresse','links','titel','seo','meta','alt'):
        if not h.get(n): f(i,'fehlt '+n)
    if len(h['seo'])>60: f(i,f"seo {len(h['seo'])}")
    if not 120<=len(h['meta'])<=160: f(i,f"meta {len(h['meta'])}")
    if not re.fullmatch(r'[a-z0-9-]+',h['adresse']): f(i,'adresse')
    for l in [y.strip() for y in h['links'].split(',')]+re.findall(r'\(page:(\w+)\)',x):
        if l not in ids: f(i,'Ziel fehlt '+l)
    q=re.split(r'^quiz: ',x,flags=re.M)[1:]
    if not q: f(i,'kein Quiz')
    for z in q:
        if len(re.findall(r'^- \[x\]',z,flags=re.M))!=1 or not re.search(r'^! ',z,flags=re.M): f(i,'Quiz: '+z[:40])
    if x.count('{')!=x.count('}') or "'" in re.sub(r'\{[^}]*\}','',x) or '—' in x or '"' in x: f(i,'Zeichen')
    print(i,len(re.sub(r'[{}*|]',' ',x).split()),'mots')
print(len(ids),'Dateien,',err,'Fehler');sys.exit(bool(err))
