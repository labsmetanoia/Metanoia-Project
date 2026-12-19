/**
 * Paid membership for members (server/lib/billing.js; docs/14 "Paid membership").
 *
 *   GET  /api/billing/plans              → { open, mode, launch_at, plans: [{ id, product, days, amount }] }   public
 *   POST /api/billing/checkout { plan, src? }  → 201 { order, pay_url }   the member is sent to pay_url (the gateway's page);
 *        src is the tag of the link the browser arrived by, kept on the order (docs/25-growth.md)
 *   GET  /api/billing/orders             → the member's orders, newest first
 *   GET  /api/billing/orders/:id         → one order; while it is waiting, the provider is asked what became of it
 *   POST /api/billing/notify/midtrans    → Midtrans's signed notification (JSON); no session, the signature is the key
 *   POST /api/billing/notify/duitku      → Duitku's signed callback (a form, or JSON); the same rules
 *   POST /api/billing/notify/doku        → DOKU's notification (JSON, signed in its headers); the same rules
 *
 * Only with BILLING_MOCK=1 (local runs and the end-to-end workflow):
 *   POST /api/billing/fake/pay { order_id, status?, amount?, forbid_status?, sign_with_server_key? }  → records what the stand-in provider will answer
 *        and returns the signed callback the order's gateway would send, for the test to deliver (for a Duitku
 *        order, form fields; for a DOKU order, the headers and the exact body; sign_with_server_key then signs
 *        with a wrong key).
 */
import { json, fail, readJson, sameOrigin, rateLimit, clientIp } from '../../../server/lib/http.js';
import { getUser } from '../../../server/lib/auth.js';
import { accessFor, accessMode } from '../../../server/lib/entitlements.js';
import { readBilling, provider, providerByName, createCheckout, listOrders, getOrder, orderRow, syncOrder, handleNotification, handleDuitkuNotification, handleDokuNotification, signatureFor, duitkuCallbackSignature } from '../../../server/lib/billing.js';
import { fakeSetStatus, DOKU_WORD } from '../../../server/lib/billing-fake.js';
import { dokuSignature } from '../../../server/lib/hashes.js';
import { cleanTag, setOrderSource } from '../../../server/lib/growth.js';

/* a callback body: Duitku posts a form (application/x-www-form-urlencoded); JSON is read too. null when neither or too large. */
async function readFields(request, limit = 16 * 1024) {
  const ct = request.headers.get('content-type') || '';
  if (/application\/json/i.test(ct)) return readJson(request, limit);
  if (!/application\/x-www-form-urlencoded/i.test(ct)) return null;
  const text = await request.text();
  if (text.length > limit) return null;
  const out = {};
  for (const [k, v] of new URLSearchParams(text)) if (Object.keys(out).length < 40) out[k.slice(0, 60)] = v.slice(0, 500);
  return out;
}

const site = (request, env) => { const o = new URL(request.url).origin; return /^https?:\/\/(localhost|127\.0\.0\.1)/.test(o) ? o : (env.SITE_URL || o); };

export async function onRequestGet({ request, env, params }) {
  if (!env.DB) return fail(503, 'not configured');
  const seg = params.route || [];
  if (seg.join('/') === 'plans') {
    const s = await readBilling(env), pv = provider(env, s), on = s.open && !!pv;
    return json({ ok: true, open: on, mode: accessMode(env, s), launch_at: s.launch_at, grace_days: s.grace_days,
      plans: on ? s.plans.filter(p => p.active).map(p => ({ id: p.id, product: p.product, days: p.days, amount: p.amount })) : [] });
  }
  if (seg[0] !== 'orders' || seg.length > 2) return fail(404, 'unknown route');
  const user = await getUser(request, env);
  if (!user) return fail(401, 'not signed in');
  try {
    if (seg.length === 1) return json({ ok: true, orders: (await listOrders(env, user.id)).map(orderRow) });
    let o = await getOrder(env, seg[1]);
    if (!o || o.user_id !== user.id) return fail(404, 'no such order');
    if (o.status === 'pending' && await rateLimit(env, 'bill:sync:' + o.id, 40, 3600)) o = (await syncOrder(env, o, { site: site(request, env) })).order;
    return json({ ok: true, order: orderRow(o), access: o.status === 'paid' ? await accessFor(env, user) : undefined });
  } catch (e) { return json({ ok: true, orders: [], pending_migration: true }); }   /* before migration 0015 */
}

export async function onRequestPost({ request, env, params }) {
  if (!env.DB) return fail(503, 'not configured');
  const route = (params.route || []).join('/');

  if (route === 'notify/midtrans') {
    if (!(await rateLimit(env, 'bill:n:' + clientIp(request), 600, 600))) return fail(429, 'slow down');
    const r = await handleNotification(env, await readJson(request), { site: site(request, env) });
    return json(r.body, r.status);
  }

  if (route === 'notify/duitku') {
    if (!(await rateLimit(env, 'bill:n:' + clientIp(request), 600, 600))) return fail(429, 'slow down');
    const r = await handleDuitkuNotification(env, await readFields(request), { site: site(request, env) });
    return json(r.body, r.status);
  }

  if (route === 'notify/doku') {
    if (!(await rateLimit(env, 'bill:n:' + clientIp(request), 600, 600))) return fail(429, 'slow down');
    /* the signature covers the body's exact bytes and the path of this address, so both are passed on as received */
    const raw = await request.text(), hd = request.headers;
    if (raw.length > 16 * 1024) return fail(413, 'too large');
    const r = await handleDokuNotification(env, { raw, path: new URL(request.url).pathname,
      headers: { clientId: hd.get('client-id'), requestId: hd.get('request-id'), timestamp: hd.get('request-timestamp'), signature: hd.get('signature') } }, { site: site(request, env) });
    return json(r.body, r.status);
  }

  if (route === 'fake/pay') {
    if (env.BILLING_MOCK !== '1') return fail(404, 'unknown route');
    const b = (await readJson(request)) || {}, o = await getOrder(env, b.order_id), pv = o && providerByName(env, o.provider);
    if (!o || !pv) return fail(404, 'no such order');
    if (pv.name === 'duitku') {
      const status = typeof b.status === 'string' ? b.status : 'settlement', amount = String(Number.isInteger(b.amount) ? b.amount : o.amount);
      await fakeSetStatus(env, o.id, status, amount, b.forbid_status === true);
      return json({ ok: true, form: { merchantCode: pv.code, amount, merchantOrderId: o.id, productDetail: 'Metanoia Labs', additionalParam: '', paymentCode: 'SP',
        resultCode: status === 'settlement' ? '00' : '01', merchantUserId: '', reference: 'DFAKE' + o.id.slice(-10).toUpperCase(), spUserHash: '',
        signature: await duitkuCallbackSignature(pv, amount, o.id, b.sign_with_server_key === true ? 'wrong-' + pv.key : pv.key) } });
    }
    if (pv.name === 'doku') {
      const status = typeof b.status === 'string' ? b.status : 'settlement', amount = Number.isInteger(b.amount) ? b.amount : o.amount;
      await fakeSetStatus(env, o.id, status, String(amount), b.forbid_status === true);
      const body = JSON.stringify({ service: { id: 'QRIS' }, acquirer: { id: 'DOKU' }, channel: { id: 'QRIS' }, order: { invoice_number: o.id, amount },
        transaction: { status: DOKU_WORD[status] || 'FAILED', date: new Date().toISOString(), original_request_id: 'fake-req-' + o.id.slice(-8) } });
      const requestId = crypto.randomUUID(), timestamp = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'), path = '/api/billing/notify/doku';
      return json({ ok: true, doku: { path, body, headers: { 'client-id': pv.clientId, 'request-id': requestId, 'request-timestamp': timestamp,
        signature: await dokuSignature(pv.clientId, b.sign_with_server_key === true ? 'wrong-' + pv.secret : pv.secret, { requestId, timestamp, target: path, body }) } } });
    }
    const status = typeof b.status === 'string' ? b.status : 'settlement', amount = (Number.isInteger(b.amount) ? b.amount : o.amount) + '.00';
    await fakeSetStatus(env, o.id, status, amount, b.forbid_status === true);
    const code = status === 'pending' ? '201' : '200';
    return json({ ok: true, notification: { order_id: o.id, status_code: code, gross_amount: amount, transaction_status: status, fraud_status: 'accept', payment_type: 'qris',
      transaction_id: 'fake-tx-' + o.id.slice(-8), signature_key: await signatureFor(pv, o.id, code, amount, b.sign_with_server_key === true ? pv.key : pv.sig) } });
  }

  if (route !== 'checkout') return fail(404, 'unknown route');
  if (!sameOrigin(request)) return fail(403, 'origin');
  const user = await getUser(request, env);
  if (!user) return fail(401, 'not signed in');
  if (!(await rateLimit(env, 'bill:co:' + user.id, 12, 3600))) return fail(429, 'too many attempts; try again in an hour');
  const body = (await readJson(request)) || {};
  let r;
  try { r = await createCheckout(env, user, String(body.plan || '').slice(0, 40), site(request, env)); }
  catch (e) { console.error('checkout', String(e && e.message || e).slice(0, 200)); return fail(503, 'payments are not configured'); }
  if (!r.ok) return fail(r.status, r.error, r.field ? { field: r.field } : {});
  /* the tag of the link this browser arrived by, if any (docs/25): which post or message led to the order */
  const tag = cleanTag(body.src);
  if (tag) await setOrderSource(env, r.order.id, tag);
  const row = orderRow(r.order);
  return json({ ok: true, order: row, pay_url: row.pay_url }, r.status);
}
