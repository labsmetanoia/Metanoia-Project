/* The on-device AI (js/mt-ai-local.js, js/coach-core.mjs): how it behaves when the graphics chip, the model or the
   reply fails. The engine is simulated, so this runs anywhere: every failure path of the page's side is exercised
   in a real browser page, and the reply repair and the fitting of long texts are checked directly.

   Runs as part of journeys.js (block B) and by itself:  BASE=http://localhost:8940 node scripts/qa/device-ai.js
   The real engine on a software graphics chip is a separate, manual run: scripts/qa/device-ai-engine.mjs. */
const path = require('path');
let ok = (c, name, extra) => console.log((c ? 'PASS ' : 'FAIL ') + name + (c ? '' : ' → ' + JSON.stringify(extra).slice(0, 400)));
let B = process.env.BASE || 'http://localhost:8940';
async function scenario(br, name, opt, fn) {
  const ctx = await br.newContext(); await ctx.addInitScript(o => {
    window.MT_AI_WAITS = o.waits || [300000, 120000]; window.__log = []; window.__plan = o.plan || []; window.__loads = [];
    const lim = { maxStorageBufferBindingSize: (o.bind || 2048) * 1048576, maxBufferSize: 2048 * 1048576 };
    Object.defineProperty(navigator, 'gpu', { value: { requestAdapter: async () => ({ features: { has: f => f === 'shader-f16' && o.f16 !== false }, limits: lim }) }, configurable: true });
    window.Worker = class { constructor(u) { window.__log.push('worker started'); }
      postMessage(m) { const say = (x, ms) => setTimeout(() => this.onmessage && !this.dead && this.onmessage({ data: x }), ms || 5);
        if (m.t === 'cached') return say({ t: 'cached', yes: !(window.__uncached || []).includes(m.model.id) });
        if (m.t === 'load') { window.__loads.push(m.model.id + ' ctx ' + m.model.ctx); const l = (window.__loadPlan || []).shift(); return say(l || { t: 'ready', ms: 1, gpu: 'test gpu' }, 20); }
        if (m.t === 'remove') { window.__log.push('removed ' + m.model.id); return say({ t: 'removed' }); }
        if (m.t === 'stop') { window.__log.push('stop'); return; }
        if (m.t === 'run') { const p = window.__plan.shift() || { silent: true }; window.__log.push('run ' + JSON.stringify(Object.keys(p)));
          if (p.silent) return; if (p.tokens) say({ t: 'tokens', rid: m.rid, n: 1 }, 10);
          if (p.hangAfterTokens) return; say(p.done ? { t: 'done', rid: m.rid, feedback: p.done, ms: 5 } : Object.assign({ t: 'error', rid: m.rid, gpu: 'test gpu · bind 2048 MB' }, p.error), p.after || 30); } }
      terminate() { this.dead = true; window.__log.push('worker terminated'); } };
  }, opt);
  const p = await ctx.newPage(); await p.goto(B + '/help.html', { waitUntil: 'domcontentloaded' });
  if (opt.ls) await p.evaluate(ls => { for (const k in ls) localStorage.setItem(k, ls[k]); }, opt.ls);
  if (opt.uncached) await p.evaluate(u => { window.__uncached = u; }, opt.uncached);
  if (opt.loadPlan) await p.evaluate(u => { window.__loadPlan = u; }, opt.loadPlan);
  await p.addScriptTag({ url: B + '/js/mt-ai-local.js' });
  try { await fn(p, name); } catch (e) { ok(false, name + ' (threw)', String(e).slice(0, 300)); }
  await ctx.close();
}
const run = (p, payload) => p.evaluate(pl => MT_LOCAL_AI.run('cv', Object.assign({ text: 'Responsible for the weekly report for 42 customers', lang: 'en' }, pl || {})), payload);
const state = p => p.evaluate(() => ({ log: window.__log, loads: window.__loads, ctx: localStorage.getItem('mt-ai-ctx'), build: localStorage.getItem('mt-ai-build'), last: MT_LOCAL_AI.last, pill: !!document.querySelector('.mtl-pill') }));

/* js/coach-core.mjs: a reply cut off anywhere still gives the complete part; long texts are fitted to the model */
async function core() {
  const C = await import('file://' + path.resolve(__dirname, '../../prototype/js/coach-core.mjs'));
  const cv = 'Responsible for the weekly on-time delivery report for 42 retail customers using SQL and Excel. Built a Tableau dashboard.';
  const full = JSON.stringify({ summary: 'A fair fit. Lead with results.', requirements: [{ req: 'SQL', status: 'met', evidence: 'SQL and Excel', fix: '' }, { req: 'Power BI', status: 'missing', evidence: '', fix: 'Name the dashboard tool' }], issues: [{ section: 'Experience', quote: 'Responsible for', problem: 'weak opening', why: 'screening reads verbs', fix: 'start with a verb', rewrite: 'Built the weekly delivery report' }], missing_keywords: ['Looker'], strengths: ['figures'] });
  let structured = 0, text = 0, none = 0;
  for (let i = 1; i <= full.length; i++) { const f = C.parseFeedback('ats', '<think>\n\n</think>\n\n' + full.slice(0, i), cv, 'SQL, Power BI, Looker'); if (!f) none++; else if (f.text) text++; else structured++; }
  ok(text === 0 && none < 45 && structured > full.length - 45, 'a reply cut off at any point keeps its complete part and never shows raw JSON', { structured, text, none, of: full.length });
  const whole = C.parseFeedback('ats', full, cv, 'SQL, Power BI, Looker');
  ok(whole && whole.requirements.length === 2 && whole.issues.length === 1 && whole.issues[0].rewrite, 'a complete reply reads as before', whole);
  ok(C.parseFeedback('ats', '   \n \n', cv, '') === null && C.parseFeedback('ats', '{"summary":', cv, '') === null, 'an empty or unusable reply is no answer', null);
  ok((C.parseFeedback('ask', 'A plain sentence.', 'q', 'c') || {}).text === 'A plain sentence.', 'a reply in plain words is still shown as text', null);
  const big = 'Managed the monthly reporting cycle for the regional finance team. '.repeat(400);
  const a = C.fitForDevice('ats', big.slice(0, 6000), big.slice(0, 12000), 6144), b = C.fitForDevice('ats', big.slice(0, 6000), big.slice(0, 12000), 4096);
  ok(a.fits && b.fits && b.text.length < a.text.length && C.deviceTokens('ats', 4096) < C.deviceTokens('ats', 6144), 'a long CV and job description are fitted to the working memory, tighter when it is smaller', { a: [a.question.length, a.text.length], b: [b.question.length, b.text.length] });
  const dense = '2019-2024 | Rp 1.250.000.000 | +62-812-3456-7890 | a.b_c@x-y.co.id | Q3/Q4 FY23: 17,4% → 23,9% (n=1.204)\n'.repeat(120);
  const d = C.fitForDevice('ats', 'Analyst role. '.repeat(40), dense, 6144);
  ok(d.fits && d.trimmed && d.text.length < 7000, 'a text dense with figures, which costs far more tokens, is shortened further', { len: d.text.length });
  const g = C.parseFeedback('ats', JSON.stringify({ summary: 'Fair.', requirements: [{ req: 'SQL', status: 'met', evidence: 'SQL and Excel', fix: '' }], issues: [{ section: 'Experience', quote: 'Built a Tableau dashboard', problem: 'thin', why: 'x', fix: 'y', rewrite: 'Built a Tableau dashboard.' }], missing_keywords: ['Tableau', 'SQL', 'Looker', 'on-time delivery'], strengths: [] }), cv, 'SQL, Looker');
  ok(g.missing_keywords.join() === 'Looker' && g.issues[0].rewrite === '', 'a keyword the CV has is not listed as missing, and the CV\'s own line is not offered as a rewrite', g);
  ok(C.schemaFor('ats').properties.requirements.minItems === 3, 'an ATS review holds at least three requirements', null);
  ok(C.tokenEstimate('Responsible for the weekly on-time delivery report') >= 9 && C.tokenEstimate('1.250.000') === 9, 'the token estimate errs on the high side', null);
}

/* js/mt-coach.js: a feature the device keeps for admins (the ATS deep review) is closed to a member while the others stay open */
async function gating(br) {
  const see = async (answer, ask) => { const ctx = await br.newContext(); await ctx.route('**/api/coach**', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(answer) }));
    const p = await ctx.newPage(); await p.goto(B + '/help.html', { waitUntil: 'domcontentloaded' }); await p.addScriptTag({ url: B + '/js/mt-coach.js' });
    const r = await p.evaluate(async () => ({ pack: await MT_COACH.statusFor('the-pack'), ats: await MT_COACH.statusFor('the-pack', 'ats'), cv: await MT_COACH.statusFor('the-pack', 'cv') })); if (ask) r.ask = await p.evaluate(() => MT_COACH.request('ats', { question: 'x'.repeat(200), text: 'y'.repeat(400) })); await ctx.close(); return r; };
  let r = await see({ ok: true, available: false, signed_in: true, device: true, device_pilot: false, device_closed: ['ats'] }, true);
  ok(r.pack.available && r.pack.engine === 'device' && r.cv.available && r.cv.engine === 'device' && r.ats.available === false && r.ats.signed_in === true && r.ask.ok === false && /not open to members/.test(r.ask.message), 'a member has the device for the other features, not for the ATS deep review', r);
  r = await see({ ok: true, available: true, trial: false, remaining: 4, per_member: 6, device: true, device_closed: ['ats'] });
  ok(r.cv.engine === 'device' && r.ats.available && r.ats.engine === 'cloud', 'if the cloud coach is open, it answers the feature the device keeps closed', r);
  r = await see({ ok: true, available: false, signed_in: true, device: true, device_pilot: true, device_closed: [] });
  ok(r.ats.available && r.ats.engine === 'device' && r.ats.pilot === true, 'an admin has the ATS deep review on the device', r.ats);
}

async function all(br, base, check) {
  if (base) B = base; if (check) ok = (c, name, extra) => check(!!c, 'On-device AI: ' + name + (c ? '' : ' → ' + JSON.stringify(extra).slice(0, 300)));
  const FB = { strengths: ['a'], improvements: ['b'], rewrite: 'c', checks: {} };
  await core();
  await scenario(br, 'a normal answer', { plan: [{ tokens: 1, done: FB }] }, async (p, n) => { const r = await run(p), s = await state(p); ok(r.ok && r.feedback.rewrite === 'c' && s.loads[0] === 'Qwen3-1.7B-q4f16_1-MLC ctx 6144' && !s.pill, n, { r, s }); });
  await scenario(br, 'a graphics chip that can bind only 128 MB is refused before any download', { bind: 128 }, async (p, n) => { const s = await p.evaluate(() => MT_LOCAL_AI.support()); const r = await run(p, { detail: true }); ok(!s.ok && s.code === 'small' && /128 MB/.test(s.message) && !r.ok && r.code === 'small' && /149 MB/.test(r.message) && (await state(p)).loads.length === 0, n, { s, r }); });
  await scenario(br, 'an unexplained failure: a fresh engine and one more go, which succeeds', { plan: [{ error: { code: 'failed', message: 'TypeError: x is undefined' } }, { done: FB }] }, async (p, n) => { const r = await run(p), s = await state(p); ok(r.ok && s.loads.length === 2 && s.log.filter(x => x === 'worker terminated').length === 1, n, { r, s }); });
  await scenario(br, 'failing twice: the message, the technical reason kept, shown only when asked for', { plan: [{ error: { code: 'failed', message: 'TypeError: x is undefined' } }, { error: { code: 'failed', message: 'TypeError: x is undefined' } }, { error: { code: 'failed', message: 'E3' } }, { error: { code: 'failed', message: 'E4' } }] }, async (p, n) => {
    const r = await run(p), s = await state(p); const r2 = await run(p, { detail: true });
    ok(!r.ok && r.code === 'failed' && !/TypeError/.test(r.message) && r.detail === 'TypeError: x is undefined' && s.last.detail === r.detail && /second attempt/.test(r.message) && /\[failed: E4 \| test gpu/.test(r2.message), n, { r, r2, s }); });
  await scenario(br, 'graphics memory runs out: the smaller working memory is used and kept', { plan: [{ error: { code: 'memory', message: 'GPU device lost: out of memory' } }, { done: FB }] }, async (p, n) => { const r = await run(p), s = await state(p); ok(r.ok && s.loads.join('|') === 'Qwen3-1.7B-q4f16_1-MLC ctx 6144|Qwen3-1.7B-q4f16_1-MLC ctx 4096' && s.ctx === '4096', n, { r, s }); });
  await scenario(br, 'memory runs out at the smaller setting too: says so, no endless retries', { ls: { 'mt-ai-ctx': '4096' }, plan: [{ error: { code: 'memory', message: 'GPU device lost' } }] }, async (p, n) => { const r = await run(p), s = await state(p); ok(!r.ok && r.code === 'memory' && s.loads.length === 1 && /graphics memory/.test(r.message), n, { r, s }); });
  await scenario(br, 'the model fails to load for lack of memory: the smaller setting is tried', { loadPlan: [{ t: 'error', code: 'memory', message: 'GPU out of memory during load' }], plan: [{ done: FB }] }, async (p, n) => { const r = await run(p), s = await state(p); ok(r.ok && s.loads.length === 2 && /ctx 4096/.test(s.loads[1]), n, { r, s }); });
  await scenario(br, 'the 16-bit build gives unreadable replies twice: this device moves to the 32-bit build', { plan: [{ error: { code: 'failed', message: 'unreadable reply (length, 2200 characters): "   "' } }, { error: { code: 'failed', message: 'unreadable reply (length, 2200 characters): "   "' } }, { done: FB }], uncached: ['Qwen3-1.7B-q4f32_1-MLC'] }, async (p, n) => {
    const r = await run(p), s = await state(p);
    const again = run(p); await p.waitForSelector('.mtl-go', { timeout: 5000 }); const consent = await p.textContent('.mtl h2'); await p.click('.mtl-go'); const r2 = await again, s2 = await state(p);
    ok(!r.ok && r.code === 'build' && s.build === 'f32' && s.log.includes('removed Qwen3-1.7B-q4f16_1-MLC') && /Download the AI/.test(consent) && r2.ok && /q4f32_1-MLC/.test(s2.loads[s2.loads.length - 1]), n, { r, s, consent, r2, s2 }); });
  await scenario(br, 'no word for too long: the engine is restarted and the member is told', { waits: [700, 400], plan: [{ silent: true }] }, async (p, n) => { const t = Date.now(); const r = await run(p), s = await state(p); ok(!r.ok && r.code === 'stalled' && Date.now() - t < 5000 && s.log.includes('worker terminated') && !s.pill && s.loads.length === 1, n, { r, s }); });
  await scenario(br, 'the answer stops half-way: also caught', { waits: [3000, 400], plan: [{ tokens: 1, hangAfterTokens: true }] }, async (p, n) => { const r = await run(p), s = await state(p); ok(!r.ok && r.code === 'stalled' && /no output for 0 s|no output/.test(r.detail), n, { r, s }); });
  await scenario(br, 'a GPU command is rejected: the answer is not shown', { plan: [{ error: { code: 'gpu', message: 'Binding size (155582464) is larger than the maximum' } }] }, async (p, n) => { const r = await run(p), s = await state(p); ok(!r.ok && r.code === 'gpu' && /could not be trusted/.test(r.message) && s.loads.length === 1, n, { r, s }); });
  await scenario(br, 'a text too long for the device: said plainly, the engine is kept', { plan: [{ error: { code: 'long', message: 'the text does not fit' } }, { done: FB }] }, async (p, n) => { const r = await run(p); const r2 = await run(p), s = await state(p); ok(!r.ok && r.code === 'long' && /too long/.test(r.message) && r2.ok && s.loads.length === 1, n, { r, r2, s }); });
  await scenario(br, 'Stop: stops, says so, and the next request works', { plan: [{ tokens: 1, hangAfterTokens: true }, { done: FB }] }, async (p, n) => { const pr = run(p); await p.waitForSelector('.mtl-pill button'); await p.waitForTimeout(100); await p.click('.mtl-pill button'); const r = await Promise.race([pr, new Promise(res => setTimeout(() => res({ timeout: true }), 20000))]); const r2 = await run(p); ok(r.code === 'stopped' && r2.ok, n, { r, r2 }); });
  await scenario(br, 'a load that hangs is ended and reported', { waits: [3000, 3000, 500], loadPlan: [{ t: 'progress', p: 0.3, phase: 'prepare' }], plan: [] }, async (p, n) => { const r = await run(p), s = await state(p); ok(!r.ok && r.code === 'stalled' && /while loading/.test(r.detail) && !(await p.locator('.mtl-veil').count()), n, { r, s }); });
  await scenario(br, 'Indonesian messages', { ls: {}, plan: [{ error: { code: 'long', message: 'x' } }] }, async (p, n) => { await p.evaluate(() => { document.documentElement.lang = 'id'; }); const r = await run(p); ok(/terlalu panjang/.test(r.message), n, r); });
  await gating(br);
}
module.exports = { run: all };
if (require.main === module) (async () => {
  const { chromium } = (() => { try { return require('playwright-core'); } catch (e) { return require('playwright'); } })();
  let pass = 0, fail = 0; const br = await chromium.launch({ executablePath: process.env.CHROME || (require('fs').existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined) });
  await all(br, B, (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); c ? pass++ : fail++; });
  await br.close(); console.log('RESULT ' + (fail ? 'some failed' : 'all passed') + ' (' + pass + ' pass, ' + fail + ' fail)'); if (fail) process.exitCode = 1;
})().catch(e => { console.error(e); process.exit(1); });
