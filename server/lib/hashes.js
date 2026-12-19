/* Digests of UTF-8 strings, for the payment providers' signatures (server/lib/billing.js).
   md5Hex: RFC 1321. Duitku signs its status requests and callbacks with MD5, and WebCrypto has no MD5,
   so it is computed here. It only matches Duitku's signatures; nothing of ours relies on it. */
const S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0);

export function md5Hex(text) {
  const msg = new TextEncoder().encode(String(text));
  const len = msg.length, total = (((len + 8) >>> 6) + 1) << 6;
  const buf = new Uint8Array(total);
  buf.set(msg);
  buf[len] = 0x80;
  const bits = len * 8, dv = new DataView(buf.buffer);
  dv.setUint32(total - 8, bits >>> 0, true);
  dv.setUint32(total - 4, Math.floor(bits / 0x100000000), true);
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  const M = new Uint32Array(16);
  for (let off = 0; off < total; off += 64) {
    for (let j = 0; j < 16; j++) M[j] = dv.getUint32(off + j * 4, true);
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F, g;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      F = (F + A + K[i] + M[g]) >>> 0;
      A = D; D = C; C = B;
      B = (B + ((F << S[i]) | (F >>> (32 - S[i])))) >>> 0;
    }
    a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
  }
  const out = new DataView(new ArrayBuffer(16));
  [a0, b0, c0, d0].forEach((w, i) => out.setUint32(i * 4, w, true));
  return Array.from(new Uint8Array(out.buffer)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function subtleHex(alg, text) {
  const d = await crypto.subtle.digest(alg, new TextEncoder().encode(String(text)));
  return Array.from(new Uint8Array(d)).map(b => b.toString(16).padStart(2, '0')).join('');
}
export const sha256Hex = text => subtleHex('SHA-256', text);
export const sha512Hex = text => subtleHex('SHA-512', text);

const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
export const sha256Base64 = async text => b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(text))));
export async function hmacSha256Base64(secret, text) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(secret)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(String(text))));
}

/* DOKU (non-SNAP, used by DOKU Checkout): the Signature header of a request or a notification.
   HMAC-SHA256, with the Secret Key, of these lines joined by "\n":
     Client-Id:<id>  Request-Id:<id>  Request-Timestamp:<UTC, to the second>  Request-Target:<path>
     Digest:<base64 SHA-256 of the body exactly as sent>     (only when there is a body)
   For a notification the target is the path of our own notification address. */
export async function dokuSignature(clientId, secret, { requestId, timestamp, target, body }) {
  const lines = ['Client-Id:' + clientId, 'Request-Id:' + requestId, 'Request-Timestamp:' + timestamp, 'Request-Target:' + target];
  if (body != null && body !== '') lines.push('Digest:' + await sha256Base64(body));
  return 'HMACSHA256=' + await hmacSha256Base64(secret, lines.join('\n'));
}
