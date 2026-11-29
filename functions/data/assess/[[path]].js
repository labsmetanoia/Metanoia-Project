/**
 * The quiz and assignment bank of a product, behind the membership (docs/14 "Paid membership").
 *
 *   /data/assess/<product>.js   questions, answers and rubrics   needs access to <product>
 *
 * Once paid access has started, a request without access gets an empty bank in place of the file: the
 * page that asked for it keeps working (it is showing the membership prompt, or the sample lesson) and
 * no question leaves the server. While the site is in beta mode every request passes straight through.
 */
import { getUser } from '../../../server/lib/auth.js';
import { accessFor, accessMode, readLaunch, PRODUCTS } from '../../../server/lib/entitlements.js';

export async function onRequest({ request, env, next }) {
  const m = /^\/data\/assess\/([a-z-]+)\.js$/.exec(new URL(request.url).pathname);
  const product = m && m[1];
  if (!product || !PRODUCTS.includes(product) || !env.DB) return next();
  if (accessMode(env, await readLaunch(env)) !== 'entitlements') return next();
  const user = await getUser(request, env);
  const open = !!user && !!(await accessFor(env, user)).products[product];
  if (!open) return new Response(`/* The questions of this product open with a membership pass. */\nwindow.MT_ASSESS = window.MT_ASSESS || {};\n`,
    { status: 200, headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff' } });
  const res = await next();
  const out = new Response(res.body, res);
  out.headers.set('cache-control', 'private, no-store');
  return out;
}
