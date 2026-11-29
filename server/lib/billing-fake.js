/**
 * A stand-in for Midtrans, used only when BILLING_MOCK=1 (local runs and the end-to-end workflow).
 * server/lib/billing.js sends it the same requests it would send to Midtrans and gets answers of the
 * same shape, so checkout, the signed notification, the status check and the grant all run for real.
 * A test "pays" by POSTing to /api/billing/fake/pay, which records the status below; nothing here
 * can be reached on a server without BILLING_MOCK.
 */
import { newId, nowIso } from './http.js';

export async function fakeSetStatus(env, orderId, status, amount, forbidStatus = false) {
  await env.DB.prepare("INSERT INTO payment_events (id, order_id, provider, kind, status, verified, body, created_at) VALUES (?, ?, 'fake', 'fake', ?, 0, ?, ?)")
    .bind(newId(), orderId, status, JSON.stringify({ gross_amount: amount, forbid: !!forbidStatus }), nowIso()).run();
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
    const ev = await env.DB.prepare("SELECT status, body FROM payment_events WHERE order_id = ? AND provider = 'fake' ORDER BY created_at DESC, rowid DESC LIMIT 1").bind(id).first();
    if (!ev) return { status: 404, json: { status_code: '404', status_message: "Transaction doesn't exist." } };
    let amount = '0.00', forbid = false; try { const b = JSON.parse(ev.body); amount = String(b.gross_amount); forbid = !!b.forbid; } catch (e) {}
    if (forbid) return { status: 403, json: { status_code: '403', status_message: 'This key may not read transaction status' } };   /* a key without Core API: Read */
    return { status: 200, json: { status_code: ev.status === 'pending' ? '201' : '200', transaction_status: ev.status, order_id: id, gross_amount: amount, transaction_id: 'fake-tx-' + id.slice(-8), payment_type: 'qris', fraud_status: 'accept' } };
  }
  return { status: 404, json: null };
}
