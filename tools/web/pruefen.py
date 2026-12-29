#!/usr/bin/env python3
"""Checks text files for the public site: python3 pruefen.py [files…] (default: all). Exit code 1 if there are errors."""
import sys,re,glob,os
D=os.path.dirname(os.path.abspath(__file__));SEITEN=set('home about contact courses beginners a1 a2 b1 b2 c1 c2 grammar vocabulary listening reading writing speaking exercises exams goethe telc oesd pricing faq arabic ausbildung morocco algeria tunisia egypt gulf levant work blog'.split())
plan={l.split('|')[0] for l in open(D+'/plan.txt')};fs=sys.argv[1:] or sorted(glob.glob(D+'/blog/*.txt')+glob.glob(D+'/seiten/*.txt'));err=0;seo={}
def f(p,m):
    global err;err+=1;print(os.path.basename(p)+': '+m)
for p in fs:
    t=open(p,encoding='utf-8').read();art='/blog/' in os.path.abspath(p);teile=re.split(r'^=== (en|de|ar)\s*$',t,flags=re.M);kopf=teile[0];sp=dict(zip(teile[1::2],teile[2::2]))
    if set(sp)!={'en','de','ar'}: f(p,'languages: '+str(list(sp)));continue
    if art:
        for k in('tag','stufe','slug_de','links','siehe','vokabeln'):
            if not re.search('^'+k+':',kopf,re.M): f(p,'missing '+k)
        v=re.findall(r'^- (.+)$',kopf,re.M)
        if not 6<=len(v)<=8 or any(x.count('|')!=2 for x in v): f(p,f'vokabeln: {len(v)} lines, each needs German | English | Arabic')
        m=re.search(r'^slug_de: *(.*)$',kopf,re.M)
        if m and not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*',m[1]): f(p,'slug_de '+m[1])
    m=re.search(r'^links: *(.*)$',kopf,re.M)
    for x in (m[1].split(',') if m else []):
        if x.strip() not in SEITEN: f(p,'unknown page '+x)
    if not m: f(p,'missing links')
    nq=set()
    for l,s in sp.items():
        a,_,b=s.partition('\n---\n');h=dict(re.findall(r'^(titel|seo|meta|alt): *(.+)$',a,re.M))
        for k in('titel','seo','meta','alt'):
            if k not in h: f(p,f'{l}: missing {k}')
        if not b.strip(): f(p,l+': no text after ---');continue
        if len(h.get('seo',''))>62: f(p,f"{l}: seo too long ({len(h['seo'])})")
        if len(h.get('titel',''))>75: f(p,f"{l}: titel too long ({len(h['titel'])})")
        if not 90<=len(h.get('meta',''))<=165: f(p,f"{l}: meta {len(h.get('meta',''))} characters")
        for k in('seo','meta','titel'):
            z=(l,k,h.get(k));
            if z in seo: f(p,f'{l}: {k} same as {seo[z]}')
            seo[z]=os.path.basename(p)
        if b.count('{')!=b.count('}'): f(p,f'{l}: curly brackets do not match')
        if l=='de' and '{' in b: f(p,'de: curly brackets')
        if re.search(r'<[a-z/]|^#(?!# )|^###',b,re.M): f(p,l+': HTML or wrong heading')
        if len(re.findall(r'^## ',b,re.M))<3: f(p,l+': fewer than 3 headings')
        q=re.split(r'^quiz: ',b,flags=re.M)[1:];nq.add(len(q))
        if not q: f(p,l+': no quiz')
        for x in q:
            if len(re.findall(r'^- \[x\] ',x,re.M))!=1 or not re.search(r'^! ',x,re.M) or len(re.findall(r'^- \[[ x]\] ',x,re.M))<3: f(p,l+': quiz needs 3 options, one [x], one ! line')
        for x in re.findall(r'\]\(([^)]*)\)',b):
            k,_,w=x.partition(':')
            if not(k=='page' and w in SEITEN or k=='tag' and w in plan): f(p,f'{l}: link {x}')
        w=len(re.sub(r'[|{}*#\[\]]',' ',b).split());lo={'en':330,'de':170,'ar':230}[l] if art else {'en':400,'de':280,'ar':300}[l]
        if w<lo: f(p,f'{l}: only {w} words')
        if re.search('[\u0600-\u06ff]',b) and l!='ar' and l=='de': f(p,'de: Arabic letters')
    if len(nq)>1: f(p,'different number of quizzes per language')
print(len(fs),'files,',err,'errors');sys.exit(err>0)
