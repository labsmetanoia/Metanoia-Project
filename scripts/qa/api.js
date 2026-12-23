/* End-to-end API checks against a server that runs the Pages Functions with a D1 database
   (`npx wrangler pages dev --port 8788` after `npx wrangler d1 migrations apply metanoia --local`).
   BASE overrides the origin. Exits non-zero when a check fails.

   Covers: health, registration validation, session cookie, sign-in, sign-out, the same-origin
   guard, admin role only after a verified address, progress, leads, Career Map results, events,
   account update / password / export / deletion, the admin API and its token.
   With D1_SQLITE=<path to the local D1 .sqlite file> it also proves the pre-hijack guard (it plants a
   one-time sign-in token directly in the database, which only a local run can do).
   Each run registers fresh addresses (…+<stamp>@example.test), so it can be repeated; the
   registration limiter (10 an hour per address) is the only state that carries over. */
const B = process.env.BASE || 'http://localhost:8788';
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'local-admin-token';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@example.test';
const stamp = Date.now().toString(36);
const crypto = require('crypto'), { execFileSync } = require('child_process');
const sql = (q, args = []) => execFileSync('python3', ['-c', 'import sqlite3,sys,json\nc=sqlite3.connect(sys.argv[1],timeout=10)\nc.execute(sys.argv[2],json.loads(sys.argv[3]))\nc.commit()', process.env.D1_SQLITE, q, JSON.stringify(args)]);
const sqlGet = (q, args = []) => String(execFileSync('python3', ['-c', 'import sqlite3,sys,json\nc=sqlite3.connect(sys.argv[1],timeout=10)\nr=c.execute(sys.argv[2],json.loads(sys.argv[3])).fetchone()\nprint("" if r is None else r[0])', process.env.D1_SQLITE, q, JSON.stringify(args)])).trim();
let pass = 0, failN = 0;
const ok = (cond, label, detail) => { if (cond) { pass++; } else { failN++; console.log('FAIL', label, detail === undefined ? '' : JSON.stringify(detail).slice(0, 300)); } };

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
    return { status: r.status, j, text, headers: r.headers, setCookie: sc };
  };
}

(async () => {
  const anon = client();
  let r = await anon('GET', '/api/health');
  ok(r.status === 200 && r.j && r.j.ok && r.j.db, 'health', r.j);
  if (!(r.j && r.j.accounts)) { console.log('accounts are closed on this server; account checks skipped'); }

  /* ── registration validation ── */
  const email = `qa+${stamp}@example.test`, pw = 'correct horse battery';
  r = await anon('POST', '/api/auth/register', { name: 'QA', email, password: 'short', terms: true });
  ok(r.status === 400 && r.j.field === 'password', 'register rejects a short password', r.j);
  r = await anon('POST', '/api/auth/register', { name: 'QA', email: 'not-an-email', password: pw, terms: true });
  ok(r.status === 400 && r.j.field === 'email', 'register rejects a bad e-mail', r.j);
  r = await anon('POST', '/api/auth/register', { name: 'QA', email, password: pw });
  ok(r.status === 400 && r.j.field === 'terms', 'register needs the terms', r.j);
  r = await anon('POST', '/api/auth/register', { name: 'QA', email, password: pw, terms: true }, { origin: 'https://evil.example' });
  ok(r.status === 403, 'cross-origin register is refused', r.status);

  /* ── a member ── */
  const m = client();
  r = await m('POST', '/api/auth/register', { name: 'QA Member', email, password: pw, terms: true, audience: 'student', locale: 'id' });
  ok(r.status === 201 && r.j.user && r.j.user.email === email && r.j.user.role === 'member', 'register', r.j);
  ok(r.setCookie.some(c => /HttpOnly/i.test(c) && /SameSite=Lax/i.test(c)), 'session cookie is HttpOnly and SameSite', r.setCookie);
  ok(r.j.access && typeof r.j.access === 'object', 'register returns access', r.j.access);
  r = await m('GET', '/api/auth/me');
  ok(r.status === 200 && r.j.user.email === email && r.j.user.locale === 'id' && !('pw_hash' in r.j.user), 'me', r.j);
  r = await anon('POST', '/api/auth/register', { name: 'QA', email, password: pw, terms: true });
  ok(r.status === 409, 'duplicate registration is refused', r.status);
  r = await anon('GET', '/api/auth/me');
  ok(r.status === 200 && r.j.user === null, 'me for a guest answers 200 with no user (no console error on public pages)', r.status);

  /* ── sign-in ── */
  const m2 = client();
  r = await m2('POST', '/api/auth/login', { email, password: 'wrong password' });
  ok(r.status === 401, 'wrong password', r.status);
  r = await m2('POST', '/api/auth/login', { email: `nobody+${stamp}@example.test`, password: pw });
  ok(r.status === 401, 'unknown address reads the same as a wrong password', r.status);
  r = await m2('POST', '/api/auth/login', { email: email.toUpperCase(), password: pw });
  ok(r.status === 200 && r.j.user.email === email, 'login is case-insensitive on the address', r.j);
  r = await m2('GET', '/api/auth/sessions');
  ok(r.status === 200 && r.j.sessions.length === 2 && r.j.sessions.filter(s => s.current).length === 1, 'two sessions, one current', r.j);
  const other = r.j.sessions.find(s => !s.current);
  r = await m2('DELETE', '/api/auth/sessions/' + other.id);
  ok(r.status === 200, 'revoke the other device', r.j);
  r = await m('GET', '/api/auth/me');
  ok(r.status === 401 || (r.status === 200 && r.j.user === null), 'the revoked device is signed out', r.status);

  /* ── an ADMIN_EMAILS address registered with a password is not an admin until the address is proven ── */
  const adm = client(); let adminSession = null;   /* the proven admin's own session, for checks that need a signed-in admin */
  if (process.env.D1_SQLITE) { sql('DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE email = ?)', [ADMIN_EMAIL]); sql('DELETE FROM users WHERE email = ?', [ADMIN_EMAIL]); }
  r = await adm('POST', '/api/auth/register', { name: 'Not Yet Admin', email: ADMIN_EMAIL, password: pw, terms: true });
  if (r.status === 201) {
    ok(r.j.user.role === 'member', 'password registration never grants admin', r.j.user);
    r = await adm('GET', '/api/admin/stats');
    ok(r.status === 401, 'unverified admin address cannot read the admin API', r.status);
  } else {
    ok(r.status === 409, 'admin address already registered', r.status);
    r = await adm('POST', '/api/auth/login', { email: ADMIN_EMAIL, password: pw });
    if (r.status === 200) {
      ok(r.j.user.email_verified || r.j.user.role === 'member', 'unverified admin address stays a member at sign-in', r.j.user);
      if (!r.j.user.email_verified) { r = await adm('GET', '/api/admin/stats'); ok(r.status === 401, 'unverified admin address cannot read the admin API', r.status); }
    }
  }

  /* ── pre-hijack guard: a proven sign-in takes over an account someone opened with a password on that address ── */
  if (process.env.D1_SQLITE) {
    const victim = `victim+${stamp}@example.test`, attacker = client(), owner = client();
    r = await attacker('POST', '/api/auth/register', { name: 'Attacker', email: victim, password: 'attacker password', terms: true });
    ok(r.status === 201, 'attacker pre-registers the victim address', r.status);
    const raw = crypto.randomBytes(32).toString('base64url'), hash = crypto.createHash('sha256').update(raw).digest('hex');
    sql('INSERT INTO tokens (token_hash, kind, user_id, email, created_at, expires_at) VALUES (?, ?, NULL, ?, ?, ?)', [hash, 'magic', victim, new Date().toISOString(), new Date(Date.now() + 600000).toISOString()]);
    r = await owner('POST', '/api/auth/magic/consume', { token: raw });
    ok(r.status === 200 && r.j.user.email === victim && r.j.user.email_verified && r.j.user.has_password === false, 'the mailbox owner signs in by link and the unproven password is cleared', r.j);
    r = await attacker('GET', '/api/auth/me');
    ok(r.status === 200 && r.j.user === null, 'the attacker session is ended', r.j);
    r = await client()('POST', '/api/auth/login', { email: victim, password: 'attacker password' });
    ok(r.status === 401, 'the attacker password no longer works', r.status);
    r = await owner('POST', '/api/auth/magic/consume', { token: raw });
    ok(r.status === 400, 'a sign-in link works once', r.status);
    /* an ADMIN_EMAILS address proven by link becomes admin */
    const raw2 = crypto.randomBytes(32).toString('base64url'), hash2 = crypto.createHash('sha256').update(raw2).digest('hex');
    sql('INSERT INTO tokens (token_hash, kind, user_id, email, created_at, expires_at) VALUES (?, ?, NULL, ?, ?, ?)', [hash2, 'magic', ADMIN_EMAIL, new Date().toISOString(), new Date(Date.now() + 600000).toISOString()]);
    const realAdmin = client();
    r = await realAdmin('POST', '/api/auth/magic/consume', { token: raw2 });
    ok(r.status === 200 && r.j.user.role === 'admin', 'a proven ADMIN_EMAILS address is an admin', r.j && r.j.user);
    adminSession = realAdmin;
    r = await realAdmin('GET', '/api/admin/stats');
    ok(r.status === 200 && r.j.actor === ADMIN_EMAIL, 'the proven admin reads the admin API by session', r.status);
    r = await adm('GET', '/api/auth/me');
    ok(r.j && r.j.user === null, 'the earlier unproven session on the admin address is ended', r.j);
  }

  /* ── feedback ── */
  r = await anon('POST', '/api/feedback', { kind: 'bug', message: 'hi' });
  ok(r.status === 400 && r.j.field === 'message', 'feedback needs a real message', r.j);
  r = await anon('POST', '/api/feedback', { kind: 'nonsense', message: 'a long enough message' });
  ok(r.status === 400 && r.j.field === 'kind', 'feedback kind is validated', r.j);
  r = await anon('POST', '/api/feedback', { kind: 'idea', message: 'Guest idea ' + stamp, rating: 9 });
  ok(r.status === 400 && r.j.field === 'rating', 'feedback rating is 1 to 5', r.j);
  r = await anon('POST', '/api/feedback', { kind: 'idea', message: 'Guest idea ' + stamp, rating: 4, contact: `guest+${stamp}@example.test`, page: '/help', locale: 'id' });
  ok(r.status === 201 && r.j.id, 'a guest sends feedback', r.j);
  r = await m2('POST', '/api/feedback', { kind: 'bug', message: '=HYPERLINK("x") member bug ' + stamp, page: '/portal' });
  ok(r.status === 201, 'a member sends feedback', r.j);
  r = await anon('POST', '/api/feedback', { kind: 'bug', message: 'cross site ' + stamp }, { origin: 'https://evil.example' });
  ok(r.status === 403, 'cross-origin feedback is refused', r.status);
  r = await m2('GET', '/api/admin/feedback');
  ok(r.status === 401, 'a member cannot read the feedback inbox', r.status);

  /* ── progress ── */
  r = await anon('GET', '/api/progress');
  ok(r.status === 401, 'progress needs a session', r.status);
  r = await m2('GET', '/api/progress/browser');
  ok(r.status === 200 && r.j.ok && r.j.data === null && r.j.version === 0, 'nothing saved yet reads as an empty answer, not an error', r.j);
  r = await m2('GET', '/api/progress/' + encodeURIComponent('../x'));
  ok(r.status === 400 || r.status === 404, 'a bad namespace is still refused on read', r.status);
  r = await m2('PUT', '/api/progress/qa-notes', { data: { a: 1 }, version: 1 });
  ok(r.status === 200 && r.j.ok, 'progress write', r.j);
  r = await m2('GET', '/api/progress/qa-notes');
  ok(r.status === 200 && r.j.data && r.j.data.a === 1, 'progress read', r.j);
  r = await m2('PUT', '/api/progress/qa-notes', { data: { a: 0 }, version: 0 });
  ok(r.j && r.j.data && r.j.data.a === 1, 'a stale write gets the stored record back', r.j);
  r = await m2('PUT', '/api/progress/' + encodeURIComponent('../x'), { data: {}, version: 1 });
  ok(r.status === 400 || r.status === 404, 'bad namespace', r.status);
  r = await m2('PUT', '/api/progress/qa-big', { data: 'x'.repeat(900 * 1024), version: 1 });
  ok(r.status === 413 || r.status === 400, 'oversized progress is refused', r.status);
  r = await m2('PUT', '/api/progress/browser', { data: { keys: { k1: 'v1' }, times: { k1: 10 }, deleted: {} }, version: 1 });
  ok(r.status === 200, 'keyed progress write', r.j);
  r = await m2('PUT', '/api/progress/browser', { data: { keys: { k2: 'v2' }, times: { k2: 20 }, deleted: {} }, version: 2 });
  ok(r.status === 200 && r.j.data && r.j.data.keys && r.j.data.keys.k1 === 'v1' && r.j.data.keys.k2 === 'v2', 'keyed progress merges per key', r.j);

  /* ── leads ── */
  r = await anon('POST', '/api/leads/newsletter', { email: `news+${stamp}@example.test`, consent: true, source_page: '/' });
  ok((r.status === 200 || r.status === 201) && r.j.ok && r.j.id, 'newsletter', r.j);
  r = await anon('POST', '/api/leads/newsletter', { email: `news2+${stamp}@example.test` });
  ok(r.status === 400 && r.j.field === 'consent', 'newsletter needs consent', r.j);
  r = await anon('POST', '/api/leads/enterprise', { name: 'QA', email: `ent+${stamp}@example.test`, company: 'QA Co', role: 'HR', cohort_size: '20', interest: 'Cohorts', message: 'hello', consent: true });
  ok((r.status === 200 || r.status === 201) && r.j.ok, 'enterprise inquiry', r.j);
  r = await anon('POST', '/api/leads/enterprise', { name: 'QA', email: `ent+${stamp}@example.test`, consent: true });
  ok(r.status === 400 && r.j.field === 'company', 'enterprise needs a company', r.j);
  r = await anon('POST', '/api/leads/mentor', { name: 'QA', email: `men+${stamp}@example.test`, expertise: 'Consulting', years: '7', linkedin: 'https://example.com/in/x', terms: true });
  ok(r.status === 400 && r.j.field === 'linkedin', 'mentor LinkedIn must be linkedin.com', r.j);
  r = await anon('POST', '/api/leads/mentor', { name: 'QA', email: `men+${stamp}@example.test`, expertise: 'Consulting', years: '7', linkedin: 'https://www.linkedin.com/in/x', terms: true, motivation: 'm' });
  ok((r.status === 200 || r.status === 201) && r.j.ok, 'mentor application', r.j);
  r = await anon('POST', '/api/leads/newsletter', { email: `bot+${stamp}@example.test`, consent: true, _gotcha: 'x' });
  ok(r.status === 200 && r.j.id === 'ok', 'honeypot is swallowed', r.j);
  r = await anon('POST', '/api/leads/nothing', { email: `x+${stamp}@example.test` });
  ok(r.status === 404, 'unknown lead kind', r.status);

  /* ── Career Map result by e-mail ── */
  r = await anon('POST', '/api/results', { email: `res+${stamp}@example.test`, total: 640, band: 'x', dims: {}, profile: {}, answers: {} });
  ok(r.status === 400 && r.j.field === 'total', 'result scores are validated', r.j);
  const dimKeys = ['ci', 'ps', 'ir', 'nc', 'cm'], dims = {}; dimKeys.forEach((k, i) => { dims[k] = 6 + i; });
  r = await anon('POST', '/api/results', { email: `res+${stamp}@example.test`, total: 64, band: 'Mid-Mountain', dims, profile: { stage: 'student' }, answers: { q1: 2 } });
  ok((r.status === 200 || r.status === 201) && r.j.url, 'result stored with a signed link', r.j);
  if (r.j && r.j.url) {
    const u = new URL(r.j.url, B);
    const got = await anon('GET', '/api/results/' + u.searchParams.get('result') + '?sig=' + u.searchParams.get('sig'));
    ok(got.status === 200 && got.j.result.total === 64 && !JSON.stringify(got.j).includes('@example.test'), 'the signed link returns the result and never the address', got.j);
    const bad = await anon('GET', '/api/results/' + u.searchParams.get('result') + '?sig=' + '0'.repeat(32));
    ok(bad.status === 404, 'a wrong signature is a 404', bad.status);
  }

  /* ── events ── */
  r = await anon('POST', '/api/events', { anon_id: 'qa-' + stamp + '-0123456789', locale: 'en', events: [{ name: 'site.page.viewed', page: '/qa', ts: new Date().toISOString() }] });
  ok(r.status === 200 || r.status === 202, 'events accepted', r.j);
  r = await anon('POST', '/api/events', { events: 'x' });
  ok(r.status === 400, 'events validated', r.status);
  /* script errors reported by browsers (js/mt-errors.js) */
  const boom = 'QA boom ' + stamp;
  for (const who of ['qa-' + stamp + '-aaaaaaaaaaaa', 'qa-' + stamp + '-bbbbbbbbbbbb']) {
    r = await anon('POST', '/api/events', { anon_id: who, events: [{ name: 'site.script.error', page: '/qa-page', props: { msg: boom, src: '/js/x.js', line: 12, col: 3, stack: 'at x' } }] });
    ok(r.status === 202 && r.j.accepted === 1, 'a script error report is accepted', r.j);
  }

  /* ── account ── */
  r = await m2('POST', '/api/account/update', { name: 'QA Renamed', audience: 'fresh-graduate', locale: 'en', marketing: true });
  ok(r.status === 200 && r.j.user.name === 'QA Renamed' && r.j.user.audience === 'fresh-graduate', 'account update', r.j);
  r = await m2('POST', '/api/account/password', { current: 'nope', password: 'another good password' });
  ok(r.status === 401, 'password change needs the current one', r.status);
  r = await m2('POST', '/api/account/password', { current: pw, password: 'another good password' });
  ok(r.status === 200, 'password change', r.j);
  r = await m2('GET', '/api/auth/me');
  ok(r.status === 200 && r.j.user, 'this device stays signed in after a password change', r.status);
  r = await m2('GET', '/api/account/export');
  ok(r.status === 200 && r.text.includes(email) && !/pw_hash|token_hash/.test(r.text), 'export holds the member, not secrets', r.text.slice(0, 200));
  r = await m2('GET', '/api/admin/stats');
  ok(r.status === 401, 'a member cannot read the admin API', r.status);
  r = await m2('GET', '/api/admin/users.csv');
  ok(r.status === 401, 'a member cannot export members', r.status);

  /* ── admin token ── */
  const A = { authorization: 'Bearer ' + ADMIN_TOKEN };
  r = await anon('GET', '/api/admin/stats', undefined, { authorization: 'Bearer wrong' });
  ok(r.status === 401, 'wrong admin token', r.status);
  r = await anon('GET', '/api/admin/stats', undefined, A);
  ok(r.status === 200 && r.j.users >= 1, 'admin stats', r.j);
  r = await anon('GET', '/api/admin/leads?kind=enterprise&q=' + encodeURIComponent('QA Co'), undefined, A);
  ok(r.status === 200 && r.j.leads.length >= 1, 'admin finds the enterprise lead', r.j && r.j.leads && r.j.leads.length);
  const lead = r.j.leads[0];
  r = await anon('PATCH', '/api/admin/leads/' + lead.id, { status: 'contacted', notes: 'qa' }, A);
  ok(r.status === 200 && r.j.lead.status === 'contacted', 'admin updates a lead', r.j);
  r = await anon('PATCH', '/api/admin/leads/' + lead.id, { status: 'contacted' }, { ...A, origin: 'https://evil.example' });
  ok(r.status === 403, 'cross-origin admin write is refused', r.status);
  r = await anon('GET', '/api/admin/users?q=' + encodeURIComponent(email), undefined, A);
  ok(r.status === 200 && r.j.users.length === 1 && !('pw_hash' in r.j.users[0]), 'admin user search', r.j);
  r = await anon('GET', '/api/admin/users.csv?q=' + encodeURIComponent(email), undefined, A);
  ok(r.status === 200 && /text\/csv/.test(r.headers.get('content-type')) && r.text.includes(email), 'admin CSV', r.text.slice(0, 120));
  r = await anon('GET', '/api/admin/funnel?days=7', undefined, A);
  ok(r.status === 200 && Array.isArray(r.j.steps), 'admin funnel', r.j);
  r = await anon('POST', '/api/admin/entitlements', { user: email, product: 'all', plan: 'founding', note: 'qa' }, A);
  ok(r.status === 201 && r.j.entitlement, 'admin grants access', r.j);
  if (r.j && r.j.entitlement) { r = await anon('DELETE', '/api/admin/entitlements/' + r.j.entitlement.id, undefined, A); ok(r.status === 200, 'admin revokes access', r.j); }
  r = await anon('GET', '/api/admin/leads.csv?kind=enterprise', undefined, A);
  ok(r.status === 200 && /text\/csv/.test(r.headers.get('content-type')) && r.text.includes('QA Co'), 'admin lead export', r.text.slice(0, 120));
  r = await anon('GET', '/api/admin/feedback?q=' + stamp, undefined, A);
  ok(r.status === 200 && r.j.feedback.length === 2 && r.j.feedback.some(f => f.member && f.from === email) && r.j.feedback.some(f => !f.member && f.from === `guest+${stamp}@example.test`), 'admin reads the feedback inbox with who sent what', r.j);
  const fbItem = r.j.feedback[0];
  r = await anon('PATCH', '/api/admin/feedback/' + fbItem.id, { status: 'planned', notes: 'qa' }, A);
  ok(r.status === 200 && r.j.feedback.status === 'planned', 'admin triages feedback', r.j);
  r = await anon('PATCH', '/api/admin/feedback/' + fbItem.id, { status: 'bogus' }, A);
  ok(r.status === 400, 'feedback status is validated', r.status);
  r = await anon('GET', '/api/admin/stats', undefined, A);
  ok(r.status === 200 && typeof r.j.feedback_new === 'number', 'admin stats count new feedback', r.j.feedback_new);
  r = await anon('GET', '/api/admin/audit?limit=50', undefined, A);
  const acts = r.j && r.j.audit ? r.j.audit.map(a => a.action) : [];
  ok(r.status === 200 && ['lead.update', 'users.export', 'entitlement.grant', 'entitlement.revoke', 'leads.export', 'feedback.update'].every(a => acts.includes(a)), 'every admin write and export is in the audit trail', acts);
  r = await m2('GET', '/api/admin/audit');
  ok(r.status === 401, 'a member cannot read the audit trail', r.status);
  /* script errors, grouped */
  r = await anon('GET', '/api/admin/errors?days=1', undefined, A);
  const grp = r.j && r.j.groups ? r.j.groups.find(g => g.msg === boom) : null;
  ok(r.status === 200 && grp && grp.n === 2 && grp.visitors === 2 && grp.page === '/qa-page' && grp.src === '/js/x.js' && grp.line === 12, 'admin sees script errors grouped by message and page with distinct visitors', grp || r.j);
  r = await m2('GET', '/api/admin/errors');
  ok(r.status === 401, 'a member cannot read script errors', r.status);
  /* the owner digest: numbers and text, counts only */
  r = await anon('GET', '/api/admin/digest?days=7', undefined, A);
  ok(r.status === 200 && r.j.digest.accounts.now >= 1 && r.j.digest.errors.total >= 2 && r.j.digest.feedback.new >= 2 && r.j.digest.leads.enterprise >= 1, 'the digest counts accounts, errors, feedback and leads', r.j && r.j.digest);
  ok(r.j && /PEOPLE/.test(r.j.text) && /RELIABILITY/.test(r.j.text) && r.j.text.includes(boom) && !r.j.text.includes('@example.test'), 'the digest text names the top error and holds no member address', r.j && r.j.text.slice(0, 200));
  r = await m2('GET', '/api/admin/digest');
  ok(r.status === 401, 'a member cannot read the digest', r.status);
  r = await anon('POST', '/api/admin/digest', {}, A);
  ok(r.status === 200 || (r.status === 503 && /mail not configured|LEADS_NOTIFY_TO/.test(r.j.error)), 'send-now answers honestly when mail is not configured', r.j);
  r = await anon('POST', '/api/admin/digest', {}, { ...A, origin: 'https://evil.example' });
  ok(r.status === 403, 'cross-origin digest send is refused', r.status);
  r = await anon('GET', '/api/admin/audit?limit=20', undefined, A);
  ok(r.status === 200 && r.j.audit.some(a => a.action === 'digest.send'), 'a manual digest send is in the audit trail', r.j && r.j.audit.map(a => a.action));
  /* a member-typed formula is neutralised in exports */
  await m2('POST', '/api/account/update', { name: '=cmd|calc' });
  r = await anon('GET', '/api/admin/users.csv?q=' + encodeURIComponent(email), undefined, A);
  ok(r.status === 200 && r.text.includes("'=cmd|calc") , 'CSV export neutralises a leading formula character', r.text.slice(-120));

  /* ── AI coach: closed to members until the owner opens it, capped per member, no text echoed back ── */
  const answerEn = 'In my final year I led a five-person team for a case competition. Two weeks before the deadline our analyst left, so I rebuilt the financial model myself and we still reached the final.';
  await anon('POST', '/api/admin/coach/mode', { mode: 'off' }, A);
  r = await anon('GET', '/api/coach');
  ok(r.status === 200 && r.j.available === false, 'the coach is not offered to a guest', r.j);
  r = await anon('POST', '/api/coach', { kind: 'interview', text: answerEn });
  ok(r.status === 401, 'the coach needs a session', r.status);
  r = await m2('GET', '/api/coach');
  ok(r.status === 200 && r.j.available === false, 'the coach is not offered to members before it is opened', r.j);
  r = await m2('POST', '/api/coach', { kind: 'interview', text: answerEn });
  ok(r.status === 403, 'a member cannot use the coach before it is opened', r.status);
  r = await anon('POST', '/api/admin/coach/trial', { kind: 'poem', text: answerEn }, A);
  ok(r.status === 400 && r.j.field === 'kind', 'trial kind is validated', r.j);
  r = await anon('POST', '/api/admin/coach/trial', { kind: 'interview', question: 'Tell me about a time you worked under pressure.', text: answerEn, lang: 'en' }, A);
  ok(r.status === 200 && r.j.feedback && r.j.feedback.structure && typeof r.j.feedback.structure.result === 'boolean' && r.j.feedback.improvements.length >= 1 && r.j.feedback.rewrite, 'an admin trial returns structured interview feedback', r.j);
  r = await anon('POST', '/api/admin/coach/trial', { kind: 'cv', text: 'Bertanggung jawab mengelola akun media sosial himpunan mahasiswa', lang: 'id' }, A);
  ok(r.status === 200 && r.j.feedback.checks && 'measurable' in r.j.feedback.checks && /angka/.test(JSON.stringify(r.j.feedback)), 'a CV bullet trial answers in Bahasa Indonesia with its checks', r.j);
  /* the newer kinds: a CV against a job description, a whole practice interview, a 90-day plan, one win, one question */
  const jdText = 'Management Trainee, Finance. Requirements: degree in accounting or finance, Excel and SQL, experience with reconciliation, clear written reports, stakeholder communication.';
  const cvText = 'Nadia Putri. Accounting graduate, GPA 3.6. Internship at Bank Sinar: reconciled daily reports for three branches. Treasurer of the student association. Skills: Excel, PowerPoint.'.repeat(3);
  r = await anon('POST', '/api/admin/coach/trial', { kind: 'ats', question: 'too short', text: cvText, lang: 'en' }, A);
  ok(r.status === 400 && r.j.field === 'question', 'an ATS review needs the job description', r.j);
  r = await anon('POST', '/api/admin/coach/trial', { kind: 'ats', question: jdText, text: cvText, lang: 'en' }, A);
  ok(r.status === 200 && r.j.feedback.summary && Array.isArray(r.j.feedback.requirements) && Array.isArray(r.j.feedback.issues) && r.j.feedback.issues[0].fix, 'an ATS trial returns requirements and issues with fixes', r.j);
  r = await anon('POST', '/api/admin/coach/trial', { kind: 'session', question: 'HR screen', text: 'Q1: Tell me about yourself.\nA1: ' + answerEn + '\nQ2: Why this company?\nA2: I like finance.', lang: 'id' }, A);
  ok(r.status === 200 && r.j.feedback.overall && Array.isArray(r.j.feedback.gaps) && Array.isArray(r.j.feedback.answers), 'a session trial returns an overall view, gaps and per-answer notes', r.j);
  r = await anon('POST', '/api/admin/coach/trial', { kind: 'plan', text: 'Objective: own the monthly sales report end to end by day 90. Key result 1: report errors per month from 6 to 1.', lang: 'en' }, A);
  ok(r.status === 200 && r.j.feedback.verdict && Array.isArray(r.j.feedback.milestones), 'a plan trial returns a verdict and milestones', r.j);
  r = await anon('POST', '/api/admin/coach/trial', { kind: 'win', text: 'Rebuilt the weekly stock report, prep time went down a lot', lang: 'en' }, A);
  ok(r.status === 200 && r.j.feedback.cv_bullet && r.j.feedback.star, 'a win trial returns a STAR shape and a CV bullet', r.j);
  r = await anon('POST', '/api/admin/coach/trial', { kind: 'ask', question: 'Objective: own the monthly report.', text: 'Is my objective too big for 90 days?', lang: 'en' }, A);
  ok(r.status === 200 && r.j.feedback.answer, 'an ask trial returns an answer', r.j);
  r = await m2('POST', '/api/admin/coach/mode', { mode: 'on' });
  ok(r.status === 401, 'a member cannot open the coach', r.status);
  r = await anon('POST', '/api/admin/coach/mode', { mode: 'maybe' }, A);
  ok(r.status === 400, 'coach mode is validated', r.status);
  r = await anon('POST', '/api/admin/coach/mode', { mode: 'on' }, A);
  ok(r.status === 200 && r.j.mode === 'on', 'the owner opens the coach to members', r.j);
  r = await m2('GET', '/api/coach');
  ok(r.status === 200 && r.j.available === true && r.j.remaining === r.j.per_member && r.j.per_member >= 1, 'a member now sees the coach and the daily allowance', r.j);
  const perDay = r.j.per_member || 6;
  r = await m2('POST', '/api/coach', { kind: 'interview', text: 'too short' });
  ok(r.status === 400 && r.j.field === 'text', 'a short answer is refused before the model is asked', r.j);
  r = await m2('POST', '/api/coach', { kind: 'interview', text: answerEn }, { origin: 'https://evil.example' });
  ok(r.status === 403, 'cross-origin coach request is refused', r.status);
  r = await m2('POST', '/api/coach', { kind: 'interview', question: 'Tell me about pressure.', text: answerEn, lang: 'en' });
  ok(r.status === 200 && r.j.feedback.strengths.length >= 1 && r.j.usage.remaining === perDay - 1 && !r.text.includes('we still reached the final'), 'a member gets feedback, the allowance drops, and the answer is not echoed back whole', r.j);
  for (let i = 1; i < perDay; i++) await m2('POST', '/api/coach', { kind: 'cv', text: 'Managed the social media accounts of the student association', lang: 'en' });
  r = await m2('POST', '/api/coach', { kind: 'interview', text: answerEn });
  ok(r.status === 429 && r.j.scope === 'member', 'the per-member daily limit holds', r.j);
  r = await anon('GET', '/api/admin/coach?days=3', undefined, A);
  ok(r.status === 200 && r.j.mode === 'on' && r.j.today.neurons > 0 && r.j.today.budget_left < r.j.today.budget && r.j.days[0].calls >= perDay + 2, 'the admin page sees calls and the budget used', r.j && r.j.today);
  r = await anon('GET', '/api/admin/audit?limit=30', undefined, A);
  ok(r.status === 200 && r.j.audit.some(x => x.action === 'coach.mode'), 'opening the coach is in the audit trail', r.status);
  r = await anon('POST', '/api/admin/coach/mode', { mode: 'off' }, A);
  ok(r.status === 200 && r.j.mode === 'off', 'the owner closes the coach again', r.j);

  /* ── the on-device AI: the owner chooses off, admins only (the pilot) or every member; no text reaches the server ── */
  r = await anon('POST', '/api/admin/coach/device', { mode: 'maybe' }, A);
  ok(r.status === 400 && r.j.field === 'mode', 'the on-device mode is validated', r.j);
  r = await m2('POST', '/api/admin/coach/device', { mode: 'members' });
  ok(r.status === 401, 'a member cannot open the on-device AI', r.status);
  r = await anon('POST', '/api/admin/coach/device', { mode: 'admins' }, A);
  ok(r.status === 200 && r.j.mode === 'admins', 'the owner keeps the on-device AI to admins (the pilot)', r.j);
  r = await anon('GET', '/api/admin/coach?days=3', undefined, A);
  ok(r.status === 200 && r.j.device && r.j.device.configured === true && r.j.device.mode === 'admins' && (r.j.device.admin_only || []).join() === 'ats', 'the admin page sees the on-device mode and which feature stays with admins', r.j && r.j.device);
  r = await m2('GET', '/api/coach?product=the-route');
  ok(r.status === 200 && r.j.device === false, 'a member does not get the on-device AI during the admin pilot', r.j);
  if (adminSession) {
    r = await adminSession('GET', '/api/coach?product=the-pack');
    ok(r.status === 200 && r.j.device === true && r.j.device_pilot === true, 'during the pilot a signed-in admin gets the on-device AI, marked as a pilot (failures then show their technical reason)', r.j);
  }
  r = await anon('POST', '/api/admin/coach/device', { mode: 'members' }, A);
  ok(r.status === 200 && r.j.mode === 'members', 'the owner opens the on-device AI to members', r.j);
  r = await m2('GET', '/api/coach?product=the-route');
  ok(r.status === 200 && r.j.device === true && r.j.available === false && r.j.device_pilot === false, 'a member now gets the on-device AI while the cloud coach stays closed', r.j);
  ok(Array.isArray(r.j.device_closed) && r.j.device_closed.join() === 'ats', 'for a member the ATS deep review stays closed on the device', r.j);
  if (adminSession) { const ra = await adminSession('GET', '/api/coach?product=the-pack'); ok(ra.status === 200 && ra.j.device === true && Array.isArray(ra.j.device_closed) && ra.j.device_closed.length === 0, 'an admin keeps every on-device feature, the ATS deep review included', ra.j); }
  r = await m2('GET', '/api/coach?product=the-pack');
  ok(r.status === 200 && r.j.device === true, 'the on-device AI covers The Pack too', r.j);
  r = await anon('GET', '/api/coach?product=the-route');
  ok(r.status === 200 && r.j.device === false, 'a guest never gets the on-device AI', r.j);
  r = await anon('POST', '/api/admin/coach/device', { mode: 'off' }, A);
  r = await m2('GET', '/api/coach');
  ok(r.status === 200 && r.j.device === false, 'switching the on-device AI off hides it', r.j);
  r = await anon('GET', '/api/admin/audit?limit=30', undefined, A);
  ok(r.status === 200 && r.j.audit.some(x => x.action === 'coach.device'), 'the on-device switch is in the audit trail', r.status);
  await anon('POST', '/api/admin/coach/device', { mode: 'admins' }, A);

  /* ── certificates of completion ── */
  await m2('POST', '/api/account/update', { name: 'QA Graduate' });
  r = await anon('POST', '/api/certificates', { product: 'the-map' });
  ok(r.status === 401, 'a certificate needs a session', r.status);
  r = await m2('POST', '/api/certificates', { product: 'the-moon' });
  ok(r.status === 400 && r.j.field === 'product', 'certificate product is validated', r.j);
  const mf = await anon('GET', '/data/lms/the-map/manifest.json');
  const core = mf.j && mf.j.lessons ? mf.j.lessons : [];
  ok(core.length > 5, 'the build writes the lesson manifest', mf.status);
  /* a record the lesson player writes carries "_order": 2 (The Map's Modules 6, 7 and 8 changed places; server/lib/map-order.js) */
  const lmsRaw = done => ({ data: { keys: { 'mt-lms:the-map': JSON.stringify(done) }, times: { 'mt-lms:the-map': Date.now() }, deleted: {} }, version: Date.now() });
  const lmsDoc = done => lmsRaw(Object.assign({ _order: 2 }, done));
  const some = {}; core.slice(0, 3).forEach(n => { some[n] = true; });
  await m2('PUT', '/api/progress/browser', lmsDoc(some));
  r = await m2('POST', '/api/certificates', { product: 'the-map' });
  ok(r.status === 409 && r.j.done === 3 && r.j.total === core.length, 'no certificate while lessons remain, and the answer says how many', r.j);
  /* a record saved before the reorder (no mark, old numbers: 7.x is today's 6.x, 8.x today's 7.x, 6.x today's 8.x) counts by today's numbers */
  const toOld = n => { const m = /^([678])\.(\d+)$/.exec(n); return m ? { 6: '7', 7: '8', 8: '6' }[m[1]] + '.' + m[2] : n; };
  const old = {}; core.forEach(n => { if (!/^7\./.test(n)) old[toOld(n)] = true; });
  await m2('PUT', '/api/progress/browser', lmsRaw(old));
  r = await m2('POST', '/api/certificates', { product: 'the-map' });
  ok(r.status === 409 && r.j.done === core.filter(n => !/^7\./.test(n)).length, 'a record saved before the module reorder is counted by today\'s lesson numbers', r.j);
  const all = {}; core.forEach(n => { all[n] = true; });
  await m2('PUT', '/api/progress/browser', lmsDoc(all));
  r = await m2('POST', '/api/certificates', { product: 'the-map' }, { origin: 'https://evil.example' });
  ok(r.status === 403, 'cross-origin certificate request is refused', r.status);
  r = await m2('POST', '/api/certificates', { product: 'the-map' });
  ok(r.status === 201 && r.j.certificate.name === 'QA Graduate' && r.j.certificate.lessons === core.length && /\/certificate\?c=/.test(r.j.url), 'the certificate is issued once every core lesson is complete', r.j);
  const certId = r.j.certificate ? r.j.certificate.id : 'x';
  r = await anon('GET', '/api/certificates/' + certId);
  ok(r.status === 200 && r.j.certificate.name === 'QA Graduate' && r.j.certificate.product_name === 'The Map' && !r.text.includes('@') && !('user_id' in r.j.certificate), 'anyone with the link can verify it, and it carries no address', r.j);
  await m2('POST', '/api/account/update', { name: 'QA Graduate Renamed' });
  r = await m2('POST', '/api/certificates', { product: 'the-map' });
  ok(r.status === 201 && r.j.certificate.id === certId && r.j.certificate.name === 'QA Graduate Renamed', 'asking again returns the same certificate with the current name', r.j);
  r = await anon('GET', '/api/certificates/AAAAAAAAAAAAAAAA');
  ok(r.status === 404, 'an unknown certificate reference is a 404', r.status);
  r = await m2('GET', '/api/certificates');
  ok(r.status === 200 && r.j.certificates.length === 1, 'a member lists their certificates', r.j);
  r = await m2('GET', '/api/account/export');
  ok(r.status === 200 && r.text.includes(certId), 'the export includes the certificate', r.status);
  /* trends */
  r = await anon('GET', '/api/admin/trends?days=14', undefined, A);
  ok(r.status === 200 && r.j.axis.length === 14 && r.j.series.accounts.length === 14 && r.j.totals.accounts >= 1 && r.j.totals.certificates >= 1 && r.j.totals.feedback >= 2, 'admin trends give one number per day per measure', r.j && r.j.totals);
  r = await m2('GET', '/api/admin/trends');
  ok(r.status === 401, 'a member cannot read trends', r.status);

  /* ── access codes: a sponsored cohort, seats, aggregate report above the minimum cohort ── */
  r = await m2('POST', '/api/admin/batches', { label: 'x', seats: 5 });
  ok(r.status === 401, 'a member cannot create a batch', r.status);
  r = await anon('POST', '/api/admin/batches', { label: '', seats: 5 }, A);
  ok(r.status === 400 && r.j.field === 'label', 'a batch needs a label', r.j);
  r = await anon('POST', '/api/admin/batches', { label: 'QA Campus ' + stamp, seats: 0 }, A);
  ok(r.status === 400 && r.j.field === 'seats', 'seats are validated', r.j);
  const ends = new Date(Date.now() + 90 * 86400000).toISOString();
  r = await anon('POST', '/api/admin/batches', { label: 'QA Campus ' + stamp, sponsor: 'QA Sponsor', seats: 2, product: 'the-rope', access_ends_at: ends }, A);
  ok(r.status === 201 && /^MTN-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(r.j.batch.code) && r.j.batch.seats_used === 0 && r.j.batch.plan === 'enterprise', 'the owner creates a batch and gets a readable code', r.j);
  const batch = r.j.batch || {};
  r = await anon('POST', '/api/access/redeem', { code: batch.code });
  ok(r.status === 401, 'redeeming needs a session', r.status);
  r = await m2('POST', '/api/access/redeem', { code: 'x' });
  ok(r.status === 400, 'a non-code is refused', r.status);
  r = await m2('POST', '/api/access/redeem', { code: 'MTN-AAAA-AAAA' });
  ok(r.status === 404, 'an unknown code is not valid', r.status);
  r = await m2('POST', '/api/access/redeem', { code: String(batch.code).toLowerCase().replace(/-/g, ' ') });
  ok(r.status === 201 && r.j.batch.label === 'QA Campus ' + stamp && r.j.batch.product === 'the-rope' && r.j.access && !('code' in r.j.batch), 'a member redeems the code however it is typed', r.j);
  r = await m2('POST', '/api/access/redeem', { code: batch.code });
  ok(r.status === 200 && r.j.already === true, 'redeeming twice changes nothing', r.j);
  r = await m2('GET', '/api/access/codes');
  ok(r.status === 200 && r.j.codes.length === 1 && r.j.codes[0].label === 'QA Campus ' + stamp, 'the member sees the code on the account', r.j);
  r = await anon('GET', '/api/admin/entitlements?user=' + encodeURIComponent(email), undefined, A);
  const ent = r.j && r.j.entitlements ? r.j.entitlements.find(e => e.source === 'code:' + batch.id) : null;
  ok(!!ent && ent.product === 'the-rope' && ent.plan === 'enterprise' && ent.status === 'active' && ent.ends_at && ent.ends_at.slice(0, 10) === ends.slice(0, 10), 'the code gives an entitlement that ends with the batch', ent);
  r = await anon('GET', '/api/admin/batches/' + batch.id + '/report', undefined, A);
  ok(r.status === 200 && r.j.report.withheld === true && r.j.report.seats_used === 1 && !('products' in r.j.report), 'the cohort report is withheld below the minimum cohort', r.j && r.j.report);
  const c2 = client(), email2 = `cohort+${stamp}@example.test`;
  await c2('POST', '/api/auth/register', { name: 'Cohort Two', email: email2, password: pw, terms: true });
  r = await c2('POST', '/api/access/redeem', { code: batch.code });
  ok(r.status === 201, 'a second member takes the last seat', r.status);
  r = await anon('GET', '/api/admin/batches', undefined, A);
  ok(r.status === 200 && r.j.batches.find(b => b.id === batch.id).seats_used === 2, 'the batch list shows seats used', r.status);
  r = await anon('GET', '/api/admin/batches/' + batch.id + '/report', undefined, A);
  const rep = r.j && r.j.report ? r.j.report : {};
  ok(r.status === 200 && rep.withheld === false && rep.seats_used === 2 && typeof rep.active_last_30_days === 'number' && rep.products && rep.products['the-map'] && !r.text.includes('@example.test') && !r.text.includes('Cohort Two'), 'at the minimum cohort the report gives counts and averages and names no one', rep);
  ok(rep.products && rep.products['the-map'].started === 1 && rep.products['the-map'].average_lessons_completed === null, 'an average over fewer members than the minimum is withheld', rep.products && rep.products['the-map']);
  r = await anon('GET', '/api/admin/batches/' + batch.id + '/report.csv', undefined, A);
  ok(r.status === 200 && /text\/csv/.test(r.headers.get('content-type')) && r.text.includes('Seats used') && !r.text.includes('@'), 'the sponsor report exports as CSV without any address', r.text.slice(0, 80));
  r = await anon('POST', '/api/admin/batches', { label: 'QA One Seat ' + stamp, seats: 1 }, A);
  const one = r.j.batch || {};
  await m2('POST', '/api/access/redeem', { code: one.code });
  r = await c2('POST', '/api/access/redeem', { code: one.code });
  ok(r.status === 409, 'a full batch refuses the next member', r.status);
  r = await anon('POST', '/api/admin/batches', { label: 'QA Expired ' + stamp, seats: 5, redeem_by: new Date(Date.now() - 86400000).toISOString() }, A);
  r = await c2('POST', '/api/access/redeem', { code: r.j.batch.code });
  ok(r.status === 410, 'a code past its last day is refused', r.status);
  r = await anon('PATCH', '/api/admin/batches/' + batch.id, { revoked: true, withdraw_access: true }, A);
  ok(r.status === 200 && r.j.batch.revoked === true && r.j.withdrawn === 2, 'withdrawing a batch can end the access it gave', r.j);
  r = await c2('POST', '/api/access/redeem', { code: batch.code });
  ok(r.status === 404, 'a withdrawn code reads as not valid', r.status);
  r = await anon('GET', '/api/admin/entitlements?user=' + encodeURIComponent(email), undefined, A);
  ok(r.j.entitlements.find(e => e.source === 'code:' + batch.id).status === 'revoked', 'the member entitlement from the withdrawn batch is revoked', r.status);
  r = await anon('GET', '/api/admin/audit?limit=40', undefined, A);
  ok(['batch.create', 'batch.update', 'batch.report.export'].every(x => r.j.audit.some(a => a.action === x)), 'batch actions are in the audit trail', r.status);
  r = await m2('GET', '/api/admin/batches');
  ok(r.status === 401, 'a member cannot list batches', r.status);

  /* ── site-wide notice: public, bilingual, off after its last day ── */
  r = await m2('POST', '/api/admin/notice', { on: true, en: 'x', id: 'y' });
  ok(r.status === 401, 'a member cannot set the notice', r.status);
  r = await anon('POST', '/api/admin/notice', { on: true, en: 'Only English' }, A);
  ok(r.status === 400 && r.j.field === 'id', 'a notice needs both languages', r.j);
  r = await anon('POST', '/api/admin/notice', { on: true, en: 'a', id: 'b', href: 'javascript:alert(1)', link_en: 'x', link_id: 'y' }, A);
  ok(r.status === 400 && r.j.field === 'href', 'a notice link must be a path or https', r.j);
  const dayPlus = n => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
  const noticeBody = { on: true, en: 'QA notice ' + stamp, id: 'Pengumuman QA ' + stamp, href: '/pricing', link_en: 'See plans', link_id: 'Lihat paket', until: dayPlus(2) };
  r = await anon('POST', '/api/admin/notice', noticeBody, A);
  ok(r.status === 200 && r.j.live === true && r.j.notice.key, 'the owner switches a notice on', r.j);
  const noticeKey = r.j.notice && r.j.notice.key;
  r = await anon('GET', '/api/notice');
  ok(r.status === 200 && r.j.notice && r.j.notice.text.en === noticeBody.en && r.j.notice.text.id === noticeBody.id && r.j.notice.link.href === '/pricing' && r.j.notice.key === noticeKey, 'every visitor can read the notice', r.j);
  r = await anon('POST', '/api/admin/notice', { ...noticeBody, on: false }, A);
  r = await anon('POST', '/api/admin/notice', noticeBody, A);
  ok(r.j.notice && r.j.notice.key === noticeKey, 'switching a notice off and on keeps its key', r.j);
  r = await anon('POST', '/api/admin/notice', { ...noticeBody, until: dayPlus(-2) }, A);
  ok(r.status === 200 && r.j.live === false, 'a notice past its last day is not live', r.j);
  r = await anon('GET', '/api/notice');
  ok(r.status === 200 && r.j.notice === null, 'an expired notice is not served', r.j);
  r = await anon('POST', '/api/admin/notice', { ...noticeBody, on: false }, A);
  ok(r.status === 200 && r.j.live === false, 'the notice is switched off', r.j);
  r = await anon('GET', '/api/admin/audit?limit=40', undefined, A);
  ok(r.j.audit.some(a => a.action === 'notice.set'), 'notice changes are in the audit trail', r.j.audit.length);

  /* ── letters: draft, queue, daily batches that resume, one message per address, unsubscribe ── */
  if (process.env.D1_SQLITE) {
    /* the local database keeps earlier runs: park their recipients and letters so the counts below are exact */
    sql("UPDATE letters SET status = 'cancelled' WHERE status IN ('queued', 'sending')");
    sql("DELETE FROM mail_log WHERE kind = 'letter'");
    sql("UPDATE users SET marketing_opt_in = 0");
    sql("UPDATE leads SET unsubscribed_at = COALESCE(unsubscribed_at, '2026-01-01T00:00:00Z') WHERE kind = 'newsletter'");
    const t0 = new Date().toISOString();
    /* recipients: one member (Indonesian), two confirmed subscribers; m2 unsubscribed as a member although the address is on the newsletter list */
    sql("UPDATE users SET marketing_opt_in = 1, email_verified_at = COALESCE(email_verified_at, ?), locale = 'id' WHERE email = ?", [t0, email2]);
    await anon('POST', '/api/leads/newsletter', { email: `news3+${stamp}@example.test`, consent: true, source_page: '/' });
    await anon('POST', '/api/leads/newsletter', { email, consent: true, source_page: '/' });
    sql("UPDATE leads SET status = 'confirmed', confirmed_at = ?, unsubscribed_at = NULL WHERE kind = 'newsletter' AND email IN (?, ?, ?)", [t0, `news+${stamp}@example.test`, `news3+${stamp}@example.test`, email]);
    sql("UPDATE users SET unsubscribed_at = ? WHERE email = ?", [t0, email]);

    r = await m2('GET', '/api/admin/letters');
    ok(r.status === 401, 'a member cannot list letters', r.status);
    r = await anon('GET', '/api/letters');
    ok(r.status === 200 && r.j.signed_in === false && r.j.letters.length === 0, 'a guest gets no letters', r.j);
    r = await anon('POST', '/api/admin/letters', { subject_en: 'Only English', body_en: 'Hello' }, A);
    ok(r.status === 400 && r.j.field === 'subject_id', 'a letter needs both languages', r.j);
    r = await anon('POST', '/api/admin/letters', { subject_en: 'QA letter ' + stamp, subject_id: 'Surat QA ' + stamp, body_en: 'First paragraph.\n\nSecond <b>paragraph</b> https://metanoialabs.net/pricing.', body_id: 'Paragraf pertama.\n\nParagraf kedua.' }, A);
    ok(r.status === 201 && r.j.letter.status === 'draft' && r.j.letter.audience === 'all', 'the owner saves a draft', r.j);
    const letter = (r.j.letter || {}).id;
    r = await anon('PATCH', '/api/admin/letters/' + letter, { subject_en: 'QA letter v2 ' + stamp }, A);
    ok(r.status === 200 && r.j.letter.subject_en === 'QA letter v2 ' + stamp && r.j.letter.subject_id === 'Surat QA ' + stamp, 'a draft can be edited', r.j);
    r = await anon('POST', '/api/admin/letters/' + letter + '/test', {}, A);
    ok(r.status === 200 && r.j.ok && r.j.sent === 0 && /not configured/.test(r.j.reason || ''), 'a test send reports that no mail key is set here', r.j);
    r = await anon('GET', '/api/admin/letters', undefined, A);
    ok(r.status === 200 && r.j.audience.all === 3 && r.j.audience.members === 1 && r.j.audience.subscribers === 2 && r.j.budget.cap === 2, 'the audience counts each address once and skips the unsubscribed member', { a: r.j.audience, b: r.j.budget });
    r = await m2('GET', '/api/letters');
    ok(r.status === 200 && !r.j.letters.some(l => l.id === letter), 'a draft is not shown in the portal', r.j);
    r = await anon('POST', '/api/admin/letters/run', {}, A);
    ok(r.status === 200 && r.j.run.idle === true, 'nothing is sent while no letter is queued', r.j);
    r = await anon('POST', '/api/admin/letters/' + letter + '/queue', {}, A);
    ok(r.status === 200 && r.j.letter.status === 'queued' && r.j.letter.total === 3 && r.j.days === 2, 'queueing fixes the audience and estimates the days', r.j);
    r = await anon('PATCH', '/api/admin/letters/' + letter, { subject_en: 'too late' }, A);
    ok(r.status === 409, 'a queued letter cannot be edited', r.status);
    r = await anon('POST', '/api/admin/letters/run', {}, A);
    ok(r.status === 200 && r.j.run.sent === 2 && r.j.run.remaining === 1 && r.j.run.mock === true && !r.j.run.finished, 'the first batch stops at the daily cap', r.j);
    r = await anon('POST', '/api/admin/letters/run', {}, A);
    ok(r.status === 200 && r.j.run.skipped === 'budget' && !r.j.run.sent, 'a second run on the same day sends nothing', r.j);
    r = await m2('GET', '/api/letters');
    ok(r.status === 200 && r.j.letters.some(l => l.id === letter && l.title.id === 'Surat QA ' + stamp && l.body.en.indexOf('<b>') >= 0), 'a letter under way shows in the portal as plain text', r.j);
    sql("UPDATE mail_log SET day = '2026-01-01' WHERE kind = 'letter'");   /* the next day */
    r = await anon('POST', '/api/admin/letters/run', {}, A);
    ok(r.status === 200 && r.j.run.sent === 1 && r.j.run.remaining === 0 && r.j.run.finished === true, 'the next day finishes the letter', r.j);
    r = await anon('GET', '/api/admin/letters', undefined, A);
    const sentL = (r.j.letters || []).find(l => l.id === letter) || {};
    ok(sentL.status === 'sent' && sentL.sent === 3 && sentL.failed === 0 && sentL.total === 3, 'the letter is marked sent with every address counted once', sentL);
    ok(Number(sqlGet('SELECT COUNT(*) FROM letter_sends WHERE letter_id = ?', [letter])) === 3 && Number(sqlGet("SELECT COUNT(*) FROM mail_log WHERE kind = 'letter' AND ref = ?", [letter])) === 3, 'three sends and three mail log rows, no duplicates', null);
    r = await anon('POST', '/api/admin/letters/' + letter + '/cancel', {}, A);
    ok(r.status === 409, 'a sent letter cannot be cancelled', r.status);
    /* one-click unsubscribe for a newsletter subscriber, then the next letter skips them */
    const secret = (require('fs').readFileSync('.dev.vars', 'utf8').match(/^SESSION_SECRET=(.+)$/m) || [])[1] || '';
    const leadId = sqlGet("SELECT id FROM leads WHERE kind = 'newsletter' AND email = ?", [`news3+${stamp}@example.test`]);
    const sig = crypto.createHmac('sha256', secret).update('unsub:lead:' + leadId).digest('hex').slice(0, 32);
    r = await anon('POST', `/api/mail/unsubscribe?k=lead&id=${leadId}&sig=${sig}`);
    ok(r.status === 200, 'a newsletter subscriber unsubscribes with one click', r.status);
    r = await anon('POST', `/api/mail/unsubscribe?k=lead&id=${leadId}&sig=${'0'.repeat(32)}`);
    ok(r.status === 404, 'a forged unsubscribe link does nothing', r.status);
    r = await anon('POST', '/api/admin/letters', { subject_en: 'QA members ' + stamp, subject_id: 'Anggota QA ' + stamp, body_en: 'x', body_id: 'y', audience: 'subscribers', show_in_portal: false }, A);
    const letter2 = (r.j.letter || {}).id;
    r = await anon('POST', '/api/admin/letters/' + letter2 + '/queue', {}, A);
    ok(r.status === 200 && r.j.letter.total === 1, 'the next letter skips the address that unsubscribed', r.j);
    r = await anon('POST', '/api/admin/letters/' + letter2 + '/cancel', {}, A);
    ok(r.status === 200 && r.j.letter.status === 'cancelled', 'a queued letter can be stopped', r.j);
    r = await anon('GET', '/api/admin/audit?limit=60', undefined, A);
    ok(['letter.create', 'letter.queue', 'letter.run', 'letter.cancel'].every(x => r.j.audit.some(a => a.action === x)), 'letter actions are in the audit trail', r.j.audit.map(a => a.action).slice(0, 12));
  }

  /* ── lessons report: completion from saved progress, opens and quiz answers from player events ── */
  r = await m2('GET', '/api/admin/content');
  ok(r.status === 401, 'a member cannot read the lessons report', r.status);
  r = await anon('GET', '/api/admin/content?days=30', undefined, A);
  ok(r.status === 200 && r.j.products.length === 4 && r.j.products.every(p => p.core > 0 && p.lessons.length === p.core && !p.unavailable), 'the lessons report lists every core lesson of four products', r.j.products && r.j.products.map(p => [p.slug, p.core, p.unavailable]));
  const ropeOf = j => j.products.find(p => p.slug === 'the-rope'), l11 = j => ropeOf(j).lessons.find(l => l.n === '1.1');
  const before = r.j;
  ok(l11(before).title.length > 3, 'lessons carry their titles', l11(before));
  const mapP = before.products.find(p => p.slug === 'the-map');
  ok(mapP.started >= 1 && mapP.finished >= 1 && mapP.finished <= mapP.started && mapP.certificates >= 1 && mapP.lessons[0].completed >= mapP.finished, 'completion is counted from saved progress', { s: mapP.started, f: mapP.finished, c: mapP.certificates });
  /* five visitors: two open lesson 1.1 (one of them on the sample), one completes it, all five answer question 1 */
  const who = i => 'qa-' + stamp + '-lesson' + i + '-0123456789';
  const lev = (name, props) => ({ name, page: '/products/the-rope/', props: { pillar: 'the-rope', lesson: '1.1', ...props } });
  await anon('POST', '/api/events', { anon_id: who(1), events: [lev('lms.lesson.opened', { module: '1', sample: 1 }), lev('lms.check.answered', { q: 1, correct: false }), lev('lms.check.answered', { q: 1, correct: true }),
    { name: 'lms.sample.join_clicked', props: { pillar: 'the-rope', sample: 1 } }] });
  await anon('POST', '/api/events', { anon_id: who(2), events: [lev('lms.lesson.opened', { module: '1' }), lev('lms.lesson.opened', { module: '1' }), lev('lms.lesson.completed', {}), lev('lms.check.answered', { q: 1, correct: true }),
    { name: 'lms.sample.converted', props: { pillar: 'the-rope' } }] });
  for (const i of [3, 4, 5]) await anon('POST', '/api/events', { anon_id: who(i), events: [lev('lms.check.answered', { q: 1, correct: false })] });
  r = await anon('GET', '/api/admin/content?days=30', undefined, A);
  const after = r.j, d = k => l11(after)[k] - l11(before)[k];
  ok(d('opened_window') === 2 && d('completed_window') === 1, 'opens and completions count each visitor once', { o: d('opened_window'), c: d('completed_window') });
  ok(d('quiz_answers') === 5 && d('quiz_wrong') === 4, 'only a visitor\'s first answer to a question counts', { a: d('quiz_answers'), w: d('quiz_wrong') });
  const sd = k => ropeOf(after).sample[k] - ropeOf(before).sample[k];
  ok(sd('visitors') === 1 && sd('joins') === 1 && sd('converted') === 1, 'the sample funnel counts readers, join clicks and returns', ropeOf(after).sample);
  ok(after.hardest.some(h => h.product === 'the-rope' && h.lesson === '1.1' && h.q === 1 && h.answers >= 5 && h.wrong_rate > 0) && typeof after.tracking_since === 'string', 'a question with enough answers is ranked by difficulty', after.hardest.slice(0, 3));
  r = await anon('GET', '/api/admin/content?days=30', undefined, { authorization: 'Bearer wrong' });
  ok(r.status === 401, 'the lessons report needs the admin token', r.status);
  r = await anon('GET', '/api/admin/content.csv?days=30', undefined, A);
  ok(r.status === 200 && /text\/csv/.test(r.headers.get('content-type') || '') && r.text.startsWith('product,lesson,title,') && r.text.split('\n').length > 170 && !/@/.test(r.text), 'the lessons report downloads as CSV without any address', r.text.slice(0, 120));
  r = await anon('GET', '/api/admin/audit?limit=20', undefined, A);
  ok(r.j.audit.some(a => a.action === 'content.export'), 'the lessons export is in the audit trail', r.j.audit.length);

  /* ── reminders without e-mail: the calendar feed and push notifications ── */
  const jkt = n => new Date(Date.now() + 7 * 3600000 + n * 86400000).toISOString().slice(0, 10);   /* a day in Jakarta, n days from today */
  if (process.env.D1_SQLITE) sql('DELETE FROM push_subscriptions');
  const weekday = new Date(jkt(0) + 'T00:00:00Z').getUTCDay();
  const compass = {
    compass_applications: JSON.stringify([{ id: 'qa1', company: 'QA Co ' + stamp, role: 'Analyst; Data, Jakarta', status: 'active', stage: 7, deadline: jkt(1), nextAction: 'Prepare five stories', nextActionDue: jkt(0), notes: 'private note ' + stamp },
      { id: 'qa2', company: 'Gone Co', role: 'X', status: 'rejected', deadline: jkt(1) }]),
    compass_goals: JSON.stringify([{ id: 'g1', title: 'Finish the CV modules', due: jkt(20), done: false }, { id: 'g2', title: 'Done goal', due: jkt(3), done: true }]),
    compass_habits: JSON.stringify([{ id: 'h1', name: { en: 'Daily module', id: 'Modul harian' }, days: [weekday], remind: '07:30', log: {} }])
  };
  const ct = Date.now(), ctimes = {}; Object.keys(compass).forEach(k => { ctimes[k] = ct; });
  r = await m2('PUT', '/api/progress/browser', { data: { keys: compass, times: ctimes, deleted: {} }, version: ct });
  ok(r.status === 200, 'Compass dates are mirrored to the account', r.status);
  r = await anon('GET', '/api/calendar');
  ok(r.status === 401, 'the calendar setting needs a session', r.status);
  r = await m2('GET', '/api/calendar');
  ok(r.status === 200 && r.j.enabled === false && r.j.url === null, 'the calendar feed is off until the member turns it on', r.j);
  r = await m2('POST', '/api/calendar/on');
  ok(r.status === 200 && r.j.enabled && /\/api\/calendar\/feed\.ics\?u=[0-9a-f]{32}&k=[0-9a-f]{40}$/.test(r.j.url), 'turning the feed on gives a signed private address', r.j);
  const feedPath = u => { const x = new URL(u); return x.pathname + x.search; };
  const feed1 = feedPath(r.j.url || 'http://x/');
  r = await anon('GET', feed1);
  const icsLines = r.text.split('\r\n');
  ok(r.status === 200 && /text\/calendar/.test(r.headers.get('content-type') || '') && /no-store/.test(r.headers.get('cache-control') || '') && icsLines[0] === 'BEGIN:VCALENDAR' && icsLines.includes('END:VCALENDAR'), 'a calendar app can read the feed without signing in', r.text.slice(0, 80));
  const unfolded = r.text.replace(/\r\n /g, '');
  ok(/SUMMARY:(Deadline|Tenggat): QA Co/.test(unfolded) && unfolded.includes('Analyst\\; Data\\, Jakarta') && unfolded.includes('DTSTART;VALUE=DATE:' + jkt(1).replace(/-/g, '')) && unfolded.includes('Prepare five stories') && unfolded.includes('Finish the CV modules') && unfolded.includes('TRIGGER:-PT15H'),
    'the feed carries the deadline, the next step and the goal date, with an alert', unfolded.split('\r\n').filter(l => /^(SUMMARY|DTSTART|TRIGGER)/.test(l)));
  ok(!unfolded.includes('Gone Co') && !unfolded.includes('Done goal') && !unfolded.includes('private note') && !unfolded.includes('@example.test') && icsLines.every(l => Buffer.byteLength(l) <= 75), 'closed applications, finished goals, notes and addresses stay out, and lines keep the standard length', icsLines.filter(l => Buffer.byteLength(l) > 75).length);
  r = await anon('GET', feed1.replace(/k=[0-9a-f]{4}/, 'k=0000'));
  ok(r.status === 404, 'a wrong signature opens nothing', r.status);
  r = await m2('POST', '/api/calendar/reset');
  const feed2 = feedPath(r.j.url || 'http://x/');
  ok(r.status === 200 && feed2 !== feed1 && (await anon('GET', feed1)).status === 404 && (await anon('GET', feed2)).status === 200, 'a new address replaces the old one at once', r.j);
  r = await m2('POST', '/api/calendar/off');
  ok(r.status === 200 && r.j.enabled === false && (await anon('GET', feed2)).status === 404, 'turning the feed off closes the address', r.j);

  r = await anon('GET', '/api/push');
  ok(r.status === 200 && r.j.configured === true && String(r.j.key).length === 87 && r.j.devices === 0, 'the public push key is served', r.j);
  const uaKey = crypto.createECDH('prime256v1'); uaKey.generateKeys();
  const subOf = n => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/qa-' + stamp + '-' + n, keys: { p256dh: uaKey.getPublicKey().toString('base64url'), auth: crypto.randomBytes(16).toString('base64url') } });
  r = await anon('POST', '/api/push/subscribe', { subscription: subOf(1) });
  ok(r.status === 401, 'turning reminders on needs a session', r.status);
  r = await m2('POST', '/api/push/subscribe', { subscription: { ...subOf(1), endpoint: 'https://evil.example/push' } });
  ok(r.status === 400 && r.j.field === 'endpoint', 'only a known push service is accepted as an address', r.j);
  r = await m2('POST', '/api/push/subscribe', { subscription: subOf(1), lang: 'id' });
  ok(r.status === 201 && r.j.devices === 1, 'a member turns reminders on for a device', r.j);
  r = await m2('POST', '/api/push/subscribe', { subscription: subOf(1), lang: 'id' });
  ok(r.status === 201 && r.j.devices === 1, 'the same device is not counted twice', r.j);
  r = await m2('POST', '/api/push/test');
  ok(r.status === 200 && r.j.sent === 1 && r.j.failed === 0, 'a test notification is built for the device', r.j);
  r = await c2('POST', '/api/push/subscribe', { subscription: subOf(2) });
  ok(r.status === 201 && r.j.devices === 1, 'another member has their own device', r.j);
  r = await anon('GET', '/api/admin/reminders', undefined, A);
  ok(r.status === 200 && r.j.configured && r.j.devices >= 2 && r.j.members >= 2 && r.j.per_run > 0, 'the owner sees how many devices have reminders on', r.j);
  r = await m2('GET', '/api/admin/reminders');
  ok(r.status === 401, 'a member cannot read the reminders panel', r.status);
  r = await anon('POST', '/api/admin/reminders/run', {}, A);
  ok(r.status === 200 && r.j.run.day === jkt(0) && (process.env.D1_SQLITE ? r.j.run.looked === 2 && r.j.run.sent === 1 && r.j.run.quiet === 1 : r.j.run.sent >= 1), 'the daily run notifies the member with something due and stays quiet for the other', r.j);
  r = await anon('POST', '/api/admin/reminders/run', {}, A);
  ok(r.status === 200 && r.j.run.looked === 0, 'a device is looked at once a day', r.j);
  r = await m2('GET', '/api/account/export');
  ok(r.status === 200 && r.j.reminder_devices.length === 1 && r.j.reminder_devices[0].push_service === 'fcm.googleapis.com' && !JSON.stringify(r.j.reminder_devices).includes('auth') && Array.isArray(r.j.calendar_feed), 'the account export lists reminder devices without their keys', r.j.reminder_devices);
  r = await m2('POST', '/api/push/unsubscribe', { endpoint: subOf(1).endpoint });
  ok(r.status === 200 && r.j.devices === 0, 'a member turns reminders off', r.j);
  r = await m2('POST', '/api/push/test');
  ok(r.status === 409, 'no test without a device', r.status);
  r = await anon('GET', '/api/admin/audit?limit=20', undefined, A);
  ok(r.j.audit.some(a => a.action === 'reminders.run'), 'the reminder run is in the audit trail', r.j.audit.length);

  /* ── shareable readiness profile: off by default, the member's choice item by item, read from the account ── */
  r = await anon('GET', '/api/profile');
  ok(r.status === 401, 'profile settings need a session', r.status);
  r = await m2('POST', '/api/events', { events: [{ name: 'assessment.career_map.submitted', props: { scores: { total: 78, band: 'High Camp', dims: [70, 80, 75, 85, 80] }, target_fn: 'consulting' } }] });
  ok(r.status === 202, 'a signed-in Career Map result is recorded', r.status);
  r = await m2('GET', '/api/profile');
  ok(r.status === 200 && r.j.profile.enabled === false && r.j.profile.slug === null && r.j.available.band && r.j.available.band.label === 'High Camp' && r.j.available.band.level === 4 && r.j.available.certificates >= 1 && r.j.available.learning.some(x => x.product === 'the-map' && x.done === x.total),
    'the profile is off, and the member sees what it could show', r.j);
  r = await anon('POST', '/api/profile', { enabled: true });
  ok(r.status === 401, 'switching a profile on needs a session', r.status);
  r = await m2('POST', '/api/profile', { enabled: true });
  const slug1 = r.j.profile && r.j.profile.slug;
  ok(r.status === 200 && r.j.profile.enabled && /^[A-Za-z0-9_-]{14}$/.test(slug1) && r.j.profile.url.endsWith('/p/' + slug1), 'the member switches the profile on and gets a random address', r.j.profile);
  r = await anon('GET', '/api/profile/' + slug1);
  const pub = r.j && r.j.profile;
  ok(r.status === 200 && pub.name.length > 0 && pub.band.label === 'High Camp' && pub.certificates.some(c => c.product === 'the-map' && c.id) && pub.learning.length >= 1 && /max-age=300/.test(r.headers.get('cache-control') || ''), 'anyone with the address reads the profile', pub);
  ok(!/@|user_id|email|dims|scores|target_fn/.test(r.text) && Object.keys(pub.band).sort().join() === 'date,label,level' && Object.keys(pub).sort().join() === 'band,certificates,learning,name,since,updated_at', 'the public answer holds no address, no account id and no score', r.text.slice(0, 200));
  r = await anon('GET', '/p/' + slug1);
  ok(r.status === 200 && r.text.includes('<meta property="og:title" content="') && r.text.includes('Readiness profile · Metanoia Labs</title>') && r.text.includes('window.MT_PROFILE={"slug":"' + slug1 + '"') && /noindex/.test(r.headers.get('x-robots-tag') || '') && !!r.headers.get('content-security-policy'),
    'the page is served with the name in its title, its data, and the security headers', r.text.slice(0, 160));
  r = await m2('POST', '/api/profile', { show_band: false, show_certificates: false });
  r = await anon('GET', '/api/profile/' + slug1);
  ok(r.status === 200 && r.j.profile.band === null && r.j.profile.certificates.length === 0 && r.j.profile.learning.length >= 1, 'an item the member unticked is not served', r.j.profile);
  r = await m2('POST', '/api/profile/reset');
  const slug2 = r.j.profile && r.j.profile.slug;
  ok(r.status === 200 && slug2 && slug2 !== slug1 && (await anon('GET', '/api/profile/' + slug1)).status === 404 && (await anon('GET', '/api/profile/' + slug2)).status === 200, 'a new address replaces the old one at once', r.j.profile);
  r = await m2('PATCH', '/api/admin/profiles/' + slug2, { hidden: true });
  ok(r.status === 401, 'a member cannot take a profile down', r.status);
  r = await anon('GET', '/api/admin/profiles', undefined, A);
  ok(r.status === 200 && r.j.profiles.some(x => x.slug === slug2 && x.enabled && !x.hidden), 'the owner sees which profiles are public', r.j.profiles.length);
  r = await anon('PATCH', '/api/admin/profiles/' + slug2, { hidden: true }, A);
  ok(r.status === 200 && (await anon('GET', '/api/profile/' + slug2)).status === 404 && (await anon('GET', '/p/' + slug2)).status === 404, 'the owner can take a profile down', r.j);
  r = await m2('GET', '/api/profile');
  ok(r.j.profile.hidden_by_admin === true && r.j.profile.enabled === true, 'the member is told, and their own choice is kept', r.j.profile);
  r = await anon('PATCH', '/api/admin/profiles/' + slug2, { hidden: false }, A);
  ok(r.status === 200 && (await anon('GET', '/api/profile/' + slug2)).status === 200, 'and put it back', r.j);
  r = await m2('POST', '/api/profile', { enabled: false });
  ok(r.status === 200 && r.j.profile.enabled === false && (await anon('GET', '/api/profile/' + slug2)).status === 404, 'switching the profile off closes the address', r.j.profile);
  ok((await anon('GET', '/api/profile/short')).status === 404 && (await anon('GET', '/api/profile/' + 'A'.repeat(14))).status === 404, 'an unknown or malformed address finds nothing', null);
  r = await m2('GET', '/api/account/export');
  ok(r.status === 200 && r.j.public_profile.length === 1 && r.j.public_profile[0].slug === slug2, 'the account export includes the profile settings', r.j.public_profile);
  r = await anon('GET', '/api/admin/audit?limit=20', undefined, A);
  ok(r.j.audit.some(a => a.action === 'profile.hide') && r.j.audit.some(a => a.action === 'profile.unhide'), 'taking a profile down is in the audit trail', r.j.audit.length);

  /* ── lead pipeline (docs/21 N-11): follow-up, owner, value, stages, a lead typed in, templates, mentor account ── */
  {
    const jk = n => new Date(Date.now() + 7 * 3600 * 1000 + n * 86400 * 1000).toISOString().slice(0, 10);
    r = await anon('GET', '/api/admin/pipeline');
    ok(r.status === 401, 'the pipeline needs the admin', r.status);
    r = await anon('GET', '/api/admin/pipeline', undefined, A);
    ok(r.status === 200 && r.j.pipeline.stages.length === 6 && r.j.pipeline.today === jk(0), 'the pipeline reports six sales stages and today in Jakarta', r.j);
    const p0 = r.j.pipeline, stageN = (p, s) => p.stages.find(x => x.status === s).n;

    r = await anon('POST', '/api/admin/leads', { company: `Kampus ${stamp}`, name: 'Ibu Sari', org_type: 'campus', value_idr: '15.000.000', follow_up_on: jk(-1), owner: 'QA Owner', locale: 'id' }, A);
    ok(r.status === 201 && r.j.lead.kind === 'enterprise' && r.j.lead.source_page === 'admin' && r.j.lead.value_idr === 15000000 && r.j.lead.email === '' && r.j.lead.payload.org_type === 'campus', 'the team adds an organisation without an e-mail address', r.j);
    ok(r.j.lead.consent.method === 'admin-entry' && r.j.lead.consent.marketing === false, 'a typed-in lead records that nobody consented to marketing', r.j.lead && r.j.lead.consent);
    const pl = r.j.lead;
    r = await anon('POST', '/api/admin/leads', {}, A);
    ok(r.status === 400 && r.j.field === 'name', 'a typed-in lead needs a name or an organisation', r.j);
    r = await anon('POST', '/api/admin/leads', { company: 'X', email: 'nope' }, A);
    ok(r.status === 400 && r.j.field === 'email', 'a typed-in lead rejects a bad e-mail', r.j);
    r = await anon('POST', '/api/admin/leads', { company: 'X', value_idr: 'abc' }, A);
    ok(r.status === 400 && r.j.field === 'value_idr', 'a value must be a whole number', r.j);
    r = await anon('POST', '/api/admin/leads', { company: 'X' }, { ...A, origin: 'https://evil.example' });
    ok(r.status === 403, 'a cross-origin lead is refused', r.status);
    r = await m2('POST', '/api/admin/leads', { company: 'X' });
    ok(r.status === 401, 'a member cannot add a lead', r.status);

    r = await anon('GET', '/api/admin/leads?due=1', undefined, A);
    ok(r.status === 200 && r.j.leads.some(l => l.id === pl.id) && r.j.leads.every(l => l.follow_up_on && l.follow_up_on <= jk(0)), 'the due filter lists what is overdue or due today', r.j.leads && r.j.leads.map(l => l.follow_up_on));
    r = await anon('GET', '/api/admin/pipeline', undefined, A);
    ok(r.j.pipeline.overdue === p0.overdue + 1 && r.j.pipeline.open_value_idr === p0.open_value_idr + 15000000 && stageN(r.j.pipeline, 'new') === stageN(p0, 'new') + 1, 'the pipeline counts the overdue lead and its value', r.j.pipeline);

    r = await anon('PATCH', '/api/admin/leads/' + pl.id, { contacted: true }, A);
    ok(r.status === 200 && r.j.lead.status === 'contacted' && r.j.lead.last_contact_at && r.j.lead.follow_up_on === jk(7), 'logging a contact moves a new lead on and sets the follow-up a week out', r.j.lead);
    r = await anon('GET', '/api/admin/leads?due=1', undefined, A);
    ok(!r.j.leads.some(l => l.id === pl.id), 'a lead with a later follow-up leaves the due list', null);
    r = await anon('PATCH', '/api/admin/leads/' + pl.id, { status: 'proposal', value_idr: 20000000, owner: 'QA Two', follow_up_on: jk(3) }, A);
    ok(r.status === 200 && r.j.lead.status === 'proposal' && r.j.lead.value_idr === 20000000 && r.j.lead.owner === 'QA Two' && r.j.lead.follow_up_on === jk(3), 'stage, value, owner and follow-up are saved', r.j.lead);
    r = await anon('PATCH', '/api/admin/leads/' + pl.id, { contacted: true }, A);
    ok(r.j.lead.status === 'proposal' && r.j.lead.follow_up_on === jk(3), 'a later contact keeps the stage and a follow-up that is still ahead', r.j.lead);
    r = await anon('PATCH', '/api/admin/leads/' + pl.id, { follow_up_on: 'tomorrow' }, A);
    ok(r.status === 400 && r.j.field === 'follow_up_on', 'a follow-up must be a date', r.j);
    r = await anon('PATCH', '/api/admin/leads/' + pl.id, { value_idr: -5 }, A);
    ok(r.status === 400 && r.j.field === 'value_idr', 'a negative value is refused', r.j);
    r = await anon('PATCH', '/api/admin/leads/' + pl.id, { status: 'bogus' }, A);
    ok(r.status === 400, 'an unknown stage is refused', r.status);
    r = await anon('PATCH', '/api/admin/leads/' + pl.id, { email: `kampus+${stamp}@example.test`, name: 'Ibu Sari W' }, A);
    ok(r.j.lead.email === `kampus+${stamp}@example.test` && r.j.lead.name === 'Ibu Sari W', 'the address of a typed-in lead can be filled in later', r.j.lead);
    r = await anon('PATCH', '/api/admin/leads/' + lead.id, { email: 'changed@example.test' }, A);
    ok(r.status === 200 && r.j.lead.email === `ent+${stamp}@example.test`, 'the address on a submitted form cannot be rewritten', r.j.lead && r.j.lead.email);
    r = await anon('PATCH', '/api/admin/leads/' + pl.id, { status: 'won', follow_up_on: jk(-2) }, A);
    ok(r.j.lead.status === 'won', 'a lead is marked won', r.j.lead);
    r = await anon('GET', '/api/admin/pipeline', undefined, A);
    ok(r.j.pipeline.won === p0.won + 1 && r.j.pipeline.won_value_idr === p0.won_value_idr + 20000000 && r.j.pipeline.overdue === p0.overdue && r.j.pipeline.open_value_idr === p0.open_value_idr, 'a won lead counts as won, and its follow-up no longer counts', r.j.pipeline);
    r = await anon('GET', '/api/admin/leads?due=1', undefined, A);
    ok(!r.j.leads.some(l => l.id === pl.id), 'a closed lead is never due', null);

    r = await anon('GET', '/api/admin/leads.csv?kind=enterprise', undefined, A);
    ok(r.status === 200 && r.text.split('\n')[0].endsWith('follow_up_on,owner,value_idr,last_contact_at') && r.text.includes('QA Two,20000000'), 'the export carries follow-up, owner, value and last contact', r.text.split('\n')[0]);
    r = await anon('GET', '/api/admin/stats', undefined, A);
    ok(r.j.pipeline && typeof r.j.pipeline.overdue === 'number', 'admin stats carry the pipeline', r.j.pipeline);
    r = await anon('GET', '/api/admin/digest?days=7', undefined, A);
    ok(r.status === 200 && /Follow-ups: \d+ overdue/.test(r.j.text) && /Sales pipeline: \d+ open, worth Rp [\d.]+ · won \d+, worth Rp [\d.]+/.test(r.j.text), 'the weekly summary reports follow-ups and the pipeline', r.j.text && r.j.text.slice(0, 900));

    /* reply templates */
    r = await anon('GET', '/api/admin/lead-templates', undefined, A);
    ok(r.status === 200 && r.j.custom === false && r.j.templates.length === 5 && r.j.templates.every(t => t.subject_en && t.body_en && t.subject_id && t.body_id), 'five built-in reply templates in both languages', r.j.templates && r.j.templates.length);
    ok(r.j.templates.every(t => !/[—–→]/.test(t.body_en + t.body_id)), 'the templates use plain punctuation', null);
    r = await m2('GET', '/api/admin/lead-templates');
    ok(r.status === 401, 'a member cannot read the templates', r.status);
    r = await anon('POST', '/api/admin/lead-templates', { templates: [] }, A);
    ok(r.status === 400, 'an empty template set is refused', r.status);
    r = await anon('POST', '/api/admin/lead-templates', { templates: [{ key: 'one', label: 'One', subject_en: 'S', body_en: 'B' }, { key: 'one', label: 'Two', subject_en: 'S', body_en: 'B' }] }, A);
    ok(r.status === 400 && r.j.field === 'key', 'two templates cannot share a key', r.j);
    r = await anon('POST', '/api/admin/lead-templates', { templates: [{ key: 'one', label: 'One', subject_en: 'S' }] }, A);
    ok(r.status === 400 && r.j.field === 'body_en', 'a template needs an English text', r.j);
    r = await anon('POST', '/api/admin/lead-templates', { templates: [{ key: 'one', label: 'One', kind: 'enterprise', subject_en: 'S {company}', body_en: 'B {name}' }] }, A);
    ok(r.status === 200 && r.j.custom === true && r.j.templates.length === 1, 'the team saves its own templates', r.j);
    r = await anon('GET', '/api/admin/lead-templates', undefined, A);
    ok(r.j.custom === true && r.j.templates[0].key === 'one', 'the saved templates are served', r.j);
    r = await anon('POST', '/api/admin/lead-templates', { reset: true }, A);
    ok(r.status === 200 && r.j.custom === false && r.j.templates.length === 5, 'the built-in set can be restored', r.j && r.j.custom);

    /* an accepted mentor application becomes an account */
    r = await anon('GET', '/api/admin/leads?kind=mentor&q=' + encodeURIComponent(`men+${stamp}`), undefined, A);
    const ml = r.j.leads[0];
    r = await anon('POST', '/api/admin/leads/' + ml.id + '/convert', undefined, A);
    ok(r.status === 409 && r.j.field === 'status', 'only an accepted application becomes an account', r.j);
    r = await anon('POST', '/api/admin/leads/' + lead.id + '/convert', undefined, A);
    ok(r.status === 400, 'an organisation cannot become a mentor account', r.status);
    await anon('PATCH', '/api/admin/leads/' + ml.id, { status: 'accepted' }, A);
    r = await anon('POST', '/api/admin/leads/' + ml.id + '/convert', undefined, A);
    ok(r.status === 201 && r.j.created === true && r.j.user.role === 'mentor' && r.j.user.email === `men+${stamp}@example.test` && r.j.lead.user_id === r.j.user.id, 'an accepted mentor gets a new account with the mentor role', r.j);
    ok(r.j.invited === false && !!r.j.reason, 'without a mail key the admin is told no invitation went out', r.j && r.j.reason);
    if (process.env.D1_SQLITE) {
      ok(sqlGet('SELECT pw_hash FROM users WHERE id = ?', [r.j.user.id]) === '' && sqlGet('SELECT COALESCE(email_verified_at, \'none\') FROM users WHERE id = ?', [r.j.user.id]) === 'none', 'the new account has no password and an unproven address', null);
      ok(Number(sqlGet("SELECT COUNT(*) FROM tokens WHERE kind = 'reset' AND user_id = ? AND used_at IS NULL", [r.j.user.id])) === 1, 'one link to choose a password is waiting', null);
    }
    r = await client()('POST', '/api/auth/login', { email: `men+${stamp}@example.test`, password: '' });
    ok(r.status === 400 || r.status === 401, 'nobody can sign in to the new account without the link', r.status);
    r = await anon('POST', '/api/admin/leads/' + ml.id + '/convert', undefined, A);
    ok(r.status === 200 && r.j.created === false && r.j.user.role === 'mentor', 'converting twice opens no second account', r.j);
    /* an applicant who already has an account keeps it and gains the role */
    r = await anon('POST', '/api/leads/mentor', { name: 'QA Member', email, expertise: 'Finance', years: '6', terms: true });
    const ml2 = r.j && r.j.id;
    await anon('PATCH', '/api/admin/leads/' + ml2, { status: 'accepted' }, A);
    r = await anon('POST', '/api/admin/leads/' + ml2 + '/convert', undefined, A);
    ok(r.status === 200 && r.j.created === false && r.j.user.email === email && r.j.user.role === 'mentor', 'an applicant with an account keeps it and gains the mentor role', r.j);
    r = await m2('GET', '/api/auth/me');
    ok(r.status === 200 && r.j.user.role === 'mentor', 'the member sees the mentor role on the next request', r.j && r.j.user);
    r = await m2('GET', '/api/admin/stats');
    ok(r.status === 401, 'a mentor is not an admin', r.status);
    r = await anon('GET', '/api/admin/audit?limit=60', undefined, A);
    const acts2 = r.j.audit.map(a => a.action);
    ok(['lead.create', 'lead.convert', 'lead_templates.save', 'lead_templates.reset'].every(a => acts2.includes(a)), 'pipeline writes are in the audit trail', acts2.slice(0, 20));
  }

  /* ── automatic member e-mails: welcome, exam countdown, first week, the weekly hand-over, the exam stop link ── */
  if (process.env.D1_SQLITE) {
    const now = Date.now(), ago = d => new Date(now - d * 86400000).toISOString(), nowIso = new Date(now).toISOString();
    const jkt = n => new Date(now + 7 * 3600000 + n * 86400000).toISOString().slice(0, 10);   /* a Jakarta calendar day, n days from today */
    /* earlier members and results are parked: each rule counts as already sent for them, on a day outside today's budget */
    for (const k of ['welcome', 'day7', 'weekly']) sql("INSERT INTO mail_log (id, class, kind, ref, to_hash, day, status, created_at) SELECT lower(hex(randomblob(16))), 'lifecycle', ?, id, 'qa', '2026-01-01', 'sent', ? FROM users", [k, nowIso]);
    sql("INSERT INTO mail_log (id, class, kind, ref, to_hash, day, status, created_at) SELECT lower(hex(randomblob(16))), 'lifecycle', 'weakest', id, 'qa', '2026-01-01', 'sent', ? FROM leads WHERE kind = 'results'", [nowIso]);
    sql("UPDATE progress SET data_json = '{}' WHERE instr(data_json, 'tl_plan') > 0");
    const mk = (tag, { days, verified = true, marketing = 0, locale = 'en' }) => {
      const id = 'lc' + tag + stamp;
      sql("INSERT INTO users (id, email, name, pw_hash, role, locale, email_verified_at, consent_json, marketing_opt_in, created_at, updated_at) VALUES (?, ?, ?, 'x', 'member', ?, ?, '{}', ?, ?, ?)",
        [id, `lc-${tag}+${stamp}@example.test`, 'QA ' + tag, locale, verified ? ago(days) : null, marketing, ago(days), ago(days)]);
      return id;
    };
    const plan = (id, exam) => sql("INSERT OR REPLACE INTO progress (user_id, ns, data_json, version, updated_at) VALUES (?, 'browser', ?, ?, ?)",
      [id, JSON.stringify({ keys: { tl_plan: JSON.stringify({ sessions: [], exam }) }, times: { tl_plan: now } }), now, nowIso]);
    const uW = mk('w', { days: 1, locale: 'id' }), uU = mk('u', { days: 1, verified: false }), uD = mk('d', { days: 8, marketing: 1 }), uK = mk('k', { days: 30, marketing: 1 });
    const uE = mk('e', { days: 20 }), uE2 = mk('f', { days: 20 }), examDay = jkt(14);
    plan(uE, { kind: 'bumn', date: examDay, mail: true, set_at: nowIso });
    plan(uE2, { kind: 'skd', date: jkt(10), mail: false, set_at: nowIso });
    const sentOf = (kind, ref) => Number(sqlGet("SELECT COUNT(*) FROM mail_log WHERE kind = ? AND ref = ? AND status = 'sent'", [kind, ref]));

    r = await anon('GET', '/api/admin/lifecycle');
    ok(r.status === 401, 'without the admin role the member e-mails panel is closed', r.status);
    r = await anon('GET', '/api/admin/lifecycle?locale=id', undefined, A);
    ok(r.status === 200 && r.j.preview.welcome.subject === 'Selamat datang di Metanoia Labs' && r.j.preview.exam.length === 5 && /Test Lab/.test(r.j.preview.day7.text) && r.j.caps.day === 60,
      'the admin sees every automatic e-mail with sample values, in Indonesian on request', r.j && r.j.preview && Object.keys(r.j.preview));
    r = await anon('GET', '/api/admin/lifecycle', undefined, A);
    ok(/E-mail me a countdown/.test(r.j.preview.welcome.text) && /tool=testlab&mode=plan/.test(r.j.preview.exam[0].text) && /Tomorrow/.test(r.j.preview.exam[4].subject), 'the English preview links the Test Lab plan and names the day before', r.j.preview.exam[4]);
    r = await anon('POST', '/api/admin/lifecycle/run', { dry: true }, A);
    const d = (r.j && r.j.run) || {};
    ok(r.status === 200 && d.welcome === 1 && d.exam === 1 && d.day7 === 1 && d.weekly === 1 && d.weakest === 0, 'a dry run counts one welcome, one countdown, one first-week note and one weekly summary', d);
    ok(sentOf('welcome', uW) === 0, 'a dry run sends nothing', sentOf('welcome', uW));
    r = await anon('POST', '/api/admin/lifecycle/run', {}, A);
    const s1 = (r.j && r.j.run) || {};
    ok(r.status === 200 && s1.mock === true && s1.welcome === 1 && s1.exam === 1 && s1.day7 === 1 && s1.weekly === 1, 'the morning run sends them in one batch', s1);
    ok(sentOf('welcome', uW) === 1 && sentOf('welcome', uU) === 0 && sentOf('welcome', uD) === 0, 'the welcome reaches the confirmed new member only, not an unconfirmed address or an older account', [sentOf('welcome', uW), sentOf('welcome', uU), sentOf('welcome', uD)]);
    ok(sentOf('day7', uD) === 1 && sentOf('weekly', uD) === 0 && sentOf('weekly', uK) === 1, 'the first-week note takes the place of the first weekly summary', [sentOf('day7', uD), sentOf('weekly', uD), sentOf('weekly', uK)]);
    ok(sentOf('exam', `${uE}:${examDay}:14`) === 1 && Number(sqlGet("SELECT COUNT(*) FROM mail_log WHERE kind = 'exam' AND ref LIKE ?", [uE2 + ':%'])) === 0, 'the countdown goes to the member who asked for it, at the 14-day step', sentOf('exam', `${uE}:${examDay}:14`));
    r = await anon('POST', '/api/admin/lifecycle/run', {}, A);
    const s2 = (r.j && r.j.run) || {};
    ok(r.status === 200 && !s2.welcome && !s2.exam && !s2.day7 && !s2.weekly, 'a second run the same day sends nothing again', s2);
    r = await anon('GET', '/api/admin/audit?limit=20', undefined, A);
    ok(r.j.audit.some(x => x.action === 'lifecycle.run'), 'running the member e-mails is in the audit trail', r.j.audit.map(x => x.action).slice(0, 8));

    /* the stop link in the countdown, and the restart when the member saves the exam again */
    const secret = (require('fs').readFileSync('.dev.vars', 'utf8').match(/^SESSION_SECRET=(.+)$/m) || [])[1] || '';
    const esig = crypto.createHmac('sha256', secret).update('unsub:exam:' + uE).digest('hex').slice(0, 32);
    r = await anon('GET', `/api/mail/unsubscribe?k=exam&id=${uE}&sig=${'0'.repeat(32)}`);
    ok(r.status === 404, 'a forged countdown stop link does nothing', r.status);
    r = await anon('GET', `/api/mail/unsubscribe?k=exam&id=${uE}&sig=${esig}`);
    ok(r.status === 200 && /Countdown stopped/.test(r.text) && sqlGet('SELECT COUNT(*) FROM users WHERE id = ? AND exam_mail_off_at IS NOT NULL AND unsubscribed_at IS NULL', [uE]) === '1',
      'one click stops the countdown and nothing else', r.status);
    plan(uE, { kind: 'bumn', date: jkt(7), mail: true, set_at: ago(1) });
    r = await anon('POST', '/api/admin/lifecycle/run', {}, A);
    ok(r.status === 200 && r.j.run.exam === 0 && r.j.run.skipped.stopped >= 1, 'a stopped countdown stays stopped', r.j.run);
    plan(uE, { kind: 'bumn', date: jkt(7), mail: true, set_at: new Date().toISOString() });
    r = await anon('POST', '/api/admin/lifecycle/run', {}, A);
    ok(r.status === 200 && r.j.run.exam === 1 && sentOf('exam', `${uE}:${jkt(7)}:7`) === 1, 'saving the exam again in the Test Lab restarts it', r.j.run);

    /* spacing: no two countdown mails on consecutive mornings, except the day-before note */
    const soon = new Date(now - 3600000).toISOString();
    plan(uE2, { kind: 'skd', date: jkt(13), mail: true, set_at: nowIso });
    sql("INSERT INTO mail_log (id, class, kind, ref, to_hash, day, status, created_at) VALUES (lower(hex(randomblob(16))), 'lifecycle', 'exam', ?, 'qa', '2026-01-01', 'sent', ?)", [`${uE2}:${jkt(13)}:30`, soon]);
    r = await anon('POST', '/api/admin/lifecycle/run', {}, A);
    ok(r.status === 200 && r.j.run.exam === 0, 'the 14-day note waits when the previous one left an hour ago', r.j.run);
    plan(uE2, { kind: 'skd', date: jkt(1), mail: true, set_at: nowIso });
    sql("INSERT INTO mail_log (id, class, kind, ref, to_hash, day, status, created_at) VALUES (lower(hex(randomblob(16))), 'lifecycle', 'exam', ?, 'qa', '2026-01-01', 'sent', ?)", [`${uE2}:${jkt(1)}:3`, soon]);
    r = await anon('POST', '/api/admin/lifecycle/run', {}, A);
    ok(r.status === 200 && r.j.run.exam === 1 && sentOf('exam', `${uE2}:${jkt(1)}:1`) === 1, 'the day-before note always goes', r.j.run);
  }

  /* ── deletion ── */
  r = await m2('POST', '/api/account/delete', { password: 'wrong' });
  ok(r.status === 401, 'deletion needs the password', r.status);
  r = await m2('POST', '/api/account/delete', { password: 'another good password' });
  ok(r.status === 200 && r.j.ok, 'deletion scheduled', r.j);
  r = await m2('GET', '/api/auth/me');
  ok(r.status === 401 || (r.status === 200 && r.j.user === null), 'signed out once deletion is scheduled', r.status);
  r = await client()('POST', '/api/auth/login', { email, password: 'another good password' });
  ok(r.status === 403, 'sign-in is blocked while deletion is pending', r.status);

  /* ── sign-out ── */
  const s = client();
  const e2 = `qa2+${stamp}@example.test`;
  await s('POST', '/api/auth/register', { name: 'QA Two', email: e2, password: pw, terms: true });
  r = await s('POST', '/api/auth/logout');
  ok(r.status === 200, 'logout', r.status);
  r = await s('GET', '/api/auth/me');
  ok(r.status === 401 || (r.status === 200 && r.j.user === null), 'signed out', r.status);

  console.log(`api checks: ${pass} passed, ${failN} failed`);
  process.exit(failN ? 1 : 0);
})().catch(e => {
  /* an unexpected error must still end in a FAIL line and the summary line: a run that stops early is a failed run, never a silent one */
  console.error(e);
  console.log('FAIL the run stopped on an unexpected error', String((e && e.message) || e).split('\n')[0].slice(0, 300));
  console.log(`api checks: ${pass} passed, ${failN + 1} failed (stopped early)`);
  process.exit(1);
});
