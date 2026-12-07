/**
 * The AI coach (docs/21-opportunity-assessment.md, N-01).
 *
 * One review by an open model on Cloudflare Workers AI: one interview answer or one CV bullet, and since 2026-12 also
 * a CV against a job description (ats), a whole practice interview (session), a 90-day plan (plan), one achievement
 * note (win) and one question about the member's own plan or log (ask)
 * (the `AI` binding in wrangler.toml). Everything that keeps it free and honest lives here:
 *
 *   - two limits, both counted from coach_log: a per-member daily limit and a daily budget for the
 *     whole site in Neurons, kept under Cloudflare's free allowance;
 *   - the member's text is sent to the model for this one request and is never stored by us;
 *   - the model is asked for a small JSON object; anything else it returns is shown as plain text;
 *   - members see the coach only when the owner has switched it on (site_settings.coach_mode);
 *     admins can always use it, which is how the quality is judged before it opens.
 *
 * COACH_MOCK = "1" (local runs and CI only) replaces the model with a fixed answer, so the limits,
 * the parsing and the interface can be tested without a Cloudflare account.
 */
import { newId, nowIso } from './http.js';
/* the prompts, limits and reply parsing are shared with the on-device engine (js/mt-ai-worker.mjs) */
import { KINDS, LIMITS, PRODUCT_OF, messages, parseFeedback, validate } from '../../prototype/js/coach-core.mjs';
export { KINDS, PRODUCT_OF, parseFeedback, validate };

const RESERVE = 60;   /* Neurons set aside per request before the real figure is known */

/* Neurons per million tokens [input, output], from Cloudflare's pricing table. An unlisted model is
   counted at the dearest rate here, so the budget errs on the careful side. */
const RATES = {
  '@cf/google/gemma-3-12b-it': [31371, 50560],
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast': [26668, 204805],
  '@cf/mistralai/mistral-small-3.1-24b-instruct': [31876, 50488],
  '@cf/meta/llama-3.1-8b-instruct-fast': [4119, 34868]
};
const DEAREST = [31876, 204805];

export const coachModel = env => env.COACH_MODEL || '@cf/google/gemma-3-12b-it';
export const coachConfigured = env => env.COACH_ENABLED !== 'false' && !!env.DB && (!!env.AI || env.COACH_MOCK === '1');
const intVar = (v, d) => { const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : d; };
export const perMember = env => intVar(env.COACH_PER_MEMBER, 6);
export const dailyNeurons = env => intVar(env.COACH_DAILY_NEURONS, 8000);
const today = () => nowIso().slice(0, 10);

export function neuronsFor(model, promptTokens, completionTokens) {
  const r = RATES[model] || DEAREST;
  return Math.round((promptTokens * r[0] + completionTokens * r[1]) / 1e6 * 100) / 100;
}

/* ── the switch ── */
export async function coachMode(env) {
  try { const r = await env.DB.prepare("SELECT value FROM site_settings WHERE key = 'coach_mode'").first(); return r && r.value === 'on' ? 'on' : 'off'; } catch (e) { return 'off'; }
}
export async function setCoachMode(env, mode, by) {
  const v = mode === 'on' ? 'on' : 'off';
  await env.DB.prepare("INSERT INTO site_settings (key, value, updated_at, updated_by) VALUES ('coach_mode', ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by")
    .bind(v, nowIso(), by || null).run();
  return v;
}

/* ── the switch for the on-device engine: off, admins only (the pilot) or every member ── */
export const DEVICE_MODES = ['off', 'admins', 'members'];
/* Kinds the on-device AI gives to admins only, whatever the switch says: the ATS deep review, whose small model
   misreads a full-length CV (docs/22, "Quality on a full-length CV"). Empty this list to open them with the rest. */
export const DEVICE_ADMIN_KINDS = ['ats'];
export const deviceConfigured = env => env.DEVICE_AI_ENABLED !== 'false' && !!env.DB;
export async function deviceMode(env) {
  try { const r = await env.DB.prepare("SELECT value FROM site_settings WHERE key = 'device_ai_mode'").first(); return r && DEVICE_MODES.includes(r.value) ? r.value : 'admins'; } catch (e) { return 'off'; }
}
export async function setDeviceMode(env, mode, by) {
  const v = DEVICE_MODES.includes(mode) ? mode : 'off';
  await env.DB.prepare("INSERT INTO site_settings (key, value, updated_at, updated_by) VALUES ('device_ai_mode', ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by")
    .bind(v, nowIso(), by || null).run();
  return v;
}

/* ── limits ── */
export async function usage(env, userId) {
  const day = today();
  let mine = 0, site = 0;
  try {
    if (userId) { const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM coach_log WHERE user_id = ? AND day = ?').bind(userId, day).first(); mine = r ? r.n : 0; }
    const s = await env.DB.prepare('SELECT COALESCE(SUM(neurons), 0) AS n FROM coach_log WHERE day = ?').bind(day).first(); site = s ? s.n : 0;
  } catch (e) { return { pending_migration: true, mine: 0, site: 0, remaining: 0, budget_left: 0 }; }
  return { mine, site: Math.round(site), remaining: Math.max(0, perMember(env) - mine), budget_left: Math.max(0, Math.round(dailyNeurons(env) - site)) };
}

function mock(kind, lang, text) {
  const id = lang === 'id';
  const out = o => ({ response: 'Here it is:\n' + JSON.stringify(o), usage: { prompt_tokens: 400 + Math.round(text.length / 4), completion_tokens: 260 } });
  if (kind === 'ats') return out({ summary: id ? 'CV ini cocok sebagian. Perbaikan terbesar: tambahkan angka pada pengalaman utama.' : 'This CV fits the job in part. The biggest fix: add numbers to the main experience.', strengths: [id ? 'Pendidikan sesuai.' : 'The education matches.'], missing_keywords: ['SQL', 'stakeholder'], requirements: [{ req: 'SQL', status: 'missing', evidence: '', fix: id ? 'Sebutkan proyek yang memakai SQL.' : 'Name a project where you used SQL.' }], issues: [{ section: 'Experience', quote: text.slice(0, 40), problem: id ? 'Tidak ada angka hasil.' : 'No result figure.', why: id ? 'Perekrut mencari bukti.' : 'Recruiters look for proof.', fix: id ? 'Tambahkan hasil yang terukur.' : 'Add a measured result.', rewrite: (id ? 'Menyusun ' : 'Built ') + '[number]' }] });
  if (kind === 'session') return out({ overall: id ? 'Jawabanmu jelas tetapi kurang bukti.' : 'Your answers are clear but light on evidence.', strengths: [id ? 'Jawaban 1 langsung ke inti.' : 'Answer 1 gets to the point.'], gaps: [{ area: 'evidence', detail: id ? 'Jawaban 2 tanpa angka.' : 'Answer 2 has no number.' }], answers: [{ n: 1, verdict: 'adequate', note: id ? 'Cukup baik.' : 'Good enough.', better: id ? 'Mulai dengan hasilnya.' : 'Open with the result.' }], next_steps: [id ? 'Latih satu cerita dengan angka.' : 'Rehearse one story with a number.'] });
  if (kind === 'plan') return out({ verdict: id ? 'Rencananya jelas; tonggaknya perlu bukti.' : 'The plan is clear; the milestones need evidence.', strengths: [id ? 'Tujuannya spesifik.' : 'The goal is specific.'], gaps: [id ? 'Tidak ada saksi.' : 'No witness named.'], sharper_goal: text.slice(0, 80), milestones: [{ by: 'day 30', what: id ? 'Draf laporan disetujui atasan.' : 'Draft report approved by the manager.' }], first_week: [id ? 'Jadwalkan satu obrolan dengan atasan.' : 'Book one conversation with the manager.'] });
  if (kind === 'win') return out({ star: { situation: '', task: '', action: text.slice(0, 80), result: '' }, impact: id ? 'Menghemat waktu tim.' : 'Saved the team time.', cv_bullet: (id ? 'Menyusun ' : 'Built ') + '[number]', review_line: id ? 'Satu kontribusi yang terukur.' : 'One measured contribution.', missing: [id ? 'Berapa jam yang dihemat?' : 'How many hours did it save?'] });
  if (kind === 'ask') return out({ answer: id ? 'Mulailah dari tonggak hari ke-30.' : 'Start from the day-30 milestone.', actions: [id ? 'Tulis satu bukti.' : 'Write down one piece of evidence.'] });
  const body = kind === 'cv'
    ? { checks: { action_verb: true, specific: text.length > 40, measurable: /\d/.test(text), concise: text.length < 200 }, strengths: [id ? 'Dimulai dengan kata kerja.' : 'Starts with a verb.'], improvements: [id ? 'Tambahkan angka hasilnya.' : 'Add the number that shows the result.'], rewrite: (id ? 'Contoh: ' : 'Example: ') + text.slice(0, 60) + ' [number]' }
    : { structure: { situation: true, task: true, action: text.length > 120, result: /\d/.test(text) }, strengths: [id ? 'Situasinya jelas.' : 'The situation is clear.'], improvements: [id ? 'Sebutkan hasilnya dengan angka.' : 'State the result with a number.', id ? 'Jelaskan peranmu sendiri.' : 'Say what you did yourself.'], rewrite: (id ? 'Contoh: ' : 'Example: ') + text.slice(0, 80) };
  return { response: 'Here is the review:\n' + JSON.stringify(body), usage: { prompt_tokens: 300 + Math.round(text.length / 4), completion_tokens: 180 } };
}

/* Runs one review and records it. → { ok, feedback, usage } | { ok: false, status, error, … } */
export async function review(env, { userId = null, kind, lang, question, text }) {
  const model = coachModel(env), day = today(), l = lang === 'id' ? 'id' : 'en';
  const u = await usage(env, userId);
  if (u.pending_migration) return { ok: false, status: 503, error: 'coach not available' };
  if (userId && u.remaining <= 0) return { ok: false, status: 429, error: 'daily limit reached', limit: perMember(env), scope: 'member' };
  if (u.budget_left < RESERVE) return { ok: false, status: 429, error: 'the coach has reached its limit for today', scope: 'site' };
  let res, ok = 1, failure = null;
  try {
    res = env.COACH_MOCK === '1' ? mock(kind, l, text) : await env.AI.run(model, { messages: messages(kind, l, question, text), max_tokens: (LIMITS[kind] || LIMITS.interview).tokens, temperature: 0.3 });
  } catch (e) {
    ok = 0; failure = String(e && e.message || e).slice(0, 200);
  }
  const raw = res ? (res.response !== undefined ? res.response : res.choices && res.choices[0] && res.choices[0].message ? res.choices[0].message.content : res.result && res.result.response) : null;
  const usageT = res && res.usage ? res.usage : null;
  const pt = usageT && usageT.prompt_tokens ? usageT.prompt_tokens : Math.round((text.length + String(question || '').length + 900) / 3.5);
  const ct = usageT && usageT.completion_tokens ? usageT.completion_tokens : (raw ? Math.round(String(typeof raw === 'string' ? raw : JSON.stringify(raw)).length / 3.5) : 0);
  const feedback = ok ? parseFeedback(kind, raw, text, question) : null;
  if (ok && !feedback) { ok = 0; failure = 'empty reply'; }
  /* a failed call still counts once against the member, at the reserve, so a broken model cannot be hammered */
  const neurons = ok ? neuronsFor(model, pt, ct) : RESERVE / 2;
  await env.DB.prepare('INSERT INTO coach_log (id, user_id, day, kind, lang, model, prompt_tokens, completion_tokens, neurons, ok, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(newId(), userId, day, kind, l, model, ok ? pt : 0, ok ? ct : 0, neurons, ok, nowIso()).run();
  if (!ok) {
    /* 3036 is Cloudflare's "daily free allocation used": nothing more will work until tomorrow */
    const spent = /3036|daily free allocation/i.test(failure || '');
    console.error('coach', model, failure);
    return { ok: false, status: spent ? 429 : 502, error: spent ? 'the coach has reached its limit for today' : 'the coach could not answer just now', scope: spent ? 'site' : 'model' };
  }
  return { ok: true, feedback, model, usage: { remaining: userId ? Math.max(0, u.remaining - 1) : null, per_member: perMember(env) } };
}

/* for the admin page: calls, members, Neurons and failures per day */
export async function report(env, days = 14) {
  const since = new Date(Date.now() - (days - 1) * 86400 * 1000).toISOString().slice(0, 10);
  let rows = [];
  try { const r = await env.DB.prepare('SELECT day, COUNT(*) AS calls, COUNT(DISTINCT user_id) AS members, ROUND(SUM(neurons)) AS neurons, SUM(CASE WHEN ok = 0 THEN 1 ELSE 0 END) AS failed FROM coach_log WHERE day >= ? GROUP BY day ORDER BY day DESC').bind(since).all(); rows = r.results || []; } catch (e) { return { pending_migration: true, days: [] }; }
  const u = await usage(env, null);
  return { days: rows, today: { neurons: u.site, budget: dailyNeurons(env), budget_left: u.budget_left }, per_member: perMember(env), model: coachModel(env), free_allowance: 10000 };
}
