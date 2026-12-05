/* scripts/films/talk/kit.js — the drawing kit shared by the talk films.

   A talk film is the picture for a recorded talk: the sound and the subtitles are the recording's
   own, and the picture is drawn here in the paper-collage look of the lesson films. A film page
   is a short script on top of this kit:

     <script src="kit.js"></script>
     <script>
       film({ dur: 140.78, w: 6000, h: 2400, brand: 'THE MAP · LESSON 3.1' });
       sea();                                   // a background for the world
       stops([[900, 1200], [2400, 1200]]);      // where the camera rests
       go(1, 0.2); card('01', 0.3, 20, [[0.6, 'A *marked* word'], [4, '~handwriting']]);
       var p = at(1, 0, 0); pop(cut(p[0], p[1], 140, 140, IC.lamp()), 2.1); thump(tape(p[0], p[1] + 96, 'INSIGHT'), 2.5);
       done();
     </script>

   Everything is placed in world coordinates and every frame is a pure function of the time given
   to render(t), so render.js can step through a film and get the same picture on every run.

   Layout at camera zoom 1, measured from the middle of a stop: the frame runs from -680 to +600
   across and from -360 to +350 down. Keep the top-left corner (left of -200, above -120) free for
   the caption card and everything below +185 free for the subtitles. */
'use strict';
var INK = '#1D1B18', GOLD = '#D6A21E', PAPER = '#ECE7DC', CARD = '#F6F2E9', GREY = '#8D8779';
var DUR = 0, WW = 0, WH = 0, BRAND = '', els = {}, Q = [], buf = [], bgb = [], uid = 0, CAM = [], CARDS = [], S = [null], CAPS = [], ENDC = null, FX = [];
var seed = 11; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
function nid() { return 'e' + (++uid); }
function add(h) { buf.push(h); }
function reg(id) { for (var i = 0; i < CAPS.length; i++) CAPS[i].push(id); return id; }
/* grab(fn): the ids of every piece made inside fn, to clear them together later with outs() */
function grab(fn) { var a = []; CAPS.push(a); fn(); CAPS.splice(CAPS.indexOf(a), 1); return a; }

/* ── the stage ── */
function film(o) {
  DUR = o.dur; WW = o.w; WH = o.h; BRAND = o.brand || ''; seed = o.seed || 11;
  var F = '../../../prototype/assets/fonts/';
  document.head.insertAdjacentHTML('beforeend', '<style>' +
    '@font-face{font-family:Playfair;font-weight:600;src:url(' + F + 'playfair-display-600-normal-latin.woff2)}' +
    '@font-face{font-family:Playfair;font-weight:500;font-style:italic;src:url(' + F + 'playfair-display-500-italic-latin.woff2)}' +
    '@font-face{font-family:RC;font-weight:100 900;src:url(' + F + 'roboto-condensed-100-900-normal-latin.woff2)}' +
    '@font-face{font-family:Caveat;font-weight:600;src:url(' + F + 'caveat-600-normal-latin.woff2)}' +
    'html,body{margin:0;background:' + PAPER + ';overflow:hidden}#wrap{position:relative;width:1280px;height:720px;overflow:hidden;background:' + (o.paper || PAPER) + '}' +
    'svg{position:absolute;inset:0;display:block}#grain{position:absolute;inset:0;pointer-events:none;mix-blend-mode:multiply;opacity:.6}' +
    '#vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 55%,rgba(60,45,20,.17) 100%)}' +
    '.mono{font-family:"JetBrains Mono","DejaVu Sans Mono",monospace;font-weight:700}.serif{font-family:Playfair,serif;font-weight:600}' +
    '.ital{font-family:Playfair,serif;font-style:italic;font-weight:500}.hand{font-family:Caveat,cursive;font-weight:600}.tile{font-family:RC,sans-serif;font-weight:800}' +
    '.sans{font-family:RC,sans-serif;font-weight:600}.dr{fill:none;stroke-linecap:round;stroke-linejoin:round}</style>');
  document.body.insertAdjacentHTML('afterbegin', '<div id="wrap"><svg id="st" viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg"><defs>' +
    '<pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="' + GOLD + '"/><circle cx="1.5" cy="1.5" r=".9" fill="' + INK + '" opacity=".3"/><circle cx="4.5" cy="4.5" r=".9" fill="' + INK + '" opacity=".3"/></pattern>' +
    '<pattern id="land" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#E3DDCE"/><circle cx="1.5" cy="1.5" r=".8" fill="' + INK + '" opacity=".17"/><circle cx="4.5" cy="4.5" r=".8" fill="' + INK + '" opacity=".17"/></pattern>' +
    '<pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="5" height="5" fill="#CFC9BC"/><line x1="0" y1="0" x2="0" y2="5" stroke="' + INK + '" stroke-width="1.5" opacity=".75"/></pattern>' +
    '<pattern id="hatch2" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="4" height="4" fill="#E9E4D8"/><line x1="0" y1="0" x2="0" y2="4" stroke="' + INK + '" stroke-width="1" opacity=".55"/></pattern>' +
    '<pattern id="dark" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="5" height="5" fill="#3A362F"/><line x1="0" y1="0" x2="0" y2="5" stroke="' + INK + '" stroke-width="2.4"/></pattern>' +
    '<filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#3C2D14" flood-opacity=".26"/></filter>' +
    '<marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M1 1 9 5 1 9" fill="none" stroke="' + INK + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></marker>' +
    '</defs><g id="cam"><g id="map"></g><g id="world"></g></g><g id="hud"></g></svg><canvas id="grain" width="1280" height="720"></canvas><div id="vig"></div></div>');
}

/* ── pieces (world coordinates; a piece is drawn around its own origin and returns its id) ── */
var SK = ' stroke="' + INK + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
function G(x, y, inner, rot) { var id = nid(); add('<g id="' + id + '" data-x="' + x + '" data-y="' + y + '" data-r="' + (rot || 0) + '">' + inner + '</g>'); return reg(id); }
function esc(s) { return String(s).replace(/&(?!amp;|lt;|gt;|#)/g, '&amp;'); }
function tx(x, y, s, size, cls, o) { o = o || {}; return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" class="' + cls + '" text-anchor="' + (o.anchor || 'middle') + '" fill="' + (o.fill || INK) + '"' + (o.ls ? ' letter-spacing="' + o.ls + '"' : '') + (o.op ? ' opacity="' + o.op + '"' : '') + '>' + esc(s) + '</text>'; }
/* several lines of type as markup */
function txs(x, y, arr, size, cls, lh, o) { return arr.map(function (s, i) { return tx(x, y + i * (lh || size * 1.25), s, size, cls, o); }).join(''); }
/* a typed label on a strip of tape */
function tapeW(label, size) { return label.length * size * 0.66 + 22; }
function tape(x, y, label, rot, size, fill) { size = Math.max(size || 20, 18); var w = tapeW(label, size), h = size + 15, dark = fill === INK; return G(x, y, '<rect x="' + (-w / 2) + '" y="' + (-h / 2) + '" width="' + w + '" height="' + h + '" fill="' + (fill || GOLD) + '"/>' + tx(0, size * 0.36, label, size, 'mono', { ls: '.1em', fill: dark ? CARD : INK }), rot === undefined ? (rnd() * 4 - 2) : rot); }
/* cut-out letter tiles, thumped down one by one */
function tiles(x, y, str, size, t0, gap) {
  var w = size * 0.74, n = str.length, ids = [];
  str.split('').forEach(function (ch, i) {
    if (ch === ' ') return;
    var k = i % 3, bg = [INK, GOLD, CARD][k], fg = [CARD, INK, INK][k], r = (rnd() * 9 - 4.5).toFixed(1), dy = (rnd() * 8 - 4).toFixed(1);
    var id = G(x + (i - (n - 1) / 2) * (w + 5), y + +dy, '<rect x="' + (-w / 2) + '" y="' + (-size * 0.6) + '" width="' + w + '" height="' + (size * 1.2) + '" fill="' + bg + '" filter="url(#sh)"/>' + tx(0, size * 0.36, ch, size, 'tile', { fill: fg }), +r);
    thump(id, t0 + i * (gap === undefined ? 0.14 : gap)); ids.push(id);
  });
  return ids;
}
function hand(x, y, s, size, rot, o) { return G(x, y, tx(0, 0, s, size || 38, 'hand', o), rot === undefined ? -3 : rot); }
/* a picture cut out of paper: an uneven backing with the drawing on top */
function cut(x, y, w, h, inner, rot) {
  var p = [], n = 14, i; for (i = 0; i < n; i++) { var a = i / n * Math.PI * 2, rx = w / 2 * (1 + (rnd() - 0.5) * 0.07), ry = h / 2 * (1 + (rnd() - 0.5) * 0.07), c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c), Math.abs(s)); p.push((c * k * rx).toFixed(1) + ' ' + (s * k * ry).toFixed(1)); }
  return G(x, y, '<path d="M' + p.join('L') + 'Z" fill="' + CARD + '" filter="url(#sh)"/>' + inner, rot === undefined ? (rnd() * 6 - 3) : rot);
}
/* a sheet of paper with slightly uneven corners; fill may be CARD (default), GOLD or INK */
function sheet(x, y, w, h, inner, rot, fill) { var a = rnd() * 6 - 3, b = rnd() * 6 - 3; return G(x, y, '<path d="M' + (-w / 2) + ' ' + (-h / 2 + a) + ' L' + (w / 2) + ' ' + (-h / 2 - a) + ' L' + (w / 2 + b) + ' ' + (h / 2) + ' L' + (-w / 2 - b) + ' ' + (h / 2 + 3) + 'Z" fill="' + (fill || CARD) + '" filter="url(#sh)"/>' + (inner || ''), rot === undefined ? (rnd() * 3 - 1.5) : rot); }
/* a small gold kicker tag, as markup for a sheet */
function kick(x, y, label) { var w = label.length * 9.6 + 24; return '<rect x="' + x + '" y="' + (y - 18) + '" width="' + w + '" height="26" fill="' + GOLD + '"/>' + tx(x + 12, y + 1, label, 14, 'mono', { anchor: 'start', ls: '.16em' }); }
/* a gold marker stroke under type, as markup */
function mark(x, y, w, h) { return '<rect x="' + (x - w / 2) + '" y="' + y + '" width="' + w + '" height="' + (h || 20) + '" fill="' + GOLD + '" opacity=".8"/>'; }
/* a big question on a sheet: kicker, a lead line and a marked line */
function qcard(x, y, kicker, l1, l2, rot, w) { w = w || 670; return sheet(x, y, w, 230, kick(-w / 2 + 28, -80, kicker) + tx(0, -8, l1, 46, 'serif') + mark(0, 46, Math.min(w - 120, l2.length * 27), 22) + tx(0, 62, l2, 56, 'serif'), rot); }
/* a plain box, optionally with a label inside */
function box(x, y, w, h, fill, rot, label, size, cls) { return G(x, y, '<rect x="' + (-w / 2) + '" y="' + (-h / 2) + '" width="' + w + '" height="' + h + '" fill="' + (fill || CARD) + '" stroke="' + INK + '" stroke-width="3.5"/>' + (label ? tx(0, (size || 18) * 0.36, label, size || 18, cls || 'mono', { ls: cls ? 0 : '.08em', fill: fill === INK || fill === 'url(#dark)' ? CARD : INK }) : ''), rot || 0); }
/* a speech bubble sized to its words */
function speech(x, y, s, size, rot, fill) { size = size || 26; var w = s.length * size * 0.5 + 44, h = size + 34; return G(x, y, '<path d="M' + (-w / 2 + 12) + ' ' + (-h / 2) + 'h' + (w - 24) + 'a12 12 0 0 1 12 12v' + (h - 24) + 'a12 12 0 0 1 -12 12h' + (-(w - 70)) + 'l-22 22v-22h-24a12 12 0 0 1 -12 -12v' + (-(h - 24)) + 'a12 12 0 0 1 12 -12z" fill="' + (fill || CARD) + '"' + SK + '/>' + tx(0, size * 0.34, s, size, 'serif'), rot === undefined ? rnd() * 4 - 2 : rot); }
/* a dashed route that draws itself: the dashes are revealed through a mask */
function route(d, w, col, dash) { var m = nid(), id = nid(); add('<mask id="' + m + '" maskUnits="userSpaceOnUse" x="-600" y="-900" width="' + (WW + 1200) + '" height="' + (WH + 1800) + '"><path id="' + id + '" class="an dr" pathLength="1" stroke-dasharray="1" d="' + d + '" stroke="#fff" stroke-width="' + ((w || 4) + 10) + '"/></mask><path d="' + d + '" fill="none" stroke="' + (col || INK) + '" stroke-width="' + (w || 4) + '" stroke-dasharray="' + (dash || '13 11') + '" stroke-linecap="round" mask="url(#' + m + ')"/>'); return reg(id); }
/* a solid line that draws itself; mk adds an arrowhead */
function line(d, w, col, mk) { var id = nid(); add('<path id="' + id + '" class="an dr" pathLength="1" stroke-dasharray="1" d="' + d + '" stroke="' + (col || INK) + '" stroke-width="' + (w || 4) + '"' + (mk ? ' marker-end="url(#ah)"' : '') + '/>'); return reg(id); }
/* an arrow from one point to another; bend bows it sideways */
function arrow(x1, y1, x2, y2, bend, w) { var mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, l = Math.sqrt(dx * dx + dy * dy) || 1, b = bend || 0; return line('M' + x1 + ' ' + y1 + ' Q' + (mx - dy / l * b).toFixed(1) + ' ' + (my + dx / l * b).toFixed(1) + ' ' + x2 + ' ' + y2, w || 5, INK, true); }
/* a loose circle scribbled round something */
function scrib(x, y, rx, ry, w) { return line('M' + (x - rx) + ' ' + (y + 6) + ' C' + (x - rx) + ' ' + (y - ry * 1.25) + ',' + (x + rx * 1.1) + ' ' + (y - ry * 1.2) + ',' + (x + rx) + ' ' + y + ' C' + (x + rx * 0.95) + ' ' + (y + ry * 1.25) + ',' + (x - rx * 1.15) + ' ' + (y + ry * 1.15) + ',' + (x - rx * 0.86) + ' ' + (y - ry * 0.5), w || 4); }
/* a hand-drawn underline, a tick and a cross */
function under(x, y, w, sw) { return line('M' + (x - w / 2) + ' ' + y + ' q' + (w / 4) + ' -7 ' + (w / 2) + ' 0 t' + (w / 2) + ' -2', sw || 5); }
function tick(x, y, s, sw) { s = s || 16; return line('M' + (x - s) + ' ' + y + ' l' + (s * 0.7) + ' ' + (s * 0.8) + ' l' + (s * 1.4) + ' ' + (-s * 1.7), sw || 6); }
function xmark(x, y, s, sw) { s = s || 14; return G(x, y, '<path d="M' + -s + ' ' + -s + 'L' + s + ' ' + s + 'M' + s + ' ' + -s + 'L' + -s + ' ' + s + '" stroke="' + INK + '" stroke-width="' + (sw || 5) + '" stroke-linecap="round"/>', rnd() * 14 - 7); }
function stamp(x, y, label, rot, size) { size = size || 30; var w = label.length * size * 0.66 + 36; return G(x, y, '<g opacity=".88"><rect x="' + (-w / 2) + '" y="' + (-size) + '" width="' + w + '" height="' + (size * 2) + '" fill="none" stroke="' + INK + '" stroke-width="5"/><rect x="' + (-w / 2 + 7) + '" y="' + (-size + 7) + '" width="' + (w - 14) + '" height="' + (size * 2 - 14) + '" fill="none" stroke="' + INK + '" stroke-width="1.5"/>' + tx(0, size * 0.36, label, size, 'mono', { ls: '.12em' }) + '</g>', rot === undefined ? -7 : rot); }
function pinD() { return '<path d="M0 0 C-22 -30,-22 -58,0 -58 C22 -58,22 -30,0 0Z" fill="' + INK + '"/><circle cy="-38" r="8" fill="' + CARD + '"/>'; }
/* a paper figure with no face. v: 'a' bobbed hair and a V-neck, 'b' short hair and a jacket, 'c' long hair and a light top;
   anything else is a plain figure (true gives it a gold collar) */
function bust(s, v) {
  s = s || 1; var o = '<g transform="scale(' + s + ')">';
  if (v !== 'a' && v !== 'b' && v !== 'c') return o + '<path d="M-62 78 C-62 20,-40 -4,0 -4 C40 -4,62 20,62 78 Z" fill="url(#hatch)" stroke="' + INK + '" stroke-width="3"/><path d="M-18 -2 0 24 18 -2" fill="none" stroke="' + (v ? GOLD : CARD) + '" stroke-width="' + (v ? 6 : 4) + '" stroke-linejoin="round"/><circle cx="0" cy="-42" r="33" fill="url(#hatch2)" stroke="' + INK + '" stroke-width="3"/></g>';
  if (v === 'c') o += '<path d="M-36 -30 C-44 -96,44 -96,36 -30 C40 0,44 30,38 58 L-38 58 C-44 30,-40 0,-36 -30Z" fill="' + INK + '"/>';
  o += '<path d="M-68 80 C-68 30,-48 10,-17 1 L0 28 L17 1 C48 10,68 30,68 80Z" fill="url(#' + (v === 'c' ? 'hatch2' : 'hatch') + ')" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>';
  o += '<path d="M-10 -20h20v18l-10 8l-10 -8z" fill="url(#hatch2)" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>';
  if (v === 'a') o += '<path d="M-17 1 L0 34 L17 1 L10 -3 H-10Z" fill="url(#hatch2)" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/><path d="M-9 0 Q0 24 9 0" fill="none" stroke="' + INK + '" stroke-width="1.5"/><circle cx="0" cy="13" r="4.5" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="1.8"/>';
  else if (v === 'b') o += '<path d="M-17 1 L0 30 L-10 58 L-36 10Z M17 1 L0 30 L10 58 L36 10Z" fill="' + INK + '"/><path d="M-13 -1 L0 30 L13 -1 L9 -5 H-9Z" fill="' + CARD + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/><rect x="22" y="40" width="20" height="5" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="1.5"/>';
  else o += '<path d="M-20 0 Q0 22 20 0" fill="url(#hatch2)" stroke="' + INK + '" stroke-width="3"/><path d="M-30 30 h60 M-36 46 h72" stroke="' + GOLD + '" stroke-width="4" stroke-linecap="round" opacity=".9"/>';
  o += '<ellipse cx="0" cy="-45" rx="27" ry="31" fill="url(#hatch2)" stroke="' + INK + '" stroke-width="3"/>';
  if (v === 'a') o += '<path d="M-34 -24 C-42 -94,42 -94,34 -24 C35 -8,32 2,26 8 C29 -22,25 -50,7 -63 C-5 -50,-21 -46,-27 -32 C-29 -16,-28 -2,-26 8 C-32 2,-35 -8,-34 -24Z" fill="' + INK + '"/>';
  else if (v === 'b') o += '<path d="M-29 -50 C-34 -92,34 -92,29 -50 C26 -62,14 -70,0 -69 C-14 -70,-26 -62,-29 -50Z" fill="' + INK + '"/>';
  else o += '<path d="M-30 -40 C-36 -90,36 -90,30 -40 C26 -56,10 -66,-4 -66 C-16 -62,-26 -54,-30 -40Z" fill="' + INK + '"/>';
  return o + '</g>';
}
/* a figure on a paper cut-out, popped in at t */
function person(x, y, v, sc, t, rot, w, h) { sc = sc || 1; w = w || 160 * sc; h = h || 184 * sc; return pop(cut(x, y, w, h, '<g transform="translate(0,' + (h * 0.09).toFixed(0) + ')">' + bust(sc, v) + '</g>', rot), t); }
/* a row of plain figures as markup */
function crowd(n, s, gold) { var o = '', i; for (i = 0; i < n; i++) o += '<g transform="translate(' + ((i - (n - 1) / 2) * 88 * s) + ',' + (i % 2 ? -8 * s : 4 * s) + ')">' + bust(s, gold === i) + '</g>'; return o; }

/* ── drawings for the cut-outs, as markup inside a box of about 100 by 100 around the origin ── */
var IC = {
  plus: function () { return '<path d="M-13 -42h26v29h29v26h-29v29h-26v-29h-29v-26h29z" fill="url(#hatch)"' + SK + '/>'; },
  gear: function () { return '<circle r="34" fill="none" stroke="' + INK + '" stroke-width="12" stroke-dasharray="13.4 13.4"/><circle r="23" fill="url(#hatch)"' + SK + '/><circle r="8" fill="' + CARD + '" stroke="' + INK + '" stroke-width="2.5"/>'; },
  /* a lamp; with t, its rays flicker from that time on */
  lamp: function (t) { return (t === undefined ? '' : [0, 45, 90, 135, 180, 225, 270, 315].map(function (g, k) { return '<line data-fx="blink:6:' + t + ':' + k + '" x1="0" y1="-52" x2="0" y2="-66" stroke="' + INK + '" stroke-width="4" stroke-linecap="round" transform="rotate(' + g + ')" opacity="0"/>'; }).join('')) + '<path d="M-26 -8 A26 26 0 1 1 26 -8 C26 8,13 14,13 28 H-13 C-13 14,-26 8,-26 -8Z" fill="url(#dots)"' + SK + '/><rect x="-12" y="32" width="24" height="15" fill="' + INK + '"/>'; },
  /* a clock; with t, its hand turns from that time on */
  clock: function (t, v) { return '<circle r="46" fill="url(#hatch2)" stroke="' + INK + '" stroke-width="4"/>' + [0, 90, 180, 270].map(function (g) { return '<line y1="-40" y2="-33" stroke="' + INK + '" stroke-width="3" transform="rotate(' + g + ')"/>'; }).join('') + '<line ' + (t === undefined ? '' : 'data-fx="spin:' + (v || 80) + ':' + t + '" ') + 'x1="0" y1="0" x2="0" y2="-36" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/><line x1="0" y1="0" x2="20" y2="0" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/><circle r="5" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="2"/>'; },
  stopwatch: function (t, v) { return '<rect x="-7" y="-58" width="14" height="12" fill="' + INK + '"/><g transform="translate(0,4) scale(.92)">' + IC.clock(t, v) + '</g>'; },
  hourglass: function () { return '<path d="M-28 -44h56M-28 44h56" stroke="' + INK + '" stroke-width="6" stroke-linecap="round"/><path d="M-22 -42 C-22 -10,-4 -6,0 0 C4 -6,22 -10,22 -42Z" fill="' + CARD + '"' + SK + '/><path d="M-22 42 C-22 10,-4 6,0 0 C4 6,22 10,22 42Z" fill="url(#dots)"' + SK + '/><path d="M-14 -28 C-10 -14,-3 -8,0 -4 C3 -8,10 -14,14 -28Z" fill="url(#dots)"/>'; },
  calendar: function (label) { return '<rect x="-40" y="-36" width="80" height="78" fill="' + CARD + '"' + SK + '/><rect x="-40" y="-36" width="80" height="22" fill="url(#dots)"' + SK + '/><path d="M-20 -46v18M20 -46v18" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>' + (label ? tx(0, 30, label, 40, 'tile') : [0, 1, 2].map(function (r) { return [0, 1, 2, 3].map(function (c) { return '<rect x="' + (-31 + c * 17) + '" y="' + (-6 + r * 15) + '" width="11" height="9" fill="' + (r === 1 && c === 2 ? GOLD : 'none') + '" stroke="' + INK + '" stroke-width="1.5"/>'; }).join(''); }).join('')); },
  wrench: function () { return '<g transform="rotate(-24)"><rect x="-8" y="-12" width="16" height="62" fill="url(#hatch)"' + SK + '/><path d="M-20 -40a22 22 0 0 0 40 0l-9 -4v17h-22v-17z" fill="url(#hatch)"' + SK + '/></g>'; },
  ruler: function () { return '<rect x="-11" y="-52" width="22" height="104" fill="url(#dots)"' + SK + '/>' + [-36, -18, 0, 18, 36].map(function (y) { return '<line x1="-11" x2="0" y1="' + y + '" y2="' + y + '" stroke="' + INK + '" stroke-width="2"/>'; }).join(''); },
  pencil: function () { return '<g transform="rotate(20)"><rect x="-8" y="-46" width="16" height="72" fill="url(#hatch2)"' + SK + '/><rect x="-8" y="-46" width="16" height="12" fill="url(#dots)"' + SK + '/><path d="M-8 26 0 48 8 26Z" fill="' + INK + '"/></g>'; },
  brush: function () { return '<g transform="rotate(-32)"><rect x="-8" y="-62" width="16" height="78" fill="url(#hatch2)"' + SK + '/><path d="M-13 16h26l-5 36a8 8 0 0 1 -16 0z" fill="url(#dots)"' + SK + '/></g>'; },
  flask: function () { return '<path d="M-13 -58h26v36l32 60a11 11 0 0 1 -10 16h-70a11 11 0 0 1 -10 -16l32 -60z" fill="' + CARD + '" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/><path d="M-27 18h54l13 24a7 7 0 0 1 -6 10h-68a7 7 0 0 1 -6 -10z" fill="url(#dots)" stroke="' + INK + '" stroke-width="2"/>'; },
  signpost: function () { return '<rect x="-5" y="-60" width="10" height="124" fill="' + INK + '"/><path d="M5 -54h50l14 14-14 14H5z" fill="url(#dots)"' + SK + '/><path d="M-5 -18h-50l-14 14 14 14H-5z" fill="url(#hatch2)"' + SK + '/>'; },
  target: function () { return '<circle r="56" fill="' + CARD + '" stroke="' + INK + '" stroke-width="4"/><circle r="40" fill="url(#hatch)"' + SK + '/><circle r="24" fill="' + CARD + '"' + SK + '/><circle r="10" fill="url(#dots)"' + SK + '/>'; },
  dart: function () { return '<g transform="rotate(-34)"><line x1="0" y1="0" x2="110" y2="0" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/><path d="M0 0 18 -8 18 8Z" fill="' + INK + '"/><path d="M110 0 128 -11 120 0 128 11Z" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/></g>'; },
  star: function () { return '<path d="M0 -50 14 -16 50 -16 22 6 33 42 0 21 -33 42 -22 6 -50 -16 -14 -16Z" fill="url(#dots)" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>'; },
  warn: function () { return '<path d="M0 -46 44 30H-44Z" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/>' + tx(0, 20, '!', 42, 'tile'); },
  flag: function () { return '<line x1="-20" y1="52" x2="-20" y2="-52" stroke="' + INK + '" stroke-width="6" stroke-linecap="round"/><path d="M-20 -50h66l-16 20 16 20h-66z" fill="url(#dots)"' + SK + '/>'; },
  magnifier: function () { return '<line x1="20" y1="20" x2="48" y2="48" stroke="' + INK + '" stroke-width="12" stroke-linecap="round"/><circle cx="-6" cy="-6" r="36" fill="' + CARD + '" stroke="' + INK + '" stroke-width="6"/><circle cx="-6" cy="-6" r="26" fill="url(#hatch2)" opacity=".8"/><path d="M-24 -12 a20 20 0 0 1 16 -14" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>'; },
  eye: function () { return '<path d="M-52 0 C-30 -34,30 -34,52 0 C30 34,-30 34,-52 0Z" fill="' + CARD + '"' + SK + '/><circle r="20" fill="url(#dots)"' + SK + '/><circle r="8" fill="' + INK + '"/>'; },
  mountain: function () { return '<path d="M-58 44 L-14 -44 L8 -6 L22 -26 L58 44Z" fill="url(#hatch)"' + SK + '/><path d="M-14 -44 L-26 -20 L-14 -26 L-6 -16 L2 -18Z" fill="' + CARD + '"' + SK + '/>'; },
  tree: function () { return '<rect x="-6" y="6" width="12" height="46" fill="' + INK + '"/><circle cx="0" cy="-18" r="30" fill="url(#hatch)"' + SK + '/><circle cx="-22" cy="-2" r="18" fill="url(#hatch)"' + SK + '/><circle cx="22" cy="-2" r="18" fill="url(#hatch)"' + SK + '/><circle cx="0" cy="-18" r="29" fill="url(#hatch)"/>'; },
  pine: function () { return '<rect x="-5" y="30" width="10" height="24" fill="' + INK + '"/><path d="M0 -56 L26 -14 H12 L32 14 H16 L38 40 H-38 L-16 14 H-32 L-12 -14 H-26Z" fill="url(#hatch)"' + SK + '/>'; },
  puzzle: function (fill) { return '<path d="M-36 -22h22a12 12 0 1 1 22 0h22v22a12 12 0 1 0 0 22v22h-66z" fill="' + (fill || 'url(#dots)') + '"' + SK + ' transform="translate(2,8)"/>'; },
  key: function () { return '<circle cx="-28" cy="0" r="22" fill="url(#dots)"' + SK + '/><circle cx="-28" cy="0" r="8" fill="' + CARD + '"' + SK + '/><path d="M-6 -6h60v12h-10v14h-12v-14h-10v10h-12v-10h-16z" fill="url(#dots)"' + SK + '/>'; },
  book: function () { return '<path d="M-50 -34 C-30 -44,-10 -40,0 -30 C10 -40,30 -44,50 -34 V34 C30 24,10 28,0 38 C-10 28,-30 24,-50 34Z" fill="' + CARD + '"' + SK + '/><path d="M0 -30V38" stroke="' + INK + '" stroke-width="3"/><path d="M-40 -20 C-28 -26,-16 -24,-8 -18M-40 -4 C-28 -10,-16 -8,-8 -2M-40 12 C-28 6,-16 8,-8 14M8 -18 C16 -24,28 -26,40 -20M8 -2 C16 -8,28 -10,40 -4" fill="none" stroke="' + INK + '" stroke-width="2" opacity=".6"/>'; },
  doc: function (n) { var o = '<path d="M-36 -50h50l22 22v78h-72z" fill="' + CARD + '"' + SK + '/><path d="M14 -50v22h22" fill="url(#hatch2)"' + SK + '/>', i; for (i = 0; i < (n || 4); i++) o += '<rect x="-24" y="' + (-14 + i * 15) + '" width="' + [48, 40, 46, 30, 44][i % 5] + '" height="6" fill="' + INK + '" opacity=".3"/>'; return o; },
  clipboard: function (n) { var o = '<rect x="-38" y="-44" width="76" height="96" fill="url(#hatch)"' + SK + '/><rect x="-30" y="-34" width="60" height="80" fill="' + CARD + '" stroke="' + INK + '" stroke-width="2"/><rect x="-16" y="-54" width="32" height="16" fill="' + INK + '"/>', i; for (i = 0; i < (n || 4); i++) o += '<rect x="-22" y="' + (-22 + i * 16) + '" width="9" height="9" fill="none" stroke="' + INK + '" stroke-width="2"/><rect x="-8" y="' + (-20 + i * 16) + '" width="' + [30, 24, 28, 20][i % 4] + '" height="5" fill="' + INK + '" opacity=".3"/>'; return o; },
  bars: function () { return '<path d="M-48 46h96" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/><rect x="-40" y="10" width="20" height="36" fill="url(#hatch2)"' + SK + '/><rect x="-10" y="-12" width="20" height="58" fill="url(#hatch)"' + SK + '/><rect x="20" y="-40" width="20" height="86" fill="url(#dots)"' + SK + '/>'; },
  /* a pie with a gold slice of the given share */
  pie: function (f) { f = f === undefined ? 0.2 : f; var a = f * Math.PI * 2, x = (Math.sin(a) * 46).toFixed(1), y = (-Math.cos(a) * 46).toFixed(1); return '<circle r="46" fill="url(#hatch2)"' + SK + '/><path d="M0 0 L0 -46 A46 46 0 ' + (f > 0.5 ? 1 : 0) + ' 1 ' + x + ' ' + y + 'Z" fill="url(#dots)"' + SK + '/>'; },
  funnel: function () { return '<path d="M-50 -44h100l-34 44v38l-32 12v-50z" fill="url(#hatch)"' + SK + '/><path d="M-50 -44h100l-12 16h-76z" fill="url(#dots)"' + SK + '/>'; },
  pyramid: function () { return '<path d="M0 -50 54 46H-54Z" fill="url(#hatch2)"' + SK + '/><path d="M0 -50 19 -16H-19Z" fill="url(#dots)"' + SK + '/><path d="M-36 14h72" stroke="' + INK + '" stroke-width="3"/>'; },
  scales: function () { return '<line x1="0" y1="-40" x2="0" y2="30" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/><line x1="-52" y1="-28" x2="52" y2="-28" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/><path d="M-72 4a20 20 0 0 0 40 0zM32 4a20 20 0 0 0 40 0z" fill="url(#hatch)"' + SK + '/><line x1="-52" y1="-28" x2="-52" y2="4" stroke="' + INK + '" stroke-width="2.5"/><line x1="52" y1="-28" x2="52" y2="4" stroke="' + INK + '" stroke-width="2.5"/><rect x="-22" y="30" width="44" height="9" fill="' + INK + '"/>'; },
  network: function () { return '<circle r="11" fill="' + INK + '"/>' + [0, 60, 120, 180, 240, 300].map(function (g) { return '<g transform="rotate(' + g + ')"><line x1="16" y1="0" x2="40" y2="0" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/><circle cx="48" r="7" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="2"/></g>'; }).join(''); },
  binoculars: function () { return '<rect x="-46" y="-26" width="38" height="58" rx="10" fill="url(#hatch)"' + SK + '/><rect x="8" y="-26" width="38" height="58" rx="10" fill="url(#hatch)"' + SK + '/><rect x="-10" y="-14" width="20" height="22" fill="' + INK + '"/><rect x="-42" y="-44" width="30" height="20" fill="url(#dots)"' + SK + '/><rect x="12" y="-44" width="30" height="20" fill="url(#dots)"' + SK + '/>'; },
  telescope: function () { return '<g transform="rotate(-24)"><rect x="-56" y="-12" width="44" height="24" fill="url(#hatch)"' + SK + '/><rect x="-12" y="-16" width="40" height="32" fill="url(#dots)"' + SK + '/><rect x="28" y="-21" width="26" height="42" fill="url(#hatch)"' + SK + '/></g><path d="M0 10 L-22 54 M0 10 L22 54" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>'; },
  coin: function () { return '<ellipse cx="0" cy="12" rx="44" ry="16" fill="url(#hatch)"' + SK + '/><rect x="-44" y="-2" width="88" height="14" fill="url(#hatch)"/><path d="M-44 -2v14M44 -2v14" stroke="' + INK + '" stroke-width="3"/><ellipse cx="0" cy="-2" rx="44" ry="16" fill="url(#dots)"' + SK + '/><ellipse cx="0" cy="-2" rx="28" ry="9" fill="none" stroke="' + INK + '" stroke-width="2"/>'; },
  megaphone: function () { return '<path d="M-44 -12h22l50 -30v84l-50 -30h-22z" fill="url(#dots)"' + SK + '/><rect x="-36" y="12" width="14" height="30" fill="' + INK + '"/><path d="M40 -18 q14 18 0 36" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>'; },
  mail: function () { return '<rect x="-48" y="-32" width="96" height="64" fill="' + CARD + '"' + SK + '/><path d="M-48 -32 L0 8 L48 -32" fill="none"' + SK + '/>'; },
  question: function () { return '<circle r="44" fill="url(#hatch)" stroke="' + INK + '" stroke-width="3.5"/>' + tx(0, 20, '?', 60, 'serif', { fill: CARD }); },
  bolt: function () { return '<path d="M10 -54 L-30 6 H-4 L-14 54 L32 -10 H4Z" fill="url(#dots)"' + SK + '/>'; },
  shield: function () { return '<path d="M0 -50 C16 -40,32 -38,44 -38 C44 6,30 34,0 52 C-30 34,-44 6,-44 -38 C-32 -38,-16 -40,0 -50Z" fill="url(#hatch)"' + SK + '/><path d="M-16 0 l12 14 l22 -28" fill="none" stroke="' + GOLD + '" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>'; },
  ladder: function () { return '<path d="M-22 54 L-10 -54 M22 54 L10 -54" stroke="' + INK + '" stroke-width="6" stroke-linecap="round"/>' + [-36, -12, 12, 36].map(function (y) { var w = 12 + (y + 54) * 0.11; return '<line x1="' + -w + '" x2="' + w + '" y1="' + y + '" y2="' + y + '" stroke="' + INK + '" stroke-width="5"/>'; }).join(''); },
  sprout: function () { return '<path d="M0 50 V-6" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/><path d="M0 -6 C-6 -36,-36 -42,-46 -34 C-40 -10,-20 -2,0 -6Z" fill="url(#dots)"' + SK + '/><path d="M0 8 C6 -16,30 -24,42 -16 C38 4,20 12,0 8Z" fill="url(#hatch)"' + SK + '/><path d="M-30 50h60" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>'; },
  mirror: function () { return '<ellipse cx="0" cy="-10" rx="36" ry="44" fill="url(#hatch2)" stroke="' + INK + '" stroke-width="6"/><path d="M-16 -30 l20 -12 M-20 -8 l34 -22" stroke="' + CARD + '" stroke-width="4" stroke-linecap="round"/><rect x="-5" y="34" width="10" height="16" fill="' + INK + '"/><rect x="-24" y="48" width="48" height="8" fill="' + INK + '"/>'; },
  glasses: function () { return '<circle cx="-26" r="20" fill="url(#hatch2)" stroke="' + INK + '" stroke-width="5"/><circle cx="26" r="20" fill="url(#hatch2)" stroke="' + INK + '" stroke-width="5"/><path d="M-6 0 q6 -8 12 0 M-46 -4 l-10 -14 M46 -4 l10 -14" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>'; },
  frame: function () { return '<rect x="-52" y="-40" width="104" height="80" fill="url(#hatch)"' + SK + '/><rect x="-40" y="-28" width="80" height="56" fill="' + CARD + '" stroke="' + INK + '" stroke-width="2.5"/>'; },
  tangle: function () { return '<path d="M-46 10 c40 -80 86 70 46 30 c-40 -40 56 -86 40 -20 c-16 66 -76 30 -26 -30 c40 -46 56 60 16 66 c-40 6 -50 -76 10 -76" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>'; },
  hole: function () { return '<ellipse rx="52" ry="18" fill="' + INK + '"/><ellipse rx="36" ry="10" cy="-3" fill="#3A362F"/>'; },
  people: function (n, gold) { return '<g transform="translate(0,6)">' + crowd(n || 3, 0.42, gold) + '</g>'; },
  table: function (n) { n = n || 3; var o = '<ellipse cx="0" cy="30" rx="' + (40 + n * 26) + '" ry="30" fill="url(#hatch2)"' + SK + '/>', i; for (i = 0; i < n; i++) o += '<g transform="translate(' + ((i - (n - 1) / 2) * 76) + ',' + (i === (n - 1) / 2 ? -34 : -20) + ')">' + bust(0.46, i === (n - 1) / 2) + '</g>'; return o; },
  boat: function () { return '<g data-fx="rock:4:1.3"><path d="M-38 0 H38 L24 18 H-24Z" fill="url(#hatch)"' + SK + '/><path d="M3 -54 V-5 H31Z" fill="' + CARD + '"' + SK + '/><path d="M-4 -40 V-5 H-26Z" fill="url(#dots)"' + SK + '/><path d="M-52 25 q7 -6 14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/></g>'; },
  compass: function () { var s = '<circle r="46" fill="' + CARD + '" stroke="' + INK + '" stroke-width="4"/><circle r="36" fill="none" stroke="' + INK + '" stroke-width="1.5" stroke-dasharray="2 5"/>'; return s + '<path d="M0 -34 L10 0 L0 34 L-10 0Z" fill="url(#hatch)"' + SK + '/><path d="M0 -34 L10 0 H-10Z" fill="url(#dots)"' + SK + '/><circle r="4" fill="' + INK + '"/>'; },
  rocket: function () { return '<g transform="rotate(30)"><path d="M0 -56 C22 -34,22 6,14 30 H-14 C-22 6,-22 -34,0 -56Z" fill="' + CARD + '"' + SK + '/><circle cy="-14" r="9" fill="url(#dots)"' + SK + '/><path d="M-14 12 L-32 36 L-14 30Z M14 12 L32 36 L14 30Z" fill="url(#hatch)"' + SK + '/><path d="M-8 34 L0 56 L8 34Z" fill="url(#dots)"' + SK + '/></g>'; },
  bridge: function () { return '<path d="M-58 20h116" stroke="' + INK + '" stroke-width="8" stroke-linecap="round"/><path d="M-58 20 C-30 -40,30 -40,58 20" fill="none" stroke="' + INK + '" stroke-width="5"/>' + [-36, -18, 0, 18, 36].map(function (x) { return '<line x1="' + x + '" x2="' + x + '" y1="20" y2="' + (-25 + x * x * 0.03).toFixed(0) + '" stroke="' + INK + '" stroke-width="3"/>'; }).join('') + '<path d="M-44 20v30M44 20v30" stroke="' + INK + '" stroke-width="8"/>'; },
  dice: function () { return '<rect x="-34" y="-34" width="68" height="68" rx="10" fill="' + CARD + '"' + SK + ' transform="rotate(8)"/>' + [[-14, -14], [14, 14], [0, 0], [14, -14], [-14, 14]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="5.5" fill="' + INK + '"/>'; }).join(''); },
  door: function () { return '<rect x="-34" y="-52" width="68" height="104" fill="url(#hatch2)"' + SK + '/><rect x="-24" y="-42" width="48" height="94" fill="url(#dots)"' + SK + '/><circle cx="14" cy="6" r="5" fill="' + INK + '"/>'; },
  bubble: function () { return '<path d="M-44 -36h88a10 10 0 0 1 10 10v40a10 10 0 0 1 -10 10h-50l-22 22v-22h-16a10 10 0 0 1 -10 -10v-40a10 10 0 0 1 10 -10z" fill="' + CARD + '"' + SK + '/><path d="M-28 -14h56M-28 4h38" stroke="' + INK + '" stroke-width="4" stroke-linecap="round" opacity=".5"/>'; },
  heart: function () { return '<path d="M0 44 C-60 4,-44 -44,-18 -40 C-6 -38,0 -28,0 -22 C0 -28,6 -38,18 -40 C44 -44,60 4,0 44Z" fill="url(#dots)"' + SK + '/>'; },
  gauge: function () { return '<path d="M-50 24 A50 50 0 0 1 50 24Z" fill="url(#hatch2)"' + SK + '/><path d="M0 24 L26 -18" stroke="' + INK + '" stroke-width="6" stroke-linecap="round"/><circle cy="24" r="7" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="2"/><path d="M-36 24 A36 36 0 0 1 -18 -7" fill="none" stroke="' + GOLD + '" stroke-width="8"/>'; },
  anchor: function () { return '<circle cy="-40" r="10" fill="none" stroke="' + INK + '" stroke-width="5"/><path d="M0 -30 V44 M-22 -10 H22 M-40 12 C-36 40,-12 46,0 44 C12 46,36 40,40 12" fill="none" stroke="' + INK + '" stroke-width="6" stroke-linecap="round"/>'; },
  plane: function () { return '<g data-fx="rock:5:1.6"><path d="M-44 4 L44 -26 L10 30 L0 8Z" fill="' + CARD + '"' + SK + '/><path d="M0 8 L44 -26 L-10 16Z" fill="url(#dots)"' + SK + '/></g>'; },
  minitree: function () { return '<rect x="-52" y="-10" width="28" height="20" fill="url(#dots)"' + SK + '/><path d="M-24 0h14M-10 -30v60M-10 -30h14M-10 0h14M-10 30h14" fill="none"' + SK + '/>' + [-30, 0, 30].map(function (y) { return '<rect x="4" y="' + (y - 9) + '" width="44" height="18" fill="' + CARD + '"' + SK + '/>'; }).join(''); },
  building: function (sign) { var o = '<rect x="-44" y="-52" width="88" height="106" fill="url(#hatch2)"' + SK + '/>', r, c; for (r = 0; r < 3; r++) for (c = 0; c < 3; c++) o += '<rect x="' + (-32 + c * 24) + '" y="' + (-40 + r * 24) + '" width="14" height="14" fill="' + ((r + c) % 3 ? CARD : GOLD) + '" stroke="' + INK + '" stroke-width="2"/>'; return o + '<rect x="-10" y="30" width="20" height="24" fill="' + INK + '"/>' + (sign ? '<rect x="-56" y="-76" width="112" height="24" fill="' + INK + '"/>' + tx(0, -59, sign, 14, 'mono', { fill: CARD, ls: '.12em' }) : ''); },
  atom: function () { return [0, 60, 120].map(function (g) { return '<ellipse rx="50" ry="18" fill="none" stroke="' + INK + '" stroke-width="3.5" transform="rotate(' + g + ')"/>'; }).join('') + '<circle r="11" fill="url(#dots)"' + SK + '/><circle cx="43" cy="-9" r="5" fill="' + INK + '"/><circle cx="-28" cy="-36" r="5" fill="' + INK + '"/><circle cx="-16" cy="42" r="5" fill="' + INK + '"/>'; },
  palette: function () { return '<path d="M-50 4 C-50 -30,-16 -44,14 -40 C42 -36,56 -14,48 6 C42 22,22 12,12 22 C2 32,14 44,-6 44 C-34 44,-50 28,-50 4Z" fill="' + CARD + '"' + SK + '/><circle cx="-26" cy="-8" r="8" fill="url(#dots)"' + SK + '/><circle cx="-2" cy="-22" r="8" fill="url(#hatch)"' + SK + '/><circle cx="24" cy="-14" r="8" fill="' + INK + '"/><circle cx="-24" cy="18" r="7" fill="url(#hatch2)"' + SK + '/><g transform="translate(34,26) rotate(-40) scale(.5)">' + IC.brush() + '</g>'; },
  ship: function () { return '<rect x="-16" y="-58" width="18" height="24" fill="url(#dots)"' + SK + '/><rect x="14" y="-52" width="16" height="18" fill="url(#dots)"' + SK + '/><rect x="-46" y="-36" width="86" height="20" fill="' + CARD + '"' + SK + '/><rect x="-70" y="-16" width="130" height="24" fill="' + CARD + '"' + SK + '/><path d="M-100 8 H100 L78 42 H-82Z" fill="url(#hatch)"' + SK + '/>' + [-52, -30, -8, 14, 36].map(function (x) { return '<rect x="' + x + '" y="-9" width="10" height="9" fill="' + INK + '"/>'; }).join('') + '<path d="M-116 48 q9 -8 18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0 t18 0" fill="none" stroke="' + INK + '" stroke-width="2.5" stroke-linecap="round"/>'; },
  phone: function () { return '<g transform="rotate(-18)"><rect x="-24" y="-46" width="48" height="92" rx="9" fill="url(#hatch)"' + SK + '/><rect x="-17" y="-36" width="34" height="62" fill="' + CARD + '" stroke="' + INK + '" stroke-width="2"/><circle cy="36" r="4" fill="' + INK + '"/></g><path d="M34 -40 q14 14 4 32 M46 -52 q22 24 8 54" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>'; },
  bottles: function () { return [-54, 0, 54].map(function (x, i) { return '<g transform="translate(' + x + ',0)"><path d="M-8 -52h16v16c14 6 18 16 18 26v52a6 6 0 0 1 -6 6h-40a6 6 0 0 1 -6 -6v-52c0 -10 4 -20 18 -26z" fill="url(#' + ['hatch2', 'dots', 'hatch'][i] + ')"' + SK + '/><rect x="-14" y="0" width="28" height="26" fill="' + CARD + '" stroke="' + INK + '" stroke-width="2"/><rect x="-10" y="-60" width="20" height="9" fill="' + INK + '"/></g>'; }).join('') + '<path d="M-90 52h180" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>'; },
  moon: function () { return '<path d="M14 -44 A46 46 0 1 0 44 22 A36 36 0 0 1 14 -44Z" fill="url(#dots)"' + SK + '/>'; },
  tag: function (inner) { return '<g transform="rotate(-18)"><path d="M-40 -24h56l26 24l-26 24h-56z" fill="' + CARD + '"' + SK + '/><circle cx="26" cy="0" r="5" fill="none" stroke="' + INK + '" stroke-width="2.5"/>' + (inner || '') + '</g>'; },
  pipe: function () { return '<rect x="-60" y="6" width="50" height="26" fill="url(#hatch)"' + SK + '/><rect x="14" y="6" width="46" height="26" fill="url(#hatch)"' + SK + '/><rect x="-14" y="0" width="10" height="38" fill="' + INK + '"/><rect x="8" y="0" width="10" height="38" fill="' + INK + '"/><path d="M0 4 C-10 -20,-30 -30,-40 -50 M2 2 C2 -26,0 -40,4 -58 M4 4 C14 -18,30 -26,42 -46" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/><circle cx="-44" cy="-56" r="5" fill="url(#dots)"' + SK + '/><circle cx="5" cy="-64" r="5" fill="url(#dots)"' + SK + '/><circle cx="46" cy="-52" r="5" fill="url(#dots)"' + SK + '/>'; },
  school: function () { return '<path d="M-52 54 V-10 L0 -44 L52 -10 V54Z" fill="url(#hatch2)"' + SK + '/><rect x="-11" y="20" width="22" height="34" fill="' + INK + '"/><rect x="-40" y="2" width="18" height="18" fill="' + CARD + '"' + SK + '/><rect x="22" y="2" width="18" height="18" fill="' + CARD + '"' + SK + '/><line x1="0" y1="-44" x2="0" y2="-66" stroke="' + INK + '" stroke-width="4"/><path d="M0 -66h22l-6 8 6 8h-22z" fill="url(#dots)"' + SK + '/>'; },
  parcels: function () { return '<rect x="-46" y="-2" width="50" height="46" fill="url(#dots)"' + SK + '/><rect x="8" y="10" width="40" height="34" fill="url(#hatch)"' + SK + '/><rect x="-22" y="-40" width="42" height="38" fill="' + CARD + '"' + SK + '/><path d="M-21 -2v46M28 10v34M-1 -40v38" stroke="' + INK + '" stroke-width="2.5"/>'; },
  /* a small worksheet: one wide box over five; on lists the boxes to tint gold */
  wsheet: function (on) { on = on || []; var o = '<rect x="-54" y="-48" width="108" height="96" fill="' + CARD + '"' + SK + '/><rect x="-46" y="-40" width="92" height="26" fill="' + (on.indexOf(0) > -1 ? GOLD : 'none') + '" stroke="' + INK + '" stroke-width="2"/>', i; for (i = 0; i < 5; i++) o += '<rect x="' + (-46 + i * 18.8) + '" y="-8" width="16.8" height="48" fill="' + (on.indexOf(i + 1) > -1 ? GOLD : 'none') + '" stroke="' + INK + '" stroke-width="2"/>'; return o; },
  lion: function () { var o = '', i; for (i = 0; i < 14; i++) o += '<path d="M0 -50 L11 -30 L-11 -30Z" fill="url(#dots)"' + SK + ' transform="rotate(' + (i * 25.7) + ')"/>'; return o + '<circle r="32" fill="url(#hatch2)"' + SK + '/><circle cx="-24" cy="-26" r="9" fill="url(#hatch2)"' + SK + '/><circle cx="24" cy="-26" r="9" fill="url(#hatch2)"' + SK + '/><path d="M-8 6 L0 14 L8 6Z" fill="' + INK + '"/><path d="M0 14 v8 M-10 24 q10 8 20 0" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>'; },
  runner: function () { return '<circle cx="14" cy="-42" r="12" fill="url(#hatch2)"' + SK + '/><path d="M8 -28 L-4 4 M-4 4 L16 22 L10 48 M-4 4 L-26 20 L-44 14 M4 -18 L28 -8 L38 -24 M4 -18 L-18 -22 L-28 -6" fill="none" stroke="' + INK + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'; },
  scissors: function () { return '<circle cx="-34" cy="-22" r="14" fill="none" stroke="' + INK + '" stroke-width="6"/><circle cx="-34" cy="22" r="14" fill="none" stroke="' + INK + '" stroke-width="6"/><path d="M-22 -16 L52 20 M-22 16 L52 -20" stroke="' + INK + '" stroke-width="7" stroke-linecap="round"/><circle r="4" fill="' + GOLD + '"/>'; },
  /* a traffic light; lit lists the lamps that are on (0 top), dashed the lamp that is missing */
  light: function (lit, dashed) { lit = lit || []; var o = '<rect x="-30" y="-74" width="60" height="148" rx="12" fill="url(#dark)"' + SK + '/><rect x="-6" y="74" width="12" height="26" fill="' + INK + '"/>', i; for (i = 0; i < 3; i++) o += '<circle cy="' + (-44 + i * 44) + '" r="16" fill="' + (lit.indexOf(i) > -1 ? ['url(#hatch)', GOLD, CARD][i] : '#3A362F') + '" stroke="' + (dashed === i ? CARD : INK) + '" stroke-width="2.5"' + (dashed === i ? ' stroke-dasharray="5 5"' : '') + '/>'; return o; },
  loop: function () { return '<path d="M-36 -10 A38 38 0 0 1 34 -16" fill="none" stroke="' + INK + '" stroke-width="7" stroke-linecap="round"/><path d="M40 -34 L36 -10 L14 -22Z" fill="' + INK + '"/><path d="M36 10 A38 38 0 0 1 -34 16" fill="none" stroke="' + INK + '" stroke-width="7" stroke-linecap="round"/><path d="M-40 34 L-36 10 L-14 22Z" fill="' + INK + '"/>'; },
  pot: function () { return '<path d="M-46 -14 H46 V30 a14 14 0 0 1 -14 14 H-32 a14 14 0 0 1 -14 -14Z" fill="url(#hatch)"' + SK + '/><path d="M-58 -14 H58" stroke="' + INK + '" stroke-width="7" stroke-linecap="round"/><path d="M-22 -30 q-8 -12 0 -22 M0 -30 q-8 -12 0 -22 M22 -30 q-8 -12 0 -22" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/><path d="M-30 12 q8 -8 15 0 t15 0 t15 0 t15 0" fill="none" stroke="' + CARD + '" stroke-width="3" stroke-linecap="round"/>'; },
  chip: function () { var o = '<rect x="-32" y="-32" width="64" height="64" fill="url(#dark)"' + SK + '/><rect x="-16" y="-16" width="32" height="32" fill="url(#dots)"' + SK + '/>', i; for (i = -20; i <= 20; i += 20) o += '<path d="M' + i + ' -32v-14M' + i + ' 32v14M-32 ' + i + 'h-14M32 ' + i + 'h14" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>'; return o; },
  headphones: function () { return '<path d="M-40 14 V-6 a40 40 0 0 1 80 0 V14" fill="none" stroke="' + INK + '" stroke-width="8" stroke-linecap="round"/><rect x="-54" y="6" width="26" height="44" rx="9" fill="url(#dots)"' + SK + '/><rect x="28" y="6" width="26" height="44" rx="9" fill="url(#dots)"' + SK + '/>'; },
  oven: function (label) { return '<rect x="-64" y="-52" width="128" height="104" rx="8" fill="url(#hatch)"' + SK + '/><rect x="-52" y="-22" width="104" height="62" fill="url(#dark)"' + SK + '/><path d="M-30 22 C-30 4,30 4,30 22Z" fill="url(#dots)"' + SK + '/><circle cx="-36" cy="-37" r="6" fill="' + CARD + '"' + SK + '/><circle cx="-14" cy="-37" r="6" fill="' + CARD + '"' + SK + '/><path d="M10 -37h40" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>'; },
  cloche: function () { return '<path d="M-52 22 A52 52 0 0 1 52 22Z" fill="url(#hatch2)"' + SK + '/><circle cy="-34" r="7" fill="url(#dots)"' + SK + '/><path d="M-64 24h128" stroke="' + INK + '" stroke-width="7" stroke-linecap="round"/><path d="M-30 6 a34 34 0 0 1 20 -24" fill="none" stroke="' + CARD + '" stroke-width="4" stroke-linecap="round"/>'; },
  screen: function () { return '<rect x="-52" y="-36" width="104" height="72" rx="8" fill="' + CARD + '"' + SK + '/><path d="M-12 -18 L20 0 L-12 18Z" fill="url(#dots)"' + SK + '/><path d="M-40 46h80" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>'; },
  coupon: function (label) { return '<rect x="-56" y="-32" width="112" height="64" fill="' + CARD + '" stroke="' + INK + '" stroke-width="3" stroke-dasharray="7 6"/>' + tx(0, 14, label || '10%', 38, 'tile'); },
  pillar: function () { return '<rect x="-44" y="-56" width="88" height="14" fill="url(#dots)"' + SK + '/><rect x="-34" y="-42" width="68" height="10" fill="' + CARD + '"' + SK + '/><rect x="-28" y="-32" width="56" height="70" fill="url(#hatch2)"' + SK + '/><path d="M-14 -32v70M0 -32v70M14 -32v70" stroke="' + INK + '" stroke-width="2"/><rect x="-36" y="38" width="72" height="10" fill="' + CARD + '"' + SK + '/><rect x="-46" y="48" width="92" height="12" fill="url(#hatch)"' + SK + '/>'; },
  sun: function () { return [0, 45, 90, 135, 180, 225, 270, 315].map(function (g) { return '<line x1="0" y1="-38" x2="0" y2="-52" stroke="' + INK + '" stroke-width="5" stroke-linecap="round" transform="rotate(' + g + ')"/>'; }).join('') + '<circle r="26" fill="url(#dots)"' + SK + '/>'; },
  cog2: function () { return '<g transform="translate(-16,-10) scale(.7)">' + IC.gear() + '</g><g transform="translate(26,22) scale(.5)">' + IC.gear() + '</g>'; }
};

/* ── timeline ── */
function tw(id, prop, t0, d, from, to, ez) { Q.push([id, prop, t0, d, from, to, ez || 'out']); }
function pop(id, t, d) { tw(id, 'o', t, 0.14, 0, 1); tw(id, 's', t, d || 0.42, 0.5, 1, 'back'); return id; }
function thump(id, t) { tw(id, 'o', t, 0.08, 0, 1); tw(id, 's', t, 0.26, 1.7, 1, 'out'); return id; }
function fadeIn(id, t, d) { tw(id, 'o', t, d || 0.35, 0, 1); return id; }
function slide(id, t, dx, dy, d) { tw(id, 'o', t, 0.18, 0, 1); tw(id, 'x', t, d || 0.5, dx || 0, 0, 'out'); tw(id, 'y', t, d || 0.5, dy || 0, 0, 'out'); return id; }
function out(id, t, d) { tw(id, 'o', t, d || 0.3, null, 0, 'inout'); return id; }
function outs(ids, t, d) { ids.forEach(function (id) { out(id, t, d); }); return ids; }
function draw(id, t, d) { tw(id, 'dash', t, d === undefined ? 0.6 : d, 1, 0, 'inout'); return id; }
function move(id, t, d, dx, dy, ez) { tw(id, 'x', t, d, null, dx, ez || 'inout'); tw(id, 'y', t, d, null, dy, ez || 'inout'); return id; }
function cam(t, x, y, z, d) { CAM.push({ t: t, x: x, y: y, z: z, d: d === undefined ? 1.15 : d }); }
/* a caption card: lines of [time, text]; *stars* take the gold marker; a line beginning ~ is handwriting */
function card(fig, t0, t1, lines) { CARDS.push({ fig: fig, t0: t0, t1: t1, lines: lines }); }
/* the closing card: a line of type and a row of cut-out tiles */
function endcard(t, title, word) { ENDC = { t: t, title: title, word: word }; }
var EZ = {
  lin: function (p) { return p; }, out: function (p) { return 1 - Math.pow(1 - p, 3); },
  inout: function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; },
  back: function (p) { var c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); }
};

/* ── stops and the camera ── */
function stops(a) { S = [null].concat(a); }
function at(n, dx, dy) { return [S[n][0] + (dx || 0), S[n][1] + (dy || 0)]; }
/* the camera goes to stop n at time t (zoom z, travel d); with hold it then drifts in slowly for that long */
function go(n, t, z, d, hold) { z = z || 1; cam(t, S[n][0] + 20, S[n][1] + 10, z, d); if (hold) cam(t + (d === undefined ? 1.15 : d) + 0.35, S[n][0] + 34, S[n][1] + 4, z * 1.045, hold); }
/* the camera pulls back to show a whole region: its centre and its width in world units */
function wide(t, cx, cy, w, d) { var z = 1280 / w; cam(t, cx + 60 / z, cy + 12 / z, z, d === undefined ? 2.4 : d); return z; }

/* a marker beside a stop that is pale until the film reaches it: inner(fill) gives its markup */
function beacon(n, x, y, inner, rot) { var tr = '<g transform="translate(' + x + ',' + y + ') rotate(' + (rot || 0) + ')">'; bg(tr + inner('url(#land)') + '</g><g id="bk' + n + '" class="an">' + tr + inner('url(#dots)') + '</g></g>'); BEAC[n] = 1; }
function lit(n, t) { tw('bk' + n, 'o', t, 0.6, 0, 1); }
/* a traveller that moves from stop to stop along a dotted trail: markup for the traveller, and where it rests beside stop n */
var BEAC = {}, LEG = [], LEGP = [], TRAV = null, TRAVM = '', ANCH = function (n) { return [S[n][0] - 470, S[n][1] + 205]; };
function trail(markup, anch, dip) {
  if (anch) ANCH = anch; TRAV = nid(); TRAVM = markup;
  for (var n = 1; n < S.length - 1; n++) { var a = ANCH(n), b = ANCH(n + 1), turn = Math.abs(b[1] - a[1]) > 500, c = turn ? [(a[0] + b[0]) / 2 - 520, (a[1] + b[1]) / 2] : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + (dip === undefined ? (n % 2 ? 150 : 90) : dip)]; LEGP[n] = [a, c, b]; LEG[n] = route('M' + a[0] + ' ' + a[1] + ' Q' + c[0] + ' ' + c[1] + ' ' + b[0] + ' ' + b[1], 4, INK, '3 13'); }
  var p = ANCH(1); tw(TRAV, 'x', -1, 0.01, p[0], p[0]); tw(TRAV, 'y', -1, 0.01, p[1] - 20, p[1] - 20);
}
function travel(P, t, d) { var k, N = 12; for (k = 1; k <= N; k++) { var e = EZ.inout(k / N), x = (1 - e) * (1 - e) * P[0][0] + 2 * (1 - e) * e * P[1][0] + e * e * P[2][0], y = (1 - e) * (1 - e) * P[0][1] + 2 * (1 - e) * e * P[1][1] + e * e * P[2][1]; tw(TRAV, 'x', t + (k - 1) / N * d, d / N, null, x, 'lin'); tw(TRAV, 'y', t + (k - 1) / N * d, d / N, null, y - 20, 'lin'); } }
function hop(n, t) { draw(LEG[n], t, 1.3); travel(LEGP[n], t + 0.1, 1.3); }
/* arrive at stop n at time t: the trail is drawn from the stop before, the camera travels, the marker lights; later pieces use this stop */
function arrive(n, t, hold, z) { if (n > 1 && LEG[n - 1]) hop(n - 1, t - 0.1); go(n, t, z, undefined, hold); if (BEAC[n]) { if (n > 1) lit(n, t + 0.5); } NOW = n; }
/* shorthands placed from the middle of the current stop (set by arrive() or use()) */
var NOW = 1;
function use(n) { NOW = n; }
/* a speaker: the paper figure, a name tape and, in handwriting, the role the recording captions */
function WHO(dx, dy, v, name, role, t, sc) { sc = sc || 1; PR(dx, dy, v, sc, t, -3); T(dx, dy + 118 * sc, name, t + 0.4, -2, 18); if (role) H(dx - 40, dy + 118 * sc + 38, role, t + 0.8, 23, -2); }
function T(dx, dy, label, t, rot, size, fill) { var p = at(NOW, dx, dy); return thump(tape(p[0], p[1], label, rot, size, fill), t); }
function H(dx, dy, s, t, size, rot) { var p = at(NOW, dx, dy); return fadeIn(hand(p[0], p[1], s, size || 34, rot), t); }
function C(dx, dy, w, h, inner, t, rot) { var p = at(NOW, dx, dy); return pop(cut(p[0], p[1], w, h, inner, rot), t); }
function N(dx, dy, str, size, t, gap) { var p = at(NOW, dx, dy); return tiles(p[0], p[1], str, size, t, gap); }
function PR(dx, dy, v, sc, t, rot) { var p = at(NOW, dx, dy); return person(p[0], p[1], v, sc, t, rot); }
function ST(dx, dy, label, t, rot, size) { var p = at(NOW, dx, dy); return thump(stamp(p[0], p[1], label, rot, size), t); }
function A(dx1, dy1, dx2, dy2, t, d, bend) { var p = at(NOW, dx1, dy1), q = at(NOW, dx2, dy2); return draw(arrow(p[0], p[1], q[0], q[1], bend), t, d === undefined ? 0.5 : d); }
function RG(dx, dy, rx, ry, t, d) { var p = at(NOW, dx, dy); return draw(scrib(p[0], p[1], rx, ry), t, d === undefined ? 0.7 : d); }
function SH(dx, dy, w, h, inner, t, rot, fill) { var p = at(NOW, dx, dy); return thump(sheet(p[0], p[1], w, h, inner, rot, fill), t); }
function SP(dx, dy, s, t, size, rot, fill) { var p = at(NOW, dx, dy); return pop(speech(p[0], p[1], s, size, rot, fill), t); }
function B(dx, dy, w, h, fill, t, label, rot, size, cls) { var p = at(NOW, dx, dy); return thump(box(p[0], p[1], w, h, fill, rot, label, size, cls), t); }
function TK(dx, dy, t, s) { var p = at(NOW, dx, dy); return draw(tick(p[0], p[1], s), t, 0.35); }
function X(dx, dy, t, s) { var p = at(NOW, dx, dy); return pop(xmark(p[0], p[1], s), t, 0.25); }
function U(dx, dy, w, t) { var p = at(NOW, dx, dy); return draw(under(p[0], p[1], w), t, 0.4); }
function GG(dx, dy, inner, t, rot) { var p = at(NOW, dx, dy); return pop(G(p[0], p[1], inner, rot), t); }
function TX(dx, dy, s, t, size, cls, o) { var p = at(NOW, dx, dy); return fadeIn(G(p[0], p[1], tx(0, 0, s, size || 30, cls || 'serif', o)), t, 0.3); }
function L(d, t, dur, w) { return draw(line(d, w), t, dur); }
/* a path string from points given from the middle of the current stop: pth('M', dx, dy, 'L', dx, dy, …) */
function pth() { var o = '', i = 0, a = arguments; while (i < a.length) { if (typeof a[i] === 'string') { o += a[i]; i++; } else { o += (S[NOW][0] + a[i]) + ' ' + (S[NOW][1] + a[i + 1]) + ' '; i += 2; } } return o; }

/* an issue tree placed from the current stop: a root box, branch boxes to its right, and the lines between.
   o.ts gives each branch its own time, o.gap the spacing, o.bw the branch width, o.fill the branch fill. Returns {root, br, ln}. */
function tree(dx, dy, root, labs, t, o) {
  o = o || {}; var gap = o.gap || 70, bw = o.bw || 190, rw = o.rw || tapeW(root, 17) + 16, x1 = dx + rw / 2, xm = x1 + 40, x2 = x1 + 80, n = labs.length, R = { br: [], ln: [] };
  R.root = B(dx, dy, rw, 50, o.rootFill || 'url(#dots)', t, root, 0, 17);
  labs.forEach(function (l, k) { var y = dy + (k - (n - 1) / 2) * gap, tt = o.ts ? o.ts[k] : t + 0.6 + k * 0.5; R.ln.push(L(pth('M', x1, dy, 'L', xm, dy, 'L', xm, y, 'L', x2, y), tt, 0.4)); R.br.push(B(x2 + bw / 2, y, bw, 44, (o.fill && o.fill[k]) || CARD, tt + 0.3, l, 0, o.size || 16)); });
  return R;
}

/* ── backgrounds, drawn from fixed numbers ── */
function bg(h) { bgb.push(h); }
/* a sea of thin wavy lines with a dashed graticule */
function sea(step) {
  var y, x, d, o = '';
  for (y = -700; y < WH + 700; y += (step || 27)) { d = ''; for (x = -280; x <= WW + 280; x += 70) { var yy = y + 9 * Math.sin(x * 0.0041 + y * 0.013) + 6 * Math.sin(x * 0.0113 + y * 0.004 + 1.3) + 3 * Math.sin(x * 0.027 + y * 0.02); d += (x === -280 ? 'M' : 'L') + x + ' ' + yy.toFixed(1); } o += '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="1" opacity=".13"/>'; }
  for (x = 150; x < WW; x += 750) o += '<line x1="' + x + '" y1="-700" x2="' + x + '" y2="' + (WH + 700) + '" stroke="' + INK + '" stroke-width="1" opacity=".1" stroke-dasharray="3 9"/>';
  for (y = 50; y < WH + 700; y += 500) o += '<line x1="-280" y1="' + y + '" x2="' + (WW + 280) + '" y2="' + y + '" stroke="' + INK + '" stroke-width="1" opacity=".1" stroke-dasharray="3 9"/>';
  bg(o);
}
/* squared drafting paper */
function grid(step, major) {
  var o = '', x, y, k; step = step || 48; major = major || 5;
  for (x = -624, k = 0; x < WW + 624; x += step, k++) o += '<line x1="' + x + '" y1="-720" x2="' + x + '" y2="' + (WH + 720) + '" stroke="' + INK + '" stroke-width="1" opacity="' + (k % major ? 0.07 : 0.16) + '"/>';
  for (y = -720, k = 0; y < WH + 720; y += step, k++) o += '<line x1="-624" y1="' + y + '" x2="' + (WW + 624) + '" y2="' + y + '" stroke="' + INK + '" stroke-width="1" opacity="' + (k % major ? 0.07 : 0.16) + '"/>';
  bg(o);
}
/* ruled notebook paper with a margin line */
function ruled(step, margin) {
  var o = '', y; step = step || 46;
  for (y = -690; y < WH + 700; y += step) o += '<line x1="-600" y1="' + y + '" x2="' + (WW + 600) + '" y2="' + y + '" stroke="' + INK + '" stroke-width="1.2" opacity=".14"/>';
  if (margin !== undefined) o += '<line x1="' + margin + '" y1="-700" x2="' + margin + '" y2="' + (WH + 700) + '" stroke="' + GOLD + '" stroke-width="3" opacity=".7"/>';
  bg(o);
}
/* paving: courses of bricks, each course offset from the one above */
function bricks(w, h) {
  var o = '', x, y, r = 0; w = w || 180; h = h || 90;
  for (y = -720; y < WH + 720; y += h, r++) { o += '<line x1="-640" y1="' + y + '" x2="' + (WW + 640) + '" y2="' + y + '" stroke="' + INK + '" stroke-width="1.2" opacity=".12"/>'; for (x = -640 + (r % 2 ? w / 2 : 0); x < WW + 640; x += w) o += '<line x1="' + x + '" y1="' + y + '" x2="' + x + '" y2="' + (y + h) + '" stroke="' + INK + '" stroke-width="1.2" opacity=".12"/>'; }
  bg(o);
}
/* a field of small marks: 'dot', 'plus' or 'tick' */
function field(kind, step) {
  var o = '', x, y, r = 0; step = step || 64;
  for (y = -700; y < WH + 700; y += step, r++) for (x = -600 + (r % 2 ? step / 2 : 0); x < WW + 600; x += step) o += kind === 'plus' ? '<path d="M' + (x - 5) + ' ' + y + 'h10M' + x + ' ' + (y - 5) + 'v10" stroke="' + INK + '" stroke-width="1.2" opacity=".22"/>' : '<circle cx="' + x + '" cy="' + y + '" r="1.8" fill="' + INK + '" opacity=".22"/>';
  bg(o);
}
/* an island with contour rings; with an id it also has a gold face that can be faded in */
function isle(cx, cy, r, s, sq, id) {
  var pts = [], m = 56, i; for (i = 0; i < m; i++) { var a = i / m * Math.PI * 2, rr = r * (1 + 0.2 * Math.sin(3 * a + s) + 0.11 * Math.sin(5 * a + 2 * s) + 0.06 * Math.sin(9 * a + 3 * s) + 0.03 * Math.sin(17 * a + s)); pts.push([cx + Math.cos(a) * rr * (sq || 1.25), cy + Math.sin(a) * rr]); }
  function path(k) { var o = pts.map(function (p) { return [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]; }), dd = 'M' + ((o[0][0] + o[m - 1][0]) / 2).toFixed(1) + ' ' + ((o[0][1] + o[m - 1][1]) / 2).toFixed(1); for (var j = 0; j < m; j++) { var q = o[j], nx = o[(j + 1) % m]; dd += 'Q' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ' ' + ((q[0] + nx[0]) / 2).toFixed(1) + ' ' + ((q[1] + nx[1]) / 2).toFixed(1); } return dd + 'Z'; }
  bg('<path d="' + path(1.3) + '" fill="none" stroke="' + INK + '" stroke-width="1" opacity=".22"/><path d="' + path(1.2) + '" fill="none" stroke="' + INK + '" stroke-width="1" opacity=".3"/><path d="' + path(1.1) + '" fill="none" stroke="' + INK + '" stroke-width="1.3" opacity=".42"/><path d="' + path(1) + '" fill="url(#land)" stroke="' + INK + '" stroke-width="3"/>' + (id ? '<path id="' + id + '" class="an" d="' + path(1) + '" fill="url(#dots)" stroke="' + INK + '" stroke-width="3"/>' : '') + '<path d="' + path(0.62) + '" fill="none" stroke="' + INK + '" stroke-width="1.5" stroke-dasharray="7 7" opacity=".55"/>');
  return id;
}
/* a place name in italic capitals, a compass rose, and a faint big word or numeral behind a stop */
function place(s, x, y, size) { bg('<text x="' + x + '" y="' + y + '" font-size="' + (size || 27) + '" class="ital" letter-spacing=".22em" text-anchor="middle" fill="' + INK + '" opacity=".5">' + esc(s) + '</text>'); }
function rose(x, y, r) { r = r || 62; var s = '<g transform="translate(' + x + ',' + y + ')" opacity=".6"><circle r="' + r + '" fill="none" stroke="' + INK + '" stroke-width="1.5"/><circle r="' + (r * 0.72) + '" fill="none" stroke="' + INK + '" stroke-width="1" stroke-dasharray="2 5"/>', i; for (i = 0; i < 8; i++) s += '<path d="M0 ' + (-r * (i % 2 ? 0.7 : 1.25)) + ' L7 0 L0 9 L-7 0Z" fill="' + (i % 2 ? PAPER : INK) + '" stroke="' + INK + '" stroke-width="1" transform="rotate(' + (i * 45) + ')"/>'; bg(s + '</g>'); }
function ghost(s, x, y, size, cls) { bg('<text x="' + x + '" y="' + y + '" font-size="' + size + '" class="' + (cls || 'tile') + '" text-anchor="middle" fill="' + INK + '" opacity=".06">' + esc(s) + '</text>'); }

/* ── build the page; call done() at the end of the film script ── */
function buildHud() {
  var h = '<text x="1254" y="34" font-size="10" class="mono" text-anchor="end" letter-spacing=".2em" fill="' + INK + '" opacity=".6">' + esc(BRAND) + '</text>';
  CARDS.forEach(function (c, ci) {
    var y = 0, body = ''; c.rows = [];
    c.lines.forEach(function (ln) {
      var isHand = ln[1].charAt(0) === '~', raw = isHand ? ln[1].slice(1) : ln[1], size = isHand ? 40 : 31, lh = isHand ? 44 : 39; y += lh;
      var words = raw.split(' '), sp = '', hi = false;
      words.forEach(function (w, wi) { var st = w.charAt(0) === '*', en = /\*[.,?!:;]?$/.test(w); if (st) hi = true; var clean = w.replace(/\*/g, ''); sp += '<tspan class="w" data-hi="' + (hi ? 1 : 0) + '" data-t="' + (ln[0] + wi * (isHand ? 0.1 : 0.2)).toFixed(2) + '" fill-opacity="0">' + esc(clean) + (wi < words.length - 1 ? ' ' : '') + '</tspan>'; if (en) hi = false; });
      body += '<g class="row"><g class="hl"></g><text x="24" y="' + (26 + y) + '" font-size="' + size + '" class="' + (isHand ? 'hand' : 'serif') + '" fill="' + INK + '"' + (isHand ? ' transform="rotate(-2 24 ' + (26 + y) + ')"' : '') + ' xml:space="preserve">' + sp + '</text></g>';
      c.rows.push({ t: ln[0], bottom: 26 + y + 22 });
    });
    h += '<g class="ccard" id="cc' + ci + '"><clipPath id="ccp' + ci + '"><rect x="-20" y="-20" width="520" height="0"/></clipPath><g clip-path="url(#ccp' + ci + ')"><path d="M0 0 L436 3 L441 60 L437 130 L442 220 L438 320 L0 320Z" fill="' + CARD + '" filter="url(#sh)"/></g><rect x="14" y="10" width="54" height="17" fill="' + GOLD + '"/><text x="19" y="23" font-size="10" class="mono" letter-spacing=".12em" fill="' + INK + '">FIG. ' + c.fig + '</text>' + body + '</g>';
  });
  if (ENDC) h += '<g id="endc"><path d="M-330 -100 L326 -106 L334 98 L-324 104Z" fill="' + CARD + '" filter="url(#sh)"/>' + tx(0, -22, ENDC.title, ENDC.title.length > 16 ? 46 : 58, 'serif') + '<g id="endt"></g></g>';
  document.getElementById('hud').innerHTML = h;
  /* the gold marker under the starred words, measured now that the type is set */
  document.querySelectorAll('.ccard .row').forEach(function (row) {
    var t = row.querySelector('text'), hl = row.querySelector('.hl'), idx = 0, runs = [], cur = null;
    t.querySelectorAll('tspan').forEach(function (s) { var len = s.textContent.length; if (s.dataset.hi === '1') { var trimmed = s.textContent.replace(/\s+$/, '').length; if (!cur) cur = { a: idx, t: +s.dataset.t }; cur.b = idx + trimmed; } else if (cur) { runs.push(cur); cur = null; } idx += len; });
    if (cur) runs.push(cur);
    runs.forEach(function (r) { var x0 = t.getStartPositionOfChar(r.a).x, w = t.getSubStringLength(r.a, r.b - r.a), y0 = +t.getAttribute('y'); hl.innerHTML += '<rect class="hlr" data-t="' + (r.t + 0.25) + '" data-w="' + (w + 6).toFixed(1) + '" x="' + (x0 - 3).toFixed(1) + '" y="' + (y0 - 9) + '" width="0" height="13" fill="' + GOLD + '" opacity=".8"/>'; });
  });
  if (ENDC) { var et = '', str = ENDC.word, size = Math.min(62, 600 / (str.length * 0.82)), w = size * 0.74; str.split('').forEach(function (ch, k) { if (ch === ' ') return; var kk = k % 3; et += '<g class="et" data-k="' + k + '" data-x="' + ((k - (str.length - 1) / 2) * (w + 5)).toFixed(1) + '" data-r="' + (((k * 37) % 9) - 4) + '"><rect x="' + (-w / 2) + '" y="' + (-size * 0.6) + '" width="' + w + '" height="' + (size * 1.2) + '" fill="' + [INK, GOLD, CARD][kk] + '" stroke="' + INK + '" stroke-width="' + (kk === 2 ? 2 : 0) + '"/>' + tx(0, size * 0.36, ch, size, 'tile', { fill: [CARD, INK, INK][kk] }) + '</g>'; }); document.getElementById('endt').innerHTML = et; }
}
function val(tws, t, dflt) {
  if (!tws) return dflt;
  var v = tws[0].from === null ? dflt : tws[0].from;
  for (var k = 0; k < tws.length; k++) { var w = tws[k]; if (t < w.t0) break; var from = w.from === null ? v : w.from; if (t >= w.t0 + w.d) v = w.to; else v = from + (w.to - from) * (EZ[w.ez] || EZ.inout)(Math.max(0, Math.min(1, (t - w.t0) / w.d))); }
  return v;
}
function camAt(t) { var x = CAM[0].x, y = CAM[0].y, z = CAM[0].z; for (var k = 0; k < CAM.length; k++) { var cc = CAM[k]; if (t < cc.t) break; var pp = cc.d ? EZ.inout(Math.max(0, Math.min(1, (t - cc.t) / cc.d))) : 1; x = x + (cc.x - x) * pp; y = y + (cc.y - y) * pp; z = z + (cc.z - z) * pp; } return [x, y, z]; }
function clamp(v) { return Math.max(0, Math.min(1, v)); }
function render(t) {
  t = Math.max(0, Math.min(DUR, t));
  var cm = camAt(t), z = cm[2] * (1 + 0.012 * Math.sin(t * 0.31)), cx = cm[0] + Math.sin(t * 0.47) * 5 / cm[2], cy = cm[1] + Math.cos(t * 0.39) * 4 / cm[2];
  document.getElementById('cam').setAttribute('transform', 'translate(' + (700 - cx * z).toFixed(2) + ',' + (372 - cy * z).toFixed(2) + ') scale(' + z.toFixed(5) + ')');
  Object.keys(els).forEach(function (id) {
    var E = els[id], w = E.tw;
    if (E.dr) { var dv = val(w.dash, t, w.dash ? 1 : 0); E.e.setAttribute('stroke-dashoffset', dv.toFixed(4)); if (w.dash && dv > 0.999) E.e.setAttribute('visibility', 'hidden'); else E.e.removeAttribute('visibility'); if (E.mk === undefined) E.mk = E.e.getAttribute('marker-end') || ''; if (E.mk) { if (dv > 0.03) E.e.removeAttribute('marker-end'); else E.e.setAttribute('marker-end', E.mk); } if (w.o) E.e.setAttribute('opacity', val(w.o, t, 1).toFixed(3)); return; }
    var o = val(w.o, t, 1); E.e.setAttribute('opacity', o.toFixed(3)); if (o < 0.002) { E.e.setAttribute('visibility', 'hidden'); return; } E.e.removeAttribute('visibility');
    var x = E.bx + val(w.x, t, 0), y = E.by + val(w.y, t, 0), s = val(w.s, t, 1), sx = val(w.sx, t, 1), sy = val(w.sy, t, 1), r = E.br + val(w.r, t, 0);
    E.e.setAttribute('transform', 'translate(' + x.toFixed(2) + ',' + y.toFixed(2) + ') rotate(' + r.toFixed(2) + ') scale(' + (s * sx).toFixed(4) + ',' + (s * sy).toFixed(4) + ')');
  });
  /* small motions inside drawings: spin:speed:from, blink:rate:from:phase, rock:degrees:rate */
  FX.forEach(function (f) {
    if (f.k === 'spin') f.e.setAttribute('transform', 'rotate(' + (Math.max(0, t - f.b) * f.a).toFixed(1) + ')');
    else if (f.k === 'blink') f.e.setAttribute('opacity', t > f.b ? (0.55 + 0.45 * Math.sin(t * f.a + f.c)).toFixed(2) : 0);
    else if (f.k === 'rock') f.e.setAttribute('transform', 'translate(0,' + (Math.sin(t * 1.9) * 2).toFixed(2) + ') rotate(' + (Math.sin(t * f.b) * f.a).toFixed(2) + ')');
  });
  CARDS.forEach(function (cd, ci) {
    var g = document.getElementById('cc' + ci), on = t >= cd.t0 - 0.02 && t < cd.t1 + 0.3; g.style.display = on ? '' : 'none'; if (!on) return;
    var pin = clamp((t - cd.t0) / 0.3), pout = clamp((t - cd.t1) / 0.28), e = EZ.out(pin);
    g.setAttribute('opacity', (pin * (1 - pout)).toFixed(3)); g.setAttribute('transform', 'translate(34,' + (30 - (1 - e) * 26 - pout * 22).toFixed(2) + ') rotate(' + (-1.6 * (1 - e) - 0.5).toFixed(2) + ')');
    var hgt = 56; cd.rows.forEach(function (r) { if (t >= r.t - 0.15) hgt += (r.bottom - hgt) * EZ.out(clamp((t - r.t + 0.15) / 0.3)); });
    g.querySelector('clipPath rect').setAttribute('height', (hgt + 20).toFixed(1));
    g.querySelectorAll('tspan.w').forEach(function (s) { s.setAttribute('fill-opacity', clamp((t - +s.dataset.t) / 0.16).toFixed(2)); });
    g.querySelectorAll('.hlr').forEach(function (r) { r.setAttribute('width', (+r.dataset.w * EZ.out(clamp((t - +r.dataset.t) / 0.35))).toFixed(1)); });
  });
  if (ENDC) {
    var ec = document.getElementById('endc'), pe = clamp((t - ENDC.t) / 0.3); ec.style.display = t >= ENDC.t - 0.05 ? '' : 'none';
    ec.setAttribute('opacity', pe.toFixed(3)); ec.setAttribute('transform', 'translate(640,372) rotate(-1.5) scale(' + (1.5 - 0.5 * EZ.out(pe)).toFixed(4) + ')');
    ec.querySelectorAll('.et').forEach(function (e2) { var k = +e2.dataset.k, pk = clamp((t - (ENDC.t + 0.7 + k * 0.09)) / 0.22); e2.setAttribute('opacity', pk > 0 ? 1 : 0); e2.setAttribute('transform', 'translate(' + e2.dataset.x + ',52) rotate(' + e2.dataset.r + ') scale(' + (1.7 - 0.7 * EZ.out(pk)).toFixed(3) + ')'); });
  }
  document.getElementById('st').style.opacity = Math.min(clamp(t / 0.35), clamp((DUR - 0.05 - t) / 0.45)).toFixed(3);
}
function done() {
  document.getElementById('map').innerHTML = bgb.join('');
  if (TRAV) add('<g id="' + TRAV + '" data-x="0" data-y="0" data-r="0">' + TRAVM + '</g>');
  document.getElementById('world').innerHTML = buf.join('');
  document.querySelectorAll('#cam [id]').forEach(function (e) { var isG = e.dataset.x !== undefined; if (!isG && !e.classList.contains('an')) return; els[e.id] = { e: e, bx: +e.dataset.x || 0, by: +e.dataset.y || 0, br: +e.dataset.r || 0, g: isG, dr: e.classList.contains('dr'), tw: {} }; });
  Q.forEach(function (w) { if (!els[w[0]]) throw new Error('no element ' + w[0]); (els[w[0]].tw[w[1]] = els[w[0]].tw[w[1]] || []).push({ t0: w[2], d: w[3], from: w[4], to: w[5], ez: w[6] }); });
  Object.keys(els).forEach(function (id) { Object.keys(els[id].tw).forEach(function (pp) { els[id].tw[pp].sort(function (x, y) { return x.t0 - y.t0; }); }); });
  CAM.sort(function (x, y) { return x.t - y.t; });
  document.querySelectorAll('#cam [data-fx]').forEach(function (e) { var p = e.dataset.fx.split(':'); FX.push({ e: e, k: p[0], a: +p[1], b: +p[2], c: +(p[3] || 0) }); });
  /* paper grain, drawn once from a fixed seed */
  var cv = document.getElementById('grain'), g = cv.getContext('2d'), im = g.createImageData(1280, 720), s = 20261205; for (var k = 0; k < im.data.length; k += 4) { s = (s * 1664525 + 1013904223) >>> 0; var v = 226 + (s >>> 24) % 30; im.data[k] = v; im.data[k + 1] = v; im.data[k + 2] = v - 5; im.data[k + 3] = 255; } g.putImageData(im, 0, 0);
  window.render = render; window.DUR = DUR;
  Promise.all([document.fonts.load('600 31px Playfair'), document.fonts.load('600 40px Caveat'), document.fonts.load('800 60px RC'), document.fonts.load('italic 500 30px Playfair')]).then(function () { return document.fonts.ready; }).then(function () { buildHud(); render(+(new URLSearchParams(location.search).get('t')) || 0); window.READY = true; });
}
