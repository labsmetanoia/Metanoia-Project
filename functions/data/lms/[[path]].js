/**
 * The lessons themselves, behind the membership (docs/14 "Paid membership").
 *
 * The product pages decide in the browser whether to show a lesson, which is a courtesy and not a
 * lock. This is the lock: once paid access has started, a lesson's text is served only to a member
 * whose pass covers that product, or to an admin.
 *
 *   /data/lms/<product>/lessons/<n>.json   the text of one lesson     needs access to <product>
 *   /data/lms/<product>.js                 a whole product in one file  needs access to <product>
 *   everything else under /data/lms        titles and outlines        open, as before
 *
 * The first lesson of each product stays open to everyone: it is the sample a guest may read.
 * While the site is in beta mode every request passes straight through and nothing is looked up.
 * Films and slide images are served from the media host and are not behind this lock.
 */
import { getUser } from '../../../server/lib/auth.js';
import { accessFor, accessMode, readLaunch, PRODUCTS } from '../../../server/lib/entitlements.js';

const deny = (status, error) => new Response(JSON.stringify({ ok: false, error }), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const firstLesson = new Map();   /* product → the number of its first lesson, read once per instance from the build's manifest */

async function sampleOf(env, request, product) {
  if (firstLesson.has(product)) return firstLesson.get(product);
  let n = null;
  try {
    const r = await env.ASSETS.fetch(new URL(`/data/lms/${product}/manifest.json`, request.url));
    const j = r.ok ? await r.json() : null, list = j && (j.lessons || j.core || []);
    const first = Array.isArray(list) && list.length ? list[0] : null;
    n = first == null ? null : String(typeof first === 'object' ? first.n : first);
  } catch (e) {}
  firstLesson.set(product, n);
  return n;
}

export async function onRequest({ request, env, next }) {
  const path = new URL(request.url).pathname;
  const lesson = /^\/data\/lms\/([a-z-]+)\/lessons\/([^/]+)\.json$/.exec(path), whole = /^\/data\/lms\/([a-z-]+)\.js$/.exec(path);
  const product = (lesson || whole || [])[1];
  if (!product || !PRODUCTS.includes(product) || !env.DB) return next();
  if (accessMode(env, await readLaunch(env)) !== 'entitlements') return next();
  let n = null; try { n = lesson ? decodeURIComponent(lesson[2]) : null; } catch (e) { return deny(400, 'bad lesson address'); }
  if (lesson && n === await sampleOf(env, request, product)) return next();
  const user = await getUser(request, env);
  if (!user) return deny(401, 'sign in to read this lesson');
  const access = await accessFor(env, user);
  if (!access.products[product]) return deny(402, 'this lesson needs a membership pass');
  const res = await next();
  const out = new Response(res.body, res);
  out.headers.set('cache-control', 'private, no-store');   /* a member's copy must not sit in a shared cache */
  return out;
}
