#!/usr/bin/env node
/* Pictures in The Pack, The Rope and The Route lessons: every photograph shows what its slide or section is about.
   Fails when brand imagery (mountains, doors, dice: images.json "mood") appears in a lesson, a module hero or a
   deck; when a photograph is not in the catalogue; or when a drawn picture is missing. Product-level media (the
   product film and its poster) are brand films and are not checked.   node scripts/spots/check.js            */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), A = path.join(ROOT, 'prototype', 'assets');
const CAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'decks', 'images.json'), 'utf8'));
const MOOD = new Set(CAT.mood), POOL = new Set(CAT.pool.map(p => p.f));
const bad = []; let photos = 0, drawings = 0;
for (const slug of ['the-pack', 'the-rope', 'the-route']) {
  global.window = {}; require(path.join(ROOT, 'prototype', 'data', 'lms', slug + '.js')); const C = window.MT_LMS[slug];
  const walk = (o, where) => {
    if (Array.isArray(o)) return o.forEach((v, i) => walk(v, where + '[' + i + ']'));
    if (!o || typeof o !== 'object') return;
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (typeof v === 'string' && /\.(jpe?g|png|webp|svg)$/i.test(v) && /assets\//.test(v) && !/\/lms\/films\//.test(v) && ['img', 'bg', 'hero'].indexOf(k) >= 0) {
        const f = v.split('assets/').pop();
        if (!fs.existsSync(path.join(A, f))) bad.push(slug + ' ' + where + '.' + k + ': missing ' + f);
        else if (/^lms\/spots\//.test(f)) drawings++;
        else if (MOOD.has(f)) bad.push(slug + ' ' + where + '.' + k + ': brand imagery in lesson content (' + f + ')');
        else if (!POOL.has(f)) bad.push(slug + ' ' + where + '.' + k + ': photograph not in scripts/decks/images.json (' + f + ')');
        else photos++;
      } else if (typeof v === 'object') walk(v, where + '.' + k);
    }
  };
  C.modules.forEach((m, mi) => { const { lessons, ...rest } = m; walk(rest, 'M' + (mi + 1)); lessons.forEach(l => walk(l, 'L' + l.n)); });
}
if (bad.length) { console.log(bad.slice(0, 30).join('\n')); console.log('✗ ' + bad.length + ' picture problem(s)'); process.exit(1); }
console.log('pictures: ' + photos + ' photographs, each named by its slide · ' + drawings + ' drawings · no brand imagery in lessons');
