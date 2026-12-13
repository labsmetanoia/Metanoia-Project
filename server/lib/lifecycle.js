/**
 * Lifecycle mail (Tier 1 stage 3): result → weakest dimension → weekly nudge.
 *
 * Two quota classes share one Resend account (free tier: 100 messages a day,
 * 3,000 a month). Transactional mail (sign-in links, verification, results)
 * is never held back. Lifecycle mail is capped so it can never starve it:
 * LIFECYCLE_DAILY_CAP a day and LIFECYCLE_MONTHLY_CAP a month, counted from
 * mail_log. Every lifecycle message is sent once per (kind, ref), only to
 * addresses that opted in to marketing and have not unsubscribed, and
 * carries a one-click unsubscribe link and the List-Unsubscribe headers.
 *
 * The cron Worker (workers/aggregate) calls runLifecycle once a day; the
 * Pages route /api/mail/unsubscribe handles the links.
 */
import { hmacHex, timingSafeEqual, sha256, newId, nowIso } from './http.js';
import { sendMailBatch, unsubHeaders, weakestText, lessonText, offerText, weeklyText, welcomeText, day7Text, examText, longDay } from './mail.js';
import { readBilling, provider, rupiah } from './billing.js';
import { readFollowup } from './growth.js';
import { resolveAccess, readLaunch } from './entitlements.js';
import { dayIn, addDays } from './reminders.js';

export const LIFECYCLE_DAILY_CAP = 60;
export const LIFECYCLE_MONTHLY_CAP = 2400;
export const WEAKEST_AFTER_HOURS = 48;       // the follow-up goes out two to five days after the result
export const WEAKEST_UNTIL_HOURS = 120;
export const LESSON_AFTER_HOURS = 120, LESSON_UNTIL_HOURS = 192;   // the free lesson, five to eight days after the result
export const OFFER_AFTER_HOURS = 216, OFFER_UNTIL_HOURS = 312;     // the offer, nine to thirteen days after the result
export const WEEKLY_EVERY_DAYS = 7;
export const RESULT_DAYS = 90;
export const WELCOME_WITHIN_DAYS = 3;           // a confirmed account gets the welcome at the next morning run; older accounts never do
export const DAY7_FROM_DAYS = 7, DAY7_UNTIL_DAYS = 10;
export const EXAM_STEPS = [30, 14, 7, 3, 1];      // countdown mails, in days before the exam (Jakarta calendar days)
export const EXAM_GAP_HOURS = 36;               // two countdown mails never arrive on consecutive mornings (the day-before note excepted)

/* the exams a member can pick in the Test Lab (prototype/products/the-pack/js/pack-testlab.js keeps the same keys) */
export const EXAMS = {
  skd: { en: 'CPNS SKD', id: 'SKD CPNS', official: true },
  bumn: { en: 'BUMN joint recruitment test', id: 'tes Rekrutmen Bersama BUMN', official: true },
  psikotes: { en: 'company psychotest', id: 'psikotes perusahaan', official: false },
  english: { en: 'English test', id: 'tes bahasa Inggris', official: false },
  other: { en: 'test', id: 'tes', official: false }
};

export const DIMS = {
  ci: { en: 'Career Intelligence', id: 'Kecerdasan Karier', product: 'The Map', path: '/products/the-map/', sample: true },
  ps: { en: 'Profile Strength', id: 'Kekuatan Profil', product: 'The Pack', path: '/products/the-pack/', sample: true },
  ir: { en: 'Interview Readiness', id: 'Kesiapan Wawancara', product: 'The Rope', path: '/products/the-rope/', sample: true },
  nc: { en: 'Network Capital', id: 'Modal Jaringan', product: 'The Route', path: '/products/the-route/', sample: true },
  cm: { en: 'Career Mindset', id: 'Pola Pikir Karier', product: 'The Compass', path: '/products/the-compass/' }
};
const PRODUCTS = { 'the-map': 'The Map', 'the-pack': 'The Pack', 'the-route': 'The Route', 'the-compass': 'The Compass', 'the-rope': 'The Rope' };
const enc = new TextEncoder();

/* the lowest dimension score; ties go to the earlier dimension in the report order */
export function weakest(dims) {
  if (!dims || typeof dims !== 'object') return null;
  let best = null;
  for (const k of Object.keys(DIMS)) {
    if (dims[k] === undefined || dims[k] === null) continue;
    const v = Number(dims[k]);
    if (!Number.isFinite(v)) continue;
    if (!best || v < best.score) best = { key: k, score: v };
  }
  return best;
}

export async function resultsSignature(env, id) {
  return (await hmacHex(env.SESSION_SECRET, 'results:' + id)).slice(0, 32);
}

/* one-click unsubscribe: kind is 'user' or 'lead' (lifecycle mail and letters) or 'exam' (the exam countdown of a user),
   id the row id; the link needs no token row */
export async function unsubscribeSignature(env, kind, id) {
  return (await hmacHex(env.SESSION_SECRET, 'unsub:' + kind + ':' + id)).slice(0, 32);
}
export async function unsubscribeUrl(env, site, kind, id) {
  return `${site}/api/mail/unsubscribe?k=${kind}&id=${encodeURIComponent(id)}&sig=${await unsubscribeSignature(env, kind, id)}`;
}
export async function verifyUnsubscribe(env, kind, id, sig) {
  if (!env.SESSION_SECRET || !['user', 'lead', 'exam'].includes(kind) || !id || typeof sig !== 'string' || sig.length !== 32) return false;
  const want = await unsubscribeSignature(env, kind, id);
  return timingSafeEqual(enc.encode(sig), enc.encode(want));
}

const dayOf = d => d.toISOString().slice(0, 10);
const monthOf = d => d.toISOString().slice(0, 7);

/* how many lifecycle messages may still go out today and this month */
export async function lifecycleBudget(env, now = new Date()) {
  const day = dayOf(now), month = monthOf(now);
  const today = await env.DB.prepare("SELECT COUNT(*) AS n FROM mail_log WHERE class = 'lifecycle' AND status = 'sent' AND day = ?").bind(day).first();
  const thisMonth = await env.DB.prepare("SELECT COUNT(*) AS n FROM mail_log WHERE class = 'lifecycle' AND status = 'sent' AND day >= ? AND day <= ?").bind(month + '-01', month + '-31').first();
  const sentToday = today ? today.n : 0, sentMonth = thisMonth ? thisMonth.n : 0;
  return { sentToday, sentMonth, left: Math.max(0, Math.min(LIFECYCLE_DAILY_CAP - sentToday, LIFECYCLE_MONTHLY_CAP - sentMonth)) };
}

export async function alreadySent(env, kind, ref) {
  const r = await env.DB.prepare("SELECT 1 AS x FROM mail_log WHERE kind = ? AND ref = ? AND status = 'sent' LIMIT 1").bind(kind, ref).first();
  return !!r;
}

function consentMarketing(consentJson) {
  try { return JSON.parse(consentJson || '{}').marketing === true; } catch (e) { return false; }
}

/* products a member has touched, from the mirrored browser keys, plus the moment of the last write */
export function activityOf(progressDoc) {
  const out = { products: [], lastAt: 0 };
  if (!progressDoc || !progressDoc.keys) return out;
  const seen = new Set();
  for (const k of Object.keys(progressDoc.keys)) {
    const t = Number((progressDoc.times || {})[k]) || 0;
    if (t > out.lastAt) out.lastAt = t;
    let slug = null;
    const m = /^mt-lms[^:]*:([a-z-]+)/.exec(k) || /^mt_assess:([a-z-]+)/.exec(k);
    if (m && PRODUCTS[m[1]]) slug = m[1];
    else if (/^mt_map_|^mt-range-|^mt-lookout/.test(k)) slug = 'the-map';
    else if (/^mt_pack_/.test(k)) slug = 'the-pack';
    else if (/^mt_route_/.test(k)) slug = 'the-route';
    else if (/^mt_rope_|^mt-rope-/.test(k)) slug = 'the-rope';
    else if (/^compass_/.test(k)) slug = 'the-compass';
    if (slug && !seen.has(slug)) { seen.add(slug); out.products.push(PRODUCTS[slug]); }
  }
  return out;
}

/* the exam a member set in the Test Lab (synced key tl_plan): { kind, date: 'YYYY-MM-DD', mail, set_at } or null */
export function examOf(planRaw) {
  let v = planRaw;
  try { if (typeof v === 'string') v = JSON.parse(v); } catch (e) { return null; }
  const x = v && typeof v === 'object' ? v.exam : null;
  if (!x || typeof x !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(String(x.date || ''))) return null;
  return { kind: EXAMS[x.kind] ? x.kind : 'other', date: x.date, mail: x.mail === true, set_at: typeof x.set_at === 'string' ? x.set_at : '' };
}
/* days from today (Jakarta) to the exam, and the countdown step that covers it: the smallest step at or above it */
export function examStep(date, now = new Date()) {
  const days = Math.round((Date.parse(date + 'T00:00:00Z') - Date.parse(dayIn(now) + 'T00:00:00Z')) / 86400000);
  if (!(days >= 1 && days <= EXAM_STEPS[0])) return { days, step: null };
  return { days, step: EXAM_STEPS.filter(s => s >= days).pop() };
}

/* what the account can open, for the welcome and the first-week note (server/lib/mail.js ACCESS) */
function accessLine(env, u, rows, launch, now, site, locale) {
  const a = resolveAccess(env, u, rows || [], now.getTime(), launch);
  if (a.all && a.grace_ends_at) return { kind: 'grace', until: longDay(a.grace_ends_at.slice(0, 10), locale) };
  if (a.all) return { kind: a.mode === 'beta' && !a.staff ? 'beta' : 'all' };
  return { kind: 'sample', pricingUrl: site + '/pricing' };
}

/* the dimension a Career Map result points at, or null */
function focusOf(payloadJson, locale, site) {
  if (!payloadJson) return null;
  try { const w = weakest(JSON.parse(payloadJson).dims); if (w) return { name: DIMS[w.key][locale], score: w.score, product: DIMS[w.key].product, url: site + DIMS[w.key].path }; } catch (e) {}
  return null;
}

/* the products a member touched, from the write times of the synced keys (one small read instead of the whole document) */
function touched(timesJson) {
  let times = null; try { times = timesJson ? JSON.parse(timesJson) : null; } catch (e) {}
  return activityOf(times ? { keys: times, times } : null);
}

const links = site => ({ assessmentUrl: site + '/career-map-assessment', portalUrl: site + '/portal', labUrl: site + '/products/the-pack/?tool=testlab&mode=plan', settingsUrl: site + '/settings' });
const loc = l => l === 'id' ? 'id' : 'en';
/* member rows for the user-facing steps: the latest Career Map result, the write times and the Test Lab plan come in the same read */
const MEMBER = "u.id, u.email, u.name, u.locale, u.role, u.founding, u.created_at, " +
  "(SELECT payload_json FROM leads l WHERE l.kind = 'results' AND l.email = u.email ORDER BY l.created_at DESC LIMIT 1) AS result, " +
  "CASE WHEN json_valid(p.data_json) THEN json_extract(p.data_json, '$.times') END AS times, " +
  "CASE WHEN json_valid(p.data_json) THEN json_extract(p.data_json, '$.keys.tl_plan') END AS plan " +
  "FROM users u LEFT JOIN progress p ON p.user_id = u.id AND p.ns = 'browser'";

/**
 * One daily run. Returns counts for the log. `site` is the public origin for links. In the order the budget is spent:
 *   1. welcome   every member whose address is confirmed, once, within three days of joining (an account message)
 *   2. exam      the countdown a member asked for in the Test Lab: 30, 14, 7, 3 and 1 day before the exam
 *   3. weakest   Career Map follow-up two to five days after the result (marketing consent)
 *      lesson    the free first lesson for that dimension, five to eight days after the result   } only when the owner has turned
 *      offer     the all-access pass, nine to thirteen days after the result                      } the follow-ups on (docs/25)
 *   4. day7      the first-week note, seven to ten days after joining (opted in); it takes the place of the first weekly
 *   5. weekly    the weekly summary for members who opted in
 * The day's messages leave in one provider call (sendMailBatch) after a fixed number of database reads, whatever the
 * number of members, so the run stays inside the free plan's limits on requests per invocation.
 */
export async function runLifecycle(env, { now = new Date(), site, dryRun = false } = {}) {
  const out = { budget: null, welcome: 0, exam: 0, weakest: 0, lesson: 0, offer: 0, day7: 0, weekly: 0, followup: false, skipped: { consent: 0, sent: 0, budget: 0, failed: 0, stopped: 0, covered: 0 } };
  if (!env.DB || !env.SESSION_SECRET) return { ...out, error: 'not configured' };
  site = (site || env.SITE_URL || 'https://metanoialabs.net').replace(/\/$/, '');
  const budget = await lifecycleBudget(env, now);
  out.budget = budget;
  let left = Math.min(budget.left, 100);   // one batch call holds 100 messages
  const launch = await readLaunch(env).catch(() => null);
  const L = links(site), iso = ms => new Date(now.getTime() - ms).toISOString(), DAY = 86400000;
  const today = dayIn(now);

  /* everything sent in the last month that a rule below looks at: kind → ref → latest moment */
  const sent = { welcome: new Map(), exam: new Map(), weakest: new Map(), lesson: new Map(), offer: new Map(), day7: new Map(), weekly: new Map() };
  const log = await env.DB.prepare("SELECT kind, ref, MAX(created_at) AS at FROM mail_log WHERE kind IN ('welcome', 'exam', 'weakest', 'lesson', 'offer', 'day7', 'weekly') AND status = 'sent' AND created_at > ? GROUP BY kind, ref").bind(iso(40 * DAY)).all();
  for (const r of log.results || []) if (sent[r.kind] && r.ref) sent[r.kind].set(r.ref, r.at);

  /* entitlement rows of everyone who joined in the last ten days (welcome and first week), in one read */
  const ents = new Map();
  try {
    const er = await env.DB.prepare("SELECT e.* FROM entitlements e JOIN users u ON u.id = e.user_id WHERE e.status = 'active' AND u.created_at >= ? ORDER BY e.created_at").bind(iso(DAY7_UNTIL_DAYS * DAY)).all();
    for (const r of er.results || []) { if (!ents.has(r.user_id)) ents.set(r.user_id, []); ents.get(r.user_id).push(r); }
  } catch (e) { /* before migration 0005 */ }

  const queue = [];   // { to, subject, text, headers?, kind, ref, step }
  const take = (kind, msg) => { if (left <= 0) { out.skipped.budget++; return false; } left--; out[kind]++; if (!dryRun) queue.push({ kind, ...msg }); return true; };

  /* 1. welcome: confirmed members who joined in the last three days; an account message, so no marketing opt-in is needed */
  const fresh = await env.DB.prepare("SELECT id, email, name, locale, role, founding, created_at FROM users WHERE role = 'member' AND email_verified_at IS NOT NULL AND unsubscribed_at IS NULL AND deletion_requested_at IS NULL AND created_at >= ? ORDER BY created_at").bind(iso(WELCOME_WITHIN_DAYS * DAY)).all();
  for (const u of fresh.results || []) {
    if (sent.welcome.has(u.id)) { out.skipped.sent++; continue; }
    const l = loc(u.locale);
    take('welcome', { to: u.email, ref: u.id, ...welcomeText(l, { name: u.name, access: accessLine(env, u, ents.get(u.id), launch, now, site, l), ...L }) });
  }

  /* 2. exam countdown: the exam and date the member set in the Test Lab with "E-mail me a countdown" ticked */
  let planned = { results: [] };
  try {
    planned = await env.DB.prepare("SELECT u.id, u.email, u.name, u.locale, u.exam_mail_off_at, CASE WHEN json_valid(p.data_json) THEN json_extract(p.data_json, '$.keys.tl_plan') END AS plan FROM users u JOIN progress p ON p.user_id = u.id AND p.ns = 'browser' WHERE u.email_verified_at IS NOT NULL AND u.deletion_requested_at IS NULL AND instr(p.data_json, 'tl_plan') > 0").all();
  } catch (e) { out.examError = 'needs migration 0016'; }
  const gapSince = iso(EXAM_GAP_HOURS * 3600000);
  for (const u of planned.results || []) {
    const x = examOf(u.plan);
    if (!x || !x.mail) continue;
    if (u.exam_mail_off_at && u.exam_mail_off_at >= x.set_at) { out.skipped.stopped++; continue; }
    const { days, step } = examStep(x.date, now);
    if (!step) continue;
    const ref = `${u.id}:${x.date}:${step}`;
    if (sent.exam.has(ref)) { out.skipped.sent++; continue; }
    /* the day-before note always goes; the others wait when the previous one left less than a day and a half ago */
    if (step !== 1 && [...sent.exam].some(([r, at]) => r.startsWith(`${u.id}:${x.date}:`) && at > gapSince)) { out.skipped.sent++; continue; }
    const l = loc(u.locale), stop = await unsubscribeUrl(env, site, 'exam', u.id);
    take('exam', { to: u.email, ref, headers: unsubHeaders(stop), ...examText(l, { name: u.name, exam: EXAMS[x.kind][l], official: EXAMS[x.kind].official, date: longDay(x.date, l), days, step, labUrl: L.labUrl, stop }) });
  }

  /* 3. weakest dimension: results captured two to five days ago, marketing consent, not unsubscribed, not yet sent */
  const leads = await env.DB.prepare("SELECT id, email, name, payload_json, consent_json, locale, created_at FROM leads WHERE kind = 'results' AND unsubscribed_at IS NULL AND created_at >= ? AND created_at <= ? ORDER BY created_at").bind(iso(WEAKEST_UNTIL_HOURS * 3600000), iso(WEAKEST_AFTER_HOURS * 3600000)).all();
  for (const r of leads.results || []) {
    if (!consentMarketing(r.consent_json)) { out.skipped.consent++; continue; }
    if (sent.weakest.has(r.id)) { out.skipped.sent++; continue; }
    let p = {}; try { p = JSON.parse(r.payload_json || '{}'); } catch (e) {}
    const w = weakest(p.dims);
    if (!w) { out.skipped.failed++; continue; }
    const l = loc(r.locale), d = DIMS[w.key];
    const resultUrl = `${site}/career-map-assessment?result=${r.id}&sig=${await resultsSignature(env, r.id)}`;
    const unsubscribe = await unsubscribeUrl(env, site, 'lead', r.id);
    take('weakest', { to: r.email, ref: r.id, headers: unsubHeaders(unsubscribe), ...weakestText(l, { name: r.name, dim: d[l], score: w.score, product: d.product, productUrl: site + d.path, resultUrl, total: p.total, band: p.band, unsubscribe }) });
  }

  /* 3b. the two follow-ups for people who finished the Career Map and hold no pass: the free first lesson of the product
     for their weakest dimension, then the all-access pass. Same consent and one-click stop as the mail above. They go only
     when the owner has turned them on in the admin page; the offer also needs passes on sale. */
  const follow = await readFollowup(env).catch(() => ({ on: false }));
  out.followup = !!follow.on;
  if (follow.on) {
    const from = iso(OFFER_UNTIL_HOURS * 3600000), to = iso(LESSON_AFTER_HOURS * 3600000);
    const later = await env.DB.prepare("SELECT id, email, name, payload_json, consent_json, locale, created_at FROM leads WHERE kind = 'results' AND unsubscribed_at IS NULL AND created_at >= ? AND created_at <= ? ORDER BY created_at DESC").bind(from, to).all();
    /* addresses that already paid for a pass, or that a campus or an employer covers */
    const covered = new Set();
    try {
      const cr = await env.DB.prepare("SELECT DISTINCT u.email FROM leads l JOIN users u ON u.email = l.email JOIN entitlements e ON e.user_id = u.id WHERE l.kind = 'results' AND l.created_at >= ? AND e.status = 'active' AND (e.source LIKE 'order:%' OR e.plan = 'enterprise') AND (e.ends_at IS NULL OR e.ends_at > ?)").bind(from, now.toISOString()).all();
      for (const r of cr.results || []) covered.add(r.email);
    } catch (e) { /* before migration 0005 */ }
    let pass = null;
    try { const b = await readBilling(env); if (b.open && provider(env)) pass = b.plans.find(p => p.id === 'all-90' && p.active) || b.plans.find(p => p.product === 'all' && p.active) || null; } catch (e) {}
    const seen = new Set();
    for (const r of later.results || []) {
      const hours = (now.getTime() - Date.parse(r.created_at)) / 3600000;
      const kind = hours >= LESSON_AFTER_HOURS && hours < LESSON_UNTIL_HOURS ? 'lesson' : hours >= OFFER_AFTER_HOURS && hours <= OFFER_UNTIL_HOURS ? 'offer' : null;
      if (!kind || seen.has(r.email)) continue;   /* the newest result of an address speaks for it */
      seen.add(r.email);
      if (kind === 'offer' && !pass) continue;
      if (!consentMarketing(r.consent_json)) { out.skipped.consent++; continue; }
      if (sent[kind].has(r.id)) { out.skipped.sent++; continue; }
      if (covered.has(r.email)) { out.skipped.covered++; continue; }
      let p = {}; try { p = JSON.parse(r.payload_json || '{}'); } catch (e) {}
      const l = loc(r.locale);
      const resultUrl = `${site}/career-map-assessment?result=${r.id}&sig=${await resultsSignature(env, r.id)}`;
      const unsubscribe = await unsubscribeUrl(env, site, 'lead', r.id);
      if (kind === 'lesson') {
        const w = weakest(p.dims);
        if (!w) { out.skipped.failed++; continue; }
        const d = DIMS[w.key];
        take('lesson', { to: r.email, ref: r.id, headers: unsubHeaders(unsubscribe), ...lessonText(l, { name: r.name, dim: d[l], product: d.product, sample: !!d.sample, lessonUrl: site + d.path + (d.sample ? '?sample=1&src=mail-lesson' : '?src=mail-lesson'), resultUrl, unsubscribe }) });
      } else {
        take('offer', { to: r.email, ref: r.id, headers: unsubHeaders(unsubscribe), ...offerText(l, { name: r.name, score: p.total != null && p.band ? `${p.total}/100, ${p.band}` : '', price: rupiah(pass.amount), perDay: rupiah(pass.amount / pass.days), days: pass.days, pricingUrl: site + '/pricing?src=mail-offer', resultUrl, unsubscribe }) });
      }
    }
  }

  /* 4. first week: members who opted in, seven to ten days after joining, before any weekly summary */
  const optedIn = "u.marketing_opt_in = 1 AND u.unsubscribed_at IS NULL AND u.email_verified_at IS NOT NULL AND u.deletion_requested_at IS NULL AND u.role != 'admin'";
  const week1 = await env.DB.prepare(`SELECT ${MEMBER} WHERE ${optedIn} AND u.created_at >= ? AND u.created_at <= ? ORDER BY u.created_at`).bind(iso(DAY7_UNTIL_DAYS * DAY), iso(DAY7_FROM_DAYS * DAY)).all();
  const firstWeek = new Set();
  for (const u of week1.results || []) {
    if (sent.day7.has(u.id) || sent.weekly.has(u.id)) { out.skipped.sent++; continue; }
    const l = loc(u.locale), x = examOf(u.plan), unsubscribe = await unsubscribeUrl(env, site, 'user', u.id);
    if (take('day7', { to: u.email, ref: u.id, headers: unsubHeaders(unsubscribe), ...day7Text(l, { name: u.name, products: touched(u.times).products, focus: focusOf(u.result, l, site),
      access: accessLine(env, u, ents.get(u.id), launch, now, site, l), examSet: !!(x && x.date >= today), ...L, unsubscribe }) })) firstWeek.add(u.id);
  }

  /* 5. weekly nudge: verified members who opted in, a week after joining and at most once a week since (the first-week note counts) */
  const since = iso(WEEKLY_EVERY_DAYS * DAY - 12 * 3600000);   // half a day of slack so the cron's drift never skips a week
  const users = await env.DB.prepare(`SELECT ${MEMBER} WHERE ${optedIn} AND u.created_at <= ? ORDER BY u.created_at`).bind(iso(WEEKLY_EVERY_DAYS * DAY)).all();
  for (const u of users.results || []) {
    const last = [sent.weekly.get(u.id), sent.day7.get(u.id)].filter(Boolean).sort().pop();
    if (firstWeek.has(u.id) || (last && last > since)) { out.skipped.sent++; continue; }
    /* joined seven to ten days ago with neither message yet: the first-week note is theirs (held back today only by the budget) */
    if (u.created_at >= iso(DAY7_UNTIL_DAYS * DAY) && !last) continue;
    const l = loc(u.locale), act = touched(u.times), unsubscribe = await unsubscribeUrl(env, site, 'user', u.id);
    take('weekly', { to: u.email, ref: u.id, headers: unsubHeaders(unsubscribe), ...weeklyText(l, { name: u.name, products: act.products, lastAt: act.lastAt, focus: focusOf(u.result, l, site), portalUrl: L.portalUrl, assessmentUrl: L.assessmentUrl, unsubscribe }) });
  }

  out.left = left;
  if (dryRun || !queue.length) return out;
  /* one provider call for the day; a rejected call sends nothing and logs nothing, so tomorrow's run tries the same messages again */
  const r = await sendMailBatch(env, queue.map(({ kind, ...m }) => ({ ...m, kind })), { cls: 'lifecycle' });
  if (!r.sent) {
    for (const k of ['welcome', 'exam', 'weakest', 'lesson', 'offer', 'day7', 'weekly']) out[k] = 0;
    out.skipped.failed += queue.length; out.left = budget.left; out.error = r.reason || 'not sent';
  }
  if (r.mock) out.mock = true;
  return out;
}

/* one unsubscribe, for the Pages route */
export async function unsubscribe(env, kind, id) {
  const now = nowIso();
  if (kind === 'exam') {
    /* stops the countdown for the exam set now; setting a new exam (or ticking the box again) in the Test Lab restarts it */
    const r = await env.DB.prepare('UPDATE users SET exam_mail_off_at = ?, updated_at = ? WHERE id = ?').bind(now, now, id).run();
    return !!(r.meta && r.meta.changes);
  }
  if (kind === 'user') {
    const r = await env.DB.prepare('UPDATE users SET marketing_opt_in = 0, unsubscribed_at = COALESCE(unsubscribed_at, ?), updated_at = ? WHERE id = ?').bind(now, now, id).run();
    return !!(r.meta && r.meta.changes);
  }
  /* a Career Map result (follow-ups) or a newsletter subscription (letters, server/lib/letters.js) */
  const r = await env.DB.prepare("UPDATE leads SET unsubscribed_at = COALESCE(unsubscribed_at, ?), updated_at = ? WHERE id = ? AND kind IN ('results', 'newsletter')").bind(now, now, id).run();
  return !!(r.meta && r.meta.changes);
}

/* the three onboarding messages with sample values, for the admin page */
export function lifecyclePreview(site, locale = 'en', pass = { amount: 249000, days: 90 }) {
  site = (site || 'https://metanoialabs.net').replace(/\/$/, '');
  const loc = locale === 'id' ? 'id' : 'en', L = links(site), stop = site + '/api/mail/unsubscribe?k=exam&id=…';
  const name = 'Rani';
  return {
    welcome: { when: 'Once, at the first morning run after the address is confirmed', ...welcomeText(loc, { name, access: { kind: 'sample', pricingUrl: site + '/pricing' }, ...L }) },
    day7: { when: 'Seven days after joining, to members who opted in; it replaces the first weekly summary', ...day7Text(loc, { name, products: ['The Pack'], focus: { name: DIMS.ir[loc], score: 7, product: DIMS.ir.product, url: site + DIMS.ir.path }, access: { kind: 'sample', pricingUrl: site + '/pricing' }, examSet: false, ...L, unsubscribe: site + '/api/mail/unsubscribe?k=user&id=…' }) },
    lesson: { when: 'Five to eight days after a Career Map result, to people who asked for e-mail about it and hold no pass', ...lessonText(loc, { name, dim: DIMS.ir[loc], product: DIMS.ir.product, sample: true, lessonUrl: site + DIMS.ir.path + '?sample=1&src=mail-lesson', resultUrl: site + '/career-map-assessment?result=…', unsubscribe: site + '/api/mail/unsubscribe?k=lead&id=…' }) },
    offer: { when: 'Nine to thirteen days after the result, to the same people, while passes are on sale', ...offerText(loc, { name, score: '62/100, Building', price: rupiah(pass.amount), perDay: rupiah(pass.amount / pass.days), days: pass.days, pricingUrl: site + '/pricing?src=mail-offer', resultUrl: site + '/career-map-assessment?result=…', unsubscribe: site + '/api/mail/unsubscribe?k=lead&id=…' }) },
    exam: EXAM_STEPS.map(step => ({ when: step + (step === 1 ? ' day' : ' days') + ' before the exam', ...examText(loc, { name, exam: EXAMS.skd[loc], official: true, date: longDay(addDays(dayIn(), step), loc), days: step, step, labUrl: L.labUrl, stop }) }))
  };
}

export { sha256, newId };
