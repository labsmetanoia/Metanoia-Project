/* End-to-end checks of paid membership (server/lib/billing.js) against a server that runs the Functions
   with a D1 database and BILLING_MOCK=1 plus MIDTRANS_SERVER_KEY, DUITKU_MERCHANT_CODE, DUITKU_API_KEY,
   DOKU_CLIENT_ID and DOKU_SECRET_KEY in .dev.vars, so the gateway calls are answered by server/lib/billing-fake.js. Run after `node scripts/qa/api.js`, or alone:

     python3 scripts/qa/reset-limits.py && D1_SQLITE=<local .sqlite> node scripts/qa/billing.js

   Covers: prices and the checkout switch, an order and its payment page, the signed notification (wrong
   signature, wrong amount, replay), the pass a payment opens and a renewal stacking after it, the launch of
   paid access with the grace for existing members, admins, the lesson lock, a pass for one product, a
   refund, an order settled by hand, and the daily mail run. Then the same path on Duitku: the gateway switch,
   its payment page, its form callback (signature, amount, replay), its status check, expiry and a refund
   recorded by hand, and on DOKU (notifications signed in their headers over the exact body). It restores the
   settings it found. */
const B = process.env.BASE || 'http://localhost:8788';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'local-admin-token';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@example.test';
const stamp = Date.now().toString(36);
const crypto = require('crypto'), { execFileSync } = require('child_process');
const sql = (q, args = []) => execFileSync('python3', ['-c', 'import sqlite3,sys,json\nc=sqlite3.connect(sys.argv[1],timeout=10)\nc.execute(sys.argv[2],json.loads(sys.argv[3]))\nc.commit()', process.env.D1_SQLITE, q, JSON.stringify(args)]);
const sqlGet = (q, args = []) => String(execFileSync('python3', ['-c', 'import sqlite3,sys,json\nc=sqlite3.connect(sys.argv[1],timeout=10)\nr=c.execute(sys.argv[2],json.loads(sys.argv[3])).fetchone()\nprint("" if r is None else r[0])', process.env.D1_SQLITE, q, JSON.stringify(args)])).trim();
let pass = 0, failN = 0;
const ok = (cond, label, detail) => { if (cond) { pass++; } else { failN++; console.log('FAIL', label, detail === undefined ? '' : JSON.stringify(detail).slice(0, 400)); } };

function client() {
  let jar = '';
  return async function call(method, path, body, headers = {}) {
    const h = { ...headers }; if (jar) h.cookie = jar;
    if (body !== undefined) h['content-type'] = 'application/json';
    if (method !== 'GET' && !('origin' in h)) h.origin = B;
    if (h.origin === null) delete h.origin;
    const r = await fetch(B + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' });
    const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
    for (const c of sc) { const m = /^mt_session=([^;]*)/.exec(c); if (m) jar = m[1] ? 'mt_session=' + m[1] : ''; }
    const text = await r.text(); let j = null; try { j = JSON.parse(text); } catch (e) {}
    return { status: r.status, j, text, headers: r.headers };
  };
}
const admin = (method, path, body) => client()(method, path, body, { authorization: 'Bearer ' + ADMIN_TOKEN });
const days = iso => (Date.parse(iso) - Date.now()) / 86400000;
const LESSON = p => `/data/lms/${p}/lessons/2.1.json`;

(async () => {
  const anon = client();
  let r = await admin('GET', '/api/admin/billing');
  ok(r.status === 200 && r.j.settings && r.j.settings.plans.length === 18, 'the owner sees settings with eighteen passes', r.j && r.j.settings && r.j.settings.plans.length);
  if (!(r.j && r.j.provider)) { console.log('no payment provider on this server (set BILLING_MOCK=1 and MIDTRANS_SERVER_KEY in .dev.vars); billing checks skipped'); process.exit(0); }
  ok(r.j.provider.environment === 'test double', 'the stand-in provider is in use', r.j.provider);
  const before = { open: r.j.settings.open, launch_at: r.j.settings.launch_at, grace_days: r.j.settings.grace_days, provider: r.j.settings.provider || 'auto', plans: r.j.settings.plans.map(p => ({ id: p.id, amount: p.amount, active: p.active })) };
  const restore = () => admin('POST', '/api/admin/billing', { launch_at: null }).then(() => admin('POST', '/api/admin/billing', before.launch_at ? before : { ...before, launch_at: null }));
  try {
    await admin('POST', '/api/admin/billing', { launch_at: null });
    await admin('POST', '/api/admin/billing', { open: false, grace_days: 14, provider: 'auto', plans: [{ id: 'all-30', amount: 99000, active: true }, { id: 'the-map-30', amount: 39000, active: true }] });

    /* ── the guard, prices, the switch ── */
    r = await anon('GET', '/api/admin/billing'); ok(r.status === 401, 'settings need an admin', r.status);
    r = await anon('GET', '/api/billing/plans'); ok(r.status === 200 && r.j.open === false && r.j.plans.length === 0 && r.j.mode === 'beta', 'no prices are shown while the checkout is closed', r.j);
    r = await admin('POST', '/api/admin/billing', { plans: [{ id: 'all-30', amount: 12.5 }] }); ok(r.status === 400 && r.j.field === 'plans', 'a price must be whole rupiah', r.j);
    r = await admin('POST', '/api/admin/billing', { plans: [{ id: 'nope-30', amount: 50000 }] }); ok(r.status === 400, 'an unknown pass is refused', r.j);
    r = await admin('POST', '/api/admin/billing', { launch_at: new Date(Date.now() + 86400000).toISOString() }); ok(r.status === 200 && r.j.mode === 'beta' && r.j.ready.launch_set, 'a start date can be set before passes are on sale', r.j && r.j.mode);
    r = await admin('POST', '/api/admin/billing', { launch_at: 'tomorrow-ish' }); ok(r.status === 400 && r.j.field === 'launch_at', 'a start date must be a date', r.j);
    await admin('POST', '/api/admin/billing', { launch_at: null });

    const A = client(), Bm = client(), pw = 'correct horse battery';
    const mail = n => `bill-${n}+${stamp}@example.test`;
    r = await A('POST', '/api/auth/register', { name: 'Bill A', email: mail('a'), password: pw, terms: true, locale: 'id' }); ok(r.status === 201, 'member A registers', r.j);
    r = await Bm('POST', '/api/auth/register', { name: 'Bill B', email: mail('b'), password: pw, terms: true }); ok(r.status === 201, 'member B registers', r.j);
    r = await anon('POST', '/api/billing/checkout', { plan: 'all-30' }); ok(r.status === 401, 'checkout needs a session', r.status);
    r = await A('POST', '/api/billing/checkout', { plan: 'all-30' }); ok(r.status === 409, 'checkout is refused while it is closed', r.j);
    r = await admin('POST', '/api/admin/billing', { open: true, plans: [{ id: 'the-compass-365', active: false }] });
    ok(r.status === 200 && r.j.settings.open === true && r.j.ready.checkout_open, 'the owner opens the checkout', r.j && r.j.ready);
    r = await anon('GET', '/api/billing/plans');
    ok(r.j.open === true && r.j.plans.length === 17 && r.j.plans.find(p => p.id === 'all-30').amount === 99000 && !r.j.plans.find(p => p.id === 'the-compass-365'), 'prices are public once it is open, without the pass taken off sale', r.j && r.j.plans.length);

    /* ── an order and its payment page ── */
    r = await A('POST', '/api/billing/checkout', { plan: 'all-30' }, { origin: 'https://evil.example' }); ok(r.status === 403, 'cross-origin checkout is refused', r.status);
    r = await A('POST', '/api/billing/checkout', { plan: 'the-compass-365' }); ok(r.status === 400 && r.j.field === 'plan', 'a pass off sale cannot be bought', r.j);
    r = await A('POST', '/api/billing/checkout', { plan: 'all-30' });
    ok(r.status === 201 && r.j.order.status === 'pending' && r.j.order.amount === 99000 && /order=mtn-/.test(r.j.pay_url || ''), 'checkout creates an order with a payment page', r.j);
    const o1 = r.j.order.id;
    r = await A('POST', '/api/billing/checkout', { plan: 'all-30' }); ok(r.status === 200 && r.j.order.id === o1, 'a second press returns the same order', r.j && r.j.order);
    r = await Bm('GET', '/api/billing/orders/' + o1); ok(r.status === 404, "another member cannot read the order", r.status);
    r = await A('GET', '/api/billing/orders/' + o1); ok(r.status === 200 && r.j.order.status === 'pending', 'the order waits for payment', r.j);
    r = await admin('POST', `/api/admin/billing/orders/${o1}/sync`, {});
    ok(r.status === 200 && r.j.asked === false && r.j.reply && r.j.reply.gateway === 'Midtrans' && r.j.reply.http === 404 && r.j.reply.answer === null, 'asking the gateway about an unpaid order says it gave no status', r.j);
    r = await A('GET', '/api/auth/me'); ok(r.j.access.mode === 'beta' && !r.j.access.grants.some(g => g.plan === 'member'), 'no pass before payment', r.j.access.grants);

    /* ── the notification: signature, amount, replay ── */
    r = await anon('POST', '/api/billing/notify/midtrans', { order_id: o1, status_code: '200', gross_amount: '99000.00', transaction_status: 'settlement', signature_key: 'a'.repeat(128) });
    ok(r.status === 403, 'a notification with a wrong signature is refused', r.status);
    r = await anon('POST', '/api/billing/notify/midtrans', { hello: 1 }); ok(r.status === 400, 'a body that is not a notification is refused', r.status);
    /* the dashboard's test button: an order that is not ours is acknowledged and nothing is done, whatever its signature */
    r = await anon('POST', '/api/billing/notify/midtrans', { order_id: 'payment_notif_test_' + stamp, status_code: '200', gross_amount: '105000.00', transaction_status: 'settlement', signature_key: 'b'.repeat(128) });
    ok(r.status === 200 && r.j.ignored === true && r.j.verified === false, "a test notification for an order that is not ours is acknowledged", r.j);
    r = await admin('GET', '/api/admin/billing'); ok(r.j.last_notification && r.j.last_notification.http === 200 && /not one of our orders/.test(r.j.last_notification.outcome) && r.j.last_notification.order === 'payment_notif_test_' + stamp, 'the owner sees what became of the last notification', r.j.last_notification);
    r = await A('GET', '/api/billing/orders/' + o1); ok(r.j.order.status === 'pending', 'the forged notification changed nothing', r.j.order);
    /* since 28 October 2026 Midtrans signs with the Signature Secret Key: a signature made with the server key is not enough */
    r = await anon('POST', '/api/billing/fake/pay', { order_id: o1, status: 'pending', sign_with_server_key: true });
    r = await anon('POST', '/api/billing/notify/midtrans', r.j.notification); ok(r.status === 403, 'a notification signed with the server key instead of the signature key is refused', r.status);
    r = await admin('GET', '/api/admin/billing'); ok(r.j.ready.signature_key === true && r.j.ready.env_known === true && r.j.trouble.refused_notifications_7d >= 2, 'the owner sees the keys in place and the refused notifications', [r.j.ready, r.j.trouble]);
    /* underpaid: the provider reports a smaller amount than the order */
    r = await anon('POST', '/api/billing/fake/pay', { order_id: o1, amount: 1000 }); const under = r.j.notification;
    r = await anon('POST', '/api/billing/notify/midtrans', under);
    ok(r.status === 200 && r.j.status === 'failed', 'a payment of the wrong amount opens nothing', r.j);
    r = await A('GET', '/api/auth/me'); ok(!r.j.access.grants.some(g => g.plan === 'member'), 'still no pass', r.j.access.grants);
    /* a proper payment */
    r = await A('POST', '/api/billing/checkout', { plan: 'all-30' }); const o2 = r.j.order.id; ok(r.status === 201 && o2 !== o1, 'a fresh order after the failed one', r.j);
    r = await anon('POST', '/api/billing/fake/pay', { order_id: o2, status: 'pending' }); r = await anon('POST', '/api/billing/notify/midtrans', r.j.notification);
    ok(r.status === 200 && r.j.status === 'pending', 'a "waiting" notification leaves the order waiting', r.j);
    r = await anon('POST', '/api/billing/fake/pay', { order_id: o2 }); const paidNote = r.j.notification;
    r = await anon('POST', '/api/billing/notify/midtrans', paidNote); ok(r.status === 200 && r.j.status === 'paid', 'the signed notification settles the order', r.j);
    r = await A('GET', '/api/auth/me');
    const g1 = r.j.access.grants.filter(g => g.plan === 'member');
    ok(g1.length === 1 && g1[0].product === 'all' && g1[0].source === 'order:' + o2 && Math.abs(days(g1[0].ends_at) - 30) < 0.01, 'the payment opened one 30-day pass for everything', g1);
    r = await anon('POST', '/api/billing/notify/midtrans', paidNote); ok(r.status === 200, 'a repeated notification is acknowledged', r.j);
    r = await A('GET', '/api/auth/me'); ok(r.j.access.grants.filter(g => g.plan === 'member').length === 1, 'and does not open a second pass', r.j.access.grants.length);
    r = await A('GET', '/api/billing/orders'); ok(r.j.orders.find(o => o.id === o2).status === 'paid' && r.j.orders.find(o => o.id === o2).method === 'qris' && r.j.orders.find(o => o.id === o2).pay_url === null, 'the order list shows it paid by QRIS', r.j.orders);
    r = await A('GET', '/api/account/export'); ok(r.j.orders && r.j.orders.some(o => o.id === o2 && o.amount === 99000), 'orders are in the account export', r.j.orders);
    /* renewing early: the new days follow the old ones */
    r = await A('POST', '/api/billing/checkout', { plan: 'all-30' }); const o3 = r.j.order.id;
    r = await anon('POST', '/api/billing/fake/pay', { order_id: o3 }); await anon('POST', '/api/billing/notify/midtrans', r.j.notification);
    r = await admin('GET', '/api/admin/entitlements?user=' + encodeURIComponent(mail('a')));
    const ends = r.j.entitlements.filter(e => e.plan === 'member').map(e => days(e.ends_at)).sort((x, y) => x - y);
    ok(ends.length === 2 && Math.abs(ends[1] - 60) < 0.01, 'a renewal starts where the first pass ends', ends);
    /* a key that may not read statuses (no Core API: Read): the signed notification itself settles the order */
    r = await A('POST', '/api/billing/checkout', { plan: 'the-map-30' }); const of = r.j.order.id;
    r = await anon('POST', '/api/billing/fake/pay', { order_id: of, forbid_status: true }); const nf = r.j.notification;
    r = await A('GET', '/api/billing/orders/' + of); ok(r.j.order.status === 'pending', 'when the status cannot be read the order waits', r.j.order);
    r = await anon('POST', '/api/billing/notify/midtrans', nf); ok(r.status === 200 && r.j.status === 'paid', 'and the signed notification settles it', r.j);
    r = await admin('GET', '/api/admin/billing'); ok(r.j.trouble.status_denied_7d >= 1, 'the owner is told that status requests were refused', r.j.trouble);
    /* without a notification: the return page asks the provider */
    r = await Bm('POST', '/api/billing/checkout', { plan: 'the-map-30' }); const ob = r.j.order.id; ok(r.j.order.amount === 39000, 'a pass for one product', r.j.order);
    await anon('POST', '/api/billing/fake/pay', { order_id: ob });
    r = await Bm('GET', '/api/billing/orders/' + ob); ok(r.j.order.status === 'paid' && r.j.access && r.j.access.products['the-map'], 'reading the order settles it when the notification never came', r.j.order);

    /* ── the same path on Duitku ── */
    r = await admin('GET', '/api/admin/billing');
    const dk = (r.j.providers || []).find(p => p.name === 'duitku');
    ok(r.j.provider.name === 'midtrans' && r.j.settings.provider === 'auto' && dk && /\/api\/billing\/notify\/duitku$/.test(dk.notify_url), 'the owner sees both gateways, Midtrans in use on automatic', r.j.providers);
    if (!(dk && dk.configured)) {
      ok(!process.env.CI, 'the Duitku keys are set in this run (DUITKU_MERCHANT_CODE, DUITKU_API_KEY)', dk);
      console.log('no Duitku keys on this server; Duitku checks skipped');
    } else {
      const form = (f) => fetch(B + '/api/billing/notify/duitku', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(f) })
        .then(async x => ({ status: x.status, j: await x.json().catch(() => null) }));
      const D = client();
      r = await admin('POST', '/api/admin/billing', { provider: 'paypal' }); ok(r.status === 400 && r.j.field === 'provider', 'an unknown gateway is refused', r.j);
      r = await D('POST', '/api/auth/register', { name: 'Bill Dewi Ayu Kusumawardhani', email: mail('d'), password: pw, terms: true, locale: 'id' }); ok(r.status === 201, 'member D registers', r.j);
      r = await D('POST', '/api/billing/checkout', { plan: 'the-route-30' }); const om0 = r.j.order.id; ok(r.status === 201, 'an order opened on Midtrans before the switch', r.j);
      r = await admin('POST', '/api/admin/billing', { provider: 'duitku' });
      ok(r.status === 200 && r.j.settings.provider === 'duitku' && r.j.provider.name === 'duitku' && r.j.notify_url.endsWith('/api/billing/notify/duitku') && r.j.ready.provider, 'the owner switches new checkouts to Duitku', r.j && [r.j.settings && r.j.settings.provider, r.j.provider]);
      r = await admin('GET', '/api/admin/audit?limit=5'); ok(r.j.audit && r.j.audit.some(a => a.action === 'billing.settings' && /"provider":"duitku"/.test(JSON.stringify(a))), 'the switch is in the audit trail', r.j.audit && r.j.audit.slice(0, 2));
      r = await anon('GET', '/api/billing/plans'); ok(r.j.open === true && r.j.plans.length === 17, 'the passes stay on sale through the switch', r.j && r.j.plans.length);
      r = await D('POST', '/api/billing/checkout', { plan: 'the-route-30' });
      ok(r.status === 201 && r.j.order.id !== om0 && /order=mtn-/.test(r.j.pay_url || ''), 'the same pass after the switch opens a new order on Duitku, not the Midtrans one', r.j);
      const d1 = r.j.order.id;
      if (process.env.D1_SQLITE) {
        ok(sqlGet('SELECT provider FROM orders WHERE id = ?', [d1]) === 'duitku' && /^DFAKE/.test(sqlGet('SELECT provider_ref FROM orders WHERE id = ?', [d1])), 'the order is kept with Duitku and its reference', sqlGet("SELECT provider || ' ' || COALESCE(provider_ref, '') FROM orders WHERE id = ?", [d1]));
        ok(sqlGet('SELECT provider FROM orders WHERE id = ?', [om0]) === 'midtrans', 'the earlier order stays with Midtrans', om0);
      }
      r = await D('GET', '/api/billing/orders/' + d1); ok(r.status === 200 && r.j.order.status === 'pending', 'the Duitku order waits for payment (Duitku answers 01)', r.j.order);
      /* the callback: a form, signed with MD5 */
      r = await anon('POST', '/api/billing/fake/pay', { order_id: d1, sign_with_server_key: true }); const badForm = r.j.form;
      ok(badForm && badForm.merchantOrderId === d1 && badForm.resultCode === '00', 'the stand-in gives the callback Duitku would send', badForm);
      r = await form(badForm); ok(r.status === 403 && r.j.error === 'signature', 'a Duitku callback with a wrong signature is refused', r);
      r = await form({ ...badForm, merchantCode: 'DX0000' }); ok(r.status === 403, 'and one from another merchant code', r.status);
      r = await anon('POST', '/api/billing/fake/pay', { order_id: d1, status: 'pending' });   /* the stand-in stops reporting it paid */
      r = await form({ hello: '1' }); ok(r.status === 400, 'a form that is not a callback is refused', r.status);
      r = await form({ merchantCode: 'DX', amount: '1000', merchantOrderId: 'test-' + stamp, resultCode: '00', signature: 'c'.repeat(32) }); ok(r.status === 200 && r.j.ignored === true, 'a callback for an order that is not ours is acknowledged and nothing is done', r.j);
      r = await fetch(B + '/api/billing/notify/duitku', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: 'x' }).then(x => x.status); ok(r === 400, 'a body that is neither a form nor JSON is refused', r);
      r = await D('GET', '/api/billing/orders/' + d1); ok(r.j.order.status === 'pending', 'the refused callbacks changed nothing', r.j.order);
      r = await anon('POST', '/api/billing/fake/pay', { order_id: d1, status: 'pending' }); r = await form(r.j.form); ok(r.status === 200 && r.j.status === 'pending', 'a "waiting" callback leaves the order waiting', r.j);
      /* a Midtrans notification cannot settle a Duitku order */
      r = await anon('POST', '/api/billing/notify/midtrans', { order_id: d1, status_code: '200', gross_amount: '39000.00', transaction_status: 'settlement', signature_key: 'd'.repeat(128) }); ok(r.status === 200 && r.j.ignored === true, 'a Midtrans notification for a Duitku order is ignored', r.j);
      r = await anon('POST', '/api/billing/fake/pay', { order_id: d1 }); const good = r.j.form;
      r = await form(good); ok(r.status === 200 && r.j.status === 'paid', 'the signed Duitku callback settles the order', r.j);
      r = await D('GET', '/api/auth/me'); let gd = r.j.access.grants.filter(g => g.plan === 'member');
      ok(gd.length === 1 && gd[0].product === 'the-route' && gd[0].source === 'order:' + d1 && Math.abs(days(gd[0].ends_at) - 30) < 0.01, 'the payment opened a 30-day pass for The Route', gd);
      r = await form(good); ok(r.status === 200 && r.j.status === 'paid', 'a repeated callback is acknowledged', r.j);
      r = await D('GET', '/api/auth/me'); ok(r.j.access.grants.filter(g => g.plan === 'member').length === 1, 'and opens no second pass', r.j.access.grants);
      r = await D('GET', '/api/billing/orders'); const row = r.j.orders.find(o => o.id === d1); ok(row && row.status === 'paid' && row.method === 'SP' && row.pay_url === null, "the order list shows it paid, with Duitku's method code", row);
      r = await admin('GET', '/api/admin/billing'); ok(r.j.last_notification && r.j.last_notification.provider === 'duitku' && r.j.last_notification.order === d1 && r.j.trouble.refused_notifications_7d >= 1, 'the owner sees the last Duitku callback and the refused ones', [r.j.last_notification, r.j.trouble]);
      /* JSON is read too, and the wrong amount opens nothing */
      r = await D('POST', '/api/billing/checkout', { plan: 'the-pack-30' }); const d2 = r.j.order.id;
      r = await anon('POST', '/api/billing/fake/pay', { order_id: d2, amount: 1000 }); r = await anon('POST', '/api/billing/notify/duitku', r.j.form);
      ok(r.status === 200 && r.j.status === 'failed', 'a Duitku payment of the wrong amount opens nothing (a JSON callback is read as well)', r.j);
      /* a status request refused: the signed callback decides */
      r = await D('POST', '/api/billing/checkout', { plan: 'the-pack-30' }); const d3 = r.j.order.id;
      r = await anon('POST', '/api/billing/fake/pay', { order_id: d3, forbid_status: true }); const fForm = r.j.form;
      r = await D('GET', '/api/billing/orders/' + d3); ok(r.j.order.status === 'pending', 'when Duitku refuses the status request the order waits', r.j.order);
      r = await form(fForm); ok(r.status === 200 && r.j.status === 'paid', 'and the signed callback settles it', r.j);
      r = await admin('GET', '/api/admin/billing'); ok(r.j.trouble.status_denied_7d >= 2, 'the owner is told Duitku refused a status request', r.j.trouble);
      /* no callback at all: the return page asks Duitku */
      r = await D('POST', '/api/billing/checkout', { plan: 'the-rope-30' }); const d4 = r.j.order.id;
      await anon('POST', '/api/billing/fake/pay', { order_id: d4 });
      r = await D('GET', '/api/billing/orders/' + d4); ok(r.j.order.status === 'paid' && r.j.access && r.j.access.products['the-rope'], 'reading a Duitku order settles it when the callback never came', r.j.order);
      /* cancelled on Duitku: the order waits until its window closes, then expires */
      r = await D('POST', '/api/billing/checkout', { plan: 'the-compass-30' }); const d5 = r.j.order.id;
      await anon('POST', '/api/billing/fake/pay', { order_id: d5, status: 'cancel' });
      r = await D('GET', '/api/billing/orders/' + d5); ok(r.j.order.status === 'pending', 'a cancelled Duitku payment does not shut the member out while the window is open', r.j.order);
      if (process.env.D1_SQLITE) {
        sql('UPDATE orders SET expires_at = ? WHERE id = ?', [new Date(Date.now() - 60000).toISOString(), d5]);
        r = await D('GET', '/api/billing/orders/' + d5); ok(r.j.order.status === 'expired', 'and expires once the window has closed', r.j.order);
      }
      /* a refund made in the Duitku dashboard, recorded by the owner */
      r = await admin('POST', `/api/admin/billing/orders/${d2}/mark-refunded`, { note: 'x' }); ok(r.status === 409, 'only a paid order can be marked refunded', r.status);
      r = await anon('POST', `/api/admin/billing/orders/${d1}/mark-refunded`, { note: 'x' }); ok(r.status === 401, 'recording a refund needs an admin', r.status);
      r = await admin('POST', `/api/admin/billing/orders/${d1}/mark-refunded`, { note: 'refunded in the Duitku dashboard' }); ok(r.status === 200 && r.j.order.status === 'refunded' && r.j.changed, 'the owner records the refund', r.j);
      r = await D('GET', '/api/auth/me'); gd = r.j.access.grants.filter(g => g.plan === 'member' && g.product === 'the-route'); ok(gd.length === 0, 'which withdraws the pass it bought', r.j.access.grants);
      r = await admin('GET', '/api/admin/audit?limit=10'); ok(r.j.audit && r.j.audit.some(a => a.action === 'orders.mark-refunded'), 'and is in the audit trail', r.j.audit && r.j.audit.map(a => a.action).slice(0, 5));
      /* the Midtrans order opened before the switch still settles on Midtrans */
      r = await anon('POST', '/api/billing/fake/pay', { order_id: om0 }); r = await anon('POST', '/api/billing/notify/midtrans', r.j.notification); ok(r.status === 200 && r.j.status === 'paid', 'an order opened before the switch still settles on its own gateway', r.j);
      r = await admin('POST', '/api/admin/billing', { provider: 'auto' }); ok(r.status === 200 && r.j.provider.name === 'midtrans', 'back to automatic: Midtrans again', r.j && r.j.provider);
    }

    /* ── and on DOKU: JSON notifications signed in their headers ── */
    r = await admin('GET', '/api/admin/billing');
    const dq = (r.j.providers || []).find(p => p.name === 'doku');
    ok(dq && dq.label === 'DOKU' && /\/api\/billing\/notify\/doku$/.test(dq.notify_url), 'the owner sees DOKU among the gateways', r.j.providers);
    if (!(dq && dq.configured)) {
      ok(!process.env.CI, 'the DOKU keys are set in this run (DOKU_CLIENT_ID, DOKU_SECRET_KEY)', dq);
      console.log('no DOKU keys on this server; DOKU checks skipped');
    } else {
      const send = (d, over = {}) => fetch(B + (over.path || d.path), { method: 'POST', headers: { 'content-type': 'application/json', ...d.headers, ...(over.headers || {}) }, body: over.body === undefined ? d.body : over.body })
        .then(async x => ({ status: x.status, j: await x.json().catch(() => null) }));
      const pay = async (order_id, extra = {}) => (await anon('POST', '/api/billing/fake/pay', { order_id, ...extra })).j.doku;
      const E = client();
      r = await E('POST', '/api/auth/register', { name: 'Bill Éka · Ø', email: mail('e'), password: pw, terms: true }); ok(r.status === 201, 'member E registers', r.j);
      r = await admin('POST', '/api/admin/billing', { provider: 'doku' });
      ok(r.status === 200 && r.j.settings.provider === 'doku' && r.j.provider.name === 'doku' && r.j.provider.label === 'DOKU' && r.j.notify_url.endsWith('/api/billing/notify/doku'), 'the owner switches new checkouts to DOKU', r.j && [r.j.settings && r.j.settings.provider, r.j.provider]);
      r = await E('POST', '/api/billing/checkout', { plan: 'the-route-30' });
      ok(r.status === 201 && r.j.order.status === 'pending' && /order=mtn-/.test(r.j.pay_url || ''), 'checkout opens a DOKU payment page (the stand-in accepted the signed request)', r.j);
      const k1 = r.j.order.id;
      r = await E('POST', '/api/billing/checkout', { plan: 'the-route-30' }); ok(r.status === 200 && r.j.order.id === k1, 'a second press returns the same DOKU order', r.j && r.j.order);
      if (process.env.D1_SQLITE) ok(sqlGet('SELECT provider FROM orders WHERE id = ?', [k1]) === 'doku' && /^fake-token-/.test(sqlGet('SELECT provider_ref FROM orders WHERE id = ?', [k1])), 'the order is kept with DOKU and its token', k1);
      r = await E('GET', '/api/billing/orders/' + k1); ok(r.j.order.status === 'pending', 'the DOKU order waits (DOKU does not know the invoice yet)', r.j.order);
      r = await admin('POST', `/api/admin/billing/orders/${k1}/sync`, {});
      ok(r.status === 200 && r.j.asked === false && r.j.reply && r.j.reply.gateway === 'DOKU' && r.j.reply.http === 404 && r.j.reply.answer === null && /not found/i.test(r.j.reply.message || ''), 'asking DOKU about it tells the owner DOKU gave no status, and why', r.j);
      /* the notification: headers, exact body, path */
      const bad = await pay(k1, { status: 'pending', sign_with_server_key: true });
      ok(bad && bad.path === '/api/billing/notify/doku' && /^HMACSHA256=/.test(bad.headers.signature) && JSON.parse(bad.body).order.invoice_number === k1, 'the stand-in gives the notification DOKU would send', bad && bad.headers);
      r = await send(bad); ok(r.status === 403 && r.j.error === 'signature', 'a DOKU notification signed with a wrong secret is refused', r);
      const okPending = await pay(k1, { status: 'pending' });
      r = await send(okPending, { headers: { 'client-id': 'BRN-other' } }); ok(r.status === 403, 'and one from another Client ID', r.status);
      r = await send(okPending, { body: okPending.body.replace('"PENDING"', '"SUCCESS"') }); ok(r.status === 403, 'and one whose body was changed after signing', r.status);
      r = await send(okPending, { headers: { 'request-timestamp': '2020-01-01T00:00:00Z' } }); ok(r.status === 403, 'and one whose timestamp header was changed', r.status);
      r = await send(okPending, { body: '{"hello":1}' }); ok(r.status === 400, 'a body that is not a notification is refused', r.status);
      r = await send(okPending, { headers: { signature: '' } }); ok(r.status === 400, 'and one without a signature header', r.status);
      r = await send({ path: '/api/billing/notify/doku', headers: { ...okPending.headers }, body: JSON.stringify({ order: { invoice_number: 'INV-test-' + stamp, amount: 1000 }, transaction: { status: 'SUCCESS' } }) });
      ok(r.status === 200 && r.j.ignored === true && r.j.verified === false, 'a notification for an order that is not ours is acknowledged and nothing is done', r.j);
      r = await E('GET', '/api/billing/orders/' + k1); ok(r.j.order.status === 'pending', 'the refused notifications changed nothing', r.j.order);
      r = await send(okPending); ok(r.status === 200 && r.j.status === 'pending', 'a signed "waiting" notification leaves the order waiting', r.j);
      const good = await pay(k1);
      r = await send(good); ok(r.status === 200 && r.j.status === 'paid', 'the signed DOKU notification settles the order', r.j);
      r = await E('GET', '/api/auth/me'); let ge = r.j.access.grants.filter(g => g.plan === 'member');
      ok(ge.length === 1 && ge[0].product === 'the-route' && ge[0].source === 'order:' + k1 && Math.abs(days(ge[0].ends_at) - 30) < 0.01, 'the payment opened a 30-day pass for The Route', ge);
      r = await send(good); ok(r.status === 200 && r.j.status === 'paid', 'a repeated notification is acknowledged', r.j);
      r = await E('GET', '/api/auth/me'); ok(r.j.access.grants.filter(g => g.plan === 'member').length === 1, 'and opens no second pass', r.j.access.grants);
      r = await E('GET', '/api/billing/orders'); const rw = r.j.orders.find(o => o.id === k1); ok(rw && rw.status === 'paid' && rw.method === 'qris' && rw.pay_url === null, 'the order list shows it paid by QRIS', rw);
      r = await admin('GET', '/api/admin/billing'); ok(r.j.last_notification && r.j.last_notification.provider === 'doku' && r.j.last_notification.order === k1, 'the owner sees the last DOKU notification', r.j.last_notification);
      /* the wrong amount opens nothing */
      r = await E('POST', '/api/billing/checkout', { plan: 'the-pack-30' }); const k2 = r.j.order.id;
      r = await send(await pay(k2, { amount: 1000 })); ok(r.status === 200 && r.j.status === 'failed', 'a DOKU payment of the wrong amount opens nothing', r.j);
      /* DOKU refuses the status question: the signed notification decides */
      r = await E('POST', '/api/billing/checkout', { plan: 'the-pack-30' }); const k3 = r.j.order.id; ok(k3 !== k2, 'a fresh order after the failed one', k3);
      const kf = await pay(k3, { forbid_status: true });
      r = await E('GET', '/api/billing/orders/' + k3); ok(r.j.order.status === 'pending', 'when DOKU refuses the status request the order waits', r.j.order);
      r = await send(kf); ok(r.status === 200 && r.j.status === 'paid', 'and the signed notification settles it', r.j);
      /* no notification at all: the return page asks DOKU */
      r = await E('POST', '/api/billing/checkout', { plan: 'the-rope-30' }); const k4 = r.j.order.id;
      await pay(k4);
      r = await E('GET', '/api/billing/orders/' + k4); ok(r.j.order.status === 'paid' && r.j.access && r.j.access.products['the-rope'], 'reading a DOKU order settles it when the notification never came', r.j.order);
      r = await admin('POST', `/api/admin/billing/orders/${k4}/sync`, {});
      ok(r.status === 200 && r.j.asked === true && r.j.changed === false && r.j.reply.gateway === 'DOKU' && r.j.reply.answer === 'SUCCESS' && r.j.reply.http === 200 && r.j.order.status === 'paid', 'asking DOKU about a paid order shows its answer and changes nothing', r.j);
      /* a failed attempt leaves the order open until its window closes; an expiry ends it */
      r = await E('POST', '/api/billing/checkout', { plan: 'the-compass-30' }); const k5 = r.j.order.id;
      r = await send(await pay(k5, { status: 'deny' })); ok(r.status === 200 && r.j.status === 'pending', 'a failed DOKU attempt does not shut the member out while the window is open', r.j);
      r = await send(await pay(k5, { status: 'expire' })); ok(r.status === 200 && r.j.status === 'expired', 'DOKU reporting the invoice expired ends the order', r.j);
      /* a refund DOKU reports withdraws the pass */
      await pay(k1, { status: 'refund' });
      r = await admin('POST', `/api/admin/billing/orders/${k1}/sync`, {}); ok(r.status === 200 && r.j.order.status === 'refunded', 'asking DOKU about a refunded order marks it refunded', r.j);
      r = await E('GET', '/api/auth/me'); ok(!r.j.access.grants.some(g => g.plan === 'member' && g.product === 'the-route'), 'and withdraws the pass it bought', r.j.access.grants);
      r = await admin('POST', '/api/admin/billing', { provider: 'auto' }); ok(r.status === 200 && r.j.provider.name === 'midtrans', 'back to automatic: Midtrans again', r.j && r.j.provider);
    }

    /* ── the launch: lessons need a pass, admins and the grace excepted ── */
    r = await anon('GET', LESSON('the-pack')); ok(r.status === 200, 'in beta mode a lesson is open as before', r.status);
    r = await anon('GET', '/data/assess/the-pack.js'); ok(r.status === 200 && /"mcq"/.test(r.text), 'and so is a quiz bank', r.text.length);
    r = await anon('GET', '/data/pack/testlab.js'); const fullBank = r.text.length; ok(r.status === 200 && fullBank > 600000 && !/"sample":/.test(r.text.slice(-400)), 'and the Test Lab bank', fullBank);
    r = await Bm('GET', '/products/the-route/'); ok(r.status === 200, 'and a product page', r.status);
    r = await admin('POST', '/api/admin/billing', { launch_at: new Date(Date.now() - 5).toISOString(), grace_days: 14 });   /* a moment ago: A and B already existed, C will not */
    ok(r.status === 200 && r.j.mode === 'entitlements' && r.j.grace_ends_at, 'the owner sets the launch and paid access starts', r.j && r.j.mode);
    r = await anon('GET', '/api/health'); ok(r.j.access_mode === 'entitlements', 'health reports the new mode', r.j.access_mode);
    const C = client();
    r = await C('POST', '/api/auth/register', { name: 'Bill C', email: mail('c'), password: pw, terms: true });
    ok(r.status === 201 && Object.keys(r.j.access.products).length === 0 && r.j.access.mode === 'entitlements', 'an account made after the launch starts with no product', r.j.access);
    r = await Bm('GET', '/api/auth/me');
    ok(r.j.access.all && r.j.access.products['the-pack'].source === 'transition' && r.j.access.products['the-map'].plan === 'member' && Math.abs(days(r.j.access.grace_ends_at) - 14) < 0.01, 'an account from before the launch keeps everything for 14 days', r.j.access);
    r = await anon('GET', LESSON('the-pack')); ok(r.status === 401, 'a guest cannot read a lesson', r.status);
    r = await anon('GET', '/data/lms/the-pack/lessons/1.1.json'); ok(r.status === 200, 'the sample lesson stays open', r.status);
    r = await anon('GET', '/data/lms/the-pack/index.js'); ok(r.status === 200, 'the outline stays open', r.status);
    r = await anon('GET', '/data/lms/the-pack.js'); ok(r.status === 401, 'the whole-product file is locked too', r.status);
    r = await C('GET', LESSON('the-pack')); ok(r.status === 402, 'a member without a pass cannot read a lesson', r.status);
    r = await A('GET', LESSON('the-pack')); ok(r.status === 200 && /no-store/.test(r.headers.get('cache-control') || ''), 'a member with a pass reads it, uncached', [r.status, r.headers.get('cache-control')]);
    r = await Bm('GET', LESSON('the-route')); ok(r.status === 200, 'a member in the grace reads it', r.status);
    r = await C('POST', '/api/billing/checkout', { plan: 'the-map-30' }); const oc = r.j.order.id;
    r = await anon('POST', '/api/billing/fake/pay', { order_id: oc }); await anon('POST', '/api/billing/notify/midtrans', r.j.notification);
    r = await C('GET', '/api/auth/me'); ok(r.j.access.products['the-map'] && !r.j.access.products['the-pack'] && !r.j.access.all, 'a pass for The Map opens The Map only', r.j.access.products);
    r = await C('GET', LESSON('the-map')); ok(r.status === 200, 'its lessons open', r.status);
    r = await C('GET', LESSON('the-pack')); ok(r.status === 402, 'another product stays closed', r.status);
    r = await C('GET', '/api/coach'); ok(r.status === 200 && r.j.available === false, 'the coach needs a pass that covers The Rope', r.j);
    /* the pages and the quiz banks follow the same rule, on the server */
    r = await C('GET', '/products/the-pack/'); ok(r.status === 302 && r.headers.get('location') === '/purchases?product=the-pack', 'a member without a pass is sent from a product page to the passes', [r.status, r.headers.get('location')]);
    r = await C('GET', '/products/the-compass/'); ok(r.status === 302 && r.headers.get('location') === '/purchases?product=the-compass', 'The Compass too', [r.status, r.headers.get('location')]);
    r = await C('GET', '/products/the-map/'); ok(r.status === 200 && /no-cache/.test(r.headers.get('cache-control') || ''), 'the product the pass covers is served', [r.status, r.headers.get('cache-control')]);
    r = await A('GET', '/products/the-compass/'); ok(r.status === 200, 'an all-access pass opens every page', r.status);
    r = await anon('GET', '/products/the-pack/'); ok(r.status === 200, 'a guest still gets the page (it asks them to sign in, or shows the sample lesson)', r.status);
    r = await C('GET', '/data/assess/the-pack.js'); ok(r.status === 200 && !/"mcq"/.test(r.text) && r.text.length < 300, 'a quiz bank without a pass comes back empty', r.text.slice(0, 80));
    r = await anon('GET', '/data/assess/the-pack.js'); ok(r.status === 200 && !/"mcq"/.test(r.text), 'for a guest as well', r.text.slice(0, 60));
    r = await C('GET', '/data/assess/the-map.js'); ok(r.status === 200 && /"mcq"/.test(r.text), 'and whole with one', r.text.length);
    /* the Test Lab bank: a sample without access to The Pack, the bank with it, and never a stored copy */
    r = await anon('GET', '/data/pack/testlab.js'); ok(r.status === 200 && r.headers.get('x-mt-bank') === 'sample' && r.text.length < fullBank / 4 && /"sample":\{"items":\d+,"of":\d+/.test(r.text) && /no-store/.test(r.headers.get('cache-control') || ''), 'a guest gets the Test Lab sample, not the bank', [r.headers.get('x-mt-bank'), r.text.length]);
    r = await C('GET', '/data/pack/testlab.js'); ok(r.headers.get('x-mt-bank') === 'sample' && r.text.length < fullBank / 4, 'so does a member whose pass is for another product', r.text.length);
    r = await A('GET', '/data/pack/testlab.js'); ok(r.status === 200 && r.headers.get('x-mt-bank') === 'full' && r.text.length === fullBank && /no-store/.test(r.headers.get('cache-control') || ''), 'an all-access pass gets the whole bank, marked not to be stored', [r.headers.get('x-mt-bank'), r.text.length]);
    r = await anon('GET', '/data/pack/testlab/tpa/verbal/sinonim.json'); ok(r.status === 401, 'the bank is not readable file by file either', r.status);
    r = await C('GET', '/data/pack/testlab/skd/tkp/tik.json'); ok(r.status === 402, 'nor with a pass for another product', r.status);
    r = await A('GET', '/data/pack/testlab/tpa/verbal/sinonim.json'); ok(r.status === 200 && /"stem"/.test(r.text), 'and opens with access to The Pack', r.status);
    if (process.env.D1_SQLITE) {
      const raw = crypto.randomBytes(32).toString('base64url'), hash = crypto.createHash('sha256').update(raw).digest('hex');
      sql('INSERT INTO tokens (token_hash, kind, user_id, email, created_at, expires_at) VALUES (?, ?, NULL, ?, ?, ?)', [hash, 'magic', ADMIN_EMAIL, new Date().toISOString(), new Date(Date.now() + 600000).toISOString()]);
      const Ad = client();
      r = await Ad('POST', '/api/auth/magic/consume', { token: raw });
      ok(r.status === 200 && r.j.user.role === 'admin' && r.j.access.staff && r.j.access.all && r.j.access.plan === 'admin' && r.j.access.products['the-rope'].source === 'role', 'an admin has every product without a pass', r.j && r.j.access);
      sql("UPDATE users SET created_at = ? WHERE email = ?", [new Date().toISOString(), ADMIN_EMAIL]);   /* not even the grace: the role alone */
      r = await Ad('GET', LESSON('the-pack')); ok(r.status === 200, 'and reads any lesson', r.status);
      r = await Ad('GET', '/products/the-route/'); ok(r.status === 200, 'opens any page', r.status);
      r = await Ad('GET', '/data/assess/the-rope.js'); ok(/"mcq"/.test(r.text), 'and any quiz bank', r.text.length);
    }
    /* the grace ends */
    r = await admin('POST', '/api/admin/billing', { grace_days: 0 });
    r = await Bm('GET', '/api/auth/me'); ok(!r.j.access.all && r.j.access.products['the-map'] && !r.j.access.products['the-route'] && r.j.access.grace_ends_at === null, 'after the grace only the paid product stays open', r.j.access.products);
    r = await Bm('GET', LESSON('the-route')); ok(r.status === 402, 'and the other lessons close', r.status);
    r = await Bm('GET', '/products/the-route/'); ok(r.status === 302, 'and the pages', r.status);
    /* the owner may close the checkout while paid access is on: nothing can be bought until it opens again */
    r = await admin('POST', '/api/admin/billing', { open: false }); ok(r.status === 200 && r.j.mode === 'entitlements' && !r.j.ready.checkout_open, 'the checkout can close while paid access is on', r.j && r.j.ready);
    r = await Bm('POST', '/api/billing/checkout', { plan: 'the-route-30' }); ok(r.status === 409, 'and then a pass cannot be bought', r.status);
    r = await admin('POST', '/api/admin/billing', { open: true }); ok(r.status === 200 && r.j.ready.checkout_open, 'until it opens again', r.j && r.j.ready);

    /* ── a refund, and an order settled by hand ── */
    r = await anon('POST', '/api/billing/fake/pay', { order_id: oc, status: 'refund' }); r = await anon('POST', '/api/billing/notify/midtrans', r.j.notification);
    ok(r.status === 200 && r.j.status === 'refunded', 'a refund notification marks the order refunded', r.j);
    r = await C('GET', LESSON('the-map')); ok(r.status === 402, 'and withdraws the pass it bought', r.status);
    r = await C('POST', '/api/billing/checkout', { plan: 'all-90' }); const om = r.j.order.id;
    r = await anon('POST', `/api/admin/billing/orders/${om}/mark-paid`, { note: 'x' }); ok(r.status === 401, 'settling by hand needs an admin', r.status);
    r = await admin('POST', `/api/admin/billing/orders/${om}/mark-paid`, { note: 'transfer seen in the bank statement' }); ok(r.status === 200 && r.j.order.status === 'paid' && r.j.changed, 'the owner settles an order by hand', r.j);
    r = await C('GET', LESSON('the-pack')); ok(r.status === 200, 'which opens the lessons', r.status);
    r = await admin('GET', '/api/admin/billing/orders?q=' + encodeURIComponent(mail('c')));
    ok(r.status === 200 && r.j.orders.length === 2 && r.j.orders.some(o => o.status === 'refunded') && r.j.orders.some(o => o.status === 'paid' && o.method === 'manual'), 'the owner sees both orders of that member', r.j.orders);
    r = await admin('GET', '/api/admin/billing/orders.csv'); ok(r.status === 200 && /^id,email,/.test(r.text) && r.text.includes(om), 'orders export as CSV', r.text.slice(0, 80));
    r = await admin('GET', '/api/admin/billing'); ok(r.j.totals.paid_orders >= 4 && r.j.totals.revenue >= 99000 * 2 + 39000 + 249000 && r.j.totals.paying_members >= 2, 'totals count the paid orders', r.j.totals);
    r = await admin('GET', '/api/admin/audit?limit=20'); ok(r.j.audit && r.j.audit.some(a => a.action === 'orders.mark-paid') && r.j.audit.some(a => a.action === 'billing.settings'), 'both are in the audit trail', r.j.audit && r.j.audit.map(a => a.action).slice(0, 6));

    /* ── the daily run ── */
    r = await admin('POST', '/api/admin/billing', { grace_days: 14 });
    r = await admin('POST', '/api/admin/billing/run', { dry: true });
    ok(r.status === 200 && r.j.dry && r.j.notice >= 1, 'a dry run counts the members who would get the notice', r.j);
    if (process.env.D1_SQLITE) {
      sql("UPDATE entitlements SET ends_at = ? WHERE source = ?", [new Date(Date.now() + 5 * 86400000).toISOString(), 'order:' + om]);
      r = await admin('POST', '/api/admin/billing/run', { dry: true }); ok(r.j.ending >= 1, 'and a pass that ends within a week', r.j);
      sql("UPDATE orders SET expires_at = ?, status = 'pending' WHERE id = ?", [new Date(Date.now() - 2 * 86400000).toISOString(), o1]);
      r = await admin('POST', '/api/admin/billing/run', { dry: true }); ok(r.j.expired >= 1, 'and an order left unpaid', r.j);
    }
  } finally {
    const rr = await restore();
    ok(rr.status === 200 && rr.j.mode === (before.launch_at && Date.parse(before.launch_at) <= Date.now() ? 'entitlements' : 'beta'), 'settings restored', rr.j && rr.j.mode);
  }
  console.log(`billing checks: ${pass} passed, ${failN} failed`);
  process.exit(failN ? 1 : 0);
})().catch(e => {
  /* an unexpected error must still end in a FAIL line and the summary line: a run that stops early is a failed run, never a silent one */
  console.error(e);
  console.log('FAIL the run stopped on an unexpected error', String((e && e.message) || e).split('\n')[0].slice(0, 300));
  console.log(`billing checks: ${pass} passed, ${failN + 1} failed (stopped early)`);
  process.exit(1);
});
