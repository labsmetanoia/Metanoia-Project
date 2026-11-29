/**
 * The product pages, behind the membership (docs/14 "Paid membership").
 *
 *   /products/<product>/   the page of The Map, The Pack, The Rope, The Route or The Compass
 *
 * Once paid access has started, a signed-in member whose access does not cover the product is sent to
 * the Membership page for that product instead of being served the page. Before this, the page itself
 * decided, in the browser, to cover its content with a prompt; that is still there for a copy the
 * browser kept, but it is no longer the lock.
 *
 * A guest is served the page as before: it sends them to sign in, or shows the one sample lesson
 * (the lessons themselves are locked in functions/data/lms). Admins and members with access are served
 * the page. While the site is in beta mode every request passes straight through. Only the page
 * addresses run this function (prototype/_routes.json); scripts and images under /products do not.
 */
import { getUser } from '../../server/lib/auth.js';
import { accessFor, accessMode, readLaunch, PRODUCTS } from '../../server/lib/entitlements.js';

export async function onRequest({ request, env, next }) {
  const url = new URL(request.url);
  const m = /^\/products\/([a-z-]+)\/?(?:index\.html)?$/.exec(url.pathname);
  const product = m && m[1];
  if (!product || !PRODUCTS.includes(product) || !env.DB || request.method !== 'GET') return next();
  if (accessMode(env, await readLaunch(env)) !== 'entitlements') return next();
  const user = await getUser(request, env);
  if (!user) return next();
  if ((await accessFor(env, user)).products[product]) {
    const res = await next();
    const out = new Response(res.body, res);
    out.headers.set('cache-control', 'private, no-cache');   /* asked again each time, so an ended pass closes the page */
    return out;
  }
  return new Response(null, { status: 302, headers: { location: '/purchases?product=' + product, 'cache-control': 'no-store' } });
}
