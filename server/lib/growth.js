/**
 * Growth mechanics (docs/25-growth.md; migration 0017).
 *
 *   Tagged links   ?src=<tag> on any page. The browser keeps the tag for 30 days (js/mt-events.js) and sends it
 *                  with its events; an account keeps the tag it arrived with (first touch, first week only);
 *                  an order keeps the tag in the browser when it was made (last touch). sourcesReport() gives
 *                  the owner visits, assessments, accounts and paid orders per tag. A tag labels a campaign,
 *                  never a person, and is cleaned to lower-case letters, digits, "-" and "_".
 *   Referrals      every confirmed member has one code. A new member who arrives with it gets
 *                  REFERRAL_DAYS of all access, once, in the first REFERRAL_WITHIN_DAYS of the account,
 *                  from the moment the new member's own address is confirmed.
 *                  The access is an ordinary entitlement (plan member, source referral:<id>), so the access
 *                  rules, the export and the admin grant list treat it like any other.
 *   Follow-ups     the switch for the two e-mails to people who finished the Career Map without buying
 *                  (server/lib/lifecycle.js steps "lesson" and "offer"). Off until the owner turns it on.
 *
 * Everything here tolerates a database that has not run migration 0017 yet: reads answer empty with
 * pending_migration, writes answer 'pending' and change nothing.
 */
import { newId, nowIso } from './http.js';
import { grantEntitlement } from './entitlements.js';

export const SRC_ACCOUNT_DAYS = 7;
export const REFERRAL_DAYS = 7;
export const REFERRAL_WITHIN_DAYS = 14;
export const REFERRAL_CAP = 25;
export const FOLLOWUP_KEY = 'followup';

const TAG = /^[a-z0-9][a-z0-9_-]{0,39}$/;
/* "IG Reel #3" → "ig-reel-3"; anything that does not leave a usable label → null */
export function cleanTag(v) {
  if (typeof v !== 'string') return null;
  const s = v.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^[-_]+|[-_]+$/g, '').slice(0, 40).replace(/[-_]+$/, '');
  return TAG.test(s) ? s : null;
}

/* ── tagged links ── */

/* first touch: only an account in its first week takes a tag, and only once */
export async function setAccountSource(env, user, tag) {
  try {
    const since = new Date(Date.now() - SRC_ACCOUNT_DAYS * 86400000).toISOString();
    const r = await env.DB.prepare('UPDATE users SET src = ? WHERE id = ? AND src IS NULL AND created_at > ?').bind(tag, user.id, since).run();
    return r.meta && r.meta.changes ? 'set' : 'kept';
  } catch (e) { return 'pending'; }
}

/* last touch on an order; never blocks the checkout */
export async function setOrderSource(env, orderId, tag) {
  try { await env.DB.prepare('UPDATE orders SET src = ? WHERE id = ? AND src IS NULL').bind(tag, orderId).run(); } catch (e) { /* before migration 0017 */ }
}

/* visits, assessments, accounts and paid orders per tag in the window, most paid orders first */
export async function sourcesReport(env, { days = 30 } = {}) {
  days = Math.min(365, Math.max(1, days | 0 || 30));
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const rows = new Map(), row = t => { if (!rows.has(t)) rows.set(t, { tag: t, visitors: 0, started: 0, completed: 0, accounts: 0, orders: 0, revenue: 0 }); return rows.get(t); };
  const all = async (sql, args) => (await env.DB.prepare(sql).bind(...args).all()).results || [];
  try {
    const ev = (name, col) => all(`SELECT COALESCE(src, '') AS t, COUNT(DISTINCT subject_id) AS n FROM events WHERE name = ? AND ts > ? GROUP BY COALESCE(src, '')`, [name, since]).then(rs => rs.forEach(r => { row(r.t)[col] = r.n; }));
    await ev('site.page.viewed', 'visitors');
    await ev('assessment.career_map.assessment_started', 'started');
    await ev('assessment.career_map.assessment_completed', 'completed');
    (await all("SELECT COALESCE(src, '') AS t, COUNT(*) AS n FROM users WHERE created_at > ? GROUP BY COALESCE(src, '')", [since])).forEach(r => { row(r.t).accounts = r.n; });
    (await all("SELECT COALESCE(src, '') AS t, COUNT(*) AS n, COALESCE(SUM(amount), 0) AS total FROM orders WHERE status = 'paid' AND paid_at > ? GROUP BY COALESCE(src, '')", [since]))
      .forEach(r => { const x = row(r.t); x.orders = r.n; x.revenue = r.total; });
  } catch (e) { return { days, since, tags: [], untagged: null, pending_migration: true }; }
  const untagged = rows.get('') || row('');
  rows.delete('');
  const tags = [...rows.values()].sort((a, b) => b.orders - a.orders || b.accounts - a.accounts || b.visitors - a.visitors || a.tag.localeCompare(b.tag));
  return { days, since, tags, untagged: { ...untagged, tag: null } };
}

/* of the members who joined in the window that ended a week ago, how many were still using a product a week after joining */
export async function secondWeek(env, { days = 30 } = {}) {
  days = Math.min(365, Math.max(1, days | 0 || 30));
  const to = new Date(Date.now() - 7 * 86400000).toISOString(), from = new Date(Date.now() - (days + 7) * 86400000).toISOString();
  try {
    const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM users u WHERE u.role = 'member' AND u.deletion_requested_at IS NULL AND u.created_at > ? AND u.created_at <= ?").bind(from, to).first();
    const a = await env.DB.prepare("SELECT COUNT(*) AS n FROM users u WHERE u.role = 'member' AND u.deletion_requested_at IS NULL AND u.created_at > ? AND u.created_at <= ? AND EXISTS (SELECT 1 FROM progress p WHERE p.user_id = u.id AND julianday(p.updated_at) - julianday(u.created_at) >= 7)").bind(from, to).first();
    return { days, from, to, joined: c ? c.n : 0, active: a ? a.n : 0 };
  } catch (e) { return { days, from, to, joined: 0, active: 0, error: true }; }
}

/* ── referral codes ── */

/* no 0/O, 1/I/L: a code is read aloud and typed by hand (the alphabet of the access codes) */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => { const a = new Uint8Array(8); crypto.getRandomValues(a); return Array.from(a).map(b => ALPHABET[b % ALPHABET.length]).join(''); };
export const normReferral = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);
export const showReferral = c => (c && c.length === 8 ? c.slice(0, 4) + '-' + c.slice(4) : String(c || ''));
export const referralLink = (site, code) => `${String(site || '').replace(/\/$/, '')}/register?ref=${showReferral(code)}`;

/* the member's code; made on the first ask. Only a confirmed member account has one. */
export async function referralOf(env, user, { create = true } = {}) {
  let r = await env.DB.prepare('SELECT * FROM referrals WHERE user_id = ?').bind(user.id).first();
  if (r || !create) return r || null;
  if (!user.email_verified_at || user.deletion_requested_at) return null;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      await env.DB.prepare('INSERT INTO referrals (id, code, user_id, created_at) VALUES (?, ?, ?, ?)').bind(newId(), newCode(), user.id, nowIso()).run();
      break;
    } catch (e) { if (!/UNIQUE/i.test(String(e && e.message))) throw e; }
    /* a UNIQUE clash is either the code (try another) or this member's row made by a parallel request (read it) */
    r = await env.DB.prepare('SELECT * FROM referrals WHERE user_id = ?').bind(user.id).first();
    if (r) return r;
  }
  return (await env.DB.prepare('SELECT * FROM referrals WHERE user_id = ?').bind(user.id).first()) || null;
}

/* what the member sees: the code, the link to share, how many friends used it */
export async function referralSummary(env, user, site) {
  try {
    const r = await referralOf(env, user);
    if (!r) return { ok: true, available: false, reason: user.email_verified_at ? 'unavailable' : 'verify', days: REFERRAL_DAYS, cap: REFERRAL_CAP };
    const used = await env.DB.prepare("SELECT COUNT(*) AS n FROM referral_uses WHERE referral_id = ? AND entitlement_id IS NOT NULL AND entitlement_id != 'opening'").bind(r.id).first();
    return { ok: true, available: true, code: showReferral(r.code), link: referralLink(site, r.code), used: used ? used.n : 0, cap: REFERRAL_CAP, days: REFERRAL_DAYS, within_days: REFERRAL_WITHIN_DAYS };
  } catch (e) { return { ok: true, available: false, reason: 'pending', days: REFERRAL_DAYS, cap: REFERRAL_CAP, pending_migration: true }; }
}

/* the free week of one referral_uses row; only the call that claims the row opens it, so it opens once */
async function openWeek(env, useId, referralId, userId) {
  const claim = await env.DB.prepare("UPDATE referral_uses SET entitlement_id = 'opening' WHERE id = ? AND entitlement_id IS NULL").bind(useId).run();
  if (!(claim.meta && claim.meta.changes)) return null;
  const ends = new Date(Date.now() + REFERRAL_DAYS * 86400000).toISOString();
  const ent = await grantEntitlement(env, { userId, product: 'all', plan: 'member', endsAt: ends, source: 'referral:' + referralId, note: 'invited by a member' });
  await env.DB.prepare('UPDATE referral_uses SET entitlement_id = ? WHERE id = ?').bind(ent.id, useId).run();
  return ends;
}

/* called wherever an address becomes confirmed (the verification link, a password reset, a sign-in link): an invitation
   that was waiting for that opens its week. Never throws. → the end of the week, or null when nothing was waiting */
export async function completeReferral(env, userId) {
  try {
    const x = await env.DB.prepare('SELECT id, referral_id FROM referral_uses WHERE user_id = ? AND entitlement_id IS NULL').bind(userId).first();
    return x ? await openWeek(env, x.id, x.referral_id, userId) : null;
  } catch (e) { return null; }
}

/**
 * A new member arrives with a code. → { status, final, days?, ends_at? }
 *   granted   the free week is open                              final
 *   waiting   recorded; the week opens by itself when the address is confirmed (completeReferral)   final
 *   already   this account used an invitation before             final
 *   invalid   no such code · own   the member's own code         final
 *   late      the account is older than REFERRAL_WITHIN_DAYS     final
 *   full      the inviter's code has reached REFERRAL_CAP        final
 *   staff     mentors and admins are not invited                 final
 *   pending   the database is not ready                          not final: the browser asks again later
 */
export async function claimReferral(env, user, code) {
  const c = normReferral(code), done = (status, extra = {}) => ({ status, final: status !== 'pending', ...extra });
  if (c.length !== 8) return done('invalid');
  try {
    if (user.role !== 'member') return done('staff');
    const mine = await env.DB.prepare('SELECT id, referral_id, entitlement_id FROM referral_uses WHERE user_id = ?').bind(user.id).first();
    if (mine) {
      if (mine.entitlement_id) return done('already');
      if (!user.email_verified_at) return done('waiting', { days: REFERRAL_DAYS });
      const e = await openWeek(env, mine.id, mine.referral_id, user.id);
      return e ? done('granted', { days: REFERRAL_DAYS, ends_at: e }) : done('already');
    }
    const r = await env.DB.prepare('SELECT r.*, u.deletion_requested_at AS gone FROM referrals r JOIN users u ON u.id = r.user_id WHERE r.code = ?').bind(c).first();
    if (!r || r.gone) return done('invalid');
    if (r.user_id === user.id) return done('own');
    if (Date.now() - Date.parse(user.created_at) > REFERRAL_WITHIN_DAYS * 86400000) return done('late');
    /* the cap counts invitations that are still waiting for a confirmed address too */
    const used = await env.DB.prepare('SELECT COUNT(*) AS n FROM referral_uses WHERE referral_id = ?').bind(r.id).first();
    if (used && used.n >= REFERRAL_CAP) return done('full');
    const id = newId();
    /* user_id is unique, so two requests at once leave one row */
    try { await env.DB.prepare('INSERT INTO referral_uses (id, referral_id, user_id, created_at) VALUES (?, ?, ?, ?)').bind(id, r.id, user.id, nowIso()).run(); }
    catch (e) { if (/UNIQUE/i.test(String(e && e.message))) return done('already'); throw e; }
    if (!user.email_verified_at) return done('waiting', { days: REFERRAL_DAYS });
    const ends = await openWeek(env, id, r.id, user.id);
    return ends ? done('granted', { days: REFERRAL_DAYS, ends_at: ends }) : done('already');
  } catch (e) { return done('pending'); }
}

/* the owner's view: codes in use, friends who joined, and how many of them went on to pay */
export async function referralReport(env, { days = 30 } = {}) {
  days = Math.min(365, Math.max(1, days | 0 || 30));
  const since = new Date(Date.now() - days * 86400000).toISOString();
  try {
    const n = async (sql, args = []) => { const r = await env.DB.prepare(sql).bind(...args).first(); return r ? r.n : 0; };
    return {
      days, cap: REFERRAL_CAP, free_days: REFERRAL_DAYS,
      codes: await n('SELECT COUNT(*) AS n FROM referrals'),
      inviters: await n('SELECT COUNT(DISTINCT referral_id) AS n FROM referral_uses WHERE entitlement_id IS NOT NULL'),
      joined: await n('SELECT COUNT(*) AS n FROM referral_uses WHERE entitlement_id IS NOT NULL'),
      joined_window: await n('SELECT COUNT(*) AS n FROM referral_uses WHERE entitlement_id IS NOT NULL AND created_at > ?', [since]),
      waiting: await n('SELECT COUNT(*) AS n FROM referral_uses WHERE entitlement_id IS NULL'),
      paid: await n("SELECT COUNT(DISTINCT x.user_id) AS n FROM referral_uses x JOIN orders o ON o.user_id = x.user_id AND o.status = 'paid'")
    };
  } catch (e) { return { days, cap: REFERRAL_CAP, free_days: REFERRAL_DAYS, codes: 0, inviters: 0, joined: 0, joined_window: 0, waiting: 0, paid: 0, pending_migration: true }; }
}

/* ── one call from the browser after sign-in: the tag and the invitation it arrived with ── */
export async function arrive(env, user, { src, ref } = {}) {
  const out = { src: null, referral: null }, tag = cleanTag(src);
  if (tag) out.src = await setAccountSource(env, user, tag);
  if (typeof ref === 'string' && ref) out.referral = await claimReferral(env, user, ref);
  return out;
}

/* ── the switch for the follow-up e-mails ── */
export async function readFollowup(env) {
  try {
    const r = await env.DB.prepare('SELECT value, updated_at, updated_by FROM site_settings WHERE key = ?').bind(FOLLOWUP_KEY).first();
    let v = null; try { v = r ? JSON.parse(r.value) : null; } catch (e) {}
    return { on: !!(v && v.on === true), updated_at: (r && r.updated_at) || null, updated_by: (r && r.updated_by) || null };
  } catch (e) { return { on: false, updated_at: null, updated_by: null }; }
}
export async function saveFollowup(env, on, by) {
  const now = nowIso();
  await env.DB.prepare('INSERT INTO site_settings (key, value, updated_at, updated_by) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at, updated_by = excluded.updated_by')
    .bind(FOLLOWUP_KEY, JSON.stringify({ on: on === true }), now, String(by || 'admin').slice(0, 254)).run();
  return { on: on === true, updated_at: now, updated_by: by || 'admin' };
}
