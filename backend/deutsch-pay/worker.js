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
// GET  /aufnahmen-schluessel <- public: the public key for adding recordings (tools/tresor.py nachtragen). Not a secret.
// POST /paypal          <- PayPal webhook, checked with PayPal itself (verify-webhook-signature) before anything happens.
// POST /paypal/abo      <- signed-in user: creates a PayPal subscription (custom_id = Firebase uid), returns the approval link.
// POST /paypal/pruefen  <- signed-in user back from PayPal: reads the subscription from PayPal and unlocks if it is paid.
// POST /paypal/kuendigen<- signed-in user: cancels the own PayPal subscription; access stays until the end of the paid period.
// POST /admin/paypal    <- owner: { einrichten } creates product, 4 plans and the webhook in PayPal; { an: true|false } shows/hides it.
// GET  /info     <- public: announcement text set by the owner, and whether PayPal is switched on.
// POST /konto/bestaetigen <- signed-in user with an unconfirmed address: sends the branded confirmation e-mail (rate limited).
//                            Without the two mail secrets it answers 503 and the website lets Firebase send its plain e-mail instead.
// POST /admin/*  <- owner only (Firebase token + owner record in KV). /admin/anspruch claims the owner role with the owner code.
//
// Bindings: KV namespace PAID (shared with sqlquest-pay). Secrets: STRIPE_WEBHOOK_SECRET, SITE_SECRET.
// Mail (optional): secrets RESEND_KEY (resend.com) and FIREBASE_KONTO (JSON key of a service account with the role Firebase Authentication Admin); variable MAIL_VON.
// PayPal (optional): secrets PAYPAL_CLIENT_ID, PAYPAL_SECRET; variable PAYPAL_UMGEBUNG = 'sandbox' for tests (then only the owner can use it).
// From SITE_SECRET the worker derives: content key (HMAC 'inhalt-v1'), pass key (HMAC 'zugang-v1'), owner code (HMAC 'besitzer-v1').
const PROJECT = 'deutsch-lernen-4ee0c';
const ORIGINS = ['https://deutschstepbystep.com', 'https://www.deutschstepbystep.com', 'https://oden771.github.io'];
const QUELLE = 'https://oden771.github.io/deutsch-lernen/'; // where the encrypted files live (GitHub Pages; redirects to the domain)
// Premium prices (US cents) -> months of access per payment
const MONATE = { 500: 1, 1200: 3, 2500: 6, 5000: 12 };
const KULANZ = 3 * 86400; // 3 days of grace so a renewal that is a little late never locks anyone out
const PASS_DAUER = 2 * 3600;
// Accounts created from this moment on must confirm their e-mail address (same value in js/auth.js). Older accounts keep working as before.
const STICHTAG = Date.parse('2026-12-25T18:40:00Z') / 1000;
const FB_KEY = 'AIzaSyC1HD7CqhyxrTAqzZWvOigud6LWp59boRM'; // public web key (also in js/cloud.js), not a secret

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
// ---- recordings added later ("DSA3") ----
// The worker has an X25519 key pair derived from SITE_SECRET. Its public half (GET /aufnahmen-schluessel) is enough to add new
// recordings without knowing SITE_SECRET: each batch has its own random key, wrapped in content/audio/schluessel-<n>.json.
async function aufnahmenPaar(env) {
  const vor = [48, 46, 2, 1, 0, 48, 5, 6, 3, 43, 101, 110, 4, 34, 4, 32]; // PKCS#8 header for X25519
  return crypto.subtle.importKey('pkcs8', new Uint8Array([...vor, ...(await ableiten(env, 'aufnahmen-v1'))]), { name: 'X25519' }, false, ['deriveBits']);
}
async function x25519(privat, oeffentlich) {
  const pub = await crypto.subtle.importKey('raw', oeffentlich, { name: 'X25519' }, false, []);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'X25519', public: pub }, privat, 256));
}
async function aufnahmenOeffentlich(env) { const basis = new Uint8Array(32); basis[0] = 9; return x25519(await aufnahmenPaar(env), basis); }
const stapel = new Map();
async function stapelSchluessel(env, n) {
  if (stapel.has(n)) return stapel.get(n);
  const r = await fetch(`${QUELLE}content/audio/schluessel-${n}.json`, { cf: { cacheTtl: 300, cacheEverything: true } });
  if (!r.ok) throw new Error('Stapelschluessel fehlt');
  const o = await r.json(), huelle = await hmac(await x25519(await aufnahmenPaar(env), b64url(o.epk)), 'huelle-v1');
  const h = await crypto.subtle.importKey('raw', huelle, 'AES-GCM', false, ['decrypt']);
  const roh = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64url(o.iv) }, h, b64url(o.ct));
  const k = await crypto.subtle.importKey('raw', roh, 'AES-GCM', false, ['decrypt']);
  stapel.set(n, k); return k;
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
    return ok ? { uid: body.sub, email: body.email || '', name: body.name || '', token: `${h}.${p}.${s}`,
      geprueft: body.email_verified === true || ['google.com', 'apple.com'].includes(body.firebase?.sign_in_provider) } : null;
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
// de-paypal      { umgebung, produkt, plaene: { m1, m3, m6, j1 }, webhook, an }
// de:<uid>       { bis, sub, betrag, email, quelle: 'stripe'|'paypal'|'manuell', paypalSub, paypalZahlung, paypalEnde, ... }   (metadata: { bis, email, quelle })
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

// ---- PayPal ----
// Plan id -> [name, months, price in US cents]; same prices as Stripe
const PP_PLAENE = { m1: ['1 Monat', 1, 500], m3: ['3 Monate', 3, 1200], m6: ['6 Monate', 6, 2500], j1: ['1 Jahr', 12, 5000] };
const PP_SPRACHE = { de: 'de-DE', en: 'en-US', ar: 'ar-EG' };
const ppSandbox = (env) => String(env.PAYPAL_UMGEBUNG || '').trim() === 'sandbox';
const ppBereit = (env) => !!(env.PAYPAL_CLIENT_ID && env.PAYPAL_SECRET);
const ppCfg = async (env) => { const c = JSON.parse((await env.PAID.get('de-paypal')) || 'null'); return c && c.umgebung === (ppSandbox(env) ? 'sandbox' : 'live') ? c : null; };
const ppAn = async (env) => { const c = ppBereit(env) && await ppCfg(env); return !!(c && c.an); };
let ppToken = null, ppTokenBis = 0;
async function pp(env, methode, pfad, body, extra = {}) {
  const basis = ppSandbox(env) ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';
  if (!ppToken || Date.now() > ppTokenBis) {
    const r = await fetch(basis + '/v1/oauth2/token', { method: 'POST', body: 'grant_type=client_credentials',
      headers: { Authorization: 'Basic ' + btoa(env.PAYPAL_CLIENT_ID.trim() + ':' + env.PAYPAL_SECRET.trim()), 'Content-Type': 'application/x-www-form-urlencoded' } });
    if (!r.ok) throw new PpFehler('PayPal nimmt die Zugangsdaten nicht an.', r.status);
    const d = await r.json(); ppToken = d.access_token; ppTokenBis = Date.now() + Math.max(60, (d.expires_in || 600) - 120) * 1000;
  }
  const r = await fetch(basis + pfad, { method: methode, headers: { Authorization: 'Bearer ' + ppToken, 'Content-Type': 'application/json', Accept: 'application/json', ...extra },
    body: body == null ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
  if (r.status === 401) ppToken = null;
  const d = r.status === 204 ? {} : await r.json().catch(() => ({}));
  if (!r.ok) throw new PpFehler('PayPal: ' + (d.details?.[0]?.description || d.message || 'Fehler ' + r.status), r.status, d.details?.[0]?.issue || d.name);
  return d;
}
class PpFehler extends Error { constructor(t, status, name) { super(t); this.status = status; this.name = name || 'PpFehler'; this.paypal = true; } }

// Reads a subscription from PayPal and records the access it has really paid for. uid = only accept this account.
async function ppUebernehmen(env, subId, uid = null) {
  if (!/^I-[A-Z0-9]{6,30}$/.test(String(subId || ''))) return false;
  const c = await ppCfg(env); if (!c) return false;
  const s = await pp(env, 'GET', '/v1/billing/subscriptions/' + subId);
  const konto = s.custom_id, id = Object.keys(c.plaene).find((k) => c.plaene[k] === s.plan_id);
  if (!konto || !id || (uid && konto !== uid)) return false;
  if (ppSandbox(env) && !(await istBesitzer(env, konto))) return false; // play money never unlocks a real account
  const z = s.billing_info?.last_payment, [, monate, cent] = PP_PLAENE[id];
  const zeit = z?.time ? Math.floor(new Date(z.time).getTime() / 1000) : 0;
  if (!zeit || z.amount?.currency_code !== 'USD' || Math.round(Number(z.amount?.value) * 100) !== cent) return false;
  const alt = JSON.parse((await env.PAID.get('de:' + konto)) || 'null');
  if (alt?.paypalSub === s.id && alt.paypalZahlung === z.time) return true; // this payment is already recorded
  if (alt?.paypalSub && alt.paypalSub !== s.id) {
    if (alt.paypalZahlung > z.time) return true; // late event of an older subscription
    // a new subscription replaces an old one that is still open: nobody pays twice
    if (!alt.paypalEnde) await pp(env, 'POST', `/v1/billing/subscriptions/${alt.paypalSub}/cancel`, { reason: 'Replaced by a new subscription' }).catch(() => {});
  }
  await zugangSetzen(env, konto, plusMonate(zeit, monate) + KULANZ, { paypalSub: s.id, paypalZahlung: z.time, paypalEnde: ['ACTIVE', 'APPROVED'].includes(s.status) ? null : Math.floor(Date.now() / 1000),
    betrag: cent, email: alt?.email || s.subscriber?.email_address || '', quelle: 'paypal' });
  return true;
}
async function ppBeendet(env, uid, subId) {
  const alt = JSON.parse((await env.PAID.get('de:' + uid)) || 'null');
  if (alt?.paypalSub === subId && !alt.paypalEnde) await zugangSetzen(env, uid, alt.bis || 0, { paypalEnde: Math.floor(Date.now() / 1000) });
}

async function paypalWebhook(req, env) {
  const roh = await req.text(), c = ppBereit(env) && await ppCfg(env), kopf = (n) => req.headers.get('paypal-' + n) || '';
  if (!c || !kopf('transmission-sig')) return new Response('bad signature', { status: 400 });
  let ev; try { ev = JSON.parse(roh); } catch { return new Response('bad json', { status: 400 }); }
  // the event goes back to PayPal exactly as it came in (no re-serialising)
  const felder = JSON.stringify({ transmission_id: kopf('transmission-id'), transmission_time: kopf('transmission-time'), cert_url: kopf('cert-url'), auth_algo: kopf('auth-algo'), transmission_sig: kopf('transmission-sig'), webhook_id: c.webhook });
  const p = await pp(env, 'POST', '/v1/notifications/verify-webhook-signature', felder.slice(0, -1) + ',"webhook_event":' + roh + '}');
  if (p.verification_status !== 'SUCCESS') return new Response('bad signature', { status: 400 });
  const o = ev.resource || {};
  if (ev.event_type === 'PAYMENT.SALE.COMPLETED') { if (o.billing_agreement_id) await ppUebernehmen(env, o.billing_agreement_id); }
  else if (ev.event_type === 'BILLING.SUBSCRIPTION.ACTIVATED') await ppUebernehmen(env, o.id);
  else if (/^BILLING\.SUBSCRIPTION\.(CANCELLED|EXPIRED|SUSPENDED)$/.test(ev.event_type) && o.custom_id) await ppBeendet(env, o.custom_id, o.id);
  return new Response('ok');
}

async function paypalNutzer(req, env, was) {
  const n = await firebaseNutzer(req);
  if (!n) return json(req, { error: 'Bitte melde dich an.' }, 401);
  if (!ppBereit(env)) return json(req, { error: 'PayPal ist gerade nicht verfügbar.' }, 503);
  const body = await req.json().catch(() => ({}));
  try {
    if (was === 'abo') {
      const c = await ppCfg(env), plan = Object.hasOwn(PP_PLAENE, String(body.id)) && c?.plaene[body.id];
      if (!c?.an && !(await istBesitzer(env, n.uid))) return json(req, { error: 'PayPal ist gerade nicht verfügbar.' }, 503);
      if (ppSandbox(env) && !(await istBesitzer(env, n.uid))) return json(req, { error: 'PayPal ist gerade nicht verfügbar.' }, 503);
      if (!plan) return json(req, { error: 'Angebot' }, 400);
      if (!(await adresseOk(env, n)).ok) return json(req, { error: 'Bitte bestätige zuerst deine E-Mail-Adresse.' }, 403);
      const alt = JSON.parse((await env.PAID.get('de:' + n.uid)) || 'null');
      if (alt?.paypalSub && !alt.paypalEnde && alt.bis > Date.now() / 1000) return json(req, { error: 'Dein PayPal-Abo läuft schon.' }, 409);
      const s = await pp(env, 'POST', '/v1/billing/subscriptions', { plan_id: plan, custom_id: n.uid,
        application_context: { brand_name: 'German Step by Step', locale: PP_SPRACHE[body.sprache] || 'en-US', shipping_preference: 'NO_SHIPPING', user_action: 'SUBSCRIBE_NOW',
          return_url: ORIGINS[0] + '/?paypal=ok', cancel_url: ORIGINS[0] + '/?paypal=abbruch' } });
      const link = (s.links || []).find((l) => l.rel === 'approve')?.href;
      return link ? json(req, { link }) : json(req, { error: 'PayPal ist gerade nicht verfügbar.' }, 502);
    }
    if (was === 'pruefen') return json(req, { ok: await ppUebernehmen(env, body.sub, n.uid) });
    if (was === 'kuendigen') {
      const alt = JSON.parse((await env.PAID.get('de:' + n.uid)) || 'null');
      if (!alt?.paypalSub) return json(req, { error: 'Kein PayPal-Abo gefunden.' }, 404);
      if (!alt.paypalEnde) {
        const s = await pp(env, 'GET', '/v1/billing/subscriptions/' + alt.paypalSub);
        if (['ACTIVE', 'SUSPENDED', 'APPROVED'].includes(s.status)) await pp(env, 'POST', `/v1/billing/subscriptions/${alt.paypalSub}/cancel`, { reason: 'Cancelled by the customer on the website' });
        await ppBeendet(env, n.uid, alt.paypalSub);
      }
      return json(req, { ok: true, bis: alt.bis || 0 });
    }
  } catch (e) { if (e.paypal) return json(req, { error: 'PayPal ist gerade nicht verfügbar.' }, 502); throw e; }
  return json(req, { error: 'unbekannt' }, 404);
}

// Owner: creates everything PayPal needs. Can be pressed again at any time – what exists is reused.
async function paypalAdmin(req, env, body, url) {
  const umgebung = ppSandbox(env) ? 'sandbox' : 'live';
  if (!ppBereit(env)) return json(req, { bereit: false, umgebung });
  let c = await ppCfg(env);
  if (body.einrichten) {
    try {
      c ||= { umgebung, produkt: null, plaene: {}, webhook: null, an: false };
      const sichern = () => env.PAID.put('de-paypal', JSON.stringify(c));
      if (!c.produkt) { c.produkt = (await pp(env, 'POST', '/v1/catalogs/products', { name: 'German Step by Step Premium', description: 'Online German course A1 to C1', type: 'SERVICE', home_url: ORIGINS[0] })).id; await sichern(); }
      for (const [id, [name, monate, cent]] of Object.entries(PP_PLAENE)) if (!c.plaene[id]) {
        c.plaene[id] = (await pp(env, 'POST', '/v1/billing/plans', { product_id: c.produkt, name: 'Premium ' + name, status: 'ACTIVE',
          billing_cycles: [{ sequence: 1, tenure_type: 'REGULAR', total_cycles: 0, frequency: { interval_unit: 'MONTH', interval_count: monate }, pricing_scheme: { fixed_price: { value: (cent / 100).toFixed(2), currency_code: 'USD' } } }],
          payment_preferences: { auto_bill_outstanding: true, payment_failure_threshold: 2 } })).id; await sichern();
      }
      if (!c.webhook) {
        const ziel = url.origin + '/paypal', da = ((await pp(env, 'GET', '/v1/notifications/webhooks')).webhooks || []).find((w) => w.url === ziel);
        c.webhook = da ? da.id : (await pp(env, 'POST', '/v1/notifications/webhooks', { url: ziel, event_types: ['PAYMENT.SALE.COMPLETED', 'BILLING.SUBSCRIPTION.ACTIVATED', 'BILLING.SUBSCRIPTION.CANCELLED', 'BILLING.SUBSCRIPTION.EXPIRED', 'BILLING.SUBSCRIPTION.SUSPENDED'].map((name) => ({ name })) })).id;
      }
      await sichern();
    } catch (e) { if (e.paypal) return json(req, { error: e.message }, 502); throw e; }
  }
  const fertig = !!(c?.webhook && Object.keys(PP_PLAENE).every((k) => c.plaene[k]));
  if ('an' in body && fertig) { c.an = !!body.an; await env.PAID.put('de-paypal', JSON.stringify(c)); }
  return json(req, { bereit: true, umgebung, fertig, an: !!c?.an });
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

// ---- confirmed e-mail address ----
// true for confirmed addresses, Google/Apple sign-ins and every account from before STICHTAG
async function adresseOk(env, n) {
  if (n.geprueft) return { ok: true };
  const da = JSON.parse((await env.PAID.get('user:' + n.uid)) || 'null');
  if (da && da.seit < STICHTAG) return { ok: true };
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + FB_KEY, { method: 'POST', headers: { 'Content-Type': 'application/json', Referer: ORIGINS[0] + '/' }, body: JSON.stringify({ idToken: n.token }) });
  if (!r.ok) throw new Error('lookup ' + r.status);
  const u = (await r.json()).users?.[0], seit = Math.floor(Number(u?.createdAt || 0) / 1000);
  return { ok: !!u && (u.emailVerified === true || (seit > 0 && seit < STICHTAG)), seit };
}

let gToken = null, gTokenBis = 0;
async function googleToken(env) {
  if (gToken && Date.now() < gTokenBis) return gToken;
  const k = JSON.parse(env.FIREBASE_KONTO), jetzt = Math.floor(Date.now() / 1000);
  const teil = (o) => zuB64url(enc.encode(JSON.stringify(o)));
  const text = teil({ alg: 'RS256', typ: 'JWT' }) + '.' + teil({ iss: k.client_email, scope: 'https://www.googleapis.com/auth/identitytoolkit', aud: 'https://oauth2.googleapis.com/token', iat: jetzt, exp: jetzt + 3600 });
  const der = Uint8Array.from(atob(k.private_key.replace(/-----[^-]+-----|\s/g, '')), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = zuB64url(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(text))));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + text + '.' + sig });
  if (!r.ok) throw new Error('google token ' + r.status);
  const d = await r.json(); gToken = d.access_token; gTokenBis = Date.now() + ((d.expires_in || 3600) - 300) * 1000;
  return gToken;
}

const html = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Names come from the user: short, one line, and nothing that looks like a link (the mail goes to an unconfirmed address)
const mailName = (s) => { const t = String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim(); return !t || t.length > 40 || /[:/@]|www|\.\w{2,}/i.test(t) ? '' : t; };
function bestaetigungsMail(name, link) {
  const gruss = name ? 'Hello ' + name + ',' : 'Hello,', l = html(link);
  const p = (t, extra = '') => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#2b2b2b;${extra}">${t}</p>`;
  return {
    subject: 'Verify Your Email – Welcome to DeutschStepByStep!',
    text: `${gruss}\n\nWelcome to DeutschStepByStep!\n\nWe're happy to have you join our German-learning community.\n\nTo activate your account and start learning German, please confirm your email address by opening this link:\n\n${link}\n\nThe link works once and expires after a limited time. You can request a new one on the website.\n\nIf you didn't create an account, you can safely ignore this email.\n\nBest regards,\nThe DeutschStepByStep Team\n${ORIGINS[0]}`,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><title>Verify your email</title></head>
<body style="margin:0;padding:0;background:#f5f3ee;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden">Confirm your email address to activate your account.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f3ee"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e6e2d8;border-radius:16px">
<tr><td style="padding:28px 32px 20px;border-bottom:1px solid #eeeae0"><table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td><img src="${ORIGINS[0]}/icons/icon-192.png" width="48" height="48" alt="" style="display:block;border-radius:10px"></td>
<td style="padding-left:14px;font-size:20px;font-weight:700;color:#111111">DeutschStepByStep</td></tr></table></td></tr>
<tr><td style="padding:28px 32px 8px">
<h1 style="margin:0 0 18px;font-family:Georgia,'Times New Roman',serif;font-size:26px;line-height:1.25;color:#0f4c3a">Welcome to DeutschStepByStep!</h1>
${p(html(gruss))}${p("We're happy to have you join our German-learning community.")}${p('To activate your account and start learning German, please confirm your email address by clicking the button below.')}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:26px 0"><tr><td style="background:#0f4c3a;border-radius:12px"><a href="${l}" style="display:inline-block;padding:15px 34px;font-size:17px;font-weight:700;color:#ffffff;text-decoration:none">Verify My Email</a></td></tr></table>
${p('The button works once and expires after a limited time. You can request a new email on the website.', 'font-size:14px;color:#666666;')}
${p(`Button not working? Copy this link into your browser:<br><a href="${l}" style="color:#0f4c3a;word-break:break-all">${l}</a>`, 'font-size:14px;color:#666666;')}
${p("If you didn't create an account, you can safely ignore this email.", 'font-size:14px;color:#666666;')}
${p('Best regards,<br>The DeutschStepByStep Team')}
</td></tr><tr><td style="padding:16px 32px 24px;border-top:1px solid #eeeae0;font-size:13px;color:#777777"><a href="${ORIGINS[0]}" style="color:#777777">deutschstepbystep.com</a></td></tr>
</table></td></tr></table></body></html>`,
  };
}

async function kontoBestaetigen(req, env) {
  const n = await firebaseNutzer(req);
  if (!n || !n.email) return json(req, { error: 'Bitte melde dich an.' }, 401);
  if (n.geprueft) return json(req, { ok: true, bestaetigt: true });
  if (!env.FIREBASE_KONTO || !env.RESEND_KEY) return json(req, { ersatz: true }, 503);
  // at most one mail per minute and six per day and account
  const k = 'mail:' + n.uid, jetzt = Math.floor(Date.now() / 1000), alt = JSON.parse((await env.PAID.get(k)) || 'null') || { zahl: 0, letzte: 0, seit: jetzt };
  const z = jetzt - alt.seit > 86400 ? { zahl: 0, letzte: alt.letzte, seit: jetzt } : alt;
  if (jetzt - z.letzte < 60) return json(req, { warten: 60 - (jetzt - z.letzte) }, 429);
  if (z.zahl >= 6) return json(req, { warten: Math.max(60, z.seit + 86400 - jetzt), tag: true }, 429);
  await env.PAID.put(k, JSON.stringify({ zahl: z.zahl + 1, letzte: jetzt, seit: z.seit }), { expirationTtl: 2 * 86400 });
  try {
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:sendOobCode`, { method: 'POST', headers: { Authorization: 'Bearer ' + (await googleToken(env)), 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestType: 'VERIFY_EMAIL', email: n.email, returnOobLink: true }) });
    if (!r.ok) throw new Error('oob ' + r.status);
    const d = await r.json(), code = d.oobCode || new URL(d.oobLink).searchParams.get('oobCode');
    if (!code) throw new Error('oob leer');
    const mail = bestaetigungsMail(mailName(n.name), `${ORIGINS[0]}/?mode=verifyEmail&oobCode=${encodeURIComponent(code)}`);
    const m = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + env.RESEND_KEY.trim(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_VON || 'DeutschStepByStep <noreply@deutschstepbystep.com>', to: [n.email], ...mail }) });
    if (!m.ok) throw new Error('mail ' + m.status);
    return json(req, { ok: true, warten: 60 });
  } catch (e) { console.log('Bestaetigungsmail:', e.message); return json(req, { ersatz: true }, 502); }
}

async function check(req, env) {
  const n = await firebaseNutzer(req);
  if (!n) return json(req, { paid: false, error: 'not signed in' }, 401);
  const adresse = await adresseOk(env, n);
  // register the account once (owner overview) – one write per new account
  if (!(await env.PAID.get('user:' + n.uid))) {
    const u = { email: n.email, name: n.name, seit: adresse.seit || Math.floor(Date.now() / 1000) };
    await env.PAID.put('user:' + n.uid, JSON.stringify(u), { metadata: u });
  }
  const [bis, besitzer, cfg] = await Promise.all([bezahltBis(env, n.uid), istBesitzer(env, n.uid), cfgLesen(env)]);
  const paid = bis > Date.now() / 1000;
  const eintrag = JSON.parse((await env.PAID.get('de:' + n.uid)) || 'null');
  const antwort = { paid, bis, besitzer, alleFrei: !!cfg.alleFrei, paypal: eintrag?.paypalSub ? (eintrag.paypalEnde ? 'gekuendigt' : 'aktiv') : '', stripeAbo: !!eintrag?.sub };
  if (!adresse.ok) return json(req, { ...antwort, paid: false, unbestaetigt: true }); // e-mail address first, then the content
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
  if (u.length > 33 && u[0] === 68 && u[1] === 83 && u[2] === 65 && u[3] === 51) { // DSA3 + batch number + IV + data
    const ton = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(5, 17) }, await stapelSchluessel(env, u[4]), u.subarray(17));
    return new Response(ton, { headers: { ...kopf, 'Content-Type': 'audio/mpeg' } });
  }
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
    return json(req, await zugangSetzen(env, uid, plusMonate(ab, m), { quelle: alt?.quelle?.startsWith('stripe') ? 'stripe+manuell' : alt?.quelle?.startsWith('paypal') ? 'paypal+manuell' : 'manuell', email }, true));
  }
  if (was === 'paypal') return await paypalAdmin(req, env, body, url);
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
      if (url.pathname === '/aufnahmen-schluessel' && req.method === 'GET') return json(req, { x25519: zuB64url(await aufnahmenOeffentlich(env)) });
      if (url.pathname === '/info' && req.method === 'GET') {
        const c = await cfgLesen(env);
        return new Response(JSON.stringify({ hinweis: c.hinweis || '', paypal: !ppSandbox(env) && await ppAn(env) }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300', ...cors(req) } });
      }
      if (req.method !== 'POST') return new Response('Deutsch Schritt für Schritt – Premium', { status: 200 });
      if (url.pathname === '/stripe') return await stripe(req, env);
      if (url.pathname === '/paypal') return await paypalWebhook(req, env);
      if (url.pathname.startsWith('/paypal/')) return await paypalNutzer(req, env, url.pathname.slice(8));
      if (url.pathname === '/konto/bestaetigen') return await kontoBestaetigen(req, env);
      if (url.pathname === '/check') return await check(req, env);
      if (url.pathname.startsWith('/admin/')) return await admin(req, env, url);
      return new Response('not found', { status: 404 });
    } catch (e) {
      return json(req, { error: 'Serverfehler' }, 500);
    }
  }
};
