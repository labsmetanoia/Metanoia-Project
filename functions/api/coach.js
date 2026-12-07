/**
 * The AI coach for members (server/lib/coach.js; docs/21 N-01).
 *
 *   GET  /api/coach    → { ok, available, trial, remaining, per_member, device, device_closed }   whether this visitor may use it now
 *   GET  /api/coach?product=the-pack|the-rope|the-route   the same, for the kinds of that product
 *                      `available` is the Cloudflare engine; `device` is the on-device engine (js/mt-ai-local.js), which
 *                      runs in the member's browser, costs nothing and sends no text here. The owner chooses who sees
 *                      it in the admin page: off, admins only (the pilot) or every member. `device_closed` lists the
 *                      kinds the device does not give this visitor (the ATS deep review stays with admins).
 *   POST /api/coach    { kind: 'interview' | 'cv' | 'ats' | 'session' | 'plan' | 'win' | 'ask', question?, text, lang? }
 *                      (ats: question = the job description; ask: question = the plan or log the question is about)
 *                      → { ok, feedback, usage: { remaining, per_member } }
 *                      401 not signed in · 403 not open to members yet · 400 { field } · 429 { scope: member | site }
 *                      502 the model did not answer · 503 not configured
 *
 * Signed-in members only. Until the owner switches the coach on in the admin page, only admins get an
 * answer. The member's text goes to the model for this one request and is not stored.
 */
import { json, fail, readJson, sameOrigin, rateLimit } from '../../server/lib/http.js';
import { getUser } from '../../server/lib/auth.js';
import { coachConfigured, coachMode, deviceConfigured, deviceMode, DEVICE_ADMIN_KINDS, usage, perMember, validate, review, PRODUCT_OF } from '../../server/lib/coach.js';
import { accessFor } from '../../server/lib/entitlements.js';

async function gate(request, env, product) {
  const user = await getUser(request, env);
  if (!user) return { user: null, open: false };
  const mode = coachConfigured(env) ? await coachMode(env) : 'off';
  /* each kind belongs to a product: once paid access has started it needs a pass that covers it (admins always have one) */
  const covered = !!(await accessFor(env, user)).products[product || 'the-rope'];
  const dmode = deviceConfigured(env) ? await deviceMode(env) : 'off';
  return { user, mode, open: coachConfigured(env) && covered && (mode === 'on' || user.role === 'admin'),
    device: covered && (dmode === 'members' || (dmode === 'admins' && user.role === 'admin')), pilot: dmode === 'admins',
    /* the kinds this visitor does not get from the device: those kept for admins */
    closed: user.role === 'admin' ? [] : DEVICE_ADMIN_KINDS };
}

export async function onRequestGet({ request, env }) {
  if (!env.DB) return json({ ok: true, available: false });
  const asked = new URL(request.url).searchParams.get('product');
  const g = await gate(request, env, Object.values(PRODUCT_OF).includes(asked) ? asked : 'the-rope');
  if (!g.user || !g.open) return json({ ok: true, available: false, signed_in: !!g.user, device: !!(g.user && g.device), device_pilot: !!(g.user && g.device && g.pilot), device_closed: g.user && g.device ? g.closed : [] });
  const u = await usage(env, g.user.id);
  return json({ ok: true, available: !u.pending_migration && u.budget_left > 0, trial: g.mode !== 'on', remaining: u.remaining, per_member: perMember(env), device: !!g.device, device_pilot: !!(g.device && g.pilot), device_closed: g.device ? g.closed : [] });
}

export async function onRequestPost({ request, env }) {
  if (!env.DB) return fail(503, 'coach not available');
  if (!sameOrigin(request)) return fail(403, 'origin');
  const body = (await readJson(request, 48 * 1024)) || {};
  const g = await gate(request, env, PRODUCT_OF[String(body.kind || '')]);
  if (!g.user) return fail(401, 'not signed in');
  if (!coachConfigured(env)) return fail(503, 'coach not available');
  if (!g.open) return fail(403, 'the coach is not open to members yet');
  if (!(await rateLimit(env, 'coach:' + g.user.id, 20, 3600))) return fail(429, 'slow down', { scope: 'member' });
  const v = validate(String(body.kind || ''), body.question, body.text);
  if (v.error) return fail(400, v.error, { field: v.field, min: v.min, max: v.max });
  const r = await review(env, { userId: g.user.id, kind: body.kind, lang: body.lang === 'id' ? 'id' : 'en', question: v.question, text: v.text });
  if (!r.ok) return fail(r.status, r.error, { scope: r.scope, limit: r.limit });
  return json({ ok: true, feedback: r.feedback, usage: r.usage });
}
