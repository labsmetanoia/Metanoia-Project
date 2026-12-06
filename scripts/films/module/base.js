/* scripts/films/module/base.js — module films for The Pack, The Rope and The Route.

   A module film is an original short film that opens a module: written from the module's own
   lessons, drawn with the kit in ../talk/kit.js, told in English and Bahasa Indonesia, with music
   and effects computed by ../collage/audio.py. This file adds what an original film needs on top
   of the kit:

     look      each product has its own paper, ink, accent and ground (LOOKS below)
     language  every text is a pair [english, indonesian]; ?lang=id picks the second
     beats     beat(n, t0, t1, lines, voice) arrives at stop n, shows the caption card and
               spreads the subtitle sentences over the beat
     pieces    who, tag, note, pic, num, bubble, seal, row, list, sheetList, versus …, all placed
               from the middle of the current stop, timed from the start of the current beat,
               and sized so the longer language still fits
     sound     fin() reads the timeline back as sound cues (paper, pencil, stamp, typewriter)

   A film page:
     <script src="../talk/kit.js"></script><script src="base.js"></script>
     <script>
       mfilm({ id: 'pack-1-…', look: 'pack', module: 1, title: ['…', '…'], stops: 6 });
       beat(1, 0.2, 11, [[0.4, 'A *marked* line', 'Baris yang *ditandai*']], [['Subtitle.', 'Takarir.']]);
       who(-430, 40, 'c', 'NADIA', 0.5); …
       finale(64, ['Title line', 'Baris judul'], ['WORD', 'KATA']); fin();
     </script>

   Layout at camera zoom 1, from the middle of a stop: the frame runs -680..600 across and
   -360..350 down. The caption card takes the top-left corner (left of -180, above -150); the
   player draws subtitles over the bottom, so keep pieces above +190. */
'use strict';
var LANG = new URLSearchParams(location.search).get('lang') === 'id' ? 'id' : 'en';
function _(x) { return Array.isArray(x) ? (LANG === 'id' ? (x[1] === undefined ? x[0] : x[1]) : x[0]) : x; }

var LOOKS = {
  /* The Pack: a kit laid out on drafting paper */
  pack: { INK: '#10233F', GOLD: '#8FB2FF', PAPER: '#EDF1F6', CARD: '#FFFFFF', land: '#DCE4F0', hatch: '#C3CFE1', hatch2: '#E7EDF6', dark: '#2A3D5C', vig: 'rgba(16,35,63,.15)', name: 'THE PACK' },
  /* The Rope: a rehearsal room, a kraft floor under a warm light */
  rope: { INK: '#2A1A12', GOLD: '#F2935A', PAPER: '#DBC6A5', CARD: '#FFF7EA', land: '#CBB592', hatch: '#BCA37D', hatch2: '#F1E3CC', dark: '#4A3524', vig: 'rgba(42,26,18,.24)', name: 'THE ROPE' },
  /* The Route: a climb at first light */
  route: { INK: '#1C2A37', GOLD: '#EBA574', PAPER: '#DDE7EC', CARD: '#FFFFFF', land: '#B7C8D3', hatch: '#AFC0CB', hatch2: '#E3EAEE', dark: '#33475A', vig: 'rgba(28,42,55,.15)', name: 'THE ROUTE' }
};
var META = {}, LOOK = null, T0 = 0, STARTS = [], ENDS = [], CUES = [], QUIET = [], FIGN = 0;

/* extra drawings, in the kit's manner: markup inside a box of about 100 by 100 round the origin */
var XI = {
  backpack: function () { return '<path d="M-22 -40 C-22 -62,22 -62,22 -40" fill="none" stroke="' + INK + '" stroke-width="6" stroke-linecap="round"/><rect x="-38" y="-42" width="76" height="92" rx="18" fill="url(#hatch)"' + SK + '/><rect x="-26" y="4" width="52" height="34" rx="6" fill="url(#dots)"' + SK + '/><path d="M-38 -12h76" stroke="' + INK + '" stroke-width="3"/><rect x="-7" y="-20" width="14" height="16" fill="' + CARD + '"' + SK + '/>'; },
  handshake: function () { return '<path d="M-56 -8 L-26 -22 L0 -8 L-18 8 L-8 18 L10 4 L30 22 L16 36 L-30 30 L-56 14Z" fill="url(#hatch2)"' + SK + '/><path d="M56 -8 L26 -22 L0 -8 L30 22 L56 14Z" fill="url(#dots)"' + SK + '/><rect x="-66" y="-14" width="14" height="34" fill="' + INK + '"/><rect x="52" y="-14" width="14" height="34" fill="' + INK + '"/>'; },
  chair: function () { return '<rect x="-30" y="-56" width="60" height="50" rx="6" fill="url(#hatch)"' + SK + '/><rect x="-36" y="-4" width="72" height="16" fill="url(#dots)"' + SK + '/><path d="M-30 12v42M30 12v42" stroke="' + INK + '" stroke-width="6" stroke-linecap="round"/>'; },
  mic: function () { return '<rect x="-16" y="-54" width="32" height="58" rx="16" fill="url(#dots)"' + SK + '/><path d="M-28 -8a28 28 0 0 0 56 0M0 20v22M-20 44h40" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>'; },
  rope: function () { return '<path d="M-46 -30 C-10 -58,10 -2,46 -30 M-46 0 C-10 -28,10 28,46 0 M-46 30 C-10 2,10 58,46 30" fill="none" stroke="' + INK + '" stroke-width="9" stroke-linecap="round"/><path d="M-46 -30 C-10 -58,10 -2,46 -30 M-46 0 C-10 -28,10 28,46 0 M-46 30 C-10 2,10 58,46 30" fill="none" stroke="' + GOLD + '" stroke-width="4" stroke-linecap="round" stroke-dasharray="7 6"/>'; },
  wallet: function () { return '<rect x="-46" y="-30" width="92" height="64" rx="8" fill="url(#hatch)"' + SK + '/><rect x="10" y="-10" width="42" height="26" rx="5" fill="url(#dots)"' + SK + '/><circle cx="24" cy="3" r="5" fill="' + INK + '"/><path d="M-46 -18 L26 -44 L36 -30" fill="' + CARD + '"' + SK + '/>'; },
  stairs: function () { return '<path d="M-54 48 V20 H-26 V-4 H2 V-28 H30 V-52 H54 V48Z" fill="url(#hatch2)"' + SK + '/><path d="M-54 20 H-26 M-26 -4 H2 M2 -28 H30 M30 -52 H54" stroke="' + GOLD + '" stroke-width="6" stroke-linecap="round"/>'; },
  cv: function () { return '<path d="M-38 -52h76v104h-76z" fill="' + CARD + '"' + SK + '/><circle cx="-18" cy="-28" r="11" fill="url(#hatch)"' + SK + '/><path d="M2 -34h26M2 -22h18M-26 -2h52M-26 12h52M-26 26h36" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/><rect x="-26" y="34" width="22" height="8" fill="' + GOLD + '"/>'; },
  robot: function () { return '<rect x="-36" y="-30" width="72" height="62" rx="10" fill="url(#hatch2)"' + SK + '/><circle cx="-14" cy="-4" r="8" fill="' + INK + '"/><circle cx="14" cy="-4" r="8" fill="' + INK + '"/><path d="M-14 16h28" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/><path d="M0 -30v-16" stroke="' + INK + '" stroke-width="4"/><circle cx="0" cy="-50" r="6" fill="' + GOLD + '"' + SK + '/><rect x="-46" y="-8" width="10" height="22" fill="' + INK + '"/><rect x="36" y="-8" width="10" height="22" fill="' + INK + '"/>'; },
  gate: function () { return '<path d="M-48 52 V-20 A48 48 0 0 1 48 -20 V52" fill="url(#hatch2)"' + SK + '/><path d="M-26 52 V-14 A26 26 0 0 1 26 -14 V52Z" fill="' + PAPER + '"' + SK + '/><path d="M-58 52h116" stroke="' + INK + '" stroke-width="6" stroke-linecap="round"/>'; },
  trophy: function () { return '<path d="M-28 -46h56v30a28 28 0 0 1 -56 0z" fill="url(#dots)"' + SK + '/><path d="M-28 -36h-18a18 18 0 0 0 20 24M28 -36h18a18 18 0 0 1 -20 24" fill="none" stroke="' + INK + '" stroke-width="5"/><rect x="-6" y="12" width="12" height="22" fill="' + INK + '"/><rect x="-26" y="34" width="52" height="14" fill="url(#hatch)"' + SK + '/>'; },
  seed: function () { return IC.sprout(); },
  contract: function () { return '<path d="M-38 -52h76v104h-76z" fill="' + CARD + '"' + SK + '/><path d="M-24 -32h48M-24 -16h48M-24 0h30" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/><path d="M-22 30 C-10 12,-2 44,8 26 S24 22,28 30" fill="none" stroke="' + INK + '" stroke-width="3.5" stroke-linecap="round"/><circle cx="22" cy="-2" r="13" fill="' + GOLD + '"' + SK + '/>'; }
};
function icon(name, arg) { var f = XI[name] || IC[name]; if (!f) throw new Error('no drawing ' + name); return f(arg); }

/* ── the stage, in the product's look ── */
function mfilm(o) {
  LOOK = LOOKS[o.look]; INK = LOOK.INK; GOLD = LOOK.GOLD; PAPER = LOOK.PAPER; CARD = LOOK.CARD;
  var n = o.stops || 6, gap = o.gap || 1560, i, st = [];
  /* stops: the Pack runs level, the Rope sways along the floor, the Route climbs to the right */
  for (i = 0; i < n; i++) st.push(o.look === 'route' ? [1000 + i * gap, 900 + (n - 1 - i) * 420] : o.look === 'rope' ? [1000 + i * gap, 900 + (i % 2 ? 90 : -90)] : [1000 + i * gap, 900]);
  var w = 2000 + (n - 1) * gap, h = o.look === 'route' ? 1800 + (n - 1) * 420 : 1800;
  film({ dur: o.dur || 60, w: w, h: h, brand: LOOK.name + ' · ' + (LANG === 'id' ? 'MODUL ' : 'MODULE ') + o.module, seed: o.seed || (o.module * 37 + 11) });
  var set = function (id, c) { var e = document.querySelector('#' + id + ' rect'); if (e) e.setAttribute('fill', c); };
  set('land', LOOK.land); set('hatch', LOOK.hatch); set('hatch2', LOOK.hatch2); set('dark', LOOK.dark);
  document.querySelector('#sh feDropShadow').setAttribute('flood-color', LOOK.INK);
  document.getElementById('vig').style.background = 'radial-gradient(ellipse at center,rgba(0,0,0,0) 55%,' + LOOK.vig + ' 100%)';
  document.querySelector('#st defs').insertAdjacentHTML('beforeend', '<radialGradient id="spot"><stop offset="0" stop-color="#FFF6E2" stop-opacity=".9"/><stop offset=".55" stop-color="#FFF6E2" stop-opacity=".45"/><stop offset="1" stop-color="#FFF6E2" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="dawn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6E2C8"/><stop offset=".35" stop-color="#E4E6E2"/><stop offset="1" stop-color="#B9D3E6"/></linearGradient>');
  stops(st); META = { id: o.id, look: o.look, product: LOOK.name, module: o.module, title: o.title, poster: o.poster || 3, lesson: o.lesson || (o.module + '.1') };
  ground(o.look, st, w, h);
  return st;
}
function ground(look, st, w, h) {
  var n = st.length, i, o = '', x, y;
  if (look === 'pack') {
    grid(48, 5);
    /* registration marks in the corners of each stop and a part number, like a drawing sheet */
    st.forEach(function (s, k) { [[-640, -330], [560, -330], [-640, 320], [560, 320]].forEach(function (c) { o += '<path d="M' + (s[0] + c[0] - 16) + ' ' + (s[1] + c[1]) + 'h32M' + (s[0] + c[0]) + ' ' + (s[1] + c[1] - 16) + 'v32" stroke="' + INK + '" stroke-width="2" opacity=".35"/>'; }); o += '<text x="' + (s[0] + 548) + '" y="' + (s[1] + 300) + '" font-size="15" class="mono" text-anchor="end" letter-spacing=".2em" fill="' + INK + '" opacity=".4">KIT-0' + (k + 1) + '</text>'; });
    bg(o);
    st.forEach(function (s, k) { beacon(k + 1, s[0] - 566, s[1] + 268, function (f) { return '<path d="M-44 -26h62l26 26l-26 26h-62z" fill="' + f + '" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/><circle cx="24" r="8" fill="' + PAPER + '" stroke="' + INK + '" stroke-width="3"/>'; }, [-8, 5, -4, 7, -6, 4, -5, 6][k % 8]); });
    mtrail('<g transform="scale(.5)">' + XI.backpack() + '</g>', function (m) { return [S[m][0] - 470, S[m][1] + 250]; }, 4, '3 13', 120);
  } else if (look === 'rope') {
    /* floorboards, and a pool of light under every stop */
    for (y = -720; y < h + 720; y += 130) o += '<line x1="-640" y1="' + y + '" x2="' + (w + 640) + '" y2="' + y + '" stroke="' + INK + '" stroke-width="1.6" opacity=".16"/>';
    for (y = -720, i = 0; y < h + 720; y += 130, i++) for (x = -640 + (i % 3) * 310; x < w + 640; x += 930) o += '<line x1="' + x + '" y1="' + y + '" x2="' + x + '" y2="' + (y + 130) + '" stroke="' + INK + '" stroke-width="1.6" opacity=".16"/>';
    st.forEach(function (s) { o += '<ellipse cx="' + (s[0] + 30) + '" cy="' + (s[1] - 10) + '" rx="800" ry="470" fill="url(#spot)"/>'; });
    bg(o);
    /* a spike mark on the floor beside each stop: two strips of tape in a cross */
    st.forEach(function (s, k) { beacon(k + 1, s[0] - 574, s[1] + 262, function (f) { return '<rect x="-46" y="-11" width="92" height="22" fill="' + f + '" stroke="' + INK + '" stroke-width="3.5" transform="rotate(38)"/><rect x="-46" y="-11" width="92" height="22" fill="' + f + '" stroke="' + INK + '" stroke-width="3.5" transform="rotate(-38)"/>'; }, [0, 8, -6, 5, -8, 4, -5, 7, -4, 6, -7][k % 11]); });
    mtrail('<circle r="19" fill="none" stroke="' + INK + '" stroke-width="7"/><circle r="19" fill="none" stroke="' + GOLD + '" stroke-width="3"/>', function (m) { return [S[m][0] - 470, S[m][1] + 252]; }, 8, '16 7', 150);
  } else {
    /* first light over contour lines, and the flank of the mountain under the path */
    bg('<rect x="-700" y="-760" width="' + (w + 1400) + '" height="' + (h + 1520) + '" fill="url(#dawn)" transform="translate(0,' + h + ') scale(1,-1)"/>'); sea(30);
    var d = 'M-700 ' + (st[0][1] + 420), k, j;
    for (k = 0; k < n; k++) { var s = st[k], nx = st[k + 1] || [s[0] + 1560, s[1] - 420]; d += ' L' + (s[0] - 700) + ' ' + (s[1] + 372) + ' L' + (s[0] - 250) + ' ' + (s[1] + 318) + ' L' + (s[0] + 120) + ' ' + (s[1] + 340) + ' L' + (s[0] + 430) + ' ' + (s[1] + 262); for (j = 1; j <= 2; j++) d += ' L' + (s[0] + 430 + (nx[0] - s[0] - 1130) * j / 3 + (j % 2 ? 40 : -30)) + ' ' + (s[1] + 262 + (nx[1] - s[1] + 110) * j / 3 + (j % 2 ? -46 : 34)); }
    d += ' L' + (w + 700) + ' ' + (st[n - 1][1] - 60) + ' L' + (w + 700) + ' ' + (h + 760) + ' L-700 ' + (h + 760) + 'Z';
    bg('<path d="' + d + '" fill="url(#land)" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round" opacity=".9"/>');
    st.forEach(function (s, k) { beacon(k + 1, s[0] - 560, s[1] + 292, function (f) { return '<path d="M-52 34 L-8 -44 L10 -14 L22 -30 L56 34Z" fill="' + f + '" stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"/><path d="M-8 -44 L-20 -22 L-8 -28 L0 -18 L10 -14Z" fill="' + CARD + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>'; }, 0); });
    mtrail('<line x1="0" y1="0" x2="0" y2="-54" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/><path d="M0 -54h34l-9 11 9 11H0z" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>', function (m) { return [S[m][0] - 450, S[m][1] + 318]; }, 4, '10 9', -70);
  }
}
/* the kit's trail, with the product's own line: width, dashes, and how far each leg dips */
function mtrail(markup, anch, w, dash, dip) {
  ANCH = anch; TRAV = nid(); TRAVM = markup;
  for (var n = 1; n < S.length - 1; n++) { var a = ANCH(n), b = ANCH(n + 1), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + (n % 2 ? dip : dip * 0.6)]; LEGP[n] = [a, c, b]; LEG[n] = route('M' + a[0] + ' ' + a[1] + ' Q' + c[0] + ' ' + c[1] + ' ' + b[0] + ' ' + b[1], w, INK, dash); }
  var p = ANCH(1); tw(TRAV, 'x', -1, 0.01, p[0], p[0]); tw(TRAV, 'y', -1, 0.01, p[1] - 20, p[1] - 20);
}

/* ── beats ── */
/* arrive at stop n at t0 and stay until t1. lines: [[dt, en, id], …] for the caption card ('*marked*', '~handwriting').
   voice: [[en, id], …] full sentences for the subtitles, spread over the beat by their length. */
function beat(n, t0, t1, lines, voice) {
  T0 = t0; arrive(n, t0, Math.max(2, t1 - t0 - 1.6)); STARTS.push(t0); ENDS.push(+(t1 - 0.35).toFixed(2)); FIGN++;
  var rows = []; lines.forEach(function (l) { wrapLine(_(l.slice(1))).forEach(function (part, k) { rows.push([t0 + l[0] + k * 0.9, part]); }); });
  card((FIGN < 10 ? '0' : '') + FIGN, t0 + 0.2, t1 + 0.05, rows);
  speak(t0 + 0.3, t1 - 0.15, voice);
}
/* a caption line that is too long for the card is broken in two near its middle; a marked phrase cut by the break stays marked on both rows */
function wrapLine(s) {
  var hand = s.charAt(0) === '~', body = hand ? s.slice(1) : s, plain = body.replace(/\*/g, ''), max = hand ? 26 : 25;
  if (plain.length <= max) return [s];
  var words = body.split(' '), best = 1, bd = 1e9, i, a, b;
  for (i = 1; i < words.length; i++) { a = words.slice(0, i).join(' ').replace(/\*/g, '').length; b = plain.length - a - 1; if (Math.max(a, b) <= max + 2 && Math.abs(a - b) < bd) { bd = Math.abs(a - b); best = i; } }
  if (bd === 1e9) best = Math.ceil(words.length / 2);
  a = words.slice(0, best).join(' '); b = words.slice(best).join(' ');
  if ((a.match(/\*/g) || []).length % 2) { a += '*'; b = '*' + b; }
  return [(hand ? '~' : '') + a, (hand ? '~' : '') + b];
}
function speak(a, b, voice) {
  if (!voice || !voice.length) return; var tot = 0, t = a; voice.forEach(function (v) { tot += _(v).length + 14; });
  voice.forEach(function (v) { var d = (b - a) * (_(v).length + 14) / tot; CUES.push({ start: +t.toFixed(2), end: +(t + d - 0.08).toFixed(2), text: _(v) }); t += d; });
}
/* the closing: the camera pulls back over the whole route, then the end card */
function finale(t, title, word, voice) {
  var w = _(word), n = S.length - 1, k = Math.max(1, n - 2), cx = (S[k][0] + S[n][0]) / 2, cy = (S[k][1] + S[n][1]) / 2; QUIET.push(t);
  if (META.look === 'route') wide(t, WW / 2, WH / 2 + 40, Math.max(WW * 0.92, WH * 1.9), 2.2); else wide(t, cx, cy + 20, S[n][0] - S[k][0] + 1700, 2.2);
  endcard(t + 1.9, _(title), w); DUR = +(t + 1.9 + 0.7 + 0.09 * w.length + 2.6).toFixed(2); speak(t + 0.2, DUR - 0.6, voice);
}

/* ── pieces, from the middle of the current stop, timed from the start of the current beat ── */
function fitSize(s, maxW, size, min) { size = size || 20; min = min || 15; while (size > min && tapeW(s, size) > maxW) size -= 1; return size; }
/* kit tapes are at least 18 high; a smaller one is drawn here for long labels */
function tapeS(x, y, label, rot, size, fill) { if (size >= 18) return tape(x, y, label, rot, size, fill); var w = tapeW(label, size), h = size + 13, dark = fill === INK; return G(x, y, '<rect x="' + (-w / 2) + '" y="' + (-h / 2) + '" width="' + w + '" height="' + h + '" fill="' + (fill || GOLD) + '"/>' + tx(0, size * 0.36, label, size, 'mono', { ls: '.1em', fill: dark ? CARD : INK }), rot === undefined ? (rnd() * 4 - 2) : rot); }
/* a tape centred on dx; it shrinks rather than run off the frame (-670 .. 590) */
function tag(dx, dy, s, dt, rot, size, fill, maxW) { s = _(s); var room = 2 * Math.min(548 - dx, dx + 640), p = at(NOW, dx, dy), z = fitSize(s, Math.min(maxW || 1e4, room), size || 20, 13); return thump(tapeS(p[0], p[1], s, rot, z, fill), T0 + dt); }
/* a tape whose left edge sits at dx */
function tagL(dx, dy, s, dt, rot, size, fill, maxW) { s = _(s); var z = fitSize(s, Math.min(maxW || 1e4, 550 - dx), size || 20, 13); var p = at(NOW, dx + tapeW(s, z) / 2, dy); return thump(tapeS(p[0], p[1], s, rot === undefined ? 0 : rot, z, fill), T0 + dt); }
function note(dx, dy, s, dt, size, rot, anchor) { var p = at(NOW, dx, dy); return fadeIn(hand(p[0], p[1], _(s), size || 34, rot, anchor ? { anchor: anchor } : undefined), T0 + dt); }
function who(dx, dy, v, name, dt, sc, role) { sc = sc || 1; PR(dx, dy, v, sc, T0 + dt, -3); T(dx, dy + 118 * sc, _(name), T0 + dt + 0.4, -2, 18); if (role) H(dx, dy + 118 * sc + 40, _(role), T0 + dt + 0.8, 24, -2); }
function pic(dx, dy, name, dt, size, rot, arg) { size = size || 124; return C(dx, dy, size, size, '<g transform="scale(' + (size / 150).toFixed(3) + ')">' + icon(name, arg) + '</g>', T0 + dt, rot); }
function num(dx, dy, str, dt, size, gap) { return N(dx, dy, _(str), size || 84, T0 + dt, gap); }
/* a speech bubble; the type shrinks to keep one line near 620 wide, and a reply too long for one line even at
   the smallest size (more than 72 letters, which would run off the frame or read as a thin strip) is set on two
   lines at a larger size, split near the middle, after a comma or a full stop where there is one */
var BUBBLE_ONE_LINE = 72;
function bubbleSplit(s) {
  var best = -1, score = 1e9, i, sc;
  for (i = 1; i < s.length - 1; i++) if (s.charAt(i) === ' ') { sc = Math.abs(i - (s.length - i - 1)) - (/[,.;:?!]/.test(s.charAt(i - 1)) ? 9 : 0); if (sc < score) { score = sc; best = i; } }
  return best < 0 ? null : [s.slice(0, best), s.slice(best + 1)];
}
function bubbleLong(s) { s = _(s); return s.length > BUBBLE_ONE_LINE && !!bubbleSplit(s); }
function bubble(dx, dy, s, dt, size, rot, fill) {
  s = _(s); size = size || 26; rot = rot === undefined ? -2 : rot;
  while (size > 18 && s.length * size * 0.5 + 44 > 620) size -= 1;
  var two = s.length > BUBBLE_ONE_LINE ? bubbleSplit(s) : null;
  if (!two) return SP(dx, dy, s, T0 + dt, size, rot, fill);
  var n = Math.max(two[0].length, two[1].length), z = 23; while (z > 18 && n * z * 0.5 + 44 > 620) z -= 1;
  var w = n * z * 0.5 + 44, lh = Math.round(z * 1.3), h = z + lh + 34, p = at(NOW, dx, dy);
  return pop(G(p[0], p[1], '<path d="M' + (-w / 2 + 12) + ' ' + (-h / 2) + 'h' + (w - 24) + 'a12 12 0 0 1 12 12v' + (h - 24) + 'a12 12 0 0 1 -12 12h' + (-(w - 70)) + 'l-22 22v-22h-24a12 12 0 0 1 -12 -12v' + (-(h - 24)) + 'a12 12 0 0 1 12 -12z" fill="' + (fill || CARD) + '"' + SK + '/>' +
    tx(0, -lh / 2 + z * 0.34, two[0], z, 'serif') + tx(0, lh / 2 + z * 0.34, two[1], z, 'serif'), rot), T0 + dt);
}
/* a rubber stamp; the frame is measured for the spaced type and the stamp shrinks to stay inside 600 */
function seal(dx, dy, s, dt, rot, size) {
  s = _(s); size = size || 30; while (size > 16 && s.length * size * 0.74 + 44 > 600) size -= 1; var w = s.length * size * 0.74 + 44, p = at(NOW, dx, dy);
  return thump(G(p[0], p[1], '<g opacity=".88"><rect x="' + (-w / 2) + '" y="' + (-size) + '" width="' + w + '" height="' + (size * 2) + '" fill="none" stroke="' + INK + '" stroke-width="5"/><rect x="' + (-w / 2 + 7) + '" y="' + (-size + 7) + '" width="' + (w - 14) + '" height="' + (size * 2 - 14) + '" fill="none" stroke="' + INK + '" stroke-width="1.5"/>' + tx(0, size * 0.36, s, size, 'mono', { ls: '.12em' }) + '</g>', rot === undefined ? -8 : rot), T0 + dt);
}
function arr(x1, y1, x2, y2, dt, bend, d) { return A(x1, y1, x2, y2, T0 + dt, d, bend); }
function ok(dx, dy, dt, s) { return TK(dx, dy, T0 + dt, s); }
function no(dx, dy, dt, s) { return X(dx, dy, T0 + dt, s); }
function ring(dx, dy, rx, ry, dt) { return RG(dx, dy, rx, ry, T0 + dt); }
function ul(dx, dy, w, dt) { return U(dx, dy, w, T0 + dt); }
function paper(dx, dy, w, h, dt, rot, fill, inner) { return SH(dx, dy, w, h, inner || '', T0 + dt, rot, fill); }
function write(dx, dy, s, dt, size, cls, anchor, fill) { return TX(dx, dy, _(s), T0 + dt, size, cls, { anchor: anchor || 'middle', fill: fill }); }
function boxn(dx, dy, label, dt, fill, w, h, size) { return B(dx, dy, w || 48, h || 52, fill || INK, T0 + dt, _(label), [-4, 3, -3, 4][Math.abs(Math.round(dy)) % 4], size || 30, 'tile'); }
function clear(ids, dt) { return outs(ids, T0 + dt); }

/* a row of drawings with a label under each, spread between x0 and x1; labels shrink, then stagger, to stay apart.
   items: [{ ic, label: [en, id], note: [en, id], arg }], step = seconds between items */
function row(items, y, dt, o) {
  o = o || {}; var x0 = o.x0 === undefined ? -120 : o.x0, x1 = o.x1 === undefined ? 540 : o.x1, n = items.length, slot = (x1 - x0) / n, size = o.size || Math.min(150, slot - 36), step = o.step === undefined ? 1.1 : o.step, ids = [];
  var z = 21; items.forEach(function (it) { z = Math.min(z, fitSize(_(it.label), slot * 1.7 - 16, 21, 15)); });
  var wide = items.some(function (it) { return tapeW(_(it.label), z) > slot - 14; });
  items.forEach(function (it, k) {
    var x = x0 + slot * (k + 0.5), t = dt + k * step, ly = y + size / 2 + 34 + (wide && k % 2 ? 44 : 0);
    if (it.ic) ids.push(pic(x, y, it.ic, t, size, [-4, 3, -3, 4, -2][k % 5], it.arg)); else if (it.n) ids.push(boxn(x, y, it.n, t, k % 2 ? GOLD : INK, 74, 80, 46));
    ids.push(tag(x, ly, it.label, t + 0.35, [1, -1, 2, -2, 1][k % 5], z));
    if (it.note) ids.push(note(x, ly + 44, it.note, t + 0.7, 26, -2));
  });
  return ids;
}
/* short labels on tape, set side by side and centred on dx; they wrap to a second line when the run is too wide */
function chips(dx, dy, labels, dt, o) {
  o = o || {}; var size = o.size || 21, gap = 16, maxW = o.maxW || 700, step = o.step === undefined ? 0.7 : o.step, rows = [[]], w = 0, ids = [];
  labels.forEach(function (l) { var tw2 = tapeW(_(l), size); if (w + tw2 > maxW && rows[rows.length - 1].length) { rows.push([]); w = 0; } rows[rows.length - 1].push([l, tw2]); w += tw2 + gap; });
  var k = 0; rows.forEach(function (r, ri) { var tot = r.reduce(function (a, b) { return a + b[1] + gap; }, -gap), x = dx - tot / 2; r.forEach(function (c) { ids.push(tag(x + c[1] / 2, dy + ri * (size + 30), c[0], dt + k * step, [1, -2, 2, -1][k % 4], size, o.fills ? o.fills[k % o.fills.length] : (k % 2 ? INK : undefined))); x += c[1] + gap; k++; }); });
  return ids;
}
/* a numbered list: a number tile, then the label on tape to its right. items: [[en, id], …] or { label, mark: 'ok' | 'no' } */
function list(dx, dy, items, dt, o) {
  o = o || {}; var gap = o.gap || 80, step = o.step === undefined ? 1.2 : o.step, maxW = o.maxW || 640, ids = [];
  items.forEach(function (it, k) {
    var lab = it.label || it, y = dy + k * gap, t = dt + k * step;
    ids.push(boxn(dx, y, o.letters ? o.letters[k] : String(k + 1), t, k % 2 ? GOLD : INK, 52, 56, 34));
    ids.push(tagL(dx + 46, y, lab, t + 0.3, [1, -1, 1, -1][k % 4], o.size || 21, k % 2 ? CARD : undefined, maxW));
    if (it.mark === 'ok') ids.push(ok(dx - 54, y + 2, t + 0.8, 13)); else if (it.mark === 'no') ids.push(no(dx - 52, y, t + 0.8, 12));
  });
  return ids;
}
/* a sheet with a kicker and typed rows; each row may be ticked or crossed. rows: [{ t: [en, id], mark }] */
function sheetList(dx, dy, w, kicker, rows, dt, o) {
  o = o || {}; var lh = o.lh || 46, h = 92 + rows.length * lh, step = o.step === undefined ? 1.0 : o.step, size = o.size || 25, ids = [], inner = kick(-w / 2 + 26, -h / 2 + 42, _(kicker));
  ids.push(paper(dx, dy, w, h, dt, o.rot === undefined ? -1.5 : o.rot, o.fill, inner));
  rows.forEach(function (r, k) {
    var y = dy - h / 2 + 96 + k * lh, t = dt + 0.5 + k * step, s = _(r.t || r), z = size; while (z > 17 && s.length * z * 0.5 > w - 110) z -= 1;
    ids.push(write(dx - w / 2 + 70, y, s, t, z, 'serif', 'start'));
    if (r.mark === 'no') ids.push(no(dx - w / 2 + 40, y - 8, t + 0.4, 10)); else if (r.mark === 'ok') ids.push(ok(dx - w / 2 + 38, y - 6, t + 0.4, 11)); else ids.push(fadeIn(G(S[NOW][0] + dx - w / 2 + 40, S[NOW][1] + y - 8, '<circle r="6" fill="' + GOLD + '" stroke="' + INK + '" stroke-width="2"/>'), T0 + t));
  });
  return ids;
}
/* two sheets side by side: the weak way and the strong way. a, b: { title, lines: [[en, id], …] } */
function versus(dx, dy, a, b, dt, o) {
  o = o || {}; var w = o.w || 330, gap = o.gap || 380, n = Math.max(a.lines.length, b.lines.length), h = 104 + n * 46, ids = [];
  if (dx + gap / 2 + w / 2 > 560) dx = 560 - gap / 2 - w / 2;   /* the right sheet stays inside the frame */
  [a, b].forEach(function (side, k) {
    var x = dx + (k ? gap / 2 : -gap / 2), t = dt + (k ? (o.lag === undefined ? 3 : o.lag) : 0);
    ids.push(paper(x, dy, w, h, t, k ? 2 : -2, k ? undefined : undefined));
    ids.push(tag(x, dy - h / 2 + 8, side.title, t + 0.3, k ? 1 : -1, 19, k ? GOLD : INK, w - 20));
    side.lines.forEach(function (ln, j) { var s = _(ln), z = 30; while (z > 20 && s.length * z * 0.42 > w - 40) z -= 1; ids.push(note(x, dy - h / 2 + 76 + j * 46, s, t + 0.7 + j * 0.6, z, k ? 1 : -1)); });
    ids.push(k ? ok(x + w / 2 - 34, dy + h / 2 - 20, t + 1.2 + side.lines.length * 0.6, 15) : no(x + w / 2 - 30, dy + h / 2 - 24, t + 1.2 + side.lines.length * 0.6, 13));
  });
  return ids;
}
/* a ladder of steps that rise to the right, each with a short label (and an optional handwritten note under it): items are [en, id] or { label, note } */
function rise(dx, dy, items, dt, o) {
  o = o || {}; var sw = o.sw || 150, sh = o.sh || 46, step = o.step === undefined ? 1.0 : o.step, ids = [];
  items.forEach(function (it, k) {
    var x = dx + k * sw, y = dy - k * sh, t = dt + k * step, last = k === items.length - 1;
    ids.push(B(x, y, sw - 10, 50, last ? GOLD : (k % 2 ? CARD : 'url(#hatch2)'), T0 + t, String(k + 1), 0, 26, 'tile'));
    ids.push(tag(x, y - 52, it.label || it, t + 0.3, [1, -1, 1, -1, 1][k % 5], 17, last ? INK : CARD, sw + 24));
    if (it.note) ids.push(note(x, y + 58, it.note, t + 0.6, 24, -2));
  });
  return ids;
}

/* ── sound: read the timeline back as cues for audio.py ── */
function cuesOut() {
  var s = [], thumps = [];
  Q.forEach(function (w) {
    var prop = w[1], t = w[2], d = w[3], from = w[4], ez = w[6]; if (t < 0.05) return;
    if (prop === 's' && ez === 'back') s.push({ k: 'pop', t: t });
    else if (prop === 's' && from > 1.5) thumps.push(t);
    else if (prop === 'dash' && d >= 0.9) s.push({ k: 'draw', t: t, d: d });
    else if (prop === 'dash' && d >= 0.3) s.push({ k: 'scratch', t: t, d: d });
  });
  thumps.sort(function (a, b) { return a - b; });
  thumps.forEach(function (t, i) { var burst = (i > 0 && t - thumps[i - 1] < 0.2) || (i < thumps.length - 1 && thumps[i + 1] - t < 0.2); s.push({ k: burst ? 'tick' : 'stamp', t: t }); });
  CAM.forEach(function (c, i) { if (i > 0 && c.d >= 0.9 && c.d < 2.6 && Math.abs(c.x - CAM[i - 1].x) + Math.abs(c.y - CAM[i - 1].y) > 600) s.push({ k: 'whoosh', t: c.t }); });
  CARDS.forEach(function (c) { s.push({ k: 'paper', t: c.t0, d: 0.35 }); c.lines.forEach(function (ln) { s.push({ k: 'type', t: ln[0], d: Math.min(1.6, ln[1].split(' ').length * 0.2) }); }); });
  s.sort(function (a, b) { return a.t - b.t; });
  var last = {}, out = []; s.forEach(function (c) { if (last[c.k] !== undefined && c.t - last[c.k] < 0.09) return; last[c.k] = c.t; out.push({ k: c.k, t: +c.t.toFixed(3), d: c.d }); });
  return out;
}
function fin() {
  window.FILM = { seconds: DUR, starts: STARTS, ends: ENDS.concat([+(DUR - 2.2).toFixed(2)]), quiet: QUIET, sfx: cuesOut(), cues: CUES, meta: META, lang: LANG };
  done();
}
