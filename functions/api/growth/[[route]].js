/**
 * Tagged links and referral codes for members (server/lib/growth.js; docs/25-growth.md).
 *
 *   GET  /api/growth/referral            → { available, code, link, used, cap, days } the member's own code,
 *                                          made on the first ask (a confirmed member account only)
 *   POST /api/growth/arrive { src?, ref? } → { src, referral }
 *        Sent once by the browser after sign-in (js/mt-events.js) with what the visitor arrived with:
 *        src  the tag of the link (kept on an account in its first week, once)
 *        ref  a member's referral code (a new account gets a free week, at once or when its address is
 *             confirmed; see claimReferral for the answers)
 *
 * Signed-in members only. Attempts are limited per member and per address, so a code cannot be guessed.
 */
import { json, fail, readJson, sameOrigin, rateLimit, clientIp } from '../../../server/lib/http.js';
import { getUser } from '../../../server/lib/auth.js';
import { arrive, referralSummary } from '../../../server/lib/growth.js';

const site = (request, env) => { const o = new URL(request.url).origin; return /^https?:\/\/(localhost|127\.0\.0\.1)/.test(o) ? o : (env.SITE_URL || o); };

export async function onRequestGet({ request, env, params }) {
  if (!env.DB) return fail(503, 'not configured');
  if ((params.route || []).join('/') !== 'referral') return fail(404, 'unknown route');
  const user = await getUser(request, env);
  if (!user) return fail(401, 'not signed in');
  return json(await referralSummary(env, user, site(request, env)));
}

export async function onRequestPost({ request, env, params }) {
  if (!env.DB) return fail(503, 'not configured');
  if ((params.route || []).join('/') !== 'arrive') return fail(404, 'unknown route');
  if (!sameOrigin(request)) return fail(403, 'origin');
  const user = await getUser(request, env);
  if (!user) return fail(401, 'not signed in');
  const okUser = await rateLimit(env, 'arrive:u:' + user.id, 20, 3600);
  const okIp = await rateLimit(env, 'arrive:ip:' + clientIp(request), 60, 3600);
  if (!okUser || !okIp) return fail(429, 'too many attempts; try again in an hour');
  const body = (await readJson(request)) || {};
  const r = await arrive(env, user, { src: typeof body.src === 'string' ? body.src.slice(0, 80) : null, ref: typeof body.ref === 'string' ? body.ref.slice(0, 40) : null });
  return json({ ok: true, ...r });
}
