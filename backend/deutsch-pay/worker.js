// Deutsch Schritt für Schritt – Premium check (Cloudflare Worker, free plan).
// Same payment flow as SQL Quest: Stripe Payment Link with client_reference_id = Firebase uid.
// The existing Stripe webhook (worker sqlquest-pay) already records every paid checkout in the shared KV
// as 'uid:<client_reference_id>' = { session, email, amount, at }. This worker only READS that record.
// POST /check  <- the website, with the user's Firebase ID token (project deutsch-lernen-4ee0c).
//                 Returns { paid, bis } – access end = purchase time + months of the pass bought.
// Binding: KV namespace PAID (the same namespace as sqlquest-pay, read only). No secrets needed.
const PROJECT = 'deutsch-lernen-4ee0c';
const ORIGINS = ['https://oden771.github.io'];
// One-time Premium passes by price (US cents) -> months of access
const MONATE = { 500: 1, 1200: 3, 2500: 6, 5000: 12 };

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
function b64url(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); }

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

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
    if (req.method !== 'POST') return new Response('Deutsch Schritt für Schritt – Premium', { status: 200 });
    if (url.pathname === '/check') {
      const auth = req.headers.get('Authorization') || '';
      let uid = null;
      try { uid = await firebaseUid(auth.replace(/^Bearer\s+/i, '')); } catch (e) { uid = null; }
      if (!uid) return json(req, { paid: false, error: 'not signed in' }, 401);
      const raw = await env.PAID.get('uid:' + uid);
      if (!raw) return json(req, { paid: false });
      const rec = JSON.parse(raw);
      const monate = MONATE[rec.amount] || 1;
      const d = new Date(rec.at); d.setUTCMonth(d.getUTCMonth() + monate);
      const bis = Math.floor(d.getTime() / 1000);
      return json(req, { paid: bis > Date.now() / 1000, bis, monate, session: rec.session });
    }
    return new Response('not found', { status: 404 });
  }
};
