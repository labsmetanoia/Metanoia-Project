/* End-to-end checks of tagged links, referral codes and the follow-up e-mails (server/lib/growth.js;
   docs/25-growth.md) against a server that runs the Functions with a local D1 database, BILLING_MOCK=1
   and MAIL_MOCK=1. Run after the other API suites, or alone:

     python3 scripts/qa/reset-limits.py && D1_SQLITE=<local .sqlite> node scripts/qa/growth.js

   Covers: a tag on events, on an account (first touch, once) and on an order; the owner's report per
   tag; a member's invitation code and the free week it opens (unconfirmed address, own code, unknown
   code, used twice, an older account, a full code, the week that opens when the confirmation link is used); the export; the follow-up switch and the two
   messages it sends (consent, timing, a buyer is left alone). It restores the settings it found. */
const B = process.env.BASE || 'http://localhost:8788';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'local-admin-token';
const stamp = Date.now().toString(36);
const { execFileSync } = require('child_process');
const sql = (q, args = []) => execFileSync('python3', ['-c', 'import sqlite3,sys,json\nc=sqlite3.connect(sys.argv[1],timeout=10)\nc.execute(sys.argv[2],json.loads(sys.argv[3]))\nc.commit()', process.env.D1_SQLITE, q, JSON.stringify(args)]);
const sqlGet = (q, args = []) => String(execFileSync('python3', ['-c', 'import sqlite3,sys,json\nc=sqlite3.connect(sys.argv[1],timeout=10)\nr=c.execute(sys.argv[2],json.loads(sys.argv[3])).fetchone()\nprint("" if r is None or r[0] is None else r[0])', process.env.D1_SQLITE, q, JSON.stringify(args)])).trim();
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
    return { status: r.status, j, text };
  };
}
const admin = (method, path, body) => client()(method, path, body, { authorization: 'Bearer ' + ADMIN_TOKEN });
const mail = n => `grow-${n}+${stamp}@example.test`;
const pw = 'correct horse battery';
const anonId = n => ('qa' + n + stamp + 'x'.repeat(24)).slice(0, 24);

(async () => {
  if (!process.env.D1_SQLITE) { console.log('growth checks need D1_SQLITE (a local database); skipped'); process.exit(0); }
  const anon = client(), tag = 'ig-reel-' + stamp;
  let r;

  /* ── a tag on events ── */
  r = await anon('POST', '/api/events', { anon_id: anonId('a'), src: 'IG Reel ' + stamp, events: [{ name: 'site.page.viewed', props: { lang: 'en', referrer: 'direct' } }, { name: 'assessment.career_map.assessment_started' }] });
  ok(r.status === 202 && r.j.accepted === 2, 'tagged events are accepted', r.j);
  ok(Number(sqlGet('SELECT COUNT(*) FROM events WHERE src = ?', [tag])) === 2, 'the tag is cleaned and stored with each event', sqlGet('SELECT src FROM events ORDER BY id DESC LIMIT 1'));
  r = await anon('POST', '/api/events', { anon_id: anonId('b'), src: '<script>', events: [{ name: 'site.page.viewed' }] });
  ok(r.status === 202 && sqlGet('SELECT src FROM events ORDER BY id DESC LIMIT 1') === 'script', 'a tag is reduced to letters, digits, - and _', sqlGet('SELECT src FROM events ORDER BY id DESC LIMIT 1'));
  r = await anon('POST', '/api/events', { anon_id: anonId('c'), src: '   ', events: [{ name: 'site.page.viewed' }] });
  ok(r.status === 202 && sqlGet('SELECT COALESCE(src, \'none\') FROM events ORDER BY id DESC LIMIT 1') === 'none', 'an empty tag stores nothing', r.j);

  /* ── a tag on the account: first touch, once ── */
  const A = client(), F = client(), G = client();
  r = await A('POST', '/api/auth/register', { name: 'Grow A', email: mail('a'), password: pw, terms: true }); ok(r.status === 201, 'member A registers', r.j);
  r = await anon('POST', '/api/growth/arrive', { src: tag }); ok(r.status === 401, 'the hand-over needs a session', r.status);
  r = await A('POST', '/api/growth/arrive', { src: tag }, { origin: 'https://evil.example' }); ok(r.status === 403, 'a cross-origin hand-over is refused', r.status);
  r = await A('POST', '/api/growth/arrive', { src: tag }); ok(r.status === 200 && r.j.src === 'set', 'a new account takes the tag it arrived with', r.j);
  r = await A('POST', '/api/growth/arrive', { src: 'another-' + stamp }); ok(r.j.src === 'kept' && sqlGet('SELECT src FROM users WHERE email = ?', [mail('a')]) === tag, 'a later tag does not replace the first', r.j);
  sql("INSERT INTO users (id, email, name, pw_hash, role, locale, email_verified_at, consent_json, marketing_opt_in, created_at, updated_at) VALUES (?, ?, 'Old', 'x', 'member', 'en', ?, '{}', 0, ?, ?)",
    ['grold' + stamp, mail('old'), new Date().toISOString(), new Date(Date.now() - 20 * 86400000).toISOString(), new Date().toISOString()]);

  /* ── a tag on an order, and the owner's report ── */
  r = await admin('GET', '/api/admin/billing');
  const haveBilling = !!(r.j && r.j.provider);
  const before = haveBilling ? { open: r.j.settings.open, launch_at: r.j.settings.launch_at, grace_days: r.j.settings.grace_days } : null;
  const followBefore = (await admin('GET', '/api/admin/lifecycle')).j.followup.on;
  try {
    if (haveBilling) {
      await admin('POST', '/api/admin/billing', { launch_at: null });
      await admin('POST', '/api/admin/billing', { open: true, plans: [{ id: 'all-30', active: true }, { id: 'all-90', active: true }] });
      r = await A('POST', '/api/billing/checkout', { plan: 'all-30', src: tag });
      ok(r.status === 201 && sqlGet('SELECT src FROM orders WHERE id = ?', [r.j.order.id]) === tag, 'an order keeps the tag of the link the browser arrived by', r.j && r.j.order);
      const oid = r.j.order.id;
      r = await anon('POST', '/api/billing/fake/pay', { order_id: oid }); r = await anon('POST', '/api/billing/notify/midtrans', r.j.notification);
      ok(r.status === 200 && r.j.status === 'paid', 'the tagged order is paid', r.j);
    } else console.log('no payment provider on this server; the order checks are skipped');
    r = await anon('GET', '/api/admin/sources'); ok(r.status === 401, 'the report needs an admin', r.status);
    r = await admin('GET', '/api/admin/sources?days=7');
    const row = r.j && (r.j.tags || []).find(x => x.tag === tag);
    ok(r.status === 200 && row && row.visitors === 1 && row.started === 1 && row.accounts === 1 && (!haveBilling || (row.orders === 1 && row.revenue === 99000)), 'the owner sees visitors, starts, accounts and paid orders for the tag', row || r.j);
    ok(r.j.untagged && r.j.untagged.tag === null && r.j.second_week && r.j.referrals && typeof r.j.referrals.cap === 'number', 'the report carries the untagged row, second-week activity and invitations', Object.keys(r.j || {}));

    /* ── a member's invitation ── */
    r = await anon('GET', '/api/growth/referral'); ok(r.status === 401, 'an invitation needs a session', r.status);
    r = await A('GET', '/api/growth/referral'); ok(r.status === 200 && r.j.available === false && r.j.reason === 'verify', 'no invitation before the address is confirmed', r.j);
    sql('UPDATE users SET email_verified_at = ? WHERE email = ?', [new Date().toISOString(), mail('a')]);
    r = await A('GET', '/api/growth/referral');
    ok(r.j.available === true && /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(r.j.code) && r.j.link.endsWith('/register?ref=' + r.j.code) && r.j.used === 0 && r.j.days === 7, 'a confirmed member has a code and a link', r.j);
    const code = r.j.code;
    r = await A('GET', '/api/growth/referral'); ok(r.j.code === code, 'the code stays the same', r.j);
    r = await A('POST', '/api/growth/arrive', { ref: code }); ok(r.j.referral.status === 'own' && r.j.referral.final, 'a member cannot use their own code', r.j);

    r = await F('POST', '/api/auth/register', { name: 'Grow F', email: mail('f'), password: pw, terms: true }); ok(r.status === 201, 'friend F registers', r.j);
    r = await F('POST', '/api/growth/arrive', { ref: 'ZZZZ-ZZZZ' }); ok(r.j.referral.status === 'invalid', 'an unknown code opens nothing', r.j);
    r = await F('POST', '/api/growth/arrive', { ref: code.toLowerCase().replace('-', ' ') }); ok(r.j.referral.status === 'waiting' && r.j.referral.final === true, 'the free week waits for a confirmed address', r.j);
    r = await A('GET', '/api/growth/referral'); ok(r.j.used === 0, 'a waiting invitation is not counted yet', r.j);
    r = await F('GET', '/api/auth/me'); ok(!r.j.access.grants.some(g => /^referral:/.test(g.source)), 'nothing is granted yet', r.j.access.grants);
    sql('UPDATE users SET email_verified_at = ? WHERE email = ?', [new Date().toISOString(), mail('f')]);
    r = await F('POST', '/api/growth/arrive', { ref: code, src: 'friend-' + stamp });
    ok(r.j.referral.status === 'granted' && r.j.referral.days === 7 && r.j.src === 'set', 'once confirmed, the friend gets the free week and the tag in one call', r.j);
    /* the usual road: the week opens by itself when the confirmation link is used */
    const H = client(), raw = 'qa-verify-' + stamp + '-0123456789abcdef';
    r = await H('POST', '/api/auth/register', { name: 'Grow H', email: mail('h'), password: pw, terms: true });
    r = await H('POST', '/api/growth/arrive', { ref: code }); ok(r.j.referral.status === 'waiting', 'a second friend waits too', r.j);
    sql("INSERT INTO tokens (token_hash, kind, user_id, email, created_at, expires_at) VALUES (?, 'verify', (SELECT id FROM users WHERE email = ?), ?, ?, ?)",
      [require('crypto').createHash('sha256').update(raw).digest('hex'), mail('h'), mail('h'), new Date().toISOString(), new Date(Date.now() + 3600000).toISOString()]);
    r = await anon('GET', '/api/auth/verify?token=' + raw);
    ok(r.status === 302 && Number(sqlGet("SELECT COUNT(*) FROM entitlements e JOIN users u ON u.id = e.user_id WHERE u.email = ? AND e.source LIKE 'referral:%' AND e.status = 'active'", [mail('h')])) === 1, 'using the confirmation link opens the waiting week', r.status);
    r = await H('POST', '/api/growth/arrive', { ref: code }); ok(r.j.referral.status === 'already', 'and it cannot be opened again', r.j);
    r = await F('GET', '/api/auth/me');
    const g = r.j.access.grants.find(x => /^referral:/.test(x.source));
    const left = g ? (Date.parse(g.ends_at) - Date.now()) / 86400000 : 0;
    ok(g && g.plan === 'member' && g.product === 'all' && left > 6.9 && left <= 7 && r.j.access.products['the-rope'], 'the week is an all-access pass that ends by itself', g);
    r = await F('POST', '/api/growth/arrive', { ref: code }); ok(r.j.referral.status === 'already', 'an invitation works once per account', r.j);
    ok(Number(sqlGet("SELECT COUNT(*) FROM entitlements e JOIN users u ON u.id = e.user_id WHERE u.email = ? AND e.source LIKE 'referral:%'", [mail('f')])) === 1, 'one free week, not two', null);
    r = await A('GET', '/api/growth/referral'); ok(r.j.used === 2, 'the inviter sees both friends', r.j);

    /* an account that is too old, and a code that is full */
    const old = client();
    sql("UPDATE users SET pw_hash = (SELECT pw_hash FROM users WHERE email = ?) WHERE email = ?", [mail('a'), mail('old')]);
    r = await old('POST', '/api/auth/login', { email: mail('old'), password: pw }); ok(r.status === 200, 'an older member signs in', r.j);
    r = await old('POST', '/api/growth/arrive', { ref: code, src: tag }); ok(r.j.referral.status === 'late' && r.j.src === 'kept', 'an account past its first weeks takes neither the week nor a tag', r.j);
    const rid = sqlGet("SELECT r.id FROM referrals r JOIN users u ON u.id = r.user_id WHERE u.email = ?", [mail('a')]);
    for (let i = 0; i < 23; i++) sql('INSERT INTO referral_uses (id, referral_id, user_id, created_at) VALUES (?, ?, ?, ?)', ['grx' + i + stamp, rid, 'grxu' + i + stamp, new Date().toISOString()]);
    r = await G('POST', '/api/auth/register', { name: 'Grow G', email: mail('g'), password: pw, terms: true });
    sql('UPDATE users SET email_verified_at = ? WHERE email = ?', [new Date().toISOString(), mail('g')]);
    r = await G('POST', '/api/growth/arrive', { ref: code }); ok(r.j.referral.status === 'full', 'a code stops at its cap', r.j);
    sql("DELETE FROM referral_uses WHERE id LIKE ?", ['grx%' + stamp]);
    r = await admin('GET', '/api/admin/sources?days=7'); ok(r.j.referrals.joined >= 1 && r.j.referrals.inviters >= 1 && (!haveBilling || r.j.referrals.paid >= 0), 'the owner sees invitations used', r.j.referrals);

    /* ── the export ── */
    r = await A('GET', '/api/account/export');
    ok(r.status === 200 && r.j.user.arrived_by === tag && r.j.invitation.length === 1 && r.j.invitation[0].used === 2, "the member's export shows the tag and the invitation", r.j && [r.j.user, r.j.invitation]);
    r = await F('GET', '/api/account/export'); ok(r.j.invited_with.length === 1 && r.j.entitlements.some(e => /^referral:/.test(e.source)), "the friend's export shows the invitation used and the week", r.j && r.j.invited_with);

    /* ── the follow-ups after the Career Map ── */
    const dims = { ci: 9, ps: 11, ir: 4, nc: 8, cm: 10 }, ago = h => new Date(Date.now() - h * 3600000).toISOString();
    const lead = async (n, opts = {}) => {
      const x = await anon('POST', '/api/results', { email: mail(n), name: 'Lead ' + n, total: 42, band: 'Mid-Mountain', dims, profile: { stage: 'fresh-graduate' }, answers: { q1: 1 }, weekly_email: opts.consent !== false, locale: opts.locale || 'en' });
      const id = sqlGet("SELECT id FROM leads WHERE kind = 'results' AND email = ? ORDER BY created_at DESC LIMIT 1", [mail(n)]);
      sql('UPDATE leads SET created_at = ? WHERE id = ?', [ago(opts.hours), id]);
      return { id, status: x.status };
    };
    /* park every earlier result, so only the leads made here are in play */
    for (const k of ['weakest', 'lesson', 'offer']) sql("INSERT INTO mail_log (id, class, kind, ref, to_hash, day, status, created_at) SELECT lower(hex(randomblob(16))), 'lifecycle', ?, id, 'qa', '2026-01-01', 'sent', ? FROM leads WHERE kind = 'results'", [k, new Date().toISOString()]);
    const L1 = await lead('l1', { hours: 140 }), L2 = await lead('l2', { hours: 240, locale: 'id' }), L3 = await lead('l3', { hours: 140, consent: false }), L4 = await lead('a', { hours: 240 }), L5 = await lead('l5', { hours: 60 });
    ok(L1.status === 201 || L1.status === 200, 'a Career Map result is stored', L1);
    for (const x of [L1, L2, L3, L4]) sql("INSERT INTO mail_log (id, class, kind, ref, to_hash, day, status, created_at) VALUES (lower(hex(randomblob(16))), 'lifecycle', 'weakest', ?, 'qa', '2026-01-01', 'sent', ?)", [x.id, new Date().toISOString()]);
    const sentOf = (kind, ref) => Number(sqlGet("SELECT COUNT(*) FROM mail_log WHERE kind = ? AND ref = ? AND status = 'sent'", [kind, ref]));

    r = await admin('GET', '/api/admin/lifecycle');
    ok(r.status === 200 && /first lesson/.test(r.j.preview.lesson.text) && /sample=1&src=mail-lesson/.test(r.j.preview.lesson.text) && /Rp 249\.000, about Rp 2\.767 a day/.test(r.j.preview.offer.text) && /14 days/.test(r.j.preview.offer.text),
      'the owner can read both follow-ups before turning them on', r.j && r.j.preview && r.j.preview.offer);
    r = await admin('GET', '/api/admin/lifecycle?locale=id'); ok(/Rp 249\.000, sekitar Rp 2\.767 per hari/.test(r.j.preview.offer.text) && /tanpa akun dan tanpa pembayaran/.test(r.j.preview.lesson.text), 'and in Indonesian', r.j.preview.lesson.subject);
    await admin('POST', '/api/admin/lifecycle/followup', { on: false });
    r = await admin('POST', '/api/admin/lifecycle/run', { dry: true });
    ok(r.j.run.followup === false && r.j.run.lesson === 0 && r.j.run.offer === 0, 'while the switch is off nothing extra is sent', r.j.run);
    r = await admin('POST', '/api/admin/lifecycle/followup', { on: 'yes' }); ok(r.status === 400, 'the switch takes true or false', r.j);
    r = await admin('POST', '/api/admin/lifecycle/followup', { on: true }); ok(r.status === 200 && r.j.followup.on === true, 'the owner turns the follow-ups on', r.j);
    r = await admin('GET', '/api/admin/audit?limit=10'); ok(r.j.audit.some(x => x.action === 'lifecycle.followup'), 'the switch is in the audit trail', r.j.audit.map(x => x.action).slice(0, 5));
    r = await admin('POST', '/api/admin/lifecycle/run', { dry: true });
    ok(r.j.run.followup === true && r.j.run.lesson === 1 && r.j.run.offer === (haveBilling ? 1 : 0) && r.j.run.skipped.consent >= 1 && (!haveBilling || r.j.run.skipped.covered >= 1),
      'a dry run counts one free-lesson note and one offer; no consent and a buyer are left alone', r.j.run);
    r = await admin('POST', '/api/admin/lifecycle/run', {});
    ok(r.j.run.lesson === 1 && sentOf('lesson', L1.id) === 1 && sentOf('lesson', L3.id) === 0 && sentOf('lesson', L5.id) === 0, 'the free lesson goes to the result that is five to eight days old, with consent', [r.j.run, sentOf('lesson', L1.id)]);
    if (haveBilling) ok(sentOf('offer', L2.id) === 1 && sentOf('offer', L4.id) === 0, 'the offer goes nine to thirteen days after the result, and not to a member who already paid', [sentOf('offer', L2.id), sentOf('offer', L4.id)]);
    r = await admin('POST', '/api/admin/lifecycle/run', {});
    ok(r.j.run.lesson === 0 && r.j.run.offer === 0, 'each follow-up goes once', r.j.run);
    if (haveBilling) {
      await admin('POST', '/api/admin/billing', { open: false });
      sql("DELETE FROM mail_log WHERE kind = 'offer' AND ref = ?", [L2.id]);
      r = await admin('POST', '/api/admin/lifecycle/run', { dry: true }); ok(r.j.run.offer === 0, 'no offer while passes are not on sale', r.j.run);
    }
  } finally {
    await admin('POST', '/api/admin/lifecycle/followup', { on: followBefore === true });
    if (before) { await admin('POST', '/api/admin/billing', { launch_at: null }); await admin('POST', '/api/admin/billing', before.launch_at ? before : { ...before, launch_at: null }); }
  }
  console.log(`growth checks: ${pass} passed, ${failN} failed`);
  process.exit(failN ? 1 : 0);
})().catch(e => {
  /* an unexpected error must still end in a FAIL line and the summary line: a run that stops early is a failed run, never a silent one */
  console.error(e);
  console.log('FAIL the run stopped on an unexpected error', String((e && e.message) || e).split('\n')[0].slice(0, 300));
  console.log(`growth checks: ${pass} passed, ${failN + 1} failed (stopped early)`);
  process.exit(1);
});
