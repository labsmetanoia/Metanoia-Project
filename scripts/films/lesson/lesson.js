/* scripts/films/lesson/lesson.js — lesson films for The Pack, The Rope and The Route.

   A lesson film is an original short film (about a minute) for one sub-module: written from that lesson's
   own objectives, drawn with the kit (../talk/kit.js) and the module films' pieces (../module/base.js),
   told in English and Bahasa Indonesia, with music and effects computed by ../collage/audio.py.

   A film page is one call:

     lfilm({ id: 'pack-1-2-thirteen-stations', look: 'pack', module: 1, lesson: '1.2',
             title: ['English title', 'Judul Indonesia'], who: 'NADIA',
             beats: [ { cap: [['A *marked* line', 'Baris yang *ditandai*'], ['~handwriting', '~tulisan tangan']],
                        say: [['Subtitle sentence.', 'Kalimat takarir.'], …],
                        v: 'pair' | 'versus' | 'row' | 'list' | 'rise' | 'sheet' | 'num' | 'bubble' | 'pics', … }, … ],
             end: { title: ['Closing line', 'Baris penutup'], word: ['WORD', 'KATA'], say: [['…', '…']] } });

   Every beat lasts as long as its subtitles need at a calm reading pace (the voice-over reads them aloud), so
   the picture never runs ahead of the words. The visual of a beat is one of the layouts below, set to the
   right of the character, inside the frame the module films use (the caption card top left, the subtitles
   below +190). */
'use strict';
var LF_WPS = 2.2;   /* words a second the beat allows for, in the slower of the two languages */
function lfWords(s) { return String(s).replace(/[*~]/g, '').split(/\s+/).filter(Boolean).length; }
function lfDur(b) {
  var en = 0, id = 0; (b.say || []).forEach(function (p) { en += lfWords(p[0]); id += lfWords(p[1]); });
  return Math.max(9, Math.min(17, Math.max(en, id * 0.95) / LF_WPS + 2.4));
}
/* two sheets side by side with no verdict: two valid ways, two kinds, two sides of one thing */
function lfPair(b, d) {
  var w = b.w || 330, gap = b.gap || 390, dx = b.x === undefined ? 200 : b.x, dy = b.y === undefined ? -90 : b.y, n = Math.max(b.a.lines.length, b.b.lines.length), h = 104 + n * 46;
  [b.a, b.b].forEach(function (side, k) {
    var x = dx + (k ? gap / 2 : -gap / 2), t = 0.9 + (k ? Math.min(5, d * 0.33) : 0);
    paper(x, dy, w, h, t, k ? 2 : -2);
    tag(x, dy - h / 2 + 8, side.title, t + 0.3, k ? 1 : -1, 19, k ? GOLD : INK, w - 20);
    side.lines.forEach(function (ln, j) { var s = _(ln), z = 30; while (z > 20 && s.length * z * 0.42 > w - 40) z -= 1; note(x, dy - h / 2 + 76 + j * 46, s, t + 0.7 + j * 0.6, z, k ? 1 : -1); });
  });
}
function lfVisual(b, d) {
  var v = b.v, n, st;
  if (v === 'pair') lfPair(b, d);
  else if (v === 'versus') versus(b.x === undefined ? 200 : b.x, b.y === undefined ? -90 : b.y, b.a, b.b, 0.9, { w: b.w || 330, gap: b.gap || 390, lag: Math.min(5, d * 0.33) });
  else if (v === 'row') { n = b.items.length; row(b.items, b.y === undefined ? -120 : b.y, 0.8, { step: Math.min(1.6, d * 0.55 / n), x0: -170, x1: 560, size: b.size || (n > 3 ? 118 : 138) }); }
  else if (v === 'list') { n = b.items.length; list(b.x === undefined ? -130 : b.x, b.y === undefined ? -190 + (5 - n) * 18 : b.y, b.items, 1.0, { gap: b.gap || (n > 4 ? 70 : 82), step: Math.min(1.8, d * 0.55 / n), maxW: b.maxW || 640, size: b.size, letters: b.letters }); }
  else if (v === 'rise') { n = b.items.length; st = Math.min(190, 720 / n); rise(-150, 70, b.items, 1.0, { sw: st, sh: b.sh || 44, step: Math.min(1.8, d * 0.55 / n) }); }
  else if (v === 'sheet') { n = b.rows.length; sheetList(b.x === undefined ? 190 : b.x, b.y === undefined ? -70 : b.y, b.w || 600, b.kicker, b.rows, 0.8, { step: Math.min(1.8, d * 0.55 / n), size: b.size, lh: b.lh }); }
  else if (v === 'num') {
    num(b.x === undefined ? 120 : b.x, -120, b.n, 0.8, b.size || 150);
    if (b.unit) tag(b.x === undefined ? 120 : b.x, 10, b.unit, 1.6, -1, 21, INK);
    if (b.note) note(b.x === undefined ? 120 : b.x, 80, b.note, Math.min(5, d * 0.45), 30, -2);
    if (b.ic) pic(440, -100, b.ic, 2.2, 140, 4);
  }
  else if (v === 'bubble') {
    /* a two-line bubble is taller: the pair opens up a little so the tail of the first clears the second */
    var tall = bubbleLong(b.s) || (b.s2 && bubbleLong(b.s2));
    bubble(b.x === undefined ? 150 : b.x, tall ? -178 : -170, b.s, 0.9, 26, -2);
    if (b.s2) bubble(b.x2 === undefined ? 230 : b.x2, tall ? -34 : -50, b.s2, Math.min(6, d * 0.45), 24, 2, CARD);
    if (b.ic) pic(470, 60, b.ic, 1.8, 120, 4);
    if (b.tag) tag(170, 110, b.tag, Math.min(8, d * 0.6), -1, 19, INK);
  }
  else if (v === 'pics') {
    var P = b.pics, xs = P.length === 1 ? [160] : P.length === 2 ? [40, 360] : [-60, 190, 440];
    P.forEach(function (p, k) { var t = 0.8 + k * Math.min(2.2, d * 0.5 / P.length); pic(xs[k], -130, p.ic, t, P.length > 2 ? 130 : 150, [-4, 3, -2][k % 3], p.arg); if (p.label) tag(xs[k], 0, p.label, t + 0.4, [1, -1, 2][k % 3], 19); if (p.note) note(xs[k], 62, p.note, t + 0.9, 26, -2); });
    if (b.seal) seal(b.sx === undefined ? 200 : b.sx, 120, b.seal, Math.min(8, d * 0.62), -6, 26);
  }
  if (b.hand) note(b.hx === undefined ? 200 : b.hx, b.hy === undefined ? 150 : b.hy, b.hand, Math.min(9, d * 0.66), 30, -2);
}
function lfilm(o) {
  var beats = o.beats, durs = beats.map(lfDur), t = 0.2, i;
  mfilm({ id: o.id, look: o.look, module: o.module, lesson: o.lesson, title: o.title, stops: beats.length, poster: o.poster || (durs[0] + 4.2), seed: o.seed });
  /* a lighter paper grain than the module films: the same look, at about half the file size */
  var gr = document.getElementById('grain'); if (gr) gr.style.opacity = '.3';
  beats.forEach(function (b, k) {
    var d = durs[k], t1 = +(t + d).toFixed(2), caps = b.cap.map(function (c, j) { return [j === 0 ? 0.5 : Math.min(d * 0.62, 0.5 + j * Math.max(1.4, d * 0.62 / b.cap.length)), c[0], c[1]]; });
    beat(k + 1, t, t1, caps, b.say);
    lfVisual(b, d);
    if (o.who && b.who !== false) who(-430, b.wy === undefined ? 60 : b.wy, b.wv || o.wv || 'c', b.whoName || o.who, 0.6, 0.85);
    t = t1;
  });
  finale(t, o.end.title, o.end.word, o.end.say);
  fin();
}
