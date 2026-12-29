// Öffentliche Seiten: Design, Sprache, Menüs, kurze Übungen, Vorlesen, Suche und „Entdeckung des Tages“.
// Alles ist Zugabe: Ohne JavaScript bleiben Texte, Verweise und Lösungen lesbar.
import { messungStarten } from './messung.js';
const alle = (s, w = document) => [...w.querySelectorAll(s)], d = document.documentElement;
const merken = (k, v) => { try { localStorage.setItem(k, v); } catch { /* privat */ } };

if (!window.appLaeuft) {
  // ---- Design hell/dunkel ----
  const knopf = document.querySelector('[data-thema]');
  const zeigeThema = () => { const dunkel = d.dataset.modus === 'dark'; knopf?.setAttribute('aria-label', dunkel ? knopf.dataset.hell : knopf.dataset.dunkel); document.querySelector('meta[name=theme-color]')?.setAttribute('content', dunkel ? '#0f1513' : '#0f3d30'); };
  knopf?.addEventListener('click', () => { const neu = d.dataset.modus === 'dark' ? 'smaragd' : 'nacht'; d.classList.add('wechsel'); d.dataset.theme = neu; d.dataset.modus = neu === 'nacht' ? 'dark' : 'light'; merken('dsbs-thema', neu); merken('dsbs-thema-neu', '1'); zeigeThema(); setTimeout(() => d.classList.remove('wechsel'), 260); });
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', (e) => { try { if (localStorage.getItem('dsbs-thema')) return; } catch { /* egal */ } d.dataset.theme = e.matches ? 'nacht' : 'smaragd'; d.dataset.modus = e.matches ? 'dark' : 'light'; zeigeThema(); });
  zeigeThema();

  // ---- Sprache merken, Menüs schließen ----
  alle('[data-sprache]').forEach((a) => a.addEventListener('click', () => merken('deutschlernen.sprache', a.dataset.sprache)));
  const klappen = alle('.kopf details');
  document.addEventListener('click', (e) => klappen.forEach((k) => { if (k.open && !k.contains(e.target)) k.open = false; }));
  klappen.forEach((k) => k.addEventListener('toggle', () => { if (k.open) klappen.forEach((x) => { if (x !== k && !x.contains(k) && !k.contains(x)) x.open = false; }); }));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') klappen.forEach((k) => { if (k.open) { k.open = false; k.querySelector('summary').focus(); } }); });

  // ---- Kurze Übungen ----
  alle('[data-quiz]').forEach((q) => {
    const knoepfe = alle('.quiz-knopf', q), antwort = q.querySelector('.quiz-antwort'), loesung = q.querySelector('details');
    q.classList.add('aktiv');
    knoepfe.forEach((k) => k.addEventListener('click', () => {
      if (q.dataset.fertig) return;
      const ok = k.dataset.ok === '1'; k.classList.add(ok ? 'gut' : 'schlecht');
      antwort.textContent = ok ? q.dataset.richtig : q.dataset.falsch; antwort.className = 'quiz-antwort ' + (ok ? 'gut' : 'schlecht');
      if (!ok) { k.disabled = true; return; }
      q.dataset.fertig = '1'; knoepfe.forEach((x) => { x.disabled = x !== k; }); loesung.open = true;
    }));
  });

  // ---- Wörter vorlesen (Stimme des Geräts) ----
  const spricht = window.speechSynthesis;
  if (spricht) { alle('.ton').forEach((b) => { b.hidden = false; b.addEventListener('click', () => { const u = new SpeechSynthesisUtterance(b.dataset.sag); u.lang = 'de-DE'; u.rate = 0.9; const st = spricht.getVoices().find((x) => /^de/i.test(x.lang)); if (st) u.voice = st; spricht.cancel(); spricht.speak(u); }); }); }
  else alle('.ton').forEach((b) => b.remove());

  // ---- Link kopieren ----
  alle('[data-kopieren]').forEach((b) => b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(b.dataset.kopieren); const t = b.querySelector('span'), alt = t.textContent; t.textContent = b.dataset.fertig; setTimeout(() => { t.textContent = alt; }, 1800); } catch { /* kein Zugriff */ } }));

  // ---- Entdeckung des Tages: Artikel zum heutigen Datum; fehlt er noch, der letzte davor ----
  const wurzel = (el) => new URL('../', new URL(el.dataset.basis, location.href)).href;
  const heute = document.querySelector('[data-heute]');
  if (heute) (async () => {
    const jetzt = new Date(), key = String(jetzt.getMonth() + 1).padStart(2, '0') + '-' + String(jetzt.getDate()).padStart(2, '0');
    const liste = await (await fetch(heute.dataset.heute)).json(); if (!liste.length) return;
    const a = liste.find((x) => x.t === key) || [...liste].reverse().find((x) => x.t < key) || liste[liste.length - 1];
    const basis = wurzel(heute), link = basis + a.u; if (heute.querySelector('.heute-bild').href === link) return;
    const f = (n) => heute.querySelector(`[data-f=${n}]`), img = heute.querySelector('img'), bi = heute.dataset.basis + a.b;
    f('tag').textContent = a.d; f('kat').textContent = a.k; f('titel').textContent = a.ti; f('text').textContent = a.x; f('link').href = link; heute.querySelector('.heute-bild').href = link;
    img.srcset = `${bi}-k.webp 480w, ${bi}.webp 960w`; img.src = bi + '-k.webp';
  })().catch(() => {});

  // ---- Suche im Blog ----
  const form = document.querySelector('[data-suche]');
  if (form) {
    const feld = form.querySelector('input'), ziel = document.querySelector('.suchergebnis'), status = ziel.querySelector('p'), karten = ziel.querySelector('.karten'), rest = alle('[data-standard]'); let daten = null, zeit = 0;
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f]/g, '').replace(/ß/g, 'ss');
    const suche = async () => {
      const w = norm(feld.value).split(/\s+/).filter((x) => x.length > 1); ziel.hidden = !w.length; rest.forEach((r) => { r.hidden = !!w.length; }); if (!w.length) return;
      daten ||= (await (await fetch(form.dataset.suche)).json()).map((a) => ({ ...a, n: norm([a.ti, a.k, a.x, a.s].join(' ')), nt: norm(a.ti) }));
      const treffer = daten.filter((a) => w.every((x) => a.n.includes(x))).sort((a, b) => w.filter((x) => b.nt.includes(x)).length - w.filter((x) => a.nt.includes(x)).length), basis = wurzel(form);
      status.textContent = treffer.length ? `${form.dataset.treffer}: ${treffer.length}` : form.dataset.keine;
      const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x) n.textContent = x; return n; };
      karten.replaceChildren(...treffer.slice(0, 24).map((a) => { const art = el('article', 'karte'), l = el('a'), t = el('div', 'karte-text'), im = el('img'), fuss = el('p', 'karte-fuss'); l.href = basis + a.u; im.src = `${form.dataset.basis}${a.b}-k.webp`; im.alt = ''; im.width = 480; im.height = 320; im.loading = 'lazy'; fuss.append(el('span', '', a.d), el('span', '', a.m)); t.append(el('p', 'karte-art', a.k), el('h3', '', a.ti), el('p', '', a.x), fuss); l.append(im, t); art.append(l); return art; }));
    };
    form.addEventListener('submit', (e) => { e.preventDefault(); suche(); });
    feld.addEventListener('input', () => { clearTimeout(zeit); zeit = setTimeout(suche, 140); });
    const q = new URLSearchParams(location.search).get('q'); if (q) { feld.value = q; suche(); }
  }
  // ---- Sprachhinweis: nur auf der deutschen Startseite und nur, wenn noch keine Sprache gewählt wurde ----
  let gewaehlt = '1'; try { gewaehlt = localStorage.getItem('deutschlernen.sprache') || sessionStorage.getItem('dsbs-hinweis'); } catch { /* egal */ }
  const wunsch = (navigator.languages || [navigator.language]).map((x) => x.slice(0, 2)).find((x) => ['de', 'en', 'ar', 'fr'].includes(x)) || 'en';
  // Arabischer Browser, erster Besuch von außen auf der nackten Startadresse: gleich die arabische Startseite
  const kannArabisch = (navigator.languages || [navigator.language]).some((x) => x.startsWith('ar')), vonHier = document.referrer.startsWith(location.origin + '/');
  if (document.getElementById('app-huelle') && !gewaehlt && wunsch === 'ar' && kannArabisch && !location.search && !location.hash && !vonHier) location.replace('ar/');
  else
  if (document.getElementById('app-huelle') && !gewaehlt && wunsch !== 'de') {
    const text = { en: ['This page is also available in English.', 'Switch to English', 'Close'], ar: ['هذه الصفحة متوفّرة بالعربية أيضًا.', 'انتقل إلى العربية', 'إغلاق'], fr: ['Cette page existe aussi en français.', 'Passer au français', 'Fermer'] }[wunsch];
    const box = document.createElement('div'), p = document.createElement('p'), a = document.createElement('a'), x = document.createElement('button');
    box.className = 'einwilligung'; box.lang = wunsch; box.dir = wunsch === 'ar' ? 'rtl' : 'ltr'; box.setAttribute('role', 'region'); box.setAttribute('aria-label', text[1]);
    p.textContent = text[0]; a.className = 'btn'; a.href = wunsch + '/'; a.textContent = text[1]; a.onclick = () => merken('deutschlernen.sprache', wunsch); x.type = 'button'; x.className = 'btn sek'; x.textContent = text[2];
    x.onclick = () => { try { sessionStorage.setItem('dsbs-hinweis', '1'); } catch { /* egal */ } box.remove(); };
    box.append(p, x, a); document.body.append(box);
  }
  messungStarten();
}
