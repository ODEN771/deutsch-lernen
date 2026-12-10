// Deutsch Schritt für Schritt – Premium (Cloudflare Worker, free plan).
// Same payment flow as SQL Quest: Stripe Payment Link with client_reference_id = Firebase uid.
//
// POST /stripe  <- Stripe webhook (destination "deutsch-premium-unlock"), signed with STRIPE_WEBHOOK_SECRET.
//                  checkout.session.completed -> access for the months bought (by price)
//                  invoice.paid               -> subscription renewed: access until the end of the new period
// POST /check   <- the website, with the user's Firebase ID token (project deutsch-lernen-4ee0c).
//                  Returns { paid, bis } (bis = end of access, seconds).
// Bindings: KV namespace PAID (shared with sqlquest-pay), secret STRIPE_WEBHOOK_SECRET.
const PROJECT = 'deutsch-lernen-4ee0c';
const ORIGINS = ['https://oden771.github.io'];
// Premium prices (US cents) -> months of access per payment
const MONATE = { 500: 1, 1200: 3, 2500: 6, 5000: 12 };
const KULANZ = 3 * 86400; // 3 days of grace so a renewal that is a little late never locks anyone out

function cors(req) {
  const o = req.headers.get('Origin');
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Vary': 'Origin'
  };
}
const json = (req, body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...cors(req) } });

const enc = new TextEncoder();
function b64url(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
const plusMonate = (sek, m) => { const d = new Date(sek * 1000); d.setUTCMonth(d.getUTCMonth() + m); return Math.floor(d.getTime() / 1000); };

// ---- Firebase ID token (RS256, Google public keys) ----
let jwks = null, jwksAt = 0;
async function firebaseUid(token) {
  const [h, p, s] = (token || '').split('.');
  if (!s) return null;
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
  return ok ? body.sub : null;
}

// ---- Stripe webhook signature (HMAC-SHA256 over "t.payload") ----
async function stripeOk(payload, header, secret) {
  if (!header || !secret) return false; secret = secret.trim();
  const teile = Object.fromEntries(header.split(',').map((x) => x.split('=')).filter((x) => x.length === 2).map(([k, v]) => [k.trim(), v]));
  const t = Number(teile.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const sigs = header.split(',').filter((x) => x.trim().startsWith('v1=')).map((x) => x.trim().slice(3));
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(`${t}.${payload}`)));
  const hex = [...mac].map((b) => b.toString(16).padStart(2, '0')).join('');
  return sigs.some((s) => s.length === hex.length && [...s].reduce((d, c, i) => d | (c.charCodeAt(0) ^ hex.charCodeAt(i)), 0) === 0);
}

async function zugangSetzen(env, uid, bis, extra) {
  const alt = JSON.parse((await env.PAID.get('de:' + uid)) || 'null');
  const neu = { ...(alt || {}), ...extra, bis: Math.max(bis, alt?.bis || 0), aktualisiert: Math.floor(Date.now() / 1000) };
  await env.PAID.put('de:' + uid, JSON.stringify(neu));
}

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
      await zugangSetzen(env, uid, plusMonate(jetzt, monate) + KULANZ, { sub: sub || null, betrag: o.amount_total, session: o.id });
    }
  } else if (ev.type === 'invoice.paid') {
    const sub = o.subscription || o.parent?.subscription_details?.subscription || o.lines?.data?.[0]?.subscription;
    const uid = sub && (await env.PAID.get('desub:' + (typeof sub === 'string' ? sub : sub.id)));
    const ende = Math.max(0, ...(o.lines?.data || []).map((l) => l.period?.end || 0));
    if (uid && ende) await zugangSetzen(env, uid, ende + KULANZ, { letzteRechnung: o.id });
  }
  return new Response('ok');
}

async function check(req, env) {
  const auth = req.headers.get('Authorization') || '';
  let uid = null;
  try { uid = await firebaseUid(auth.replace(/^Bearer\s+/i, '')); } catch (e) { uid = null; }
  if (!uid) return json(req, { paid: false, error: 'not signed in' }, 401);
  const jetzt = Date.now() / 1000;
  let bis = 0;
  const de = JSON.parse((await env.PAID.get('de:' + uid)) || 'null');
  if (de) bis = de.bis || 0;
  // Fallback: record written by sqlquest-pay for the first checkout
  const alt = JSON.parse((await env.PAID.get('uid:' + uid)) || 'null');
  if (alt && MONATE[alt.amount]) bis = Math.max(bis, plusMonate(Math.floor(new Date(alt.at).getTime() / 1000), MONATE[alt.amount]) + KULANZ);
  return json(req, { paid: bis > jetzt, bis });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
    if (req.method !== 'POST') return new Response('Deutsch Schritt für Schritt – Premium', { status: 200 });
    if (url.pathname === '/stripe') return stripe(req, env);
    if (url.pathname === '/check') return check(req, env);
    return new Response('not found', { status: 404 });
  }
};
