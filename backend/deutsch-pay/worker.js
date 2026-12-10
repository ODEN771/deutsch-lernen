// Deutsch Schritt für Schritt – Premium & Besitzer (Cloudflare Worker, free plan).
// Same payment flow as SQL Quest: Stripe Payment Link with client_reference_id = Firebase uid.
//
// POST /stripe   <- Stripe webhook (destination "deutsch-premium-unlock"), signed with STRIPE_WEBHOOK_SECRET.
//                   checkout.session.completed -> access for the months bought (by price)
//                   invoice.paid               -> subscription renewed: access until the end of the new period
// POST /check    <- the website, with the user's Firebase ID token (project deutsch-lernen-4ee0c).
//                   Returns { paid, bis, besitzer, zugang } – zugang = short-lived signed pass for /inhalt.
// GET  /inhalt?pfad=content/...   header X-Zugang: <pass>
//                   Premium content: fetched from the website, decrypted HERE and only for paying users / the owner.
//                   The content key never leaves this worker.
// GET  /info     <- public: announcement text set by the owner.
// POST /admin/*  <- owner only (Firebase token + owner record in KV). /admin/anspruch claims the owner role with the owner code.
//
// Bindings: KV namespace PAID (shared with sqlquest-pay). Secrets: STRIPE_WEBHOOK_SECRET, SITE_SECRET.
// From SITE_SECRET the worker derives: content key (HMAC 'inhalt-v1'), pass key (HMAC 'zugang-v1'), owner code (HMAC 'besitzer-v1').
const PROJECT = 'deutsch-lernen-4ee0c';
const ORIGINS = ['https://deutschstepbystep.com', 'https://www.deutschstepbystep.com', 'https://oden771.github.io'];
const QUELLE = 'https://oden771.github.io/deutsch-lernen/'; // where the encrypted files live (GitHub Pages; redirects to the domain)
// Premium prices (US cents) -> months of access per payment
const MONATE = { 500: 1, 1200: 3, 2500: 6, 5000: 12 };
const KULANZ = 3 * 86400; // 3 days of grace so a renewal that is a little late never locks anyone out
const PASS_DAUER = 2 * 3600;

function cors(req) {
  const o = req.headers.get('Origin');
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Zugang',
    'Access-Control-Max-Age': '86400',
    'Cross-Origin-Resource-Policy': 'cross-origin',
    'Vary': 'Origin'
  };
}
const json = (req, body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors(req) } });

const enc = new TextEncoder();
function b64url(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
const zuB64url = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const plusMonate = (sek, m) => { const d = new Date(sek * 1000); d.setUTCMonth(d.getUTCMonth() + m); return Math.floor(d.getTime() / 1000); };
const gleich = (a, b) => a.length === b.length && [...a].reduce((d, c, i) => d | (c.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0;

// ---- keys derived from SITE_SECRET ----
const abgeleitet = new Map();
async function ableiten(env, zweck) {
  if (!env.SITE_SECRET) throw new Error('SITE_SECRET fehlt');
  if (abgeleitet.has(zweck)) return abgeleitet.get(zweck);
  const k = await crypto.subtle.importKey('raw', enc.encode(env.SITE_SECRET.trim()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const roh = new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(zweck)));
  abgeleitet.set(zweck, roh);
  return roh;
}
async function hmac(roh, text) {
  const k = await crypto.subtle.importKey('raw', roh, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(text)));
}
let inhaltsKey = null;
async function inhaltSchluessel(env) {
  return (inhaltsKey ||= await crypto.subtle.importKey('raw', await ableiten(env, 'inhalt-v1'), 'AES-GCM', false, ['decrypt']));
}
// Owner code: 4 groups of 5 characters, derived from SITE_SECRET (never stored in the website)
async function besitzerCode(env) {
  const roh = await ableiten(env, 'besitzer-v1'), abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = ''; for (let i = 0; i < 20; i++) s += abc[roh[i] % 32];
  return s.match(/.{5}/g).join('-');
}

// ---- Firebase ID token (RS256, Google public keys) ----
let jwks = null, jwksAt = 0;
async function firebaseNutzer(req) {
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const [h, p, s] = token.split('.');
  if (!s) return null;
  try {
    const head = JSON.parse(new TextDecoder().decode(b64url(h)));
    const body = JSON.parse(new TextDecoder().decode(b64url(p)));
    const now = Date.now() / 1000;
    if (head.alg !== 'RS256' || body.aud !== PROJECT || body.iss !== `https://securetoken.google.com/${PROJECT}` || body.exp < now || !body.sub) return null;
    if (!jwks || Date.now() - jwksAt > 3600e3) {
      jwks = (await (await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')).json()).keys;
      jwksAt = Date.now();
    }
    const jwk = jwks.find((k) => k.kid === head.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(s), enc.encode(`${h}.${p}`));
    return ok ? { uid: body.sub, email: body.email || '', name: body.name || '' } : null;
  } catch (e) { return null; }
}

// ---- Stripe webhook signature (HMAC-SHA256 over "t.payload") ----
async function stripeOk(payload, header, secret) {
  if (!header || !secret) return false; secret = secret.trim();
  const teile = Object.fromEntries(header.split(',').map((x) => x.split('=')).filter((x) => x.length === 2).map(([k, v]) => [k.trim(), v]));
  const t = Number(teile.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const sigs = header.split(',').filter((x) => x.trim().startsWith('v1=')).map((x) => x.trim().slice(3));
  const mac = await hmac(enc.encode(secret), `${t}.${payload}`);
  const hex = [...mac].map((b) => b.toString(16).padStart(2, '0')).join('');
  return sigs.some((s) => gleich(s, hex));
}

// ---- access records in KV ----
// de:<uid>       { bis, sub, betrag, email, quelle: 'stripe'|'manuell', ... }   (metadata: { bis, email, quelle })
// desub:<sub>    uid
// user:<uid>     { email, name, seit }                                          (metadata: same)
// besitzer:<uid> '1'
// cfg            { alleFrei, hinweis }
async function zugangSetzen(env, uid, bis, extra, ersetzen = false) {
  const alt = JSON.parse((await env.PAID.get('de:' + uid)) || 'null');
  const neu = { ...(alt || {}), ...extra, bis: ersetzen ? bis : Math.max(bis, alt?.bis || 0), aktualisiert: Math.floor(Date.now() / 1000) };
  await env.PAID.put('de:' + uid, JSON.stringify(neu), { metadata: { bis: neu.bis, email: neu.email || '', quelle: neu.quelle || 'stripe' } });
  return neu;
}
const cfgLesen = async (env) => ({ alleFrei: false, hinweis: '', ...(JSON.parse((await env.PAID.get('cfg')) || 'null') || {}) });
const istBesitzer = async (env, uid) => !!(await env.PAID.get('besitzer:' + uid));

async function stripe(req, env) {
  const payload = await req.text();
  if (!(await stripeOk(payload, req.headers.get('Stripe-Signature'), env.STRIPE_WEBHOOK_SECRET))) return new Response('bad signature', { status: 400 });
  const ev = JSON.parse(payload), o = ev.data?.object || {};
  const jetzt = Math.floor(Date.now() / 1000);
  if (ev.type === 'checkout.session.completed' || ev.type === 'checkout.session.async_payment_succeeded') {
    const uid = o.client_reference_id, monate = MONATE[o.amount_total];
    if (uid && monate && o.payment_status === 'paid') {
      const sub = typeof o.subscription === 'string' ? o.subscription : o.subscription?.id;
      if (sub) await env.PAID.put('desub:' + sub, uid);
      await zugangSetzen(env, uid, plusMonate(jetzt, monate) + KULANZ,
        { sub: sub || null, betrag: o.amount_total, session: o.id, email: o.customer_details?.email || o.customer_email || '', quelle: 'stripe' });
    }
  } else if (ev.type === 'invoice.paid') {
    const sub = o.subscription || o.parent?.subscription_details?.subscription || o.lines?.data?.[0]?.subscription;
    const uid = sub && (await env.PAID.get('desub:' + (typeof sub === 'string' ? sub : sub.id)));
    const ende = Math.max(0, ...(o.lines?.data || []).map((l) => l.period?.end || 0));
    if (uid && ende) await zugangSetzen(env, uid, ende + KULANZ, { letzteRechnung: o.id, quelle: 'stripe' });
  }
  return new Response('ok');
}

async function bezahltBis(env, uid) {
  const de = JSON.parse((await env.PAID.get('de:' + uid)) || 'null');
  if (de) return de.bis || 0;
  // Fallback: record written by sqlquest-pay for the first checkout
  const alt = JSON.parse((await env.PAID.get('uid:' + uid)) || 'null');
  if (alt && MONATE[alt.amount]) return plusMonate(Math.floor(new Date(alt.at).getTime() / 1000), MONATE[alt.amount]) + KULANZ;
  return 0;
}

async function passAusstellen(env, uid, b) {
  const daten = zuB64url(enc.encode(JSON.stringify({ u: uid, e: Math.floor(Date.now() / 1000) + PASS_DAUER, b: b ? 1 : 0 })));
  return daten + '.' + zuB64url(await hmac(await ableiten(env, 'zugang-v1'), daten));
}
async function passPruefen(env, pass) {
  const [daten, sig] = (pass || '').split('.');
  if (!daten || !sig) return null;
  const soll = zuB64url(await hmac(await ableiten(env, 'zugang-v1'), daten));
  if (!gleich(sig, soll)) return null;
  const p = JSON.parse(new TextDecoder().decode(b64url(daten)));
  return p.e > Date.now() / 1000 ? p : null;
}

async function check(req, env) {
  const n = await firebaseNutzer(req);
  if (!n) return json(req, { paid: false, error: 'not signed in' }, 401);
  // register the account once (owner overview) – one write per new account
  if (!(await env.PAID.get('user:' + n.uid))) {
    const u = { email: n.email, name: n.name, seit: Math.floor(Date.now() / 1000) };
    await env.PAID.put('user:' + n.uid, JSON.stringify(u), { metadata: u });
  }
  const [bis, besitzer, cfg] = await Promise.all([bezahltBis(env, n.uid), istBesitzer(env, n.uid), cfgLesen(env)]);
  const paid = bis > Date.now() / 1000;
  const antwort = { paid, bis, besitzer, alleFrei: !!cfg.alleFrei };
  if ((paid || besitzer || cfg.alleFrei) && env.SITE_SECRET) antwort.zugang = await passAusstellen(env, n.uid, besitzer);
  return json(req, antwort);
}

// Premium content, decrypted only for a valid pass
async function inhalt(req, env, url) {
  const pass = await passPruefen(env, req.headers.get('X-Zugang') || url.searchParams.get('z'));
  if (!pass) return json(req, { error: 'kein Zugang' }, 403);
  const pfad = url.searchParams.get('pfad') || '';
  if (!/^content\/[a-z0-9][a-z0-9/_.-]*\.(json|bin)$/.test(pfad) || pfad.includes('..')) return json(req, { error: 'pfad' }, 400);
  const r = await fetch(QUELLE + pfad, { cf: { cacheTtl: 300, cacheEverything: true } });
  if (!r.ok) return json(req, { error: 'nicht gefunden' }, 404);
  const k = await inhaltSchluessel(env);
  const kopf = { ...cors(req), 'Cache-Control': 'private, max-age=3600' };
  if (pfad.endsWith('.json')) {
    const o = await r.json();
    if (o.tresor !== 2) return new Response(JSON.stringify(o), { headers: { ...kopf, 'Content-Type': 'application/json' } });
    const klar = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64url(o.iv) }, k, b64url(o.ct));
    return new Response(klar, { headers: { ...kopf, 'Content-Type': 'application/json; charset=utf-8' } });
  }
  const u = new Uint8Array(await r.arrayBuffer());
  if (u.length < 17 || u[0] !== 68 || u[1] !== 83 || u[2] !== 65 || u[3] !== 50) return new Response(u, { headers: { ...kopf, 'Content-Type': 'application/octet-stream' } });
  const klar = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(4, 16) }, k, u.subarray(16));
  return new Response(klar, { headers: { ...kopf, 'Content-Type': 'audio/mpeg' } });
}

// ---- owner ----
async function admin(req, env, url) {
  const n = await firebaseNutzer(req);
  if (!n) return json(req, { error: 'Bitte anmelden.' }, 401);
  const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
  const was = url.pathname.slice('/admin/'.length);
  if (was === 'anspruch') {
    const zaehler = 'versuche:' + n.uid, v = Number((await env.PAID.get(zaehler)) || 0);
    if (v >= 8) return json(req, { error: 'Zu viele Versuche. Bitte morgen noch einmal.' }, 429);
    const eingabe = String(body.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!gleich(eingabe, (await besitzerCode(env)).replace(/-/g, ''))) {
      await env.PAID.put(zaehler, String(v + 1), { expirationTtl: 86400 });
      return json(req, { error: 'Der Besitzer-Code stimmt nicht.' }, 403);
    }
    await env.PAID.put('besitzer:' + n.uid, '1', { metadata: { email: n.email, seit: Math.floor(Date.now() / 1000) } });
    return json(req, { ok: true });
  }
  if (!(await istBesitzer(env, n.uid))) return json(req, { error: 'Nur für den Besitzer.' }, 403);

  if (was === 'uebersicht') {
    const liste = async (prefix) => { const out = []; let cursor;
      do { const r = await env.PAID.list({ prefix, cursor }); out.push(...r.keys); cursor = r.list_complete ? null : r.cursor; } while (cursor && out.length < 5000);
      return out; };
    const [nutzer, zahlend, besitzer] = await Promise.all([liste('user:'), liste('de:'), liste('besitzer:')]);
    const bezahlt = Object.fromEntries(zahlend.map((k) => [k.name.slice(3), k.metadata || {}]));
    return json(req, {
      nutzer: nutzer.map((k) => ({ uid: k.name.slice(5), ...(k.metadata || {}), premium: bezahlt[k.name.slice(5)] || null })),
      zahlungen: zahlend.map((k) => ({ uid: k.name.slice(3), ...(k.metadata || {}) })),
      besitzer: besitzer.map((k) => ({ uid: k.name.slice(9), ...(k.metadata || {}) })),
      cfg: await cfgLesen(env), jetzt: Math.floor(Date.now() / 1000)
    });
  }
  if (was === 'premium') { // { uid, monate } adds months, { uid, aus: true } ends access now
    const uid = String(body.uid || '');
    if (!/^[A-Za-z0-9]{10,40}$/.test(uid)) return json(req, { error: 'uid' }, 400);
    const u = JSON.parse((await env.PAID.get('user:' + uid)) || 'null');
    const alt = JSON.parse((await env.PAID.get('de:' + uid)) || 'null');
    const jetzt = Math.floor(Date.now() / 1000), email = alt?.email || u?.email || '';
    if (body.aus) return json(req, await zugangSetzen(env, uid, 0, { quelle: 'manuell', email }, true));
    const m = Math.max(1, Math.min(120, Number(body.monate) || 1));
    const ab = Math.max(jetzt, alt?.bis || 0);
    return json(req, await zugangSetzen(env, uid, plusMonate(ab, m), { quelle: alt?.quelle?.startsWith('stripe') ? 'stripe+manuell' : 'manuell', email }, true));
  }
  if (was === 'einstellungen') {
    const cfg = await cfgLesen(env);
    if (req.method === 'POST') {
      if ('alleFrei' in body) cfg.alleFrei = !!body.alleFrei;
      if ('hinweis' in body) cfg.hinweis = String(body.hinweis || '').slice(0, 300);
      await env.PAID.put('cfg', JSON.stringify(cfg));
    }
    return json(req, cfg);
  }
  return json(req, { error: 'unbekannt' }, 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
    try {
      if (url.pathname === '/inhalt' && req.method === 'GET') return await inhalt(req, env, url);
      if (url.pathname === '/info' && req.method === 'GET') {
        const c = await cfgLesen(env);
        return new Response(JSON.stringify({ hinweis: c.hinweis || '' }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300', ...cors(req) } });
      }
      if (req.method !== 'POST') return new Response('Deutsch Schritt für Schritt – Premium', { status: 200 });
      if (url.pathname === '/stripe') return await stripe(req, env);
      if (url.pathname === '/check') return await check(req, env);
      if (url.pathname.startsWith('/admin/')) return await admin(req, env, url);
      return new Response('not found', { status: 404 });
    } catch (e) {
      return json(req, { error: 'Serverfehler' }, 500);
    }
  }
};
