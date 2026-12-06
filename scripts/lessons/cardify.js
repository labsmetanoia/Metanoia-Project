#!/usr/bin/env node
/* Turns long reading sections of The Pack, The Rope and The Route into a short intro, a row of concept cards and
   a closing paragraph, when the section is built as a run of named concepts: "<b>Term</b>: what it means. <b>Term
   2</b>: …". The words stay as written; they are only regrouped, in both languages, so the eye gets the structure
   the text already has. The cards are the player's framework cards (bullets written as "<b>Label.</b> text").
   A section qualifies when it has 180+ English words, no table, flow or bullets yet (a picture at the top may stay), and 3 to 8 terms that
   each open a sentence in both languages, in the same order. Idempotent: a cardified section has bullets.
     node scripts/lessons/cardify.js [--dry] [--show]                                                         */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const SLUGS = ['the-pack', 'the-rope', 'the-route'];
const dry = process.argv.includes('--dry'), show = process.argv.includes('--show');
const words = s => String(s).replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
/* split a body at bold terms that open a sentence and are followed by ":" or "." */
function split(html) {
  if (/<\/?(p|ul|ol|li|br)\b/i.test(html)) return null;            /* already structured prose: leave it */
  const re = /(^|[.?!:;]\s+|[.?!]”\s+)<b>([^<]{2,60}?)<\/b>\s*([:.—–]|\?)\s*/g;
  const cuts = []; let m;
  while ((m = re.exec(html))) cuts.push({ at: m.index + m[1].length, end: re.lastIndex, term: m[2].replace(/[.:]$/, ''), q: m[3] === '?' });
  if (cuts.length < 3 || cuts.length > 8) return null;
  const intro = html.slice(0, cuts[0].at).trim();
  const items = cuts.map((c, i) => ({ term: c.term, text: (c.q ? c.term.replace(/^.*$/, '') : '') + html.slice(c.end, i + 1 < cuts.length ? cuts[i + 1].at : html.length).trim() }));
  /* the last item keeps its first sentence; anything after it is the closing paragraph */
  const last = items[items.length - 1], mm = /^([\s\S]*?[.?!](?:”)?)(\s+)(?=[A-Z“"(<])([\s\S]+)$/.exec(last.text);
  let tail = '';
  if (mm) { last.text = mm[1].trim(); tail = mm[3].trim(); }
  if (items.some(it => !it.text || words(it.text) < 3)) return null;
  return { intro, items, tail };
}
let total = 0;
for (const slug of SLUGS) {
  const file = path.join(ROOT, 'prototype', 'data', 'lms', slug + '.js');
  let src = fs.readFileSync(file, 'utf8');
  global.window = {}; delete require.cache[require.resolve(file)]; require(file);
  const C = window.MT_LMS[slug]; let n = 0;
  (C.modules || []).forEach(mod => (mod.lessons || []).forEach(l => (l.sections || []).forEach(s => {
    if (!s || !s.body || s.table || s.flow || s.bullets || s.stats || s.funnel || s.diagram) return;
    if (words(s.body.en) < 180) return;
    const E = split(s.body.en), I = split(s.body.id);
    if (!E || !I || E.items.length !== I.items.length || !E.intro || !I.intro || !!E.tail !== !!I.tail) return;
    n++;
    if (show) console.log('\n== ' + slug + ' ' + l.n + ' · ' + s.h.en + '\n  intro: ' + E.intro.slice(0, 90) + '…\n' + E.items.map((it, k) => '  [' + it.term + ' | ' + I.items[k].term + '] ' + it.text.slice(0, 70) + ' | ' + I.items[k].text.slice(0, 60)).join('\n') + (E.tail ? '\n  tail: ' + E.tail.slice(0, 80) + ' | ' + I.tail.slice(0, 70) : ''));
    if (dry) return;
    /* rewrite this section's JSON text in place: locate it by its English body */
    const enc = v => JSON.stringify(v).slice(1, -1);
    const oldBody = '"body": {\n' , i0 = src.indexOf(enc(s.body.en));
    if (i0 < 0) { console.error('cannot locate', slug, l.n, s.h.en); n--; return; }
    const open = src.lastIndexOf('"body"', i0), close = src.indexOf('}', src.indexOf(enc(s.body.id), i0)) + 1;
    const ind = src.slice(src.lastIndexOf('\n', open) + 1, open);
    const pair = (en, id) => '{\n' + ind + '  "en": ' + JSON.stringify(en) + ',\n' + ind + '  "id": ' + JSON.stringify(id) + '\n' + ind + '}';
    let rep = '"body": ' + pair(E.intro, I.intro) + ',\n' + ind + '"bullets": [\n' + E.items.map((it, k) => ind + '  ' + pair('<b>' + it.term + '.</b> ' + it.text, '<b>' + I.items[k].term + '.</b> ' + I.items[k].text).replace(/\n/g, '\n  ')).join(',\n') + '\n' + ind + ']';
    if (E.tail) rep += ',\n' + ind + '"after": ' + pair(E.tail, I.tail);
    src = src.slice(0, open) + rep + src.slice(close);
  })));
  if (!dry) fs.writeFileSync(file, src);
  console.log(slug + ': ' + n + ' sections cardified' + (dry ? ' (dry run)' : ''));
  total += n;
}
