/**
 * The two data rights under the address people expect them at.
 *
 *   GET    /api/me/export   everything held about the signed-in member   = GET  /api/account/export
 *   DELETE /api/me          ask for the account to be deleted            = POST /api/account/delete
 *
 * Nothing is decided here: both calls are handed to functions/api/account/[[route]].js, with the same
 * session check, the same proof (the password, or a link sent to the address) and the same waiting period.
 */
import { onRequestGet as accountGet, onRequestPost as accountPost } from '../account/[[route]].js';
import { fail } from '../../../server/lib/http.js';

const as = (ctx, route) => Object.assign({}, ctx, { params: { route } });

export async function onRequest(ctx) {
  const route = (ctx.params.route || []).join('/'), method = ctx.request.method;
  if (route === 'export' && method === 'GET') return accountGet(as(ctx, ['export']));
  if (route === '' && method === 'DELETE') return accountPost(as(ctx, ['delete']));
  if (route === 'export' || route === '') return fail(405, 'method not allowed');
  return fail(404, 'unknown route');
}
