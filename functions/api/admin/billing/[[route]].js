/**
 * Paid membership for the owner (server/lib/billing.js). Same guard as the rest of the admin API:
 * a signed-in admin account or the ADMIN_TOKEN bearer; writes need a same-origin request and are audited.
 *
 *   GET  /api/admin/billing                   settings, readiness, totals, each gateway and the callback address to give it
 *   POST /api/admin/billing { open?, launch_at?, grace_days?, provider?, plans?: [{ id, amount?, active? }] }
 *        provider: "auto", "midtrans", "duitku" or "doku", the gateway new checkouts use (only one whose keys are set)
 *   GET  /api/admin/billing/orders?status=&q=&limit=      orders, newest first
 *   GET  /api/admin/billing/orders.csv
 *   POST /api/admin/billing/orders/:id/sync               asks the order's gateway what became of it; `reply` says what
 *        came back: { gateway, http, answer (the gateway's status word, or null when it gave none), message }
 *   POST /api/admin/billing/orders/:id/mark-paid { note } settles an order by hand (a payment that arrived another way)
 *   POST /api/admin/billing/orders/:id/mark-refunded { note }  records a refund made in the gateway's dashboard and withdraws the pass
 *   POST /api/admin/billing/run { dry? }                  today's billing mail now (notices and reminders)
 */
import { json, fail, readJson, clip, nowIso, sameOrigin, rateLimit, clientIp, newId } from '../../../../server/lib/http.js';
import { adminActor } from '../../../../server/lib/auth.js';
import { billingReport, saveBilling, adminOrders, getOrder, syncOrder, markPaid, markRefunded, runBilling } from '../../../../server/lib/billing.js';

const csvCell = v => { v = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
async function audit(env, actor, action, target, detail) {
  try {
    await env.DB.prepare('INSERT INTO admin_audit (id, ts, actor, action, target, detail_json) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(newId(), nowIso(), String(actor).slice(0, 254), action, target ? String(target).slice(0, 254) : null, detail ? JSON.stringify(detail).slice(0, 2000) : null).run();
  } catch (e) { /* before migration 0007 */ }
}
async function guard(request, env, write) {
  if (!env.DB) return fail(503, 'database not configured');
  if (write && !sameOrigin(request)) return fail(403, 'origin');
  if (request.headers.get('authorization') && !(await rateLimit(env, 'adm:' + clientIp(request), 300, 900))) return fail(429, 'too many attempts');
  const actor = await adminActor(request, env);
  if (!actor) return fail(401, 'admin sign-in or token required');
  return { actor };
}
const site = (request, env) => { const o = new URL(request.url).origin; return /^https?:\/\/(localhost|127\.0\.0\.1)/.test(o) ? o : (env.SITE_URL || o); };

export async function onRequestGet({ request, env, params }) {
  const g = await guard(request, env, false); if (g instanceof Response) return g;
  const route = (params.route || []).join('/'), url = new URL(request.url);
  if (route === '') return json({ ok: true, ...(await billingReport(env, { days: Math.max(1, Math.min(365, parseInt(url.searchParams.get('days') || '30', 10) || 30)) })) });
  if (route === 'orders' || route === 'orders.csv') {
    let rows;
    try { rows = await adminOrders(env, { status: url.searchParams.get('status'), q: clip(url.searchParams.get('q') || '', 120), limit: route === 'orders.csv' ? 5000 : parseInt(url.searchParams.get('limit') || '100', 10) || 100 }); }
    catch (e) { return json({ ok: true, orders: [], pending_migration: true }); }
    if (route === 'orders') return json({ ok: true, orders: rows });
    await audit(env, g.actor, 'orders.export', null, { rows: rows.length });
    const cols = ['id', 'email', 'name', 'plan_id', 'product', 'days', 'amount', 'status', 'method', 'provider', 'provider_ref', 'created_at', 'paid_at', 'note'];
    return new Response(cols.join(',') + '\n' + rows.map(r => cols.map(c => csvCell(r[c])).join(',')).join('\n') + '\n',
      { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="orders.csv"', 'cache-control': 'no-store' } });
  }
  return fail(404, 'unknown route');
}

export async function onRequestPost({ request, env, params }) {
  const g = await guard(request, env, true); if (g instanceof Response) return g;
  const seg = params.route || [], body = (await readJson(request)) || {};
  if (seg.length === 0) {
    const r = await saveBilling(env, body, g.actor);
    if (!r.ok) return fail(400, r.error, { field: r.field });
    await audit(env, g.actor, 'billing.settings', null, { open: r.settings.open, launch_at: r.settings.launch_at, grace_days: r.settings.grace_days, provider: r.settings.provider, plans: Array.isArray(body.plans) ? body.plans.slice(0, 20) : undefined });
    return json({ ok: true, ...(await billingReport(env)) });
  }
  if (seg[0] === 'run' && seg.length === 1) {
    const r = await runBilling(env, { site: site(request, env), dryRun: body.dry === true });
    if (body.dry !== true) await audit(env, g.actor, 'billing.run', null, r);
    return json({ ok: true, dry: body.dry === true, ...r });
  }
  if (seg[0] === 'orders' && seg.length === 3 && ['sync', 'mark-paid', 'mark-refunded'].includes(seg[2])) {
    const o = await getOrder(env, seg[1]);
    if (!o) return fail(404, 'no such order');
    const note = clip(body.note || '', 300), at = { site: site(request, env), note };
    if (seg[2] === 'mark-refunded' && o.status !== 'paid') return fail(409, 'only a paid order can be refunded');
    const r = seg[2] === 'sync' ? await syncOrder(env, o, at) : seg[2] === 'mark-paid' ? await markPaid(env, o, at) : await markRefunded(env, o, at);
    await audit(env, g.actor, 'orders.' + seg[2], o.id, { from: o.status, to: r.order.status, note: seg[2] === 'sync' ? undefined : note });
    return json({ ok: true, changed: !!r.changed, order: { id: r.order.id, status: r.order.status, paid_at: r.order.paid_at || null }, ...(seg[2] === 'sync' ? { asked: !!r.asked, reply: r.reply || null } : {}) });
  }
  return fail(404, 'unknown route');
}
