#!/usr/bin/env node
// Baut alle öffentlichen Seiten, den Blog, Sitemaps und robots.txt:   node tools/web/bauen.mjs
// Texte: seiten/*.txt und blog/MM-TT.txt (Regeln in REDAKTION.md). Neue Datei anlegen, Skript starten, fertig.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { SPRACHEN, MENUE, SPRACHNAME, SEITEN, KURSE, LEKTIONEN, KATEGORIEN, MONATE, MONATSLUG, T } from './struktur.mjs';
import { START, PROBE } from './startseite.mjs';
import { MARKE, WORT } from './logo.mjs';
const HIER = path.dirname(fileURLToPath(import.meta.url)), ORT = path.resolve(HIER, '../..'), lies = (p) => fs.readFileSync(p, 'utf8');
const EINST = JSON.parse(lies(HIER + '/einstellungen.json')), WEB = EINST.adresse.replace(/\/$/, '');
const HEUTE = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date()); // JJJJ-MM-TT
const standDatei = HIER + '/stand.json', STAND = fs.existsSync(standDatei) ? JSON.parse(lies(standDatei)) : {}, standNeu = {};
const e = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ohneKlammern = (s) => s.replace(/[{}]/g, '').replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');

// ---------- Texte einlesen ----------
const plan = lies(HIER + '/plan.txt').trim().split('\n').map((z) => { const [tag, kat, slug] = z.split('|'); return { tag, kat, slug }; }), planVon = new Map(plan.map((p) => [p.tag, p]));
const bilder = Object.fromEntries(lies(HIER + '/bilder.txt').trim().split('\n').map((z) => z.split('|').slice(0, 2)));
function datei(p) {
  const teile = lies(p).replace(/\r/g, '').split(/^=== (de|en|ar|fr)\s*$/m), kopf = {}, sprachen = {};
  let liste = null;
  for (const z of teile[0].split('\n')) { const m = /^([a-z_]+):\s*(.*)$/.exec(z); if (m) { liste = m[2] ? null : (kopf[m[1]] = []); if (m[2]) kopf[m[1]] = m[2].trim(); } else if (liste && z.startsWith('- ')) liste.push(z.slice(2).split('|').map((x) => x.trim())); }
  for (let i = 1; i < teile.length; i += 2) { const [k, ...r] = teile[i + 1].split(/^---$/m), f = Object.fromEntries([...k.matchAll(/^(titel|seo|meta|alt):\s*(.+)$/gm)].map((m) => [m[1], m[2].trim()])); sprachen[teile[i]] = { ...f, text: r.join('---').trim() }; }
  return { ...kopf, ...sprachen, links: String(kopf.links || '').split(',').map((x) => x.trim()).filter(Boolean), siehe: String(kopf.siehe || '').split(',').map((x) => x.trim()).filter(Boolean) };
}
const vorhanden = (ordner) => (fs.existsSync(HIER + '/' + ordner) ? fs.readdirSync(HIER + '/' + ordner).filter((f) => f.endsWith('.txt')).sort() : []);
const seiten = Object.fromEntries(vorhanden('seiten').map((f) => [f.slice(0, -4), datei(`${HIER}/seiten/${f}`)]).filter(([id]) => SEITEN[id]));
// Französisch: eigene Dateien, nur für einen Teil der Seiten; vor : ; ? ! » steht ein geschütztes Leerzeichen
const franz = (o) => (typeof o === 'string' ? o.replace(/ (?=[:;?!»%$])/g, '\u00a0').replace(/« /g, '«\u00a0').replace(/(\d) (?=\d{3}\b)/g, '$1\u00a0') : Array.isArray(o) ? o.map(franz) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, franz(v)])) : o);
for (const f of vorhanden('franzoesisch')) { const x = datei(`${HIER}/franzoesisch/${f}`), s = seiten[f.slice(0, -4)]; if (!s) throw new Error('Französisch ohne Grundseite: ' + f); s.fr = { ...franz(x.fr), name: x.name, adresse: x.adresse, links: x.links }; }
T.fr = franz(T.fr); START.fr = franz(START.fr); PROBE.forEach((p) => { p.e.fr = franz(p.e.fr); });
const da = (l, id) => !!seiten[id]?.[l];
const artikel = vorhanden('blog').map((f) => ({ tag: f.slice(0, 5), ...planVon.get(f.slice(0, 5)), ...datei(`${HIER}/blog/${f}`) })), artikelVon = new Map(artikel.map((a) => [a.tag, a]));

// ---------- Adressen ----------
const slug = (l, [en, de]) => (l === 'de' ? de : en);
const url = {
  start: (l) => (l === 'de' ? '/' : `/${l}/`), seite: (l, id) => (id === 'home' ? url.start(l) : id === 'blog' ? url.blog(l) : l === 'fr' ? `/fr/${seiten[id].fr.adresse}/` : `/${l}/${slug(l, SEITEN[id])}/`),
  blog: (l) => `/${l}/blog/`, artikel: (l, a) => `/${l}/blog/${l === 'de' ? a.slug_de : a.slug}/`, kat: (l, k) => `/${l}/blog/${l === 'de' ? 'thema' : 'topic'}/${slug(l, KATEGORIEN[k].slug)}/`, monat: (l, m) => `/${l}/blog/${l === 'de' ? 'monat' : 'month'}/${MONATSLUG[l][m]}/`,
};
const app = (l, ziel) => `/?sprache=${l}#/${ziel}`;
// Alle Verweise relativ machen: So läuft die Seite auch in einem Unterordner
const relativ = (html, tiefe) => { const p = tiefe ? '../'.repeat(tiefe) : './'; return html.replace(/(href|src|srcset|data-basis|data-suche|data-heute)="\/(?!\/)([^"]*)"/g, (_, a, r) => `${a}="${a === 'srcset' ? (p + r).replace(/, \//g, ', ' + p) : p + r}"`); };

// ---------- Bausteine ----------
const S = { palette: '<path d="M12 3a9 9 0 1 0 0 18c1 0 1.500-.7 1.500-1.500 0-1.200-1-1.500-1-2.500s.8-1.500 1.800-1.500H17a4 4 0 0 0 4-4C21 6.500 17 3 12 3z"/>', mond: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/>', sonne: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600L19 19M19 5l-1.400 1.400M6.400 17.600L5 19"/>', ton: '<path d="M11 5L6.500 9H3v6h3.500L11 19zM15 9a4 4 0 0 1 0 6M17.500 6.500a8 8 0 0 1 0 11"/>', pfeil: '<path d="M5 12h14M13 6l6 6-6 6"/>', lupe: '<circle cx="11" cy="11" r="7"/><path d="M16.500 16.500L21 21"/>', menue: '<path d="M4 7h16M4 12h16M4 17h16"/>', link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>', welt: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>', runter: '<path d="M6 9l6 6 6-6"/>', haken: '<path d="M5 12.500l4.500 4.500L19 7.500"/>' };
const ic = (n, k = '') => `<svg class="ic ${k}" viewBox="0 0 24 24" aria-hidden="true">${S[n]}</svg>`;
// Fettdruck, Verweise und {deutsche Wörter}
function zeile(s, l) {
  return e(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\((page|tag):([^)]+)\)/g, (_, t, art, z) => { const h = art === 'page' ? (z === 'home' || (z === 'blog' && l !== 'fr') || da(l, z) ? url.seite(l, z) : null) : artikelVon.has(z) ? url.artikel(l, artikelVon.get(z)) : null; if (!h) FEHLT.add(z); return h ? `<a href="${h}">${t}</a>` : t; })
    .replace(/\{([^}]+)\}/g, l === 'de' ? '$1' : '<span lang="de" dir="ltr">$1</span>');
}
const FEHLT = new Set();
let quizNr = 0;
function quiz(frage, optionen, erkl, l, name = T[l].uebung) {
  const id = 'q' + ++quizNr;
  return `<fieldset class="quiz" data-quiz data-richtig="${e(T[l].richtig)}" data-falsch="${e(T[l].falsch)}"><legend><span class="quiz-art">${name}</span>${zeile(frage, l)}</legend><div class="quiz-wahl">${optionen.map(([t, ok]) => `<button type="button" class="quiz-knopf" data-ok="${ok ? 1 : 0}">${zeile(t, l)}</button>`).join('')}</div><details class="quiz-loesung" id="${id}"><summary>${T[l].loesung}</summary><p>${zeile((optionen.find((o) => o[1]) || [''])[0], l)}</p><p>${zeile(erkl, l)}</p></details><p class="quiz-antwort" role="status"></p></fieldset>`;
}
function text(roh, l) {
  const out = [], z = roh.replace('[[KONTAKT]]', EINST.kontaktMail ? `${T[l].mailText} [[MAIL]]` : '').split('\n'); let i = 0, faq = 0;
  const block = (re) => { const b = []; while (i < z.length && re.test(z[i])) b.push(z[i++]); return b; };
  while (i < z.length) {
    const s = z[i]; let m;
    if (!s.trim()) { i++; continue; }
    if ((m = /^## (.+)$/.exec(s))) { out.push(`<h2>${zeile(m[1], l)}</h2>`); i++; }
    else if (/^\|/.test(s)) { const r = block(/^\|/).filter((x) => !/^[|\s:-]+$/.test(x)).map((x) => x.trim().replace(/^\||\|$/g, '').split('|').map((c) => zeile(c.trim(), l))); out.push(`<div class="tabelle" tabindex="0" role="region" aria-label="${e(ohneKlammern(r[0].join(' ').replace(/<[^>]+>/g, '')))}"><table><thead><tr>${r[0].map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${r.slice(1).map((x) => `<tr>${x.map((c, k) => (k ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`); }
    else if (/^> /.test(s)) out.push(`<aside class="tipp"><p>${zeile(block(/^>/).map((x) => x.replace(/^> ?/, '')).join(' '), l)}</p></aside>`);
    else if ((m = /^quiz: (.+)$/.exec(s))) { i++; const f = [m[1]]; while (i < z.length && !/^- \[/.test(z[i])) { if (z[i].trim()) f.push(z[i]); i++; } const o = block(/^- \[/).map((x) => [x.slice(6), x[3] === 'x']); while (i < z.length && !z[i].trim()) i++; const er = block(/^!/).map((x) => x.replace(/^! ?/, '')).join(' '); out.push(quiz(f.join(' '), o, er, l)); }
    else if ((m = /^faq: (.+)$/.exec(s))) { i++; const a = []; while (i < z.length && z[i].trim() && !/^(faq:|## )/.test(z[i])) a.push(z[i++]); if (!a.length) { while (i < z.length && !z[i].trim()) i++; while (i < z.length && z[i].trim() && !/^(faq:|## |quiz:)/.test(z[i])) a.push(z[i++]); } out.push(`<details class="faq"${faq++ ? '' : ' open'}><summary>${zeile(m[1], l)}</summary><p>${zeile(a.join(' '), l)}</p></details>`); }
    else if (/^- /.test(s)) out.push(`<ul>${block(/^- /).map((x) => `<li>${zeile(x.slice(2), l)}</li>`).join('')}</ul>`);
    else if (/^\d+\. /.test(s)) out.push(`<ol>${block(/^\d+\. /).map((x) => `<li>${zeile(x.replace(/^\d+\. /, ''), l)}</li>`).join('')}</ol>`);
    else out.push(`<p>${zeile(block(/^(?!## |\||> |- |\d+\. |quiz: |faq: ).*\S/).join(' ') || z[i++], l)}</p>`);
  }
  return out.join('\n').replace('[[MAIL]]', `<a href="mailto:${e(EINST.kontaktMail)}">${e(EINST.kontaktMail)}</a>`);
}
const groesse = {};
function masse(b) { // Breite und Höhe aus der WebP-Datei lesen (verhindert Layout-Sprünge)
  if (groesse[b]) return groesse[b]; const d = fs.readFileSync(`${ORT}/bilder/${b}.webp`), art = d.toString('ascii', 12, 16);
  return (groesse[b] = art === 'VP8X' ? [1 + d.readUIntLE(24, 3), 1 + d.readUIntLE(27, 3)] : art === 'VP8L' ? [1 + (d.readUInt32LE(21) & 0x3fff), 1 + ((d.readUInt32LE(21) >> 14) & 0x3fff)] : [d.readUInt16LE(26) & 0x3fff, d.readUInt16LE(28) & 0x3fff]);
}
function bild(b, alt, { sizes = '(max-width:700px) 92vw, 380px', eilig = false, klasse = '' } = {}) {
  const [w, h] = masse(b), [kw] = masse(b + '-k');
  return `<img${klasse ? ` class="${klasse}"` : ''} src="/bilder/${b}-k.webp" srcset="/bilder/${b}-k.webp ${kw}w, /bilder/${b}.webp ${w}w" sizes="${sizes}" width="${w}" height="${h}" alt="${e(alt)}"${eilig ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`;
}
const datumText = (l, tag) => { const [m, d] = tag.split('-').map(Number); return l === 'de' ? `${d}. ${MONATE.de[m - 1]}` : l === 'en' ? `${d} ${MONATE.en[m - 1]}` : `${d} ${MONATE.ar[m - 1]}`; };
const datumIso = (l, iso) => `${datumText(l, iso.slice(5))} ${iso.slice(0, 4)}`;
const minuten = (a, l) => Math.max(2, Math.round(ohneKlammern(a[l].text).split(/\s+/).length / (l === 'ar' ? 150 : 180)));
const minText = (a, l) => `${minuten(a, l)} ${T[l].minuten}`;
const einleitung = (t) => ohneKlammern(t.split(/\n\s*\n/)[0].replace(/\n/g, ' '));
const kurz = (s, n = 150) => { if (s.length <= n) return s; const satz = [...s.slice(0, n + 30).matchAll(/[.!?؟](?=\s)/g)].map((m) => m.index + 1).filter((i) => i > 55).pop(); return satz ? s.slice(0, satz) : s.slice(0, s.lastIndexOf(' ', n)).replace(/[,;:–-]$/, '') + ' …'; };
const karte = (a, l, k = 'h3') => `<article class="karte"><a href="${url.artikel(l, a)}">${bild(bilder[a.tag], a[l].alt)}<div class="karte-text"><p class="karte-art">${KATEGORIEN[a.kat][l]}</p><${k}>${e(a[l].titel)}</${k}><p>${e(kurz(einleitung(a[l].text), 120))}</p><p class="karte-fuss"><span>${datumText(l, a.tag)}</span><span>${minText(a, l)}</span></p></div></a></article>`;
const linkListe = (ids, l) => ids.filter((id) => da(l, id)).map((id) => `<li><a href="${url.seite(l, id)}">${bild(bilder[id], '', { sizes: '96px' })}<span><strong>${name(l, id)}</strong><small>${e(kurz(seiten[id][l].meta, 90))}</small></span></a></li>`).join('');
const cta = (l) => `<section class="cta"><div><h2>${T[l].ctaTitel}</h2><p>${T[l].ctaText}</p></div><a class="btn hell" href="${app(l, 'grundlagen')}">${T[l].ctaKnopf}</a></section>`;

// ---------- Rahmen ----------
const name = (l, id) => (l === 'fr' ? seiten[id].fr.name : SEITEN[id][{ de: 3, en: 4, ar: 5 }[l]]), gruppe = (g, l) => Object.keys(SEITEN).filter((id) => SEITEN[id][2] === g && da(l, id));
function kopf(l, alt) {
  const t = T[l], menue = (g) => `<details class="nav-gruppe"><summary>${t[g]}${ic('runter')}</summary><ul>${gruppe(g, l).map((id) => `<li><a href="${url.seite(l, id)}">${name(l, id)}</a></li>`).join('')}</ul></details>`;
  const inhalt = l === 'fr' ? `${menue('kurse')}${menue('araber')}${['goethe', 'pricing'].map((id) => `<a href="${url.seite(l, id)}">${name(l, id)}</a>`).join('')}` : `${menue('kurse')}${menue('ueben')}${menue('pruefung')}${menue('araber')}<a href="${url.blog(l)}">${t.blog}</a>${seiten.pricing ? `<a href="${url.seite(l, 'pricing')}">${t.preise}</a>` : ''}${menue('mehr')}`;
  return `<a class="skip" href="#inhalt">${t.inhalt}</a><header class="kopf"><div class="kopf-innen"><a class="logo" href="${url.start(l)}" aria-label="Deutsch Step by Step">${MARKE}${WORT}</a><nav class="nav" aria-label="${t.haupt}">${inhalt}</nav><div class="werkzeug"><details class="sprachen"><summary aria-label="${t.sprache}: ${SPRACHNAME[l]}">${ic('welt')}<span aria-hidden="true">${l === 'ar' ? 'ع' : l.toUpperCase()}</span></summary><ul>${MENUE.map((x) => `<li><a href="${alt[x] || url.start(x)}" lang="${x}" hreflang="${x}" data-sprache="${x}"${x === l ? ' aria-current="true"' : ''}>${SPRACHNAME[x]}</a></li>`).join('')}</ul></details><button type="button" class="rund" data-thema aria-label="${t.dunkel}" data-hell="${t.hell}" data-dunkel="${t.dunkel}">${ic('mond', 'i-mond')}${ic('sonne', 'i-sonne')}</button><a class="anmelden" href="${app(l, 'anmelden')}">${t.anmelden}</a><a class="btn kopf-start" href="${app(l, 'grundlagen')}">${t.start}</a><details class="menue"><summary aria-label="${t.menue}">${ic('menue')}</summary><nav class="menue-inhalt" aria-label="${t.menue}">${inhalt}<a href="${app(l, 'anmelden')}">${t.anmelden}</a></nav></details></div></div></header>`;
}
const fuss = (l) => { const t = T[l], spalte = (g) => `<div><h2>${t[g]}</h2><ul>${gruppe(g, l).map((id) => `<li><a href="${url.seite(l, id)}">${name(l, id)}</a></li>`).join('')}</ul></div>`;
  return `<footer class="fuss"><div class="fuss-innen"><div class="fuss-marke"><a class="logo" href="${url.start(l)}" aria-label="Deutsch Step by Step">${MARKE}${WORT}</a><p>${t.fussText}</p></div>${spalte('kurse')}${l === 'fr' ? '' : spalte('ueben')}${spalte('pruefung')}${spalte('araber')}${spalte('mehr')}<div><h2>${t.blog}</h2><ul>${l === 'fr' ? t.aufArabisch.map(([id, n]) => `<li><a href="${url.seite('ar', id)}" hreflang="ar">${n}</a></li>`).join('') : Object.keys(KATEGORIEN).filter((k) => artikel.some((a) => a.kat === k)).map((k) => `<li><a href="${url.kat(l, k)}">${KATEGORIEN[k][l]}</a></li>`).join('')}</ul></div></div><p class="fuss-klein">${t.unabhaengig}</p></footer>`; };
const THEMA = `(function(){var d=document.documentElement,t=null;try{t=localStorage.getItem('dsbs-thema')}catch(e){}if(!t)t=matchMedia('(prefers-color-scheme:dark)').matches?'nacht':'smaragd';d.dataset.theme=t;d.dataset.modus=t==='nacht'||t==='mitternacht'?'dark':'light'})()`;
const ORG = { '@type': 'Organization', '@id': WEB + '/#organisation', name: 'Deutsch Step by Step', url: WEB + '/', logo: { '@type': 'ImageObject', url: WEB + '/icons/icon-512.png', width: 512, height: 512 } };
const ausgabe = new Map(), karteiListe = [];
function seite({ l, pfad, alt, titel, meta, inhalt, bildO, art = 'website', daten = [], art2 = 'seiten', kern, kruemel, kopfExtra = '', noindex = false, hauptklasse = '', umhuellt, zusatz = {} }) {
  const voll = WEB + pfad, tiefe = pfad.split('/').filter(Boolean).length, titelVoll = titel.length <= 38 ? `${titel} | Deutsch Step by Step` : titel;
  const og = `${WEB}/bilder/${bildO || 'held'}.${bildO ? 'webp' : 'jpg'}`, [ow, oh] = bildO ? masse(bildO) : [2000, 1131];
  const fingerabdruck = crypto.createHash('sha1').update([titel, meta, kern || inhalt.replace(/<section class="cta"[\s\S]*$/, '')].join('\0')).digest('hex').slice(0, 12), alt0 = STAND[pfad];
  const stand = alt0?.h === fingerabdruck ? alt0 : { h: fingerabdruck, neu: alt0?.neu || HEUTE, geaendert: HEUTE }; if (!noindex) standNeu[pfad] = stand;
  const graph = [ORG, { '@type': 'WebSite', '@id': WEB + '/#website', url: WEB + '/', name: 'Deutsch Step by Step', alternateName: 'DeutschStepByStep', inLanguage: MENUE, publisher: { '@id': ORG['@id'] } },
    { '@type': 'WebPage', '@id': voll + '#seite', url: voll, name: titel, description: meta, inLanguage: l, isPartOf: { '@id': WEB + '/#website' }, primaryImageOfPage: { '@type': 'ImageObject', url: og }, dateModified: stand.geaendert, ...(kruemel ? { breadcrumb: { '@id': voll + '#kruemel' } } : {}) },
    ...(kruemel ? [{ '@type': 'BreadcrumbList', '@id': voll + '#kruemel', itemListElement: kruemel.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: WEB + u })) }] : []), ...daten.map((d) => (typeof d === 'function' ? d(stand) : d))];
  const kr = kruemel ? `<nav class="kruemel" aria-label="${T[l].kruemel}"><ol>${kruemel.map(([n, u], i) => (i === kruemel.length - 1 ? `<li aria-current="page">${e(n)}</li>` : `<li><a href="${u}">${e(n)}</a></li>`)).join('')}</ol></nav>` : '';
  const kopfteil = `<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<title>${e(titelVoll)}</title>\n<meta name="description" content="${e(meta)}">\n<meta name="robots" content="${noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}">\n${noindex ? '' : `<link rel="canonical" href="${voll}">\n${MENUE.filter((x) => alt[x]).map((x) => `<link rel="alternate" hreflang="${x}" href="${WEB + alt[x]}">`).join('\n')}\n<link rel="alternate" hreflang="x-default" href="${WEB + alt.ar}">\n`}<meta property="og:type" content="${art}">\n<meta property="og:site_name" content="Deutsch Step by Step">\n<meta property="og:title" content="${e(titel)}">\n<meta property="og:description" content="${e(meta)}">\n<meta property="og:url" content="${voll}">\n<meta property="og:locale" content="${{ de: 'de_DE', en: 'en_GB', ar: 'ar_AR', fr: 'fr_FR' }[l]}">\n<meta property="og:image" content="${og}">\n<meta property="og:image:width" content="${ow}">\n<meta property="og:image:height" content="${oh}">\n<meta name="twitter:card" content="summary_large_image">\n${EINST.searchConsole ? `<meta name="google-site-verification" content="${e(EINST.searchConsole)}">\n` : ''}${EINST.googleAnalytics ? `<meta name="messung" content="${e(EINST.googleAnalytics)}" data-frage="${e(T[l].einw)}" data-ja="${T[l].ja}" data-nein="${T[l].nein}">\n` : ''}<meta name="theme-color" content="#0f3d30">\n<link rel="icon" href="/icons/icon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="/icons/icon-192.png">\n`;
  const json = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
  const rumpf = `${kopf(l, alt)}\n<main id="inhalt" class="${hauptklasse}">\n${kr}${typeof inhalt === 'string' ? inhalt.replaceAll('@@NEU@@', datumIso(l, stand.neu)).replaceAll('@@NEUISO@@', stand.neu).replace(/@@GEAENDERT@@(.*?)@@/g, stand.geaendert !== stand.neu ? `<span>$1 <time datetime="${stand.geaendert}">${datumIso(l, stand.geaendert)}</time></span>` : '') : ''}\n</main>\n${fuss(l)}`;
  let html = umhuellt ? umhuellt({ kopfteil, json, rumpf }) : `<!DOCTYPE html>\n<html lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}">\n<head>\n${kopfteil}<script>${THEMA}</script>\n<link rel="stylesheet" href="/css/oeffentlich.css">\n${kopfExtra}${json}\n</head>\n<body>\n${rumpf}\n<script type="module" src="/js/oeffentlich.js"></script>\n</body>\n</html>\n`;
  if (!zusatz.absolut) html = relativ(html, tiefe);
  ausgabe.set(zusatz.datei || pfad.slice(1) + 'index.html', html);
  if (!noindex) karteiListe.push({ pfad, alt, art: art2, stand: stand.geaendert, bild: og });
}
const alleSprachen = (f) => Object.fromEntries(SPRACHEN.map((l) => [l, f(l)]));

// ---------- Seiten ----------
const KRUEMELGRUPPE = { kurse: 'courses', pruefung: 'exams', ueben: null, araber: 'arabic', mehr: null };
const alleMitFr = (f, id) => ({ ...alleSprachen(f), ...(id === 'home' || da('fr', id) ? { fr: f('fr') } : {}) });
for (const [id, s] of Object.entries(seiten)) for (const l of MENUE.filter((q) => da(q, id))) {
  const x = s[l], g = SEITEN[id][2], eltern = KRUEMELGRUPPE[g], pfad = url.seite(l, id);
  const kruemel = [[T[l].startseite, url.start(l)], ...(eltern && eltern !== id && da(l, eltern) ? [[name(l, eltern), url.seite(l, eltern)]] : []), [name(l, id), pfad]];
  const kurs = KURSE.includes(id) || id === 'beginners';
  const daten = kurs ? [{ '@type': 'Course', '@id': WEB + pfad + '#kurs', name: x.titel, description: x.meta, url: WEB + pfad, inLanguage: 'de', availableLanguage: SPRACHEN, provider: { '@id': ORG['@id'] }, image: `${WEB}/bilder/${bilder[id]}.webp`, ...(id === 'beginners' ? {} : { educationalLevel: id.toUpperCase(), teaches: `German ${id.toUpperCase()} (CEFR)` }),
    offers: id === 'beginners' ? [{ '@type': 'Offer', category: 'Partially Free', price: 0, priceCurrency: 'USD', url: WEB + pfad }] : [{ '@type': 'Offer', category: 'Subscription', price: 5, priceCurrency: 'USD', url: WEB + url.seite(l, 'pricing') }] }] : [];
  const passend = l === 'fr' ? [] : artikel.filter((a) => a.links.includes(id)).slice(0, 3);
  const verweise = l === 'fr' ? x.links : s.links;
  const inhalt = `<header class="seitenkopf"><div><h1>${zeile(x.titel, l)}</h1><p class="vorspann">${zeile(x.text.split(/\n\s*\n/)[0].replace(/\n/g, ' '), l)}</p><div class="knoepfe"><a class="btn" href="${app(l, id === 'pricing' ? 'premium' : 'grundlagen')}">${id === 'pricing' ? 'Premium' : T[l].start}</a>${id !== 'courses' && seiten.courses ? `<a class="btn sek" href="${url.seite(l, 'courses')}">${name(l, 'courses')}</a>` : ''}</div></div>${bild(bilder[id], x.alt, { eilig: true, sizes: '(max-width:860px) 92vw, 480px' })}</header>\n<div class="lesen">${text(x.text.split(/\n\s*\n/).slice(1).join('\n\n'), l)}</div>\n${verweise.length ? `<section class="reihe"><h2>${T[l].weiter}</h2><ul class="linkliste">${linkListe(verweise.filter((k) => k !== id), l)}</ul></section>` : ''}${passend.length ? `<section class="reihe"><h2>${T[l].blog}</h2><div class="karten">${passend.map((a) => karte(a, l)).join('')}</div></section>` : ''}${id === 'pricing' ? '' : cta(l)}`;
  seite({ l, pfad, alt: alleMitFr((q) => url.seite(q, id), id), titel: x.seo, meta: x.meta, inhalt, bildO: bilder[id], daten, art2: g === 'kurse' ? 'kurse' : 'seiten', kruemel, noindex: id === 'contact' && !EINST.kontaktMail });
}

// ---------- Blog ----------
const tagNr = (t) => plan.findIndex((p) => p.tag === t), nachTag = [...artikel].sort((a, b) => tagNr(a.tag) - tagNr(b.tag));
const abHeute = (() => { const h = tagNr(HEUTE.slice(5)); return [...nachTag].sort((a, b) => ((tagNr(a.tag) - h + 366) % 366) - ((tagNr(b.tag) - h + 366) % 366)); })();
const heuteKarte = (l) => { const a = abHeute[0]; if (!a) return ''; return `<section class="heute" data-heute="/${l}/blog/tage.json" data-basis="/bilder/"><a class="heute-bild" href="${url.artikel(l, a)}" tabindex="-1" aria-hidden="true">${bild(bilder[a.tag], '', { sizes: '(max-width:860px) 92vw, 520px' })}</a><div class="heute-text"><p class="heute-marke">${T[l].heute}</p>${l === 'de' ? `<p class="heute-en" lang="en">${T.de.heuteEn}</p>` : ''}<p class="karte-art"><span data-f="tag">${datumText(l, a.tag)}</span> · <span data-f="kat">${KATEGORIEN[a.kat][l]}</span></p><h2 data-f="titel">${e(a[l].titel)}</h2><p data-f="text">${e(kurz(einleitung(a[l].text), 190))}</p><a class="btn" data-f="link" href="${url.artikel(l, a)}">${T[l].lesen}${ic('pfeil', 'spiegeln')}</a></div></section>`; };
const teilen = (l, u, t) => { const E = encodeURIComponent; return `<div class="teilen"><span>${T[l].teilen}</span><a href="https://wa.me/?text=${E(t + ' ' + u)}" target="_blank" rel="noopener nofollow">WhatsApp</a><a href="https://t.me/share/url?url=${E(u)}&amp;text=${E(t)}" target="_blank" rel="noopener nofollow">Telegram</a><a href="https://www.facebook.com/sharer/sharer.php?u=${E(u)}" target="_blank" rel="noopener nofollow">Facebook</a><button type="button" data-kopieren="${u}" data-fertig="${T[l].kopiert}">${ic('link')}<span>${T[l].kopieren}</span></button></div>`; };
const kategorienNav = (l, aktiv) => `<nav class="themen" aria-label="${T[l].themen}"><a href="${url.blog(l)}"${aktiv ? '' : ' aria-current="page"'}>${T[l].alleThemen}</a>${Object.keys(KATEGORIEN).filter((k) => artikel.some((a) => a.kat === k)).map((k) => `<a href="${url.kat(l, k)}"${k === aktiv ? ' aria-current="page"' : ''}>${KATEGORIEN[k][l]}</a>`).join('')}</nav>`;
const monatsNav = (l, aktiv) => `<ul class="monate">${MONATE[l].map((m, i) => { const n = artikel.filter((a) => +a.tag.slice(0, 2) === i + 1).length; return `<li>${n ? `<a href="${url.monat(l, i)}"${i === aktiv ? ' aria-current="page"' : ''}>${m}<small>${n}</small></a>` : `<span>${m}</span>`}</li>`; }).join('')}</ul>`;
nachTag.forEach((a, nr) => { for (const l of SPRACHEN) {
  const x = a[l], pfad = url.artikel(l, a), t = T[l], vor = nachTag[(nr - 1 + nachTag.length) % nachTag.length], nach = nachTag[(nr + 1) % nachTag.length];
  const aehnlich = [...new Set([...a.siehe.map((s) => artikelVon.get(s)).filter(Boolean), ...nachTag.filter((b) => b.kat === a.kat)])].filter((b) => b !== a).slice(0, 3);
  const [spA, spB] = l === 'ar' ? [2, 1] : [1, 2], teile = x.text.split(/\n\s*\n/), rest = teile.slice(1).join('\n\n'), qi = rest.search(/^quiz: /m), vorQuiz = qi < 0 ? rest : rest.slice(0, qi), quizTeil = qi < 0 ? '' : rest.slice(qi);
  const wortTabelle = `<section class="wortschatz"><h2>${t.wortschatz}</h2><div class="tabelle" tabindex="0" role="region" aria-label="${t.wortschatz}"><table><thead><tr><th scope="col">${t.deutsch}</th><th scope="col">${l === 'ar' ? T.ar.uebersetzung : t.uebersetzung}</th><th scope="col">${t.uebersetzung2}</th></tr></thead><tbody>${a.vokabeln.map((v) => `<tr><th scope="row"><button type="button" class="ton" data-sag="${e(v[0].replace(/\s*[,(].*$/, ''))}" aria-label="${t.anhoeren}: ${e(v[0])}">${ic('ton')}</button><span lang="de" dir="ltr">${e(v[0])}</span></th>${[spA, spB].map((k) => `<td lang="${k === 1 ? 'en' : 'ar'}" dir="${k === 1 ? 'ltr' : 'rtl'}">${e(v[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
  const inhalt = `<article class="artikel"><header class="artikel-kopf"><p class="karte-art"><a href="${url.kat(l, a.kat)}">${KATEGORIEN[a.kat][l]}</a> · ${datumText(l, a.tag)}</p><h1>${zeile(x.titel, l)}</h1><p class="artikel-daten"><span>${t.niveau} ${a.stufe}</span><span>${minText(a, l)}</span><span>${t.veroeffentlicht} <time datetime="@@NEUISO@@">@@NEU@@</time></span>@@GEAENDERT@@${t.aktualisiert}@@</p></header>${bild(bilder[a.tag], x.alt, { eilig: true, klasse: 'artikel-bild', sizes: '(max-width:860px) 94vw, 820px' })}<div class="lesen"><p class="vorspann">${zeile(teile[0].replace(/\n/g, ' '), l)}</p>${text(vorQuiz, l)}${wortTabelle}${text(quizTeil, l)}${teilen(l, WEB + pfad, ohneKlammern(x.titel))}</div></article>
<nav class="vor-nach"><a rel="prev" href="${url.artikel(l, vor)}"><small>${t.vorher}</small>${e(ohneKlammern(vor[l].titel))}</a><a rel="next" href="${url.artikel(l, nach)}"><small>${t.nachher}</small>${e(ohneKlammern(nach[l].titel))}</a></nav>
<section class="reihe"><h2>${t.verwandt}</h2><div class="karten">${aehnlich.map((b) => karte(b, l)).join('')}</div></section>${a.links.some((k) => seiten[k]) ? `<section class="reihe"><h2>${t.weiter}</h2><ul class="linkliste">${linkListe(a.links, l)}</ul></section>` : ''}${cta(l)}`;
  seite({ l, pfad, alt: alleSprachen((q) => url.artikel(q, a)), titel: x.seo, meta: x.meta, inhalt, bildO: bilder[a.tag], art: 'article', art2: 'blog', kruemel: [[t.startseite, url.start(l)], [t.blog, url.blog(l)], [KATEGORIEN[a.kat][l], url.kat(l, a.kat)], [ohneKlammern(x.titel), pfad]],
    daten: [(st) => ({ '@type': 'BlogPosting', '@id': WEB + pfad + '#artikel', headline: ohneKlammern(x.titel), description: x.meta, image: [`${WEB}/bilder/${bilder[a.tag]}.webp`], datePublished: st.neu, dateModified: st.geaendert, inLanguage: l, articleSection: KATEGORIEN[a.kat][l], author: { '@id': ORG['@id'] }, publisher: { '@id': ORG['@id'] }, mainEntityOfPage: { '@id': WEB + pfad + '#seite' } })] });
} });
if (artikel.length) for (const l of SPRACHEN) {
  const t = T[l], kr = [[t.startseite, url.start(l)], [t.blog, url.blog(l)]];
  seite({ l, pfad: url.blog(l), alt: alleSprachen(url.blog), kern: t.blogMeta + artikel.map((a) => a.tag), titel: t.blogSeo, meta: t.blogMeta, bildO: bilder[abHeute[0].tag], kruemel: kr, daten: [{ '@type': 'Blog', '@id': WEB + url.blog(l) + '#blog', name: 'DeutschStepByStep – ' + t.blogTitel, url: WEB + url.blog(l), inLanguage: l, publisher: { '@id': ORG['@id'] } }],
    inhalt: `<header class="blogkopf"><p class="karte-art">DeutschStepByStep</p><h1>${t.blogTitel}</h1><p class="vorspann">${t.blogText}</p></header>${heuteKarte(l)}<form class="suche" role="search" data-suche="/${l}/blog/tage.json" data-basis="/bilder/" data-keine="${t.keine}" data-treffer="${t.treffer}"><label for="suche">${t.suche}</label><div>${ic('lupe')}<input id="suche" name="q" type="search" autocomplete="off" placeholder="${t.suchePh}"></div></form>${kategorienNav(l)}<div class="suchergebnis" hidden><p role="status"></p><div class="karten"></div></div><section class="reihe" data-standard><h2>${t.neu}</h2><div class="karten">${abHeute.slice(1, 13).map((a) => karte(a, l)).join('')}</div></section><section class="reihe"><h2>${t.kalender}</h2><p class="leise">${t.stand(artikel.length)}</p>${monatsNav(l)}</section>${cta(l)}` });
  for (const k of Object.keys(KATEGORIEN)) { const as = abHeute.filter((a) => a.kat === k), c = KATEGORIEN[k]; if (!as.length) continue;
    seite({ l, pfad: url.kat(l, k), alt: alleSprachen((q) => url.kat(q, k)), kern: c.t[l].join() + as.map((a) => a.tag).sort(), titel: c.t[l][0], meta: c.t[l][1], bildO: bilder[as[0].tag], art2: 'blog', kruemel: [...kr, [c[l], url.kat(l, k)]], inhalt: `<header class="blogkopf"><h1>${c.t[l][0]}</h1><p class="vorspann">${c.t[l][2]}</p></header>${kategorienNav(l, k)}<div class="karten">${as.map((a) => karte(a, l, 'h2')).join('')}</div>${cta(l)}` }); }
  for (let m = 0; m < 12; m++) { const as = nachTag.filter((a) => +a.tag.slice(0, 2) === m + 1); if (!as.length) continue; const tage = plan.filter((p) => +p.tag.slice(0, 2) === m + 1);
    seite({ l, pfad: url.monat(l, m), alt: alleSprachen((q) => url.monat(q, m)), titel: t.monatTitel(MONATE[l][m]), meta: t.monatMeta(MONATE[l][m], as.length), bildO: bilder[as[0].tag], art2: 'blog', kruemel: [...kr, [MONATE[l][m], url.monat(l, m)]], inhalt: `<header class="blogkopf"><h1>${t.monatTitel(MONATE[l][m])}</h1></header>${monatsNav(l, m)}<ol class="tage">${tage.map((p) => { const a = artikelVon.get(p.tag), d = +p.tag.slice(3); return `<li>${a ? `<a href="${url.artikel(l, a)}" aria-label="${datumText(l, p.tag)}: ${e(ohneKlammern(a[l].titel))}">${d}</a>` : `<span>${d}</span>`}</li>`; }).join('')}</ol><div class="karten">${as.map((a) => karte(a, l, 'h2')).join('')}</div>${cta(l)}` }); }
  ausgabe.set(`${l}/blog/tage.json`, JSON.stringify(nachTag.map((a) => ({ t: a.tag, d: datumText(l, a.tag), u: url.artikel(l, a).slice(1), ti: ohneKlammern(a[l].titel), x: kurz(einleitung(a[l].text), 190), k: KATEGORIEN[a.kat][l], b: bilder[a.tag], m: minText(a, l), s: [...new Set([a[l].seo, ...a.vokabeln.flat(), ...[...a[l].text.matchAll(/^## (.+)$/gm)].map((q) => ohneKlammern(q[1]))].join(' ').toLowerCase().split(/[^\p{L}\p{M}]+/u))].join(' ') }))));
}

// ---------- Startseite ----------
const huelle = lies(HIER + '/app-huelle.html');
for (const l of MENUE) {
  const s = START[l], t = T[l], pfad = url.start(l), niveauBild = (k) => bild('fotos/niveau/' + k, '', { sizes: '(max-width:700px) 92vw, 230px' });
  // Länderseiten: auf der arabischen Startseite ganz oben, sonst weiter unten
  const laender = `<section class="reihe duo"><div><h2>${s.arT}</h2><p>${s.arP}</p><p class="textlinks">${gruppe('araber', l).filter((k) => k !== 'arabic').map((k) => `<a href="${url.seite(l, k)}">${name(l, k)}</a>`).join('')}</p><a class="btn sek" href="${url.seite(l, l === 'fr' ? 'ausbildung' : 'arabic')}">${s.arK}</a></div>${bild('lektionen/c1-l12', '', { sizes: '(max-width:860px) 92vw, 540px' })}</section>`;
  const inhalt = `<section class="held"><picture><source media="(max-width:700px)" srcset="/bilder/held-k.webp"><img class="held-bild" src="/bilder/held.webp" width="2000" height="1131" alt="${e(s.bildAlt)}" fetchpriority="high"></picture><div class="held-innen"><div class="held-text"><p class="held-marke">${s.marke}</p><h1>${s.h1[0]} <em>${s.h1[1]}</em> ${s.h1[2]}</h1><p>${s.text}</p><div class="knoepfe"><a class="btn hell gross" href="${app(l, 'grundlagen')}">${s.k1}</a><a class="btn rahmen gross" href="${url.seite(l, 'courses')}">${s.k2}</a></div><p class="held-klein">${s.hinweis}</p></div><div class="held-karten" aria-hidden="true"><div class="glas glas-1"><b>${ic('haken')}</b><p><strong>${s.richtig}</strong> ${zeile(s.regel, l)}</p></div><div class="glas glas-2"><p class="held-marke">${s.wort}</p><p class="glas-wort" lang="de" dir="ltr">die Erfahrung, -en</p><p dir="auto">${s.wortUe}</p><p class="glas-satz" lang="de" dir="ltr">Ich habe gute Erfahrungen gemacht.</p></div></div></div></section>
<ul class="zahlen">${s.zahlen.map(([n, w]) => `<li><strong>${n}</strong><span>${w}</span></li>`).join('')}</ul>
${l === 'ar' || l === 'fr' ? laender : heuteKarte(l)}
<section class="reihe"><h2>${s.niveauT}</h2><p class="leise">${s.niveauP}</p><ul class="niveaus">${KURSE.filter((k) => seiten[k]).map((k) => `<li><a href="${url.seite(l, da(l, k) ? k : 'courses')}">${niveauBild(k)}<div><h3>${da(l, k) ? name(l, k) : `Allemand ${k.toUpperCase()}`}</h3><p>${s.niveaus[k]}</p><small>${LEKTIONEN[k]} ${t.lektionen}</small></div></a></li>`).join('')}</ul></section>
<section class="reihe duo"><div><h2>${s.lektionT}</h2><p>${s.lektionP}</p><ul class="haken">${s.lektionL.map((x) => `<li>${ic('haken')}${x}</li>`).join('')}</ul></div>${bild('themen/k-b1-l12', '', { sizes: '(max-width:860px) 92vw, 540px' })}</section>
<section class="reihe probe"><h2>${s.probeT}</h2><p class="leise">${s.probeP}</p><div class="probe-gitter">${PROBE.map((p, i) => quiz(l === 'de' ? p.f : `{${p.f}}`, p.o.map((o, k) => [l === 'de' ? o : `{${o}}`, k === p.r]), p.e[l], l, `${i + 1} / 3`)).join('')}</div></section>
${s.fertig ? `<section class="reihe"><h2>${s.fertigT}</h2><p class="leise">${s.fertigP}</p><ul class="linkliste">${Object.entries(s.fertig).filter(([k]) => seiten[k]).map(([k, x]) => `<li><a href="${url.seite(l, k)}">${bild(bilder[k], '', { sizes: '96px' })}<span><strong>${name(l, k)}</strong><small>${x}</small></span></a></li>`).join('')}</ul></section>` : ''}
<section class="reihe duo umgekehrt"><div><h2>${s.pruefT}</h2><p>${s.pruefP}</p><p class="textlinks">${['goethe', 'telc', 'oesd', 'exams'].filter((k) => da(l, k)).map((k) => `<a href="${url.seite(l, k)}">${name(l, k)}</a>`).join('')}</p></div>${bild('themen/sim-2', '', { sizes: '(max-width:860px) 92vw, 540px' })}</section>
${l === 'fr' ? '' : l === 'ar' ? heuteKarte(l) : laender}
${artikel.length && l !== 'fr' ? `<section class="reihe"><div class="reihe-kopf"><h2>${s.blogT}</h2><a href="${url.blog(l)}">${s.blogK}</a></div><div class="karten">${abHeute.slice(1, 4).map((a) => karte(a, l)).join('')}</div></section>` : ''}
<section class="cta gross"><div><h2>${s.schlussT}</h2><p>${s.schlussP}</p></div><a class="btn hell gross" href="${app(l, 'grundlagen')}">${s.k1}</a></section>`;
  const vorab = '<link rel="preload" as="image" href="/bilder/held-k.webp" media="(max-width:700px)">\n<link rel="preload" as="image" href="/bilder/held.webp" media="(min-width:700.02px)">\n';
  seite({ l, pfad, alt: alleMitFr(url.start, 'home'), kern: JSON.stringify(s), titel: s.seo, meta: s.meta, inhalt, hauptklasse: 'start', kopfExtra: vorab, ...(l === 'de' ? { umhuellt: (x) => huelle.replace(/<!--KOPF-->/, () => x.kopfteil + vorab).replace('/*THEMA*/', () => THEMA).replace('<!--DATEN-->', () => x.json).replace('<!--START-->', () => x.rumpf) } : {}) });
}
seite({ l: 'en', pfad: '/404/', alt: alleSprachen(url.start), titel: T.en.nichtDa, meta: T.en.nichtDaText, noindex: true, zusatz: { datei: '404.html', absolut: true }, inhalt: `<div class="lesen nichtda">${['en', 'ar', 'fr', 'de'].map((l) => `<section lang="${l}" dir="${l === 'ar' ? 'rtl' : 'ltr'}">${l === 'en' ? `<h1>${T[l].nichtDa}</h1>` : `<h2>${T[l].nichtDa}</h2>`}<p>${T[l].nichtDaText}</p><p class="textlinks"><a href="${url.start(l)}">${T[l].startseite}</a>${seiten.courses ? `<a href="${url.seite(l, 'courses')}">${name(l, 'courses')}</a>` : ''}${l === 'fr' ? '' : `<a href="${url.blog(l)}">${T[l].blog}</a>`}</p></section>`).join('')}</div>` });

// ---------- Sitemaps und robots.txt ----------
const X = '<?xml version="1.0" encoding="UTF-8"?>\n', gruppen = { seiten: [], kurse: [], blog: [] }; karteiListe.forEach((k) => gruppen[k.art].push(k));
for (const [g, ks] of Object.entries(gruppen)) if (ks.length) ausgabe.set(`sitemap-${g}.xml`, `${X}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${ks.map((k) => `<url><loc>${WEB + k.pfad}</loc><lastmod>${k.stand}</lastmod>${MENUE.filter((q) => k.alt[q]).map((q) => `<xhtml:link rel="alternate" hreflang="${q}" href="${WEB + k.alt[q]}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${WEB + k.alt.ar}"/><image:image><image:loc>${k.bild}</image:loc></image:image></url>`).join('\n')}\n</urlset>\n`);
ausgabe.set('sitemap.xml', `${X}<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.entries(gruppen).filter(([, k]) => k.length).map(([g, ks]) => `<sitemap><loc>${WEB}/sitemap-${g}.xml</loc><lastmod>${ks.map((k) => k.stand).sort().at(-1)}</lastmod></sitemap>`).join('\n')}\n</sitemapindex>\n`);
ausgabe.set('robots.txt', `User-agent: *\nAllow: /\nDisallow: /content/\nDisallow: /backend/\nDisallow: /tools/\nDisallow: /_test/\n\nSitemap: ${WEB}/sitemap.xml\n`);

// ---------- Schreiben (alte, nicht mehr gebaute Seiten entfernen) ----------
for (const l of MENUE) fs.rmSync(`${ORT}/${l}`, { recursive: true, force: true });
for (const [p, inhalt] of ausgabe) { fs.mkdirSync(path.dirname(`${ORT}/${p}`), { recursive: true }); fs.writeFileSync(`${ORT}/${p}`, inhalt); }
fs.writeFileSync(standDatei, JSON.stringify(standNeu, null, 0).replace(/\},/g, '},\n') + '\n');
console.log(`${karteiListe.length} Seiten in ${MENUE.length} Sprachen (Französisch: ${karteiListe.filter((k) => k.pfad.startsWith('/fr/')).length}) · ${Object.keys(seiten).length} Themenseiten · ${artikel.length} von 366 Artikeln`);
const fehltS = Object.keys(SEITEN).filter((k) => !seiten[k]); if (fehltS.length) console.log('Noch ohne Text:', fehltS.join(', ')); if (FEHLT.size) console.log('Verweise ohne Ziel (als Text gezeigt):', [...FEHLT].join(', '));
