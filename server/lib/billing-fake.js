/**
 * A stand-in for Midtrans, Duitku and DOKU, used only when BILLING_MOCK=1 (local runs and the end-to-end workflow).
 * server/lib/billing.js sends it the same requests it would send to the gateway and gets answers of the
 * same shape, so checkout, the signed callback, the status check and the grant all run for real. The
 * Duitku and DOKU stand-ins also check the signatures of what they receive, as those gateways do.
 * A test "pays" by POSTing to /api/billing/fake/pay, which records the status below; nothing here
 * can be reached on a server without BILLING_MOCK.
 */
import { newId, nowIso } from './http.js';
import { md5Hex, sha256Hex, dokuSignature } from './hashes.js';

export async function fakeSetStatus(env, orderId, status, amount, forbidStatus = false) {
  await env.DB.prepare("INSERT INTO payment_events (id, order_id, provider, kind, status, verified, body, created_at) VALUES (?, ?, 'fake', 'fake', ?, 0, ?, ?)")
    .bind(newId(), orderId, status, JSON.stringify({ gross_amount: amount, forbid: !!forbidStatus }), nowIso()).run();
}

async function lastFake(env, id) {
  const ev = await env.DB.prepare("SELECT status, body FROM payment_events WHERE order_id = ? AND provider = 'fake' ORDER BY created_at DESC, rowid DESC LIMIT 1").bind(id).first();
  if (!ev) return null;
  let amount = '0.00', forbid = false; try { const b = JSON.parse(ev.body); amount = String(b.gross_amount); forbid = !!b.forbid; } catch (e) {}
  return { status: ev.status, amount, forbid };
}

export async function fakeMidtrans(env, path, { method, body }) {
  if (method === 'POST' && path === '/snap/v1/transactions') {
    const id = body && body.transaction_details && body.transaction_details.order_id;
    if (!id || !(body.transaction_details.gross_amount > 0)) return { status: 400, json: { error_messages: ['transaction_details is required'] } };
    return { status: 201, json: { token: 'fake-' + id, redirect_url: (env.SITE_URL_LOCAL || '') + '/purchases?order=' + id + '&fake=1' } };
  }
  const m = /^\/v2\/([^/]+)\/status$/.exec(path);
  if (method === 'GET' && m) {
    const id = decodeURIComponent(m[1]);
    const ev = await lastFake(env, id);
    if (!ev) return { status: 404, json: { status_code: '404', status_message: "Transaction doesn't exist." } };
    const { amount, forbid } = ev;
    if (forbid) return { status: 403, json: { status_code: '403', status_message: 'This key may not read transaction status' } };   /* a key without Core API: Read */
    return { status: 200, json: { status_code: ev.status === 'pending' ? '201' : '200', transaction_status: ev.status, order_id: id, gross_amount: amount, transaction_id: 'fake-tx-' + id.slice(-8), payment_type: 'qris', fraud_status: 'accept' } };
  }
  return { status: 404, json: null };
}

/* Duitku POP. Statuses recorded by /api/billing/fake/pay use Midtrans words; here they become Duitku codes:
   settlement "00", pending "01", anything else "02". An invoice with no recorded payment is waiting ("01"). */
const DUITKU_CODE = { settlement: '00', capture: '00', pending: '01' };
export async function fakeDuitku(env, path, { body, headers }) {
  const code = String(env.DUITKU_MERCHANT_CODE || ''), key = String(env.DUITKU_API_KEY || '');
  if (path === '/api/merchant/createInvoice') {
    const h = headers || {}, ts = h['x-duitku-timestamp'];
    if (h['x-duitku-merchantcode'] !== code || h['x-duitku-signature'] !== await sha256Hex(code + ts + key)) return { status: 401, json: { Message: 'Wrong signature' } };
    if (!body || typeof body.merchantOrderId !== 'string' || !(Number.isInteger(body.paymentAmount) && body.paymentAmount > 0) || !body.callbackUrl || !body.returnUrl)
      return { status: 400, json: { Message: 'Bad request' } };
    if (body.merchantOrderId.length > 50 || String(body.customerVaName || '').length > 20 || /[^\x20-\x7E]/.test(String(body.productDetails || ''))) return { status: 400, json: { Message: 'Invalid field' } };
    const id = body.merchantOrderId;
    return { status: 200, json: { merchantCode: code, reference: 'DFAKE' + id.slice(-10).toUpperCase(), paymentUrl: (env.SITE_URL_LOCAL || 'http://localhost:8788') + '/purchases?order=' + id + '&fake=1', statusCode: '00', statusMessage: 'SUCCESS' } };
  }
  if (path === '/api/merchant/transactionStatus') {
    const id = body && body.merchantOrderId;
    if (!body || body.merchantCode !== code || body.signature !== md5Hex(code + id + key)) return { status: 401, json: { Message: 'Wrong signature' } };
    const ev = await lastFake(env, id);
    if (ev && ev.forbid) return { status: 401, json: { Message: 'Unauthorized' } };
    const st = ev ? DUITKU_CODE[ev.status] || '02' : '01';
    return { status: 200, json: { merchantOrderId: id, reference: 'DFAKE' + String(id).slice(-10).toUpperCase(), amount: ev ? String(Math.round(parseFloat(ev.amount))) : '0', fee: '0.00',
      statusCode: st, statusMessage: st === '00' ? 'SUCCESS' : st === '01' ? 'PROCESS' : 'CANCELED' } };
  }
  return { status: 404, json: null };
}

/* DOKU Checkout (non-SNAP). Recorded statuses become DOKU words: settlement SUCCESS, pending PENDING, expire
   EXPIRED, refund REFUNDED, anything else FAILED. An invoice nobody has tried to pay yet is not found (404). */
export const DOKU_WORD = { settlement: 'SUCCESS', capture: 'SUCCESS', pending: 'PENDING', expire: 'EXPIRED', refund: 'REFUNDED' };
export async function fakeDoku(env, method, path, { text, headers }) {
  const clientId = String(env.DOKU_CLIENT_ID || ''), secret = String(env.DOKU_SECRET_KEY || ''), h = headers || {};
  const want = await dokuSignature(clientId, secret, { requestId: h['Request-Id'], timestamp: h['Request-Timestamp'], target: path, body: text });
  if (h['Client-Id'] !== clientId || h.Signature !== want || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(String(h['Request-Timestamp']))) return { status: 401, json: { error: { code: 'invalid_signature', message: 'Invalid Header Signature' } } };
  if (method === 'POST' && path === '/checkout/v1/payment') {
    let b = null; try { b = JSON.parse(text); } catch (e) {}
    const o = b && b.order, items = (o && o.line_items) || [];
    if (!o || typeof o.invoice_number !== 'string' || o.invoice_number.length > 64 || !(Number.isInteger(o.amount) && o.amount > 0) || !b.payment || !(b.payment.payment_due_date > 0)
      || items.reduce((t, i) => t + i.price * i.quantity, 0) !== o.amount || items.some(i => /[^A-Za-z0-9 .,\-]/.test(String(i.name || ''))))
      return { status: 400, json: { error: { code: 'invalid_parameter', message: 'Invalid request' } } };
    const id = o.invoice_number;
    return { status: 200, json: { message: ['SUCCESS'], response: { order: { amount: String(o.amount), invoice_number: id, currency: 'IDR' },
      payment: { payment_due_date: b.payment.payment_due_date, token_id: 'fake-token-' + id.slice(-10), url: (env.SITE_URL_LOCAL || 'http://localhost:8788') + '/purchases?order=' + id + '&fake=1', expired_date: '20991231235959' } } } };
  }
  const m = /^\/orders\/v1\/status\/([^/]+)$/.exec(path);
  if (method === 'GET' && m) {
    const id = decodeURIComponent(m[1]), ev = await lastFake(env, id);
    if (ev && ev.forbid) return { status: 401, json: { error: { code: 'unauthorized', message: 'Unauthorized' } } };
    if (!ev) return { status: 404, json: { error: { code: 'data_not_found', message: 'Transaction not found' } } };
    return { status: 200, json: { order: { invoice_number: id, amount: Math.round(parseFloat(ev.amount)) }, transaction: { status: DOKU_WORD[ev.status] || 'FAILED', date: nowIso(), original_request_id: 'fake-req-' + id.slice(-8) },
      service: { id: 'QRIS' }, acquirer: { id: 'DOKU' }, channel: { id: 'QRIS' } } };
  }
  return { status: 404, json: null };
}
