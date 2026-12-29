#!/usr/bin/env python3
"""SEO-Bericht über alle gebauten Seiten: python3 tools/web/bericht.py
Prüft Titel, Beschreibung, H1, Canonical, hreflang (gegenseitig), Bilder, Links, JSON-LD und Sitemap."""
import os, re, sys, json, glob, html, collections
from html.parser import HTMLParser
from urllib.parse import urlparse, unquote
O = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); os.chdir(O)
WEB = json.load(open('tools/web/einstellungen.json'))['adresse']
class P(HTMLParser):
    def __init__(s): super().__init__(); s.t=''; s.m={}; s.h1=[]; s.can=None; s.alt={}; s.a=[]; s.img=[]; s.ld=[]; s.ids=set(); s.lang=''; s.cur=None; s.tmpl=0; s.h=[]; s.wort=0; s.src=[]
    def handle_starttag(s,t,a):
        a=dict(a)
        if t=='template': s.tmpl+=1
        if s.tmpl: return
        if a.get('id'): s.ids.add(a['id'])
        if t=='html': s.lang=a.get('lang')
        if t in('h1','h2','h3'): s.h.append(int(t[1]))
        if t=='h1': s.h1.append('')
        if t=='meta' and a.get('name'): s.m[a['name']]=a.get('content','')
        if t=='link':
            if a.get('rel')=='canonical': s.can=a['href']
            elif a.get('hreflang'): s.alt[a['hreflang']]=a['href']
            elif a.get('href'): s.src.append(a['href'])
        if t=='a' and a.get('href'): s.a.append(a['href'])
        if t in('img','source','script'):
            if a.get('src'): s.src.append(a['src'])
            s.src+= [x.split()[0] for x in a.get('srcset','').split(', ') if x]
        if t=='img': s.img.append(a)
        s.cur='ld' if t=='script' and a.get('type')=='application/ld+json' else t
        if s.cur=='ld': s.ld.append('')
    def handle_endtag(s,t):
        if t=='template': s.tmpl-=1
        s.cur=None
    def handle_data(s,d):
        if s.tmpl: return
        if s.cur=='title': s.t+=d
        elif s.cur=='ld': s.ld[-1]+=d
        elif s.cur not in('script','style'):
            s.wort+=len(d.split())
            if s.h1 and s.cur=='h1': s.h1[-1]+=d
seiten={}
for f in ['index.html','404.html']+[g for l in('de','en','ar','fr') for g in glob.glob(l+'/**/index.html',recursive=True)]:
    p=P(); p.feed(open(f,encoding='utf-8').read()); seiten[f]=p
fehler=[]; F=lambda f,x: fehler.append(f+': '+x)
def ziel(f,href):
    u=urlparse(href)
    if u.scheme or href.startswith(('#','mailto:')): return None
    q=unquote(u.path); d=O if q.startswith('/') else os.path.dirname(os.path.join(O,f)); p=os.path.normpath(os.path.join(d,q.lstrip('/')))
    return p
titel=collections.Counter(); meta=collections.Counter(); links=0
sm=''.join(open(x).read() for x in glob.glob('sitemap-*.xml')); inSm=set(re.findall(r'<loc>([^<]+)</loc><lastmod>',sm)); indexierbar=set()
zuUrl={p.can:f for f,p in seiten.items() if p.can}; verlinkt=set()
for f,p in seiten.items():
    ni='noindex' in p.m.get('robots',''); titel[p.t]+=1; meta[p.m.get('description')]+=1
    if not p.t or (len(p.t)>65 and not ni): F(f,f'Titel {len(p.t)} Zeichen')
    n=len(p.m.get('description',''))
    if not ni and not 70<=n<=165: F(f,f'Beschreibung {n} Zeichen')
    if len(p.h1)!=1: F(f,f'{len(p.h1)} H1')
    if any(b-a>1 for a,b in zip(p.h,p.h[1:])): F(f,'Überschriften-Ebene übersprungen')
    if not p.lang: F(f,'lang fehlt')
    for i in p.img:
        if 'alt' not in i: F(f,'Bild ohne alt '+i.get('src',''))
        if not i.get('width'): F(f,'Bild ohne Maße '+i.get('src',''))
    for x in p.ld:
        try: json.loads(x)
        except Exception as e: F(f,'JSON-LD '+str(e))
    if not ni:
        if not p.can: F(f,'Canonical fehlt'); continue
        indexierbar.add(p.can)
        if p.can!=WEB+'/'+f[:-len('index.html')]: F(f,'Canonical zeigt woanders hin '+p.can)
        if set(p.alt)-{'fr'}!={'de','en','ar','x-default'} or (f.startswith('fr/') and 'fr' not in p.alt): F(f,'hreflang unvollständig')
        for l,u in p.alt.items():
            z=zuUrl.get(u)
            if not z: F(f,f'hreflang {l} ohne Seite {u}')
            elif l!='x-default' and seiten[z].alt!=p.alt: F(f,f'hreflang nicht gegenseitig {u}')
    for h in p.a:
        links+=1; z=ziel(f,h)
        if h.startswith('#') and len(h)>1 and not h.startswith('#/') and h[1:] not in p.ids: F(f,'Anker fehlt '+h)
        if z is None: continue
        d=os.path.join(z,'index.html') if os.path.isdir(z) else z
        if not os.path.isfile(d): F(f,'Link kaputt '+h)
        elif not urlparse(h).fragment: verlinkt.add(os.path.relpath(d,O))
    for h in set(p.src):
        z=ziel(f,h)
        if z and not os.path.isfile(z): F(f,'Datei fehlt '+h)
for t,n in titel.items():
    if n>1: F('Titel doppelt',f'{n}× {t}')
for t,n in meta.items():
    if n>1: F('Beschreibung doppelt',f'{n}× {t}')
for u in indexierbar-inSm: F(u,'fehlt in der Sitemap')
for u in inSm-indexierbar: F(u,'in der Sitemap, aber nicht indexierbar')
for f in seiten:
    if f not in verlinkt and f!='404.html': F(f,'wird von keiner Seite verlinkt')
print(f'{len(seiten)} Seiten · {len(indexierbar)} indexierbar · {len(inSm)} in der Sitemap · {links} Links geprüft · {sum(len(p.img) for p in seiten.values())} Bilder geprüft')
w=sorted((p.wort,f) for f,p in seiten.items() if p.can); print('Wenigste Wörter:',w[:3])
print(f'{len(fehler)} Probleme'); print('\n'.join(fehler[:40])); sys.exit(bool(fehler))
