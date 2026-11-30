/**
 * The Test Lab question bank, behind the membership (docs/14 "Paid membership").
 *
 *   /data/pack/testlab.js     every practice item with its answer and explanation   needs access to the-pack
 *   /data/pack/testlab/**     the same items, one file per sub-type (the built bank)    needs access to the-pack
 *
 * Once paid access has started, a request without access to The Pack gets the sample bank in its place
 * (/data/pack/testlab-sample.js, a few items of every sub-type, built by scripts/testlab/sample.js): the page that
 * asked keeps working and can show what a pass opens, and the bank itself does not leave the server. While the site
 * is in beta mode every request passes straight through. Nothing here is stored by a shared cache or by the service
 * worker (cache-control: no-store), so a browser that signs out does not keep the bank.
 */
import { getUser } from '../../../server/lib/auth.js';
import { accessFor, accessMode, readLaunch } from '../../../server/lib/entitlements.js';

const PRODUCT = 'the-pack';

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  const bundle = url.pathname === '/data/pack/testlab.js', part = url.pathname.startsWith('/data/pack/testlab/') && url.pathname.endsWith('.json');
  if ((!bundle && !part) || !env.DB) return next();
  if (accessMode(env, await readLaunch(env)) !== 'entitlements') return next();
  const user = await getUser(request, env);
  const open = !!user && !!(await accessFor(env, user)).products[PRODUCT];
  /* the per-sub-type files have no sample form: without access they answer like a lesson does */
  if (part && !open) return new Response(JSON.stringify({ ok: false, error: user ? 'the Test Lab bank needs a membership pass' : 'sign in to open the Test Lab bank' }),
    { status: user ? 402 : 401, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' } });
  const res = open ? await next() : await env.ASSETS.fetch(new Request(new URL('/data/pack/testlab-sample.js', url), { headers: { accept: request.headers.get('accept') || '*/*' } }));
  const out = new Response(res.body, res);
  out.headers.set('cache-control', 'private, no-store');
  out.headers.set('x-mt-bank', open ? 'full' : 'sample');
  return out;
}
