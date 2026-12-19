/**
 * Paid membership: passes a member buys, paid through a payment gateway (Midtrans, Duitku or DOKU: QRIS,
 * e-wallets, bank transfer), and the access each payment opens. docs/14 "Paid membership" is the operating guide.
 *
 *   plans      one all-access pass and one pass per product, each for 30, 90 or 365 days. QRIS cannot
 *              charge a member again by itself, so a pass is prepaid and ends; buying again before it
 *              ends adds the new days after the old ones. The owner edits prices in the admin page.
 *   gateway    each gateway is a small adapter below: open a payment page, ask what became of an order,
 *              verify its callback. Each turns the gateway's answer into one internal shape
 *              { status: paid | pending | expired | failed | refunded, amount, ref, method }, and only that
 *              shape reaches the grant. Which gateway new checkouts use is an admin setting (`provider`:
 *              auto, midtrans, duitku or doku); an order always stays with the gateway it was opened on.
 *   checkout   the site creates an order and the gateway's payment page for it and sends the member
 *              there. No card or wallet detail ever touches this site.
 *   settlement the gateway calls POST /api/billing/notify/<gateway>. The call is accepted only when its
 *              signature matches (Midtrans: SHA-512 of order id, status code, amount and the Signature
 *              Secret Key; Duitku: MD5 of merchant code, amount, order id and the API key; DOKU: HMAC-SHA256 of
 *              its request headers and the body's digest, with the Secret Key), and the site
 *              then asks the gateway itself for the order's status and acts on that answer; when the
 *              gateway cannot be asked, the signed callback itself decides a payment. A paid order writes
 *              one row to `entitlements` (source order:<id>), once, however many times the callback
 *              arrives. A refund withdraws that row.
 *   launch     server/lib/entitlements.js: from `launch_at` every product needs a pass, except for
 *              admins, and accounts that existed before it keep `grace_days` of access.
 *
 * Settings are one row in site_settings (key 'billing'): { open, launch_at, grace_days, provider, plans }.
 * Secrets (Pages, and never in the repository). A gateway counts as configured when its keys are set.
 *   MIDTRANS_SERVER_KEY     calls the API. Needs Snap Checkout: Write (create the payment page) and
 *                           Core API: Read (read an order's status); nothing else.
 *   MIDTRANS_SIGNATURE_KEY  the account's Signature Secret Key (Settings → Access Keys). Since
 *                           28 October 2026 Midtrans signs notifications with it, not with a server
 *                           key. Without it the server key is tried, which only matches on accounts
 *                           that never generated a key after that date.
 *   MIDTRANS_ENV            "sandbox" or "production". Says which Midtrans the keys belong to; when
 *                           absent it is read from the server key's prefix ("SB-" sandbox,
 *                           "Mid-server-" production), and an unrecognised key is treated as sandbox.
 *   DUITKU_MERCHANT_CODE    the project's merchant code (Duitku dashboard → Project).
 *   DUITKU_API_KEY          the project's API key; it signs every request and every callback.
 *   DUITKU_ENV              "sandbox" or "production"; absent is treated as sandbox. Duitku sandbox and
 *                           production projects have different codes and keys.
 *   DOKU_CLIENT_ID          the account's Client ID (DOKU dashboard → Integrations → API keys).
 *   DOKU_SECRET_KEY         its Secret Key; it signs every request and every notification.
 *   DOKU_ENV                "sandbox" or "production"; absent is treated as sandbox. The two have
 *                           separate dashboards and keys.
 * Optional vars: MIDTRANS_PAYMENTS (comma-separated Snap method names to offer; empty = whatever the Midtrans
 * account has switched on), DUITKU_PAYMENT_METHOD (one Duitku method code such as "SP" to skip Duitku's own
 * method page; empty = the member chooses there), DOKU_PAYMENTS (comma-separated DOKU payment method types
 * such as "QRIS" to offer; empty = whatever the DOKU account has switched on). BILLING_MOCK=1 (local runs and the end-to-end workflow only)
 * answers the gateway calls from server/lib/billing-fake.js, so the whole path runs without a merchant account.
 */
import { newId, nowIso, timingSafeEqual } from './http.js';
import { PRODUCTS, grantEntitlement, revokeEntitlement, accessMode } from './entitlements.js';
import { sendMail } from './mail.js';
import { fakeMidtrans, fakeDuitku, fakeDoku } from './billing-fake.js';
import { md5Hex, sha256Hex, sha512Hex, dokuSignature } from './hashes.js';
import { referralOf, referralLink, REFERRAL_DAYS } from './growth.js';

export const SETTINGS_KEY = 'billing';
export const PERIODS = [30, 90, 365];
export const SCOPES = ['all', ...PRODUCTS];
export const ORDER_STATUSES = ['pending', 'paid', 'expired', 'failed', 'refunded'];
export const PAY_WINDOW_MIN = 60;
export const PROVIDERS = ['midtrans', 'duitku', 'doku'];
export const PROVIDER_LABELS = { midtrans: 'Midtrans', duitku: 'Duitku', doku: 'DOKU' };
export const PROVIDER_CHOICES = ['auto', ...PROVIDERS];
const START_PRICES = { all: { 30: 99000, 90: 249000, 365: 799000 }, one: { 30: 39000, 90: 99000, 365: 319000 } };
const MIN_AMOUNT = 1000, MAX_AMOUNT = 50000000;

export const PRODUCT_NAMES = { all: { en: 'All access', id: 'Semua akses' }, 'the-map': { en: 'The Map', id: 'The Map' }, 'the-pack': { en: 'The Pack', id: 'The Pack' },
  'the-rope': { en: 'The Rope', id: 'The Rope' }, 'the-route': { en: 'The Route', id: 'The Route' }, 'the-compass': { en: 'The Compass', id: 'The Compass' } };
export const planName = (p, loc) => `${(PRODUCT_NAMES[p.product] || PRODUCT_NAMES.all)[loc === 'id' ? 'id' : 'en']} · ${p.days} ${loc === 'id' ? 'hari' : 'days'}`;
export const rupiah = n => 'Rp ' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export function defaultPlans() {
  const out = [];
  for (const product of SCOPES) for (const days of PERIODS) out.push({ id: `${product}-${days}`, product, days, amount: START_PRICES[product === 'all' ? 'all' : 'one'][days], active: true });
  return out;
}

/* stored settings → a complete, valid object; anything unknown or out of range falls back to the default */
export function normalise(v) {
  v = v && typeof v === 'object' ? v : {};
  const stored = new Map((Array.isArray(v.plans) ? v.plans : []).filter(p => p && typeof p.id === 'string').map(p => [p.id, p]));
  const plans = defaultPlans().map(d => {
    const s = stored.get(d.id) || {};
    const amount = Number.isInteger(s.amount) && s.amount >= MIN_AMOUNT && s.amount <= MAX_AMOUNT ? s.amount : d.amount;
    return { ...d, amount, active: typeof s.active === 'boolean' ? s.active : d.active };
  });
  const at = typeof v.launch_at === 'string' && !Number.isNaN(Date.parse(v.launch_at)) ? new Date(v.launch_at).toISOString() : null;
  return { open: v.open === true, launch_at: at, grace_days: Number.isInteger(v.grace_days) ? Math.max(0, Math.min(90, v.grace_days)) : 14,
    provider: PROVIDER_CHOICES.includes(v.provider) ? v.provider : 'auto', plans };
}

export async function readBilling(env) {
  try {
    const r = await env.DB.prepare('SELECT value, updated_at, updated_by FROM site_settings WHERE key = ?').bind(SETTINGS_KEY).first();
    return { ...normalise(r ? JSON.parse(r.value) : null), updated_at: (r && r.updated_at) || null, updated_by: (r && r.updated_by) || null };
  } catch (e) { return { ...normalise(null), updated_at: null, updated_by: null, pending_migration: true }; }
}

/* a patch from the admin page: { open?, launch_at?, grace_days?, provider?, plans?: [{ id, amount?, active? }] }.
   Returns { ok, settings } or { ok: false, error, field }. Nothing is written when anything is wrong. */
export async function saveBilling(env, patch, by) {
  const cur = await readBilling(env);
  const next = { open: cur.open, launch_at: cur.launch_at, grace_days: cur.grace_days, provider: cur.provider, plans: cur.plans.map(p => ({ ...p })) };
  patch = patch && typeof patch === 'object' ? patch : {};
  if ('open' in patch) { if (typeof patch.open !== 'boolean') return { ok: false, error: 'open must be true or false', field: 'open' }; next.open = patch.open; }
  if ('grace_days' in patch) {
    if (!Number.isInteger(patch.grace_days) || patch.grace_days < 0 || patch.grace_days > 90) return { ok: false, error: 'grace days must be 0 to 90', field: 'grace_days' };
    next.grace_days = patch.grace_days;
  }
  if ('launch_at' in patch) {
    if (patch.launch_at === null || patch.launch_at === '') next.launch_at = null;
    else if (typeof patch.launch_at !== 'string' || Number.isNaN(Date.parse(patch.launch_at))) return { ok: false, error: 'launch must be a date and time', field: 'launch_at' };
    else next.launch_at = new Date(patch.launch_at).toISOString();
  }
  if ('provider' in patch) {
    if (!PROVIDER_CHOICES.includes(patch.provider)) return { ok: false, error: 'the gateway must be one of ' + PROVIDER_CHOICES.join(', '), field: 'provider' };
    if (patch.provider !== 'auto' && !providerByName(env, patch.provider)) return { ok: false, error: `the ${patch.provider} keys are not set on the site, so it cannot take payments`, field: 'provider' };
    next.provider = patch.provider;
  }
  if ('plans' in patch) {
    if (!Array.isArray(patch.plans)) return { ok: false, error: 'plans must be a list', field: 'plans' };
    for (const p of patch.plans) {
      const t = next.plans.find(x => x.id === (p && p.id));
      if (!t) return { ok: false, error: 'unknown pass ' + String(p && p.id).slice(0, 40), field: 'plans' };
      if ('amount' in p) {
        if (!Number.isInteger(p.amount) || p.amount < MIN_AMOUNT || p.amount > MAX_AMOUNT) return { ok: false, error: `price of ${t.id} must be a whole number of rupiah from ${MIN_AMOUNT} to ${MAX_AMOUNT}`, field: 'plans' };
        t.amount = p.amount;
      }
      if ('active' in p) { if (typeof p.active !== 'boolean') return { ok: false, error: 'active must be true or false', field: 'plans' }; t.active = p.active; }
    }
  }
  /* paid access may start while the checkout is closed (members then cannot buy until it opens): the admin page says so before it is set */
  if (next.launch_at && !provider(env)) return { ok: false, error: 'the payment provider is not configured, so a launch date cannot be set', field: 'launch_at' };
  if (next.open && !provider(env)) return { ok: false, error: 'the payment provider is not configured, so the checkout cannot open', field: 'open' };
  if (next.open && !next.plans.some(p => p.active)) return { ok: false, error: 'at least one pass must be on sale', field: 'plans' };
  const now = nowIso();
  await env.DB.prepare('INSERT INTO site_settings (key, value, updated_at, updated_by) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by')
    .bind(SETTINGS_KEY, JSON.stringify(next), now, String(by || 'admin').slice(0, 254)).run();
  return { ok: true, settings: { ...next, updated_at: now, updated_by: by || 'admin' } };
}

/* ── gateways ── */
function midtransProvider(env) {
  const key = (env && env.MIDTRANS_SERVER_KEY) || '';
  if (!key) return null;
  const said = String(env.MIDTRANS_ENV || '').trim().toLowerCase();
  const byPrefix = /^SB-/i.test(key) ? false : /^Mid-server-/i.test(key) ? true : null;
  const production = said === 'production' ? true : said === 'sandbox' ? false : byPrefix === true;
  return { name: 'midtrans', label: 'Midtrans', key, production, fake: env.BILLING_MOCK === '1',
    sig: env.MIDTRANS_SIGNATURE_KEY || key, sigSet: !!env.MIDTRANS_SIGNATURE_KEY,
    envFrom: said === 'production' || said === 'sandbox' ? 'setting' : byPrefix === null ? 'guess' : 'prefix',
    snap: production ? 'https://app.midtrans.com' : 'https://app.sandbox.midtrans.com',
    api: production ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com' };
}

function duitkuProvider(env) {
  const code = String((env && env.DUITKU_MERCHANT_CODE) || '').trim(), key = String((env && env.DUITKU_API_KEY) || '').trim();
  if (!code || !key) return null;
  const said = String(env.DUITKU_ENV || '').trim().toLowerCase(), production = said === 'production';
  return { name: 'duitku', label: 'Duitku', code, key, production, fake: env.BILLING_MOCK === '1', sigSet: true,
    envFrom: said === 'production' || said === 'sandbox' ? 'setting' : 'guess',
    method: String(env.DUITKU_PAYMENT_METHOD || '').trim().slice(0, 4),
    api: production ? 'https://api-prod.duitku.com' : 'https://api-sandbox.duitku.com' };
}

function dokuProvider(env) {
  const clientId = String((env && env.DOKU_CLIENT_ID) || '').trim(), secret = String((env && env.DOKU_SECRET_KEY) || '').trim();
  if (!clientId || !secret) return null;
  const said = String(env.DOKU_ENV || '').trim().toLowerCase(), production = said === 'production';
  return { name: 'doku', label: 'DOKU', clientId, secret, production, fake: env.BILLING_MOCK === '1', sigSet: true,
    envFrom: said === 'production' || said === 'sandbox' ? 'setting' : 'guess',
    methods: String(env.DOKU_PAYMENTS || '').split(',').map(s => s.trim()).filter(Boolean).slice(0, 20),
    api: production ? 'https://api.doku.com' : 'https://api-sandbox.doku.com' };
}

const MAKERS = { midtrans: midtransProvider, duitku: duitkuProvider, doku: dokuProvider };
/* one gateway by name, when its keys are set (an order is always settled on the gateway it was opened on) */
export const providerByName = (env, name) => (MAKERS[name] ? MAKERS[name](env) : null);
export const configuredProviders = env => PROVIDERS.map(n => providerByName(env, n)).filter(Boolean);

/* the gateway new checkouts use: the admin's choice when its keys are set; on "auto", a gateway with
   production keys before one in sandbox, then the order of PROVIDERS. null when none is configured.
   Called without settings it answers "can the site take payments at all". */
export function provider(env, settings) {
  const list = configuredProviders(env);
  if (!list.length) return null;
  const want = settings && settings.provider;
  return list.find(p => p.name === want) || list.find(p => p.production && !p.fake) || list[0];
}

async function midtrans(env, pv, base, path, { method = 'GET', body } = {}) {
  if (pv.fake) return fakeMidtrans(env, path, { method, body });
  const r = await fetch(base + path, { method, headers: { authorization: 'Basic ' + btoa(pv.key + ':'), accept: 'application/json', 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.json(); } catch (e) {}
  return { status: r.status, json: j };
}

/* Duitku POP: every call is a JSON POST; HTTP 400 and above is an error (the official library treats it so) */
async function duitku(env, pv, path, body, headers = {}) {
  if (pv.fake) return fakeDuitku(env, path, { body, headers });
  const r = await fetch(pv.api + path, { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
  let j = null; try { j = await r.json(); } catch (e) {}
  return { status: r.status, json: j };
}

/* DOKU (non-SNAP): every call carries Client-Id, Request-Id, Request-Timestamp and a Signature over them, the
   path and the body's digest (server/lib/hashes.js). The body is signed and sent as the same string. */
async function doku(env, pv, method, path, body) {
  const text = body ? JSON.stringify(body) : '', requestId = newId(), timestamp = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const headers = { 'Client-Id': pv.clientId, 'Request-Id': requestId, 'Request-Timestamp': timestamp, Signature: await dokuSignature(pv.clientId, pv.secret, { requestId, timestamp, target: path, body: text }) };
  if (pv.fake) return fakeDoku(env, method, path, { text, headers });
  const r = await fetch(pv.api + path, { method, headers: { accept: 'application/json', ...(text ? { 'content-type': 'application/json' } : {}), ...headers }, body: text || undefined });
  let j = null; try { j = await r.json(); } catch (e) {}
  return { status: r.status, json: j };
}

export const signatureFor = (pv, orderId, statusCode, grossAmount, key = pv.sig) => sha512Hex(String(orderId) + String(statusCode) + String(grossAmount) + key);
/* Duitku: the callback's signature, and the status request's (the same MD5 without the amount) */
export const duitkuCallbackSignature = (pv, amount, orderId, key = pv.key) => md5Hex(pv.code + String(amount) + String(orderId) + key);
const duitkuStatusSignature = (pv, orderId) => md5Hex(pv.code + String(orderId) + pv.key);

/* Midtrans transaction status → ours. A card "capture" counts only when the fraud check accepted it. */
export function mapStatus(st) {
  const t = String((st && st.transaction_status) || '').toLowerCase(), fraud = String((st && st.fraud_status) || 'accept').toLowerCase();
  if (t === 'settlement' || (t === 'capture' && fraud === 'accept')) return 'paid';
  if (t === 'pending' || t === 'authorize' || t === 'capture') return 'pending';
  if (t === 'expire') return 'expired';
  if (t === 'deny' || t === 'cancel' || t === 'failure') return 'failed';
  if (t === 'refund' || t === 'partial_refund' || t === 'chargeback' || t === 'partial_chargeback') return 'refunded';
  return null;
}
const amountOf = v => Math.round(parseFloat(v));
const clipped = (v, n) => (v == null || v === '' ? null : String(v).slice(0, n));
export const fromMidtrans = st => ({ status: mapStatus(st), amount: amountOf(st.gross_amount), ref: clipped(st.transaction_id, 80), method: clipped(st.payment_type, 40) });

/* Duitku statusCode → ours: "00" paid, "01" waiting. Anything else is cancelled or expired, and is only
   taken as the end of the order once its payment window has closed, so a member still on the payment
   page is never shut out early. Duitku has no refund status: a refund is recorded by hand. */
export function fromDuitku(st, order, now = Date.now()) {
  const code = String((st && st.statusCode) || '');
  const status = code === '00' ? 'paid' : code === '01' ? 'pending' : code ? (Date.parse(order.expires_at) < now ? 'expired' : 'pending') : null;
  return { status, amount: amountOf(st.amount), ref: clipped(st.reference, 80), method: clipped(st.paymentCode, 40) };
}

/* DOKU transaction status → ours: SUCCESS paid, REFUNDED refunded, EXPIRED expired. A FAILED attempt (the
   member may try another method on the same page) ends the order only once its payment window has closed.
   Anything else (PENDING, a redirect in progress) is still waiting. */
export function fromDoku(st, order, now = Date.now()) {
  const t = String((st && st.transaction && st.transaction.status) || '').toUpperCase(), closed = Date.parse(order.expires_at) < now;
  const status = !t ? null : t === 'SUCCESS' ? 'paid' : t === 'REFUNDED' ? 'refunded' : t === 'EXPIRED' ? 'expired'
    : t === 'FAILED' || t === 'CANCELLED' || t === 'VOIDED' ? (closed ? 'failed' : 'pending') : 'pending';
  const ch = st && st.channel && st.channel.id;
  return { status, amount: amountOf(st && st.order && st.order.amount), ref: clipped(st && st.transaction && st.transaction.original_request_id, 80), method: ch ? String(ch).toLowerCase().slice(0, 40) : null };
}

/* what a Duitku payment page may show: printable ASCII only, as its sanitiser does */
const ascii = (v, n) => String(v || '').replace(/·/g, '-').normalize('NFKD').replace(/[^\x20-\x7E]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

/* ── orders ── */
export const orderRow = o => ({ id: o.id, plan_id: o.plan_id, product: o.product, days: o.days, amount: o.amount, currency: o.currency, status: o.status, method: o.method || null,
  created_at: o.created_at, expires_at: o.expires_at, paid_at: o.paid_at || null, pay_url: o.status === 'pending' && Date.parse(o.expires_at) > Date.now() ? o.pay_url || null : null });

async function logEvent(env, orderId, pv, kind, status, verified, body) {
  try {
    await env.DB.prepare('INSERT INTO payment_events (id, order_id, provider, kind, status, verified, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(newId(), String(orderId).slice(0, 80), pv ? pv.name : 'manual', kind, status ? String(status).slice(0, 40) : null, verified ? 1 : 0, body ? JSON.stringify(body).slice(0, 4000) : null, nowIso()).run();
  } catch (e) { console.error('payment_events', String(e && e.message || e).slice(0, 200)); }
}

export const getOrder = (env, id) => env.DB.prepare('SELECT * FROM orders WHERE id = ?').bind(String(id || '').slice(0, 80)).first();
export async function listOrders(env, userId, limit = 30) {
  const r = await env.DB.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT ?').bind(userId, limit).all();
  return r.results || [];
}

/* the member presses Pay: one order, one payment page. A second press for the same pass returns the same page. */
export async function createCheckout(env, user, planId, site) {
  const settings = await readBilling(env), pv = provider(env, settings);
  if (!pv) return { ok: false, status: 503, error: 'payments are not configured' };
  if (!settings.open) return { ok: false, status: 409, error: 'the checkout is not open yet' };
  const plan = settings.plans.find(p => p.id === planId && p.active);
  if (!plan) return { ok: false, status: 400, error: 'that pass is not on sale', field: 'plan' };
  const now = Date.now();
  const open = await env.DB.prepare("SELECT * FROM orders WHERE user_id = ? AND plan_id = ? AND amount = ? AND provider = ? AND status = 'pending' AND expires_at > ? AND pay_url IS NOT NULL ORDER BY created_at DESC LIMIT 1")
    .bind(user.id, plan.id, plan.amount, pv.name, new Date(now + 5 * 60000).toISOString()).first();
  if (open) return { ok: true, status: 200, order: open, reused: true };
  const id = 'mtn-' + newId(), created = new Date(now).toISOString(), expires = new Date(now + PAY_WINDOW_MIN * 60000).toISOString();
  await env.DB.prepare("INSERT INTO orders (id, user_id, plan_id, product, days, amount, currency, status, provider, created_at, expires_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'IDR', 'pending', ?, ?, ?, ?)")
    .bind(id, user.id, plan.id, plan.product, plan.days, plan.amount, pv.name, created, expires, created).run();
  const loc = user.locale === 'id' ? 'id' : 'en';
  let page;
  try { page = await PAGES[pv.name](env, pv, user, plan, id, loc, site); }
  catch (e) { page = { url: null, http: 0, detail: String(e && e.message || e) }; }
  if (!page.url) {
    console.error(pv.name + ' payment page', page.http, String(page.detail || '').slice(0, 300));
    await env.DB.prepare("UPDATE orders SET status = 'failed', note = ?, updated_at = ? WHERE id = ?").bind('payment page not created (' + page.http + ')', nowIso(), id).run();
    return { ok: false, status: 502, error: 'the payment page could not be opened; nothing was charged' };
  }
  await env.DB.prepare('UPDATE orders SET pay_url = ?, provider_ref = COALESCE(?, provider_ref), updated_at = ? WHERE id = ?').bind(page.url.slice(0, 500), page.ref || null, nowIso(), id).run();
  return { ok: true, status: 201, order: await getOrder(env, id), reused: false };
}

/* Midtrans Snap: the page comes back as redirect_url with HTTP 201 */
async function midtransPage(env, pv, user, plan, id, loc, site) {
  const body = {
    transaction_details: { order_id: id, gross_amount: plan.amount },
    item_details: [{ id: plan.id, price: plan.amount, quantity: 1, name: ('Metanoia Labs · ' + planName(plan, loc)).slice(0, 50) }],
    customer_details: { first_name: String(user.name || 'Member').slice(0, 60), email: user.email },
    expiry: { unit: 'minutes', duration: PAY_WINDOW_MIN },
    callbacks: { finish: site + '/purchases?order=' + id }
  };
  const methods = String(env.MIDTRANS_PAYMENTS || '').split(',').map(s => s.trim()).filter(Boolean);
  if (methods.length) body.enabled_payments = methods;
  const r = await midtrans(env, pv, pv.snap, '/snap/v1/transactions', { method: 'POST', body });
  const url = r.status === 201 && r.json && typeof r.json.redirect_url === 'string' ? r.json.redirect_url : null;
  return { url, ref: null, http: r.status, detail: JSON.stringify(r.json || {}) };
}

/* Duitku POP createInvoice: signed in its headers (SHA-256 of merchant code, timestamp in ms and API key);
   the page comes back as paymentUrl with statusCode "00". Without paymentMethod the member picks a method on
   Duitku's page. Duitku adds ?merchantOrderId=…&resultCode=…&reference=… to the return address itself. */
async function duitkuPage(env, pv, user, plan, id, loc, site) {
  const name = ascii('Metanoia Labs · ' + planName(plan, loc), 50), who = ascii(user.name, 50);
  const body = {
    paymentAmount: plan.amount, merchantOrderId: id, productDetails: name, additionalParam: '', merchantUserInfo: '',
    customerVaName: ascii(user.name, 20) || 'Metanoia Labs', email: user.email,
    itemDetails: [{ name, price: plan.amount, quantity: 1 }],
    customerDetail: { firstName: who || 'Member', email: user.email },
    callbackUrl: site + '/api/billing/notify/duitku', returnUrl: site + '/purchases',
    expiryPeriod: PAY_WINDOW_MIN
  };
  if (pv.method) body.paymentMethod = pv.method;
  const ts = String(Date.now());
  const r = await duitku(env, pv, '/api/merchant/createInvoice', body, { 'x-duitku-signature': await sha256Hex(pv.code + ts + pv.key), 'x-duitku-timestamp': ts, 'x-duitku-merchantcode': pv.code });
  const j = r.json || {};
  const url = r.status < 400 && String(j.statusCode) === '00' && typeof j.paymentUrl === 'string' && /^https?:\/\//.test(j.paymentUrl) ? j.paymentUrl : null;
  return { url, ref: clipped(j.reference, 80), http: r.status, detail: JSON.stringify({ statusCode: j.statusCode, statusMessage: j.statusMessage, Message: j.Message }) };
}

/* DOKU Checkout: POST /checkout/v1/payment; the hosted page comes back as response.payment.url. The
   notification address is sent with each payment, so it works whatever the dashboard holds. */
async function dokuPage(env, pv, user, plan, id, loc, site) {
  const safe = (v, n) => ascii(v, 200).replace(/[^A-Za-z0-9 .,\-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const body = {
    order: { amount: plan.amount, invoice_number: id, currency: 'IDR', callback_url: site + '/purchases?order=' + id, auto_redirect: true,
      line_items: [{ name: safe('Metanoia Labs - ' + planName(plan, loc), 60), quantity: 1, price: plan.amount }] },
    payment: { payment_due_date: PAY_WINDOW_MIN },
    customer: { name: safe(user.name, 60) || 'Member', email: user.email },
    additional_info: { override_notification_url: site + '/api/billing/notify/doku' }
  };
  if (pv.methods.length) body.payment.payment_method_types = pv.methods;
  const r = await doku(env, pv, 'POST', '/checkout/v1/payment', body);
  const pay = (r.json && r.json.response && r.json.response.payment) || {};
  const url = r.status === 200 && typeof pay.url === 'string' && (pv.fake ? /^https?:\/\// : /^https:\/\//).test(pay.url) ? pay.url : null;
  return { url, ref: clipped(pay.token_id, 80), http: r.status, detail: JSON.stringify({ message: r.json && r.json.message, error: r.json && r.json.error }) };
}

const PAGES = { midtrans: midtransPage, duitku: duitkuPage, doku: dokuPage };

/* where a new pass starts: after the member's latest paid pass for the same thing, so renewing early loses nothing */
async function stackFrom(env, userId, product, now) {
  const r = await env.DB.prepare("SELECT MAX(ends_at) AS e FROM entitlements WHERE user_id = ? AND product = ? AND plan = 'member' AND status = 'active' AND source LIKE 'order:%' AND ends_at > ?")
    .bind(userId, product, now).first();
  return r && r.e ? r.e : now;
}

/* one gateway status, in the internal shape { status, amount, ref, method }, applied to one order;
   safe to call any number of times with the same status */
export async function applyStatus(env, order, st, { site } = {}) {
  const next = st && st.status, amount = st && st.amount;
  if (!next || next === 'pending') return { order, changed: false };
  const set = async (status, extra = {}) => {
    const cols = Object.keys(extra), now = nowIso();
    await env.DB.prepare(`UPDATE orders SET status = ?, updated_at = ?${cols.map(c => `, ${c} = ?`).join('')} WHERE id = ?`).bind(status, now, ...cols.map(c => extra[c]), order.id).run();
  };
  if (next === 'paid') {
    if (order.status === 'paid' || order.status === 'refunded') return { order, changed: false };
    if (amount !== order.amount) {
      console.error('order amount mismatch', order.id, amount, order.amount);
      await set('failed', { note: `paid amount ${amount} does not match the order` });
      return { order: await getOrder(env, order.id), changed: true, mismatch: true };
    }
    /* claim the order first: only the call that flips it to paid goes on to grant */
    const now = nowIso();
    const claim = await env.DB.prepare("UPDATE orders SET status = 'paid', paid_at = ?, updated_at = ?, provider_ref = COALESCE(?, provider_ref), method = COALESCE(?, method) WHERE id = ? AND status NOT IN ('paid', 'refunded')")
      .bind(now, now, st.ref || null, st.method || null, order.id).run();
    if (!(claim.meta && claim.meta.changes)) return { order: await getOrder(env, order.id), changed: false };
    let ent = null;
    if (order.user_id) {
      const from = await stackFrom(env, order.user_id, order.product, now);
      ent = await grantEntitlement(env, { userId: order.user_id, product: order.product, plan: 'member', startsAt: from, endsAt: new Date(Date.parse(from) + order.days * 86400000).toISOString(), source: 'order:' + order.id, note: order.plan_id });
      await env.DB.prepare('UPDATE orders SET entitlement_id = ? WHERE id = ?').bind(ent.id, order.id).run();
      await receipt(env, order, ent, site).catch(() => {});
    }
    return { order: await getOrder(env, order.id), changed: true, entitlement: ent };
  }
  if (next === 'refunded') {
    if (order.status === 'refunded') return { order, changed: false };
    if (order.entitlement_id) await revokeEntitlement(env, order.entitlement_id);
    await set('refunded');
    return { order: await getOrder(env, order.id), changed: true };
  }
  /* expired or failed: only an order still waiting can end that way */
  if (order.status !== 'pending') return { order, changed: false };
  await set(next);
  return { order: await getOrder(env, order.id), changed: true };
}

/* one status question per gateway → { http, st: the internal shape or null when there was no answer,
   label and detail for the log, message for a refusal } */
const ASK = {
  async midtrans(env, pv, order) {
    const r = await midtrans(env, pv, pv.api, '/v2/' + encodeURIComponent(order.id) + '/status'), j = r.json;
    const ok = !!(j && j.transaction_status && String(j.order_id || order.id) === order.id);   /* 404: no method chosen yet */
    return { http: r.status, st: ok ? fromMidtrans(j) : null, label: ok ? j.transaction_status : null, message: j && j.status_message,
      detail: ok ? { status_code: j.status_code, transaction_status: j.transaction_status, gross_amount: j.gross_amount, payment_type: j.payment_type, transaction_id: j.transaction_id, fraud_status: j.fraud_status } : null };
  },
  async duitku(env, pv, order) {
    const r = await duitku(env, pv, '/api/merchant/transactionStatus', { merchantCode: pv.code, merchantOrderId: order.id, signature: duitkuStatusSignature(pv, order.id) }), j = r.json;
    const ok = !!(r.status < 400 && j && typeof j.statusCode === 'string' && String(j.merchantOrderId || order.id) === order.id);
    return { http: r.status, st: ok ? fromDuitku(j, order) : null, label: ok ? 'statusCode ' + j.statusCode : null, message: j && (j.statusMessage || j.Message),
      detail: ok ? { statusCode: j.statusCode, statusMessage: j.statusMessage, amount: j.amount, reference: j.reference } : null };
  },
  async doku(env, pv, order) {
    const r = await doku(env, pv, 'GET', '/orders/v1/status/' + encodeURIComponent(order.id)), j = r.json;
    const st = j && j.transaction && typeof j.transaction.status === 'string' && String((j.order && j.order.invoice_number) || order.id) === order.id ? fromDoku(j, order) : null;
    /* a "paid" answer that does not state the amount is no answer: the signed notification, which does, decides */
    const ok = !!(r.status === 200 && st && st.status && (st.status !== 'paid' || Number.isFinite(st.amount)));
    return { http: r.status, st: ok ? st : null, label: ok ? j.transaction.status : null, message: j && (j.message || j.error),
      detail: ok ? { status: j.transaction.status, amount: j.order && j.order.amount, channel: j.channel && j.channel.id, original_request_id: j.transaction.original_request_id } : null };
  }
};

/* ask the order's own gateway what became of it, and apply that. `asked` is true only when the gateway gave
   a status, so the caller knows whether it has an answer. A refusal of the key (401, 403) is logged as
   "http 4xx" for the owner's page. `reply` says what came back, for the owner's "Ask" button:
   { gateway, http, answer: the gateway's own status word or null, message: its error text when there was none }. */
export async function syncOrder(env, order, { site } = {}) {
  const pv = providerByName(env, order.provider);
  if (!pv) return { order, changed: false, asked: false, reply: { gateway: order.provider, http: null, answer: null, message: 'the keys of this gateway are not set on the site' } };
  let r;
  try { r = await ASK[pv.name](env, pv, order); } catch (e) { return { order, changed: false, asked: false, reply: { gateway: pv.label, http: 0, answer: null, message: 'the gateway could not be reached' } }; }
  const text = v => (v == null ? null : String(typeof v === 'string' ? v : JSON.stringify(v)).slice(0, 160));
  if (!r.st) {
    if (r.http === 401 || r.http === 403) await logEvent(env, order.id, pv, 'status', 'http ' + r.http, false, { status_message: typeof r.message === 'string' ? r.message : JSON.stringify(r.message || null) });
    return { order, changed: false, asked: false, http: r.http, reply: { gateway: pv.label, http: r.http, answer: null, message: text(r.message) } };
  }
  await logEvent(env, order.id, pv, 'status', r.label, true, r.detail);
  return { ...(await applyStatus(env, order, r.st, { site })), asked: true, reply: { gateway: pv.label, http: r.http, answer: text(r.label), message: null } };
}

/* what became of the last callback from any gateway, for the owner (one row in site_settings; no secret and no payment detail in it) */
const LAST_KEY = 'billing_last_notification';
async function noteNotification(env, gateway, outcome, http, n) {
  try {
    const order = n && (typeof n.order_id === 'string' ? n.order_id : typeof n.merchantOrderId === 'string' ? n.merchantOrderId : null);
    const status = n && (typeof n.transaction_status === 'string' ? n.transaction_status : typeof n.resultCode === 'string' ? 'resultCode ' + n.resultCode : null);
    const v = { at: nowIso(), provider: gateway, outcome, http, order: order ? order.slice(0, 60) : null, status: status ? status.slice(0, 30) : null,
      fields: n && typeof n === 'object' ? Object.keys(n).slice(0, 30) : null };
    await env.DB.prepare('INSERT INTO site_settings (key, value, updated_at, updated_by) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by')
      .bind(LAST_KEY, JSON.stringify(v), v.at, gateway).run();
  } catch (e) { /* before migration 0009 */ }
}
export async function lastNotification(env) {
  try { const r = await env.DB.prepare('SELECT value FROM site_settings WHERE key = ?').bind(LAST_KEY).first(); return r ? JSON.parse(r.value) : null; } catch (e) { return null; }
}

const sameExact = (a, b) => { const te = new TextEncoder(); return timingSafeEqual(te.encode(String(a)), te.encode(String(b))); };
const sameText = (a, b) => { const te = new TextEncoder(); return timingSafeEqual(te.encode(String(a)), te.encode(String(b).toLowerCase())); };

/* POST /api/billing/notify/midtrans. Returns { status, body } for the route to send. */
export async function handleNotification(env, n, { site } = {}) {
  const pv = providerByName(env, 'midtrans');
  const done = async (outcome, status, body) => { await noteNotification(env, 'midtrans', outcome, status, n); return { status, body }; };
  if (!pv) return done('refused: the Midtrans keys are not set on the site, or the site was not redeployed after they were added', 503, { ok: false, error: 'payments are not configured' });
  if (!n || typeof n.order_id !== 'string' || typeof n.signature_key !== 'string' || n.status_code == null || n.gross_amount == null) return done('refused: not a payment notification (a field is missing)', 400, { ok: false, error: 'not a notification' });
  const signed = sameText(await signatureFor(pv, n.order_id, n.status_code, n.gross_amount), n.signature_key);
  const found = await getOrder(env, n.order_id).catch(() => null), order = found && found.provider === pv.name ? found : null;
  /* not one of our Midtrans orders (the dashboard's test button, or a stray call): acknowledged, nothing done, whatever its signature */
  if (!order) return done(signed ? 'received and verified; not one of our orders (a test), so nothing was done' : 'received; its signature did not match the Signature Secret Key and it is not one of our orders, so nothing was done', 200, { ok: true, ignored: true, verified: signed });
  if (!signed) {
    /* one of our orders with a signature that does not match: refused, and kept so the owner can see that the signature key is missing or wrong */
    await logEvent(env, order.id, pv, 'notification', 'bad signature', false, { transaction_status: n.transaction_status, signature_key_set: pv.sigSet });
    return done('refused: the signature did not match the Signature Secret Key', 403, { ok: false, error: 'signature' });
  }
  await logEvent(env, order.id, pv, 'notification', n.transaction_status, true, { status_code: n.status_code, transaction_status: n.transaction_status, gross_amount: n.gross_amount, payment_type: n.payment_type, transaction_id: n.transaction_id, fraud_status: n.fraud_status });
  /* the provider's own answer decides; the signed notification is the fallback when no answer could be had */
  const asked = await syncOrder(env, order, { site });
  const r = asked.asked ? asked : await applyStatus(env, order, fromMidtrans(n), { site });
  return done('verified; the order is now ' + r.order.status, 200, { ok: true, order: r.order.id, status: r.order.status });
}

/* POST /api/billing/notify/duitku: Duitku's callback, a form with merchantCode, amount, merchantOrderId,
   resultCode ("00" paid), paymentCode, reference and signature = MD5(merchantCode + amount + merchantOrderId + API key).
   Same rules as Midtrans: verified, then the status Duitku itself gives decides. Without that answer only a
   signed "00" settles the order; nothing else ends it, the daily run expires orders left waiting. */
export async function handleDuitkuNotification(env, n, { site } = {}) {
  const pv = providerByName(env, 'duitku');
  const done = async (outcome, status, body) => { await noteNotification(env, 'duitku', outcome, status, n); return { status, body }; };
  if (!pv) return done('refused: the Duitku keys are not set on the site, or the site was not redeployed after they were added', 503, { ok: false, error: 'payments are not configured' });
  const str = k => typeof n[k] === 'string' || typeof n[k] === 'number';
  if (!n || typeof n !== 'object' || !str('merchantCode') || !str('amount') || typeof n.merchantOrderId !== 'string' || typeof n.signature !== 'string') return done('refused: not a payment callback (a field is missing)', 400, { ok: false, error: 'not a notification' });
  const signed = String(n.merchantCode) === pv.code && sameText(await duitkuCallbackSignature(pv, n.amount, n.merchantOrderId), n.signature);
  const found = await getOrder(env, n.merchantOrderId).catch(() => null), order = found && found.provider === pv.name ? found : null;
  if (!order) return done(signed ? 'received and verified; not one of our orders (a test), so nothing was done' : 'received; its signature did not match the merchant code and API key and it is not one of our orders, so nothing was done', 200, { ok: true, ignored: true, verified: signed });
  if (!signed) {
    await logEvent(env, order.id, pv, 'notification', 'bad signature', false, { resultCode: n.resultCode, merchant_code_matches: String(n.merchantCode) === pv.code });
    return done('refused: the signature did not match the merchant code and API key', 403, { ok: false, error: 'signature' });
  }
  await logEvent(env, order.id, pv, 'notification', 'resultCode ' + String(n.resultCode || '').slice(0, 4), true, { resultCode: n.resultCode, amount: n.amount, paymentCode: n.paymentCode, reference: n.reference });
  /* Duitku's status answer has no payment method: only the signed callback says how the member paid */
  await env.DB.prepare('UPDATE orders SET method = COALESCE(?, method), provider_ref = COALESCE(provider_ref, ?) WHERE id = ?').bind(clipped(n.paymentCode, 40), clipped(n.reference, 80), order.id).run();
  const asked = await syncOrder(env, order, { site });
  const r = asked.asked ? asked : String(n.resultCode) === '00'
    ? await applyStatus(env, order, { status: 'paid', amount: amountOf(n.amount), ref: clipped(n.reference, 80), method: clipped(n.paymentCode, 40) }, { site })
    : { order };
  return done('verified; the order is now ' + r.order.status, 200, { ok: true, order: r.order.id, status: r.order.status });
}

/* POST /api/billing/notify/doku: DOKU's HTTP notification, JSON with order.invoice_number, order.amount,
   transaction.status and channel.id, signed in its headers like DOKU's own API calls, with the path of this
   address as the target. `raw` is the body exactly as received (the digest is over those bytes). Same rules
   as the others: verified, then the status DOKU itself gives decides; without that answer only a signed
   SUCCESS settles the order. */
export async function handleDokuNotification(env, { raw, headers, path }, { site } = {}) {
  const pv = providerByName(env, 'doku');
  let n = null; try { n = JSON.parse(raw); } catch (e) {}
  const inv = n && n.order && typeof n.order.invoice_number === 'string' ? n.order.invoice_number : null;
  const tstatus = n && n.transaction && typeof n.transaction.status === 'string' ? n.transaction.status.toUpperCase() : null;
  const done = async (outcome, status, body) => { await noteNotification(env, 'doku', outcome, status, { order_id: inv || undefined, transaction_status: tstatus || undefined }); return { status, body }; };
  if (!pv) return done('refused: the DOKU keys are not set on the site, or the site was not redeployed after they were added', 503, { ok: false, error: 'payments are not configured' });
  const h = headers || {};
  if (!inv || !tstatus || !h.signature || !h.requestId || !h.timestamp) return done('refused: not a payment notification (a field or a header is missing)', 400, { ok: false, error: 'not a notification' });
  const signed = h.clientId === pv.clientId && sameExact(await dokuSignature(pv.clientId, pv.secret, { requestId: h.requestId, timestamp: h.timestamp, target: path, body: raw }), h.signature);
  const found = await getOrder(env, inv).catch(() => null), order = found && found.provider === pv.name ? found : null;
  if (!order) return done(signed ? 'received and verified; not one of our orders (a test), so nothing was done' : 'received; its signature did not match the Client ID and Secret Key and it is not one of our orders, so nothing was done', 200, { ok: true, ignored: true, verified: signed });
  if (!signed) {
    await logEvent(env, order.id, pv, 'notification', 'bad signature', false, { status: tstatus, client_id_matches: h.clientId === pv.clientId });
    return done('refused: the signature did not match the Client ID and Secret Key', 403, { ok: false, error: 'signature' });
  }
  const st = fromDoku(n, order);
  await logEvent(env, order.id, pv, 'notification', tstatus, true, { status: tstatus, amount: n.order.amount, channel: n.channel && n.channel.id, service: n.service && n.service.id, acquirer: n.acquirer && n.acquirer.id });
  /* how the member paid, kept from the notification in case the status answer leaves it out */
  if (st.method) await env.DB.prepare('UPDATE orders SET method = COALESCE(?, method) WHERE id = ?').bind(st.method, order.id).run();
  const asked = await syncOrder(env, order, { site });
  const r = asked.asked ? asked : st.status === 'paid' && Number.isFinite(st.amount) ? await applyStatus(env, order, st, { site }) : { order };
  return done('verified; the order is now ' + r.order.status, 200, { ok: true, order: r.order.id, status: r.order.status });
}

/* the owner settles an order by hand (a transfer that arrived outside the provider); audited by the caller */
export async function markPaid(env, order, { site, note } = {}) {
  await logEvent(env, order.id, null, 'manual', 'settlement', true, { note: note || null });
  return applyStatus(env, order, { status: 'paid', amount: order.amount, ref: null, method: 'manual' }, { site });
}

/* the owner records a refund made in the gateway's dashboard (Duitku reports none): the pass it bought is withdrawn */
export async function markRefunded(env, order, { site, note } = {}) {
  await logEvent(env, order.id, null, 'manual', 'refund', true, { note: note || null });
  return applyStatus(env, order, { status: 'refunded' }, { site });
}

/* ── mail ── */
const day = (iso, loc) => new Date(iso).toLocaleDateString(loc === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
const MAIL = {
  en: {
    receiptS: o => `Payment received: ${planName(o, 'en')}`,
    receipt: (name, o, until, url, start, invite) => `Hello ${name || 'there'},\n\nWe have received your payment. Thank you.\n\nPass: ${planName(o, 'en')}\nAmount: ${rupiah(o.amount)}\nOrder: ${o.id}\nAccess until: ${until}\n\nYour access is already open. A good first ten minutes:\n1. ${o.product === 'all' ? 'Open your portal and finish one lesson of the product your Career Map points at' : 'Open ' + PRODUCT_NAMES[o.product].en + ' and finish one lesson'}:\n${start}\n2. Decide when your next session is, and put it in your calendar.\n3. Come back tomorrow. Short and regular works better than long and rare.\n\nYour passes and receipts are here:\n${url}\n\nIf a pass is not what you hoped, tell us within 14 days at hello@metanoialabs.net with the order number and we refund it in full.${invite ? `\n\nKnow someone preparing for the same climb? Your invitation opens every product to them for ${REFERRAL_DAYS} days, free:\n${invite}` : ''}\n\nMetanoia Labs`,
    endingS: n => (n <= 1 ? 'Your pass ends tomorrow' : `Your pass ends in ${n} days`),
    ending: (name, what, until, url) => `Hello ${name || 'there'},\n\nYour pass for ${what} ends on ${until}. After that day the lessons close until you renew. Your progress stays saved.\n\nRenewing before it ends adds the new days after the old ones, so nothing is lost:\n${url}\n\nMetanoia Labs`,
    noticeS: 'Metanoia Labs moves to paid membership',
    notice: (name, launch, until, url) => `Hello ${name || 'there'},\n\nThe beta of Metanoia Labs has ended. From ${launch} the products need a membership pass.\n\nBecause you joined during the beta, your account keeps full access until ${until}, free of charge. After that day a product opens with a pass. Your progress, results and certificates stay saved either way.\n\nPasses, prices and payment by QRIS are here:\n${url}\n\nThe Career Map assessment and your result stay free.\n\nThank you for building this with us.\nMetanoia Labs`,
    graceS: n => `Your free access ends in ${n} days`,
    grace: (name, until, url) => `Hello ${name || 'there'},\n\nYour free access from the beta ends on ${until}. To keep learning after that day, choose a pass here:\n${url}\n\nYour progress stays saved whether or not you continue.\n\nMetanoia Labs`
  },
  id: {
    receiptS: o => `Pembayaran diterima: ${planName(o, 'id')}`,
    receipt: (name, o, until, url, start, invite) => `Halo ${name || ''},\n\nPembayaranmu sudah kami terima. Terima kasih.\n\nPaket: ${planName(o, 'id')}\nJumlah: ${rupiah(o.amount)}\nNomor pesanan: ${o.id}\nAkses sampai: ${until}\n\nAksesmu sudah terbuka. Sepuluh menit pertama yang baik:\n1. ${o.product === 'all' ? 'Buka portalmu dan selesaikan satu pelajaran dari produk yang ditunjuk Career Map-mu' : 'Buka ' + PRODUCT_NAMES[o.product].id + ' dan selesaikan satu pelajaran'}:\n${start}\n2. Tentukan kapan sesi berikutnya, lalu catat di kalendermu.\n3. Kembali lagi besok. Singkat tapi rutin lebih berhasil daripada lama tapi jarang.\n\nPaket dan kuitansimu ada di sini:\n${url}\n\nJika paket tidak sesuai harapanmu, beri tahu kami dalam 14 hari di hello@metanoialabs.net dengan nomor pesanan, dan dananya kami kembalikan penuh.${invite ? `\n\nKenal seseorang yang sedang menyiapkan pendakian yang sama? Undanganmu membuka semua produk untuknya selama ${REFERRAL_DAYS} hari, gratis:\n${invite}` : ''}\n\nMetanoia Labs`,
    endingS: n => (n <= 1 ? 'Paketmu berakhir besok' : `Paketmu berakhir ${n} hari lagi`),
    ending: (name, what, until, url) => `Halo ${name || ''},\n\nPaketmu untuk ${what} berakhir pada ${until}. Setelah hari itu pelajaran tertutup sampai kamu memperpanjang. Progresmu tetap tersimpan.\n\nMemperpanjang sebelum berakhir menambahkan hari baru setelah hari yang lama, jadi tidak ada yang hilang:\n${url}\n\nMetanoia Labs`,
    noticeS: 'Metanoia Labs beralih ke keanggotaan berbayar',
    notice: (name, launch, until, url) => `Halo ${name || ''},\n\nMasa beta Metanoia Labs sudah berakhir. Mulai ${launch}, produk memerlukan paket keanggotaan.\n\nKarena kamu bergabung saat beta, akunmu tetap punya akses penuh sampai ${until}, tanpa biaya. Setelah hari itu, produk terbuka dengan paket. Progres, hasil, dan sertifikatmu tetap tersimpan.\n\nPaket, harga, dan pembayaran lewat QRIS ada di sini:\n${url}\n\nAsesmen Career Map dan hasilmu tetap gratis.\n\nTerima kasih sudah membangun ini bersama kami.\nMetanoia Labs`,
    graceS: n => `Akses gratismu berakhir ${n} hari lagi`,
    grace: (name, until, url) => `Halo ${name || ''},\n\nAkses gratismu dari masa beta berakhir pada ${until}. Untuk terus belajar setelah hari itu, pilih paket di sini:\n${url}\n\nProgresmu tetap tersimpan, lanjut atau tidak.\n\nMetanoia Labs`
  }
};
const tx = loc => MAIL[loc === 'id' ? 'id' : 'en'];

async function receipt(env, order, ent, site) {
  const u = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(order.user_id).first();
  if (!u) return;
  const L = tx(u.locale), base = (site || env.SITE_URL || '').replace(/\/$/, '');
  /* where the first session starts, and the member's invitation (docs/25); the receipt goes out without it when there is none */
  const start = base + (order.product === 'all' || !PRODUCT_NAMES[order.product] ? '/portal' : '/products/' + order.product + '/');
  let invite = '';
  try { const r = await referralOf(env, u); if (r) invite = referralLink(base, r.code); } catch (e) { /* before migration 0017 */ }
  await sendMail(env, { to: u.email, kind: 'receipt', ref: order.id, subject: L.receiptS(order), text: L.receipt(u.name, order, day(ent.ends_at, u.locale), base + '/purchases', start, invite) });
}

/**
 * The daily billing run (workers/aggregate, with the lifecycle mail). Service messages about the member's
 * own account, so they do not need the marketing opt-in; each goes out once and the run is capped so the
 * free mail allowance is never used up by it.
 *   1. orders still "pending" a day after their payment window closed are marked expired (a late payment
 *      still settles them: the notification decides)
 *   2. once a launch date is set: one notice to every member that paid access is coming and until when
 *      their own access stays free
 *   3. three days before a member's free access ends, to those without a pass
 *   4. seven days and one day before a paid pass ends, unless a later pass already follows it
 * When the day's cap is short, the order is 4, 3, 2: the reminders with a deadline go first, and the
 * notice (which can take several days for a large membership) uses what is left.
 */
export async function runBilling(env, { now = new Date(), site, dryRun = false, cap } = {}) {
  site = site || env.SITE_URL || 'https://metanoialabs.net';
  const max = cap || Math.max(1, Math.min(90, parseInt(env.BILLING_MAIL_CAP || '', 10) || 30));
  const out = { expired: 0, notice: 0, grace: 0, ending: 0, skipped: null, cap: max };
  const iso = now.toISOString(), url = site + '/purchases';
  const stale = new Date(now.getTime() - 86400000).toISOString();
  if (dryRun) { const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM orders WHERE status = 'pending' AND expires_at < ?").bind(stale).first(); out.expired = c ? c.n : 0; }
  else { const r = await env.DB.prepare("UPDATE orders SET status = 'expired', updated_at = ? WHERE status = 'pending' AND expires_at < ?").bind(iso, stale).run(); out.expired = (r.meta && r.meta.changes) || 0; }
  const s = await readBilling(env);
  let left = max;
  const sent = async (kind, ref) => !!(await env.DB.prepare("SELECT 1 AS x FROM mail_log WHERE kind = ? AND ref = ? AND status = 'sent' LIMIT 1").bind(kind, ref).first());
  const post = async (u, kind, ref, subject, text) => { if (dryRun) return true; const r = await sendMail(env, { to: u.email, kind, ref, subject, text }); return r.sent; };
  if (!env.RESEND_API_KEY && !dryRun) { out.skipped = 'mail not configured'; return out; }
  /* 4, first because it is the most time-bound and the smallest: a paid pass about to end, with nothing after it */
  for (const [kind, days] of [['pass-ending-1', 1], ['pass-ending-7', 7]]) {
    if (left <= 0) break;
    const until = new Date(now.getTime() + days * 86400000).toISOString(), from = days === 7 ? new Date(now.getTime() + 86400000).toISOString() : iso;
    const r = await env.DB.prepare("SELECT e.id, e.product, e.ends_at, u.email, u.name, u.locale FROM entitlements e JOIN users u ON u.id = e.user_id WHERE e.status = 'active' AND e.plan = 'member' AND e.source LIKE 'order:%' AND e.ends_at > ? AND e.ends_at <= ? AND u.deletion_requested_at IS NULL AND NOT EXISTS (SELECT 1 FROM entitlements x WHERE x.user_id = e.user_id AND x.status = 'active' AND x.plan != 'free' AND (x.product = e.product OR x.product = 'all') AND (x.ends_at IS NULL OR x.ends_at > e.ends_at)) AND NOT EXISTS (SELECT 1 FROM mail_log m WHERE m.kind = ? AND m.ref = e.id AND m.status = 'sent') ORDER BY e.ends_at LIMIT ?")
      .bind(from, until, kind, left).all();
    for (const e of r.results || []) {
      if (left <= 0) break;
      if (days === 7 && await sent('pass-ending-1', e.id)) continue;
      const L = tx(e.locale), what = (PRODUCT_NAMES[e.product] || PRODUCT_NAMES.all)[e.locale === 'id' ? 'id' : 'en'];
      if (await post(e, kind, e.id, L.endingS(days), L.ending(e.name, what, day(e.ends_at, e.locale), url))) { out.ending++; left--; }
    }
  }
  if (s.launch_at && s.grace_days > 0) {
    const graceEnds = new Date(Date.parse(s.launch_at) + s.grace_days * 86400000).toISOString();
    /* 3. three days before the free access ends */
    const in3 = new Date(now.getTime() + 3 * 86400000).toISOString();
    if (left > 0 && iso >= s.launch_at && iso < graceEnds && in3 >= graceEnds) {
      const r = await env.DB.prepare("SELECT u.id, u.email, u.name, u.locale FROM users u WHERE u.created_at < ? AND u.role != 'admin' AND u.deletion_requested_at IS NULL AND NOT EXISTS (SELECT 1 FROM entitlements e WHERE e.user_id = u.id AND e.status = 'active' AND e.plan != 'free' AND (e.ends_at IS NULL OR e.ends_at > ?)) AND NOT EXISTS (SELECT 1 FROM mail_log m WHERE m.kind = 'grace-ending' AND m.ref = u.id AND m.status = 'sent') ORDER BY u.created_at LIMIT ?")
        .bind(s.launch_at, graceEnds, left).all();
      const n = Math.max(1, Math.ceil((Date.parse(graceEnds) - now.getTime()) / 86400000));
      for (const u of r.results || []) {
        if (left <= 0) break;
        const L = tx(u.locale);
        if (await post(u, 'grace-ending', u.id, L.graceS(n), L.grace(u.name, day(graceEnds, u.locale), url))) { out.grace++; left--; }
      }
    }
    /* 2. the notice, until the grace itself has ended */
    if (left > 0 && iso < graceEnds) {
      const r = await env.DB.prepare("SELECT u.id, u.email, u.name, u.locale FROM users u WHERE u.created_at < ? AND u.role != 'admin' AND u.deletion_requested_at IS NULL AND NOT EXISTS (SELECT 1 FROM mail_log m WHERE m.kind = 'paid-notice' AND m.ref = u.id AND m.status = 'sent') ORDER BY u.created_at LIMIT ?")
        .bind(s.launch_at, left).all();
      for (const u of r.results || []) {
        if (left <= 0) break;
        const L = tx(u.locale);
        if (await post(u, 'paid-notice', u.id, L.noticeS, L.notice(u.name, day(s.launch_at, u.locale), day(graceEnds, u.locale), url))) { out.notice++; left--; }
      }
    }
  }
  return out;
}

/* ── the admin page ── */
const envName = p => (p.fake ? 'test double' : p.production ? 'production' : 'sandbox');
export async function billingReport(env, { days = 30 } = {}) {
  const s = await readBilling(env), pv = provider(env, s), since = new Date(Date.now() - days * 86400000).toISOString();
  const q = async (sql, args = []) => { try { return (await env.DB.prepare(sql).bind(...args).first()) || {}; } catch (e) { return {}; } };
  const paid = await q("SELECT COUNT(*) AS n, COALESCE(SUM(amount), 0) AS total FROM orders WHERE status = 'paid' AND paid_at >= ?", [since]);
  const all = await q("SELECT COUNT(*) AS n, COALESCE(SUM(amount), 0) AS total FROM orders WHERE status = 'paid'");
  const pending = await q("SELECT COUNT(*) AS n FROM orders WHERE status = 'pending' AND expires_at > ?", [nowIso()]);
  const members = await q("SELECT COUNT(DISTINCT user_id) AS n FROM entitlements WHERE status = 'active' AND plan = 'member' AND source LIKE 'order:%' AND ends_at > ?", [nowIso()]);
  const unsent = s.launch_at ? await q("SELECT COUNT(*) AS n FROM users u WHERE u.created_at < ? AND u.role != 'admin' AND u.deletion_requested_at IS NULL AND NOT EXISTS (SELECT 1 FROM mail_log m WHERE m.kind = 'paid-notice' AND m.ref = u.id AND m.status = 'sent')", [s.launch_at]) : {};
  const membersAll = await q("SELECT COUNT(*) AS n FROM users WHERE role != 'admin' AND deletion_requested_at IS NULL");
  const mailCap = Math.max(1, Math.min(90, parseInt(env.BILLING_MAIL_CAP || '', 10) || 30));
  const refused = await q("SELECT COUNT(*) AS n FROM payment_events WHERE kind = 'notification' AND status = 'bad signature' AND created_at >= ?", [new Date(Date.now() - 7 * 86400000).toISOString()]);
  const denied = await q("SELECT COUNT(*) AS n FROM payment_events WHERE kind = 'status' AND status LIKE 'http 4%' AND created_at >= ?", [new Date(Date.now() - 7 * 86400000).toISOString()]);
  const launched = accessMode(env, s, Date.now()) === 'entitlements';
  return {
    settings: s,
    provider: pv ? { name: pv.name, label: pv.label, environment: envName(pv), environment_from: pv.envFrom } : null,
    /* every gateway the site knows, configured or not, with the address its dashboard needs */
    providers: PROVIDERS.map(name => {
      const p = providerByName(env, name);
      return { name, label: PROVIDER_LABELS[name], configured: !!p, active: !!pv && pv.name === name, environment: p ? envName(p) : null, environment_from: p ? p.envFrom : null,
        signature_key: !!p && p.sigSet, notify_url: (env.SITE_URL || '') + '/api/billing/notify/' + name };
    }),
    trouble: { refused_notifications_7d: refused.n || 0, status_denied_7d: denied.n || 0 },
    last_notification: await lastNotification(env),
    mode: launched ? 'entitlements' : 'beta', forced_by_variable: env.ACCESS_MODE === 'entitlements',
    grace_ends_at: s.launch_at ? new Date(Date.parse(s.launch_at) + s.grace_days * 86400000).toISOString() : null,
    notify_url: pv ? (env.SITE_URL || '') + '/api/billing/notify/' + pv.name : null,
    totals: { days, paid_orders: paid.n || 0, revenue: paid.total || 0, paid_orders_all: all.n || 0, revenue_all: all.total || 0, pending: pending.n || 0, paying_members: members.n || 0 },
    notice: { members: membersAll.n || 0, unsent: s.launch_at ? unsent.n || 0 : null, per_day: mailCap, days_needed: Math.ceil((membersAll.n || 0) / mailCap) },
    ready: { provider: !!pv, signature_key: !!pv && pv.sigSet, env_known: !!pv && pv.envFrom !== 'guess', live_keys: !!pv && pv.production && !pv.fake, checkout_open: s.open, mail: !!env.RESEND_API_KEY, launch_set: !!s.launch_at }
  };
}

export async function adminOrders(env, { status, q, limit = 100 } = {}) {
  const where = [], args = [];
  if (ORDER_STATUSES.includes(status)) { where.push('o.status = ?'); args.push(status); }
  if (q) { where.push('(o.id LIKE ? OR u.email LIKE ?)'); args.push('%' + q + '%', '%' + q + '%'); }
  const r = await env.DB.prepare(`SELECT o.*, u.email AS email, u.name AS name FROM orders o LEFT JOIN users u ON u.id = o.user_id ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY o.created_at DESC LIMIT ?`)
    .bind(...args, Math.max(1, Math.min(5000, limit))).all();
  return (r.results || []).map(o => ({ id: o.id, email: o.email || null, name: o.name || null, plan_id: o.plan_id, product: o.product, days: o.days, amount: o.amount, status: o.status, method: o.method || null,
    provider: o.provider, provider_ref: o.provider_ref || null, created_at: o.created_at, expires_at: o.expires_at, paid_at: o.paid_at || null, note: o.note || null }));
}
