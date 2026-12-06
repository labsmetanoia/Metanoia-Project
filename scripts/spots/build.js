#!/usr/bin/env node
/* Spot illustrations for the lesson slides of The Pack, The Rope and The Route.

   A slide that has no photograph showing what it is about gets a drawing instead, drawn with the
   same kit as the lesson films (scripts/films/talk/kit.js and scripts/films/module/base.js), in the
   product's own paper and ink. Two forms:

     spots/<look>/<drawing>.svg            one drawing on a cut-out card, 640 × 300 (cards in a grid)
     spots/<look>/scene-<a>-<b>-<c>.svg    three drawings joined by a route   (the panel beside a slide)

   The deck engine (scripts/decks/engine.js) asks for these through spot() and scene() below, which
   map the slide icons to drawings and write only the files that are missing. Run on its own to
   rebuild every file already referenced:  node scripts/spots/build.js [--all]                     */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(ROOT, 'prototype', 'assets', 'lms', 'spots');
const FILMS = path.join(ROOT, 'scripts', 'films');

/* the kit, run without a page: only the drawings are used */
const ctx = { console, Math, String, Array, Object, Number, JSON, URLSearchParams, location: { search: '' }, document: { head: { insertAdjacentHTML() {} }, body: { insertAdjacentHTML() {} }, querySelector() { return null; }, getElementById() { return { style: {} }; } }, window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(FILMS, 'talk', 'kit.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(path.join(FILMS, 'module', 'base.js'), 'utf8').replace(/^window\.FILM = [\s\S]*$/m, ''), ctx);

/* slide icon (the deck's icon set) → drawing of the kit */
const MAP = {
  doc: 'doc', users: 'people', check: 'clipboard', x: 'warn', bulb: 'lamp', warn: 'warn', calendar: 'calendar', target: 'target',
  refresh: 'loop', chart: 'bars', list: 'clipboard', pen: 'pencil', eye: 'eye', question: 'question', star: 'star', clock: 'clock',
  search: 'magnifier', chat: 'bubble', coin: 'coin', heart: 'heart', flag: 'flag', mic: 'mic', gear: 'gear', shield: 'shield',
  scale: 'scales', calc: 'wsheet', person: 'bust', clipboard: 'clipboard', layers: 'pyramid', book: 'book', link: 'bridge', mail: 'mail',
  hand: 'handshake', bolt: 'bolt', grid: 'wsheet', tag: 'tag', building: 'building', lock: 'key', handshake: 'handshake', compass: 'compass',
  steps: 'stairs', cap: 'school', briefcase: 'contract', pin: 'flag', globe: 'network', arrow: 'signpost', bell: 'megaphone', timer: 'stopwatch',
  filter: 'funnel', pause: 'hourglass', trophy: 'trophy', rocket: 'rocket', route: 'signpost', phone: 'phone', brain: 'lamp', smile: 'heart',
  key: 'key', map: 'compass', laptop: 'screen', sun: 'sun', puzzle: 'puzzle', wallet: 'wallet', sliders: 'gauge', flame: 'bolt',
  mountain: 'flag', video: 'screen', moon: 'moon', table: 'table', award: 'trophy', money: 'coin', cv: 'cv', robot: 'robot', gate: 'gate',
  chair: 'chair', backpack: 'backpack', ladder: 'ladder', network: 'network', funnel: 'funnel', pyramid: 'pyramid'
};
const drawingFor = (ic) => MAP[ic] || (ctx.XI[ic] || ctx.IC[ic] ? ic : 'lamp');

const LOOKS = { pack: 'pack', rope: 'rope', route: 'route' };
function setLook(look) {
  const L = ctx.LOOKS[look]; ctx.INK = L.INK; ctx.GOLD = L.GOLD; ctx.PAPER = L.PAPER; ctx.CARD = L.CARD; ctx.LOOK = L;
  ctx.SK = ' stroke="' + L.INK + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  return L;
}
function draw(name) {
  if (name === 'table' || name === 'desk2') return '<g transform="translate(0,-4) scale(.74)">' + ctx.IC.table(2) + '</g>';
  if (name === 'bust') return '<g transform="translate(0,8)">' + ctx.bust(0.9, true) + '</g>';
  return ctx.icon(name);
}
function defs(L) {
  return '<defs>' +
    '<pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="' + L.GOLD + '"/><circle cx="1.5" cy="1.5" r=".9" fill="' + L.INK + '" opacity=".3"/><circle cx="4.5" cy="4.5" r=".9" fill="' + L.INK + '" opacity=".3"/></pattern>' +
    '<pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="5" height="5" fill="' + L.hatch + '"/><line x1="0" y1="0" x2="0" y2="5" stroke="' + L.INK + '" stroke-width="1.5" opacity=".75"/></pattern>' +
    '<pattern id="hatch2" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="4" height="4" fill="' + L.hatch2 + '"/><line x1="0" y1="0" x2="0" y2="4" stroke="' + L.INK + '" stroke-width="1" opacity=".55"/></pattern>' +
    '<pattern id="dark" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="5" height="5" fill="' + L.dark + '"/><line x1="0" y1="0" x2="0" y2="5" stroke="' + L.INK + '" stroke-width="2.4"/></pattern>' +
    '<pattern id="land" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="' + L.land + '"/><circle cx="1.5" cy="1.5" r=".8" fill="' + L.INK + '" opacity=".17"/></pattern>' +
    '<filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="' + L.INK + '" flood-opacity=".22"/></filter>' +
    '</defs>';
}
/* the paper under the drawings: drafting grid (Pack), floorboards (Rope), contour lines (Route) */
function ground(look, L, w, h) {
  let o = '<rect width="' + w + '" height="' + h + '" fill="' + L.PAPER + '"/>';
  if (look === 'pack') { for (let x = 24; x < w; x += 24) o += '<path d="M' + x + ' 0V' + h + '" stroke="' + L.INK + '" stroke-width="' + (x % 120 ? .5 : 1) + '" opacity=".12"/>'; for (let y = 24; y < h; y += 24) o += '<path d="M0 ' + y + 'H' + w + '" stroke="' + L.INK + '" stroke-width="' + (y % 120 ? .5 : 1) + '" opacity=".12"/>'; }
  else if (look === 'rope') { for (let y = 40; y < h; y += 46) o += '<path d="M0 ' + y + 'H' + w + '" stroke="' + L.dark + '" stroke-width="1.4" opacity=".16"/>'; o += '<ellipse cx="' + w / 2 + '" cy="' + h * .42 + '" rx="' + w * .55 + '" ry="' + h * .5 + '" fill="#FFF6E2" opacity=".35"/>'; }
  else { for (let k = 0; k < 7; k++) { const y = h * (0.25 + k * 0.12); o += '<path d="M-20 ' + (y + 30).toFixed(0) + ' C' + (w * .3).toFixed(0) + ' ' + (y - 30).toFixed(0) + ',' + (w * .6).toFixed(0) + ' ' + (y + 40).toFixed(0) + ',' + (w + 20) + ' ' + (y - 10).toFixed(0) + '" fill="none" stroke="' + L.INK + '" stroke-width="1.2" opacity=".13"/>'; } }
  return o;
}
/* a cut-out card in the films' manner: slightly uneven edges, a soft shadow, the drawing inside */
function card(x, y, size, name, rot, seed) {
  ctx.seed = seed; const k = size / 128, w = size * 1.18, h = size * 1.18, p = [], n = 14;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, rx = w / 2 * (1 + (ctx.rnd() - 0.5) * 0.07), ry = h / 2 * (1 + (ctx.rnd() - 0.5) * 0.07), c = Math.cos(a), s = Math.sin(a), q = 1 / Math.max(Math.abs(c), Math.abs(s)); p.push((c * q * rx).toFixed(1) + ' ' + (s * q * ry).toFixed(1)); }
  return '<g transform="translate(' + x + ' ' + y + ') rotate(' + rot + ')"><path d="M' + p.join('L') + 'Z" fill="' + ctx.CARD + '" filter="url(#sh)"/><g transform="scale(' + k.toFixed(3) + ')">' + draw(name) + '</g></g>';
}
const G = (h) => h;
function svg(w, h, look, L, inner) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' + defs(L) + ground(look, L, w, h) + inner + '</svg>\n';
}
function hash(s) { let x = 7; for (const c of s) x = (x * 31 + c.charCodeAt(0)) % 9973; return x; }
function tapeBar(x, y, w, rot, L) { return '<rect x="' + (x - w / 2) + '" y="' + (y - 9) + '" width="' + w + '" height="18" fill="' + L.GOLD + '" opacity=".92" transform="rotate(' + rot + ' ' + x + ' ' + y + ')"/>'; }

/* one drawing, 640 × 300: wide enough for a card top, the drawing centred so a narrow crop keeps it whole */
function spotSvg(look, name) {
  const L = setLook(look), h = hash(name), rot = (h % 7) - 3;
  const c = card(320, 158, 158, name, rot, h + 3);
  return svg(640, 300, look, L, c + tapeBar(320, 62, 64, rot * 2, L));
}
/* three drawings joined by the product's route, 400 × 480 */
function sceneSvg(look, names) {
  const L = setLook(look), h = hash(names.join('-'));
  const P = [[205, 150, 170], [110, 345, 112], [300, 365, 112]];
  let o = '<path d="M' + P[0][0] + ' ' + P[0][1] + ' C' + (P[0][0] - 120) + ' ' + (P[0][1] + 90) + ',' + (P[1][0] - 40) + ' ' + (P[1][1] - 80) + ',' + P[1][0] + ' ' + P[1][1] + ' M' + P[0][0] + ' ' + P[0][1] + ' C' + (P[0][0] + 120) + ' ' + (P[0][1] + 90) + ',' + (P[2][0] + 40) + ' ' + (P[2][1] - 80) + ',' + P[2][0] + ' ' + P[2][1] + '" fill="none" stroke="' + L.INK + '" stroke-width="3" stroke-dasharray="3 11" stroke-linecap="round" opacity=".55"/>';
  names.slice(0, 3).forEach((n, i) => { const c = card(P[i][0], P[i][1], P[i][2], n, ((h >> i) % 7) - 3, h + i * 13); o += c; });
  o += tapeBar(P[0][0], P[0][1] - P[0][2] * 0.62, 64, -4, L);
  return svg(400, 480, look, L, o);
}
/* a module cover, 1280 × 720: the module's drawings along the product's route */
function bannerSvg(look, names) {
  const L = setLook(look), h = hash(names.join('-'));
  const P = [[160, 470, 150], [420, 300, 170], [700, 450, 150], [960, 260, 190], [1150, 470, 140]];
  let d = 'M' + P[0][0] + ' ' + P[0][1];
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; d += ' C' + (a[0] + 110) + ' ' + a[1] + ',' + (b[0] - 110) + ' ' + b[1] + ',' + b[0] + ' ' + b[1]; }
  let o = '<path d="' + d + '" fill="none" stroke="' + L.INK + '" stroke-width="4" stroke-dasharray="4 14" stroke-linecap="round" opacity=".5"/>';
  names.slice(0, 5).forEach((n, i) => { o += card(P[i][0], P[i][1], P[i][2], n, ((h >> i) % 7) - 3, h + i * 17); });
  return svg(1280, 720, look, L, o);
}
/* a fork, 1280 × 720: one start, two roads; the upper road climbs through its drawings, the lower one stays level */
function forkSvg(look, start, up, flat) {
  const L = setLook(look), h = hash(start + up.join('') + flat.join(''));
  const S0 = [210, 400, 190], U = up.map((n, i) => [520 + i * 270, 300 - i * 70, 150]), F = flat.map((n, i) => [560 + i * 300, 560, 130]);
  const road = (pts, dash) => { let d = 'M' + S0[0] + ' ' + S0[1]; pts.forEach((b, i) => { const a = i ? pts[i - 1] : S0; d += ' C' + (a[0] + 120) + ' ' + a[1] + ',' + (b[0] - 120) + ' ' + b[1] + ',' + b[0] + ' ' + b[1]; }); return '<path d="' + d + '" fill="none" stroke="' + L.INK + '" stroke-width="4" stroke-dasharray="' + dash + '" stroke-linecap="round" opacity=".55"/>'; };
  let o = road(U, '4 14') + road(F, '2 18');
  o += card(S0[0], S0[1], S0[2], start, -2, h);
  up.forEach((n, i) => { o += card(U[i][0], U[i][1], U[i][2], n, ((h >> i) % 7) - 3, h + i * 11); });
  flat.forEach((n, i) => { o += '<g opacity=".72">' + card(F[i][0], F[i][1], F[i][2], n, ((h >> (i + 3)) % 5) - 2, h + i * 7) + '</g>'; });
  o += tapeBar(U[U.length - 1][0], U[U.length - 1][1] - 100, 70, 4, L);
  return svg(1280, 720, look, L, o);
}
function write(rel, make) {
  const f = path.join(OUT, rel);
  if (!fs.existsSync(f)) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, make()); }
  return '../../assets/lms/spots/' + rel;
}
module.exports = {
  drawingFor,
  /* avoid: drawings already on this slide; a repeat is swapped for the next unused general drawing */
  spot: (look, icon, avoid) => {
    let n = drawingFor(icon);
    if (avoid && avoid.has(n)) n = ['target', 'key', 'compass', 'gear', 'book', 'star', 'puzzle', 'signpost', 'lamp', 'clipboard', 'eye', 'scales'].find(x => !avoid.has(x)) || n;
    if (avoid) avoid.add(n);
    return write(look + '/' + n + '.svg', () => spotSvg(look, n));
  },
  scene: (look, icons) => {
    const ns = []; icons.map(drawingFor).forEach(n => { if (ns.indexOf(n) < 0) ns.push(n); });
    ['lamp', 'clipboard', 'target'].forEach(n => { if (ns.length < 3 && ns.indexOf(n) < 0) ns.push(n); });
    const k = ns.slice(0, 3); return write(look + '/scene-' + k.join('-') + '.svg', () => sceneSvg(look, k));
  },
  banner: (look, icons) => { const ns = []; icons.map(drawingFor).forEach(n => { if (ns.indexOf(n) < 0) ns.push(n); }); return write(look + '/cover-' + ns.slice(0, 5).join('-') + '.svg', () => bannerSvg(look, ns.slice(0, 5))); },
  fork: (look, start, up, flat) => write(look + '/fork-' + [start].concat(up, flat).join('-') + '.svg', () => forkSvg(look, start, up, flat)),
  rebuild: () => { fs.rmSync(OUT, { recursive: true, force: true }); }
};
if (require.main === module) {
  const look = process.argv[2] || 'route';
  console.log(module.exports.spot(look, 'chart'), module.exports.scene(look, ['building', 'trophy', 'users']));
}
