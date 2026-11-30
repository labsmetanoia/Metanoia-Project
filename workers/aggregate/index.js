/**
 * Scheduled Worker for the Metanoia Labs data layer. Pages Functions cannot
 * run on a schedule, so this small Worker shares the D1 database and runs:
 *
 *  02:15 UTC  aggregation + retention
 *     1. Rolls yesterday's `events` and `assessments` into `agg_daily`, writing a
 *        row only when the group holds at least K subjects (k-anonymity, K = 20).
 *        The Talent Readiness Report and Market Intelligence views read nothing
 *        but `agg_daily`, so no individual can appear in them by construction.
 *     2. Deletes raw events older than 13 months and expired sessions / tokens.
 *
 *  every 6 h  push reminders (server/lib/reminders.js) at 00:00, 06:00 and 12:00 UTC, a slice of devices each run
 *  every 6 h  account purge (server/lib/account.js): deletion requests confirmed at least two hours
 *             earlier are carried out, one final e-mail each; also run before the other two jobs
 *
 *  00:30 UTC  one batch of a queued letter (server/lib/letters.js), billing mail (server/lib/billing.js: the paid-access
 *        notice, renewal reminders, stale orders), then lifecycle mail (server/lib/lifecycle.js):
 *        the welcome for new confirmed members, the exam countdown members asked for in the
 *        Test Lab, the Career Map follow-up on the weakest dimension two to five days after the
 *        result, the first-week note and the weekly summary for members who opted in, in one
 *        batch call. Capped below the
 *        Resend free tier so transactional mail is never starved; every message
 *        carries a one-click unsubscribe. Needs RESEND_API_KEY and SESSION_SECRET
 *        (the same values as the Pages project) as Worker secrets.
 *
 * Deploy:  cd workers/aggregate && npx wrangler deploy   (binding DB → the same
 * database as the Pages project; see wrangler.toml beside this file).
 */
import { runLifecycle } from '../../server/lib/lifecycle.js';
import { purgeDeletions } from '../../server/lib/account.js';
import { sendOwnerDigest } from '../../server/lib/digest.js';
import { runLetters } from '../../server/lib/letters.js';
import { runReminders } from '../../server/lib/reminders.js';
import { runBilling } from '../../server/lib/billing.js';

const K = 20;
const RETENTION_DAYS = 13 * 31;
const CRON_AGGREGATE = '15 2 * * *';
const CRON_LIFECYCLE = '30 0 * * *';
const CRON_PURGE = '0 */6 * * *';        // account deletions: confirmed requests are purged at least two hours later, always within 24

const day = d => d.toISOString().slice(0, 10);

async function aggregateDay(env, dayStr) {
  const from = dayStr + 'T00:00:00.000Z', to = dayStr + 'T23:59:59.999Z';
  const stmts = [];

  /* events: count per name × audience × locale (subjects counted, not rows) */
  const ev = await env.DB.prepare(
    "SELECT name, COALESCE(audience,'') AS audience, COALESCE(locale,'') AS locale, COUNT(*) AS rows, COUNT(DISTINCT subject_id) AS subjects " +
    'FROM events WHERE ts BETWEEN ? AND ? GROUP BY name, audience, locale'
  ).bind(from, to).all();
  for (const r of ev.results || []) {
    if (r.subjects < K) continue;
    stmts.push(env.DB.prepare('INSERT OR REPLACE INTO agg_daily (day, metric, audience, fn, industry, n, value_json) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(dayStr, 'events.' + r.name, r.audience, r.locale, '', r.subjects, JSON.stringify({ rows: r.rows, subjects: r.subjects })));
  }

  /* lessons: members who opened and who completed each lesson that day (docs/21 N-04). The lesson goes in
     the `industry` column and the product in `fn`; like every row here, only with 20 or more subjects. */
  const ls = await env.DB.prepare(
    "SELECT name, COALESCE(json_extract(props_json, '$.pillar'), '') AS pillar, COALESCE(json_extract(props_json, '$.lesson'), '') AS lesson, COUNT(*) AS rows, COUNT(DISTINCT subject_id) AS subjects " +
    "FROM events WHERE name IN ('lms.lesson.opened', 'lms.lesson.completed') AND ts BETWEEN ? AND ? GROUP BY 1, 2, 3"
  ).bind(from, to).all();
  for (const r of ls.results || []) {
    if (r.subjects < K || !r.pillar || !r.lesson) continue;
    stmts.push(env.DB.prepare('INSERT OR REPLACE INTO agg_daily (day, metric, audience, fn, industry, n, value_json) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(dayStr, r.name, '', String(r.pillar).slice(0, 40), String(r.lesson).slice(0, 12), r.subjects, JSON.stringify({ rows: r.rows, subjects: r.subjects })));
  }

  /* assessments: total-score histogram (deciles) per audience × target function */
  const as = await env.DB.prepare(
    "SELECT COALESCE(audience,'') AS audience, COALESCE(target_fn,'') AS fn, scores_json, subject_id FROM assessments WHERE ts BETWEEN ? AND ?"
  ).bind(from, to).all();
  const groups = {};
  for (const r of as.results || []) {
    const key = r.audience + '|' + r.fn;
    const g = groups[key] = groups[key] || { subjects: new Set(), hist: new Array(10).fill(0), sum: 0, n: 0 };
    let total = null;
    try { total = JSON.parse(r.scores_json).total; } catch (e) {}
    if (typeof total !== 'number') continue;
    g.subjects.add(r.subject_id);
    g.hist[Math.min(9, Math.max(0, Math.floor(total / 10)))]++;
    g.sum += total; g.n++;
  }
  for (const key in groups) {
    const g = groups[key];
    if (g.subjects.size < K) continue;
    const [audience, fn] = key.split('|');
    stmts.push(env.DB.prepare('INSERT OR REPLACE INTO agg_daily (day, metric, audience, fn, industry, n, value_json) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(dayStr, 'assessment.total.histogram', audience, fn, '', g.subjects.size, JSON.stringify({ histogram: g.hist, mean: Math.round((g.sum / g.n) * 10) / 10, n: g.n })));
  }
  if (stmts.length) await env.DB.batch(stmts);
  return stmts.length;
}

async function retention(env) {
  const cutoff = new Date(Date.now() - RETENTION_DAYS * 86400 * 1000).toISOString();
  const now = new Date().toISOString();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM events WHERE ts < ?').bind(cutoff),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
    env.DB.prepare('DELETE FROM tokens WHERE expires_at < ?').bind(now),
    env.DB.prepare('DELETE FROM rate_limits WHERE window_start < ?').bind(Math.floor(Date.now() / 1000) - 86400)
  ]);
}

async function lifecycle(env, dryRun) {
  if (!env.RESEND_API_KEY && !dryRun) return { skipped: 'RESEND_API_KEY not set on the Worker' };
  return runLifecycle(env, { site: env.SITE_URL, dryRun });
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil((async () => {
      const purged = await purgeDeletions(env).catch(e => ({ error: String(e && e.message || e).slice(0, 200) }));
      if (purged.purged || purged.failed || purged.error) console.log('purge', JSON.stringify(purged));
      if (event.cron === CRON_PURGE) {
        /* reminders ride on the six-hourly run: 00:00, 06:00 and 12:00 UTC are 07:00, 13:00 and 19:00 in Jakarta.
           Each run handles a slice of the devices not yet looked at today; the 18:00 UTC run (01:00) stays quiet. */
        if (new Date(event.scheduledTime || Date.now()).getUTCHours() < 18) {
          const rm = await runReminders(env).catch(e => ({ error: String(e && e.message || e).slice(0, 200) }));
          if (rm.looked || rm.error) console.log('reminders', JSON.stringify(rm));
        }
        return;
      }
      if (event.cron === CRON_LIFECYCLE) {
        /* a queued letter goes first: one batch a day, capped below the lifecycle cap (server/lib/letters.js) */
        if (env.RESEND_API_KEY) {
          const lt = await runLetters(env, { site: env.SITE_URL }).catch(e => ({ error: String(e && e.message || e).slice(0, 200) }));
          if (!lt.idle) console.log('letters', JSON.stringify(lt));
        }
        /* paid membership: the launch notice and renewal reminders, before the optional mail so they are never crowded out */
        const bl = await runBilling(env, { site: env.SITE_URL }).catch(e => ({ error: String(e && e.message || e).slice(0, 200) }));
        if (bl.error || bl.expired || bl.notice || bl.grace || bl.ending) console.log('billing', JSON.stringify(bl));
        const r = await lifecycle(env, false);
        console.log('lifecycle', JSON.stringify(r));
        /* Monday 00:30 UTC (07:30 WIB): the owner's weekly summary, once per ISO week (server/lib/digest.js) */
        if (new Date(event.scheduledTime || Date.now()).getUTCDay() === 1) {
          const dg = await sendOwnerDigest(env).catch(e => ({ sent: false, reason: String(e && e.message || e).slice(0, 200) }));
          console.log('owner digest', JSON.stringify(dg));
        }
        return;
      }
      const yesterday = new Date(Date.now() - 86400 * 1000);
      const n = await aggregateDay(env, day(yesterday));
      await retention(env);
      console.log('aggregate', day(yesterday), 'rows', n);
    })());
  },
  /* manual trigger, protected by the admin token:
       ?job=aggregate&day=YYYY-MM-DD[&retention=1]   (default)
       ?job=lifecycle[&dry=1]                          dry runs count what would be sent and send nothing
       ?job=reminders[&dry=1]                          the daily push reminder for a slice of devices (server/lib/reminders.js)
       ?job=letters[&dry=1]                            today's batch of the queued letter (server/lib/letters.js)
       ?job=purge[&dry=1]                              account deletions due now
       ?job=billing[&dry=1]                            paid membership: stale orders, notices, renewal reminders
       ?job=digest[&force=1]                           the owner's weekly summary (server/lib/digest.js) */
  async fetch(request, env) {
    const url = new URL(request.url);
    const auth = request.headers.get('authorization') || '';
    if (!env.ADMIN_TOKEN || auth !== 'Bearer ' + env.ADMIN_TOKEN) return new Response('unauthorized', { status: 401 });
    const headers = { 'content-type': 'application/json' };
    if (url.searchParams.get('job') === 'purge') {
      const r = await purgeDeletions(env, { dryRun: url.searchParams.get('dry') === '1' });
      return new Response(JSON.stringify({ ok: true, job: 'purge', ...r }), { headers });
    }
    if (url.searchParams.get('job') === 'digest') {
      /* the owner's weekly summary now; force=1 sends even if this week's has gone out */
      const r = await sendOwnerDigest(env, { force: url.searchParams.get('force') === '1' });
      return new Response(JSON.stringify({ ok: true, job: 'digest', ...r }), { headers });
    }
    if (url.searchParams.get('job') === 'reminders') {
      const r = await runReminders(env, { dryRun: url.searchParams.get('dry') === '1' });
      return new Response(JSON.stringify({ ok: true, job: 'reminders', ...r }), { headers });
    }
    if (url.searchParams.get('job') === 'billing') {
      /* paid membership: stale orders, the launch notice, renewal reminders (server/lib/billing.js) */
      const r = await runBilling(env, { site: env.SITE_URL, dryRun: url.searchParams.get('dry') === '1' });
      return new Response(JSON.stringify({ ok: true, job: 'billing', ...r }), { headers });
    }
    if (url.searchParams.get('job') === 'letters') {
      const dry = url.searchParams.get('dry') === '1';
      if (!env.RESEND_API_KEY && !dry) return new Response(JSON.stringify({ ok: true, job: 'letters', skipped: 'RESEND_API_KEY not set on the Worker' }), { headers });
      const r = await runLetters(env, { site: env.SITE_URL, dryRun: dry });
      return new Response(JSON.stringify({ ok: true, job: 'letters', ...r }), { headers });
    }
    if (url.searchParams.get('job') === 'lifecycle') {
      const r = await lifecycle(env, url.searchParams.get('dry') === '1');
      return new Response(JSON.stringify({ ok: true, job: 'lifecycle', ...r }), { headers });
    }
    const d = url.searchParams.get('day') || day(new Date(Date.now() - 86400 * 1000));
    const n = await aggregateDay(env, d);
    if (url.searchParams.get('retention') === '1') await retention(env);
    return new Response(JSON.stringify({ ok: true, job: 'aggregate', day: d, rows: n }), { headers });
  }
};
