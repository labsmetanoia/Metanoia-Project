#!/usr/bin/env node
/* Inserts the visuals in scripts/lessons/visuals.json into their reading sections (matched by product, lesson and
   English heading), right after the section body. Also splits The Pack 12.14 "Ten rules" from one run-on
   paragraph into a short intro and a list. Idempotent: a section that already has the field is left alone.
     node scripts/lessons/addvisuals.js [--dry]                                                               */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), dry = process.argv.includes('--dry');
const V = JSON.parse(fs.readFileSync(path.join(__dirname, 'visuals.json'), 'utf8')).items;
const enc = v => JSON.stringify(v).slice(1, -1);
function insertAfterBody(src, s, field, value) {
  const i0 = src.indexOf('"en": "' + enc(s.body.en) + '"'); if (i0 < 0) return null;
  const j = src.indexOf('"id": "' + enc(s.body.id) + '"', i0); if (j < 0) return null;
  const close = src.indexOf('}', j + enc(s.body.id).length + 8) + 1;
  const open = src.lastIndexOf('"body"', i0), ind = src.slice(src.lastIndexOf('\n', open) + 1, open);
  const json = JSON.stringify(value, null, 1).replace(/\n/g, '\n' + ind);
  return src.slice(0, close) + ',\n' + ind + '"' + field + '": ' + json + src.slice(close);
}
const bySlug = {};
V.forEach(v => (bySlug[v.slug] = bySlug[v.slug] || []).push(v));
bySlug['the-pack'] = bySlug['the-pack'] || [];
for (const slug of Object.keys(bySlug)) {
  const file = path.join(ROOT, 'prototype', 'data', 'lms', slug + '.js');
  let src = fs.readFileSync(file, 'utf8'); let n = 0;
  const load = () => { global.window = {}; delete require.cache[require.resolve(file)]; eval(src); return window.MT_LMS[slug]; };
  for (const v of bySlug[slug]) {
    const C = load(), l = C.modules.flatMap(m => m.lessons).find(x => x.n === v.lesson);
    const s = l && (l.sections || []).find(x => x.h && x.h.en === v.h);
    if (!s) { console.error('not found:', slug, v.lesson, v.h); process.exitCode = 1; continue; }
    if (s[v.field]) { console.log('already has', v.field, v.lesson, v.h); continue; }
    const out = insertAfterBody(src, s, v.field, v.value);
    if (!out) { console.error('cannot place:', slug, v.lesson, v.h); process.exitCode = 1; continue; }
    src = out; n++;
  }
  if (slug === 'the-pack') {
    const C = load(), l = C.modules.flatMap(m => m.lessons).find(x => x.n === '12.14');
    const s = l && (l.sections || []).find(x => x.h && x.h.en === 'Ten rules');
    if (s && !s.bullets) {
      const parts = t => t.split(/(?:^|\s)\d+ (?=<b>)/).map(x => x.trim()).filter(Boolean);
      const E = parts(s.body.en), I = parts(s.body.id);
      if (E.length === 10 && I.length === 10) {
        const i0 = src.indexOf('"en": "' + enc(s.body.en) + '"'), j = src.indexOf('"id": "' + enc(s.body.id) + '"', i0);
        const open = src.lastIndexOf('"body"', i0), close = src.indexOf('}', j + enc(s.body.id).length + 8) + 1, ind = src.slice(src.lastIndexOf('\n', open) + 1, open);
        const val = { body: { en: 'Ten rules decide most spelling and grammar items. Read them once a day in the last week.', id: 'Sepuluh aturan ini menentukan sebagian besar soal ejaan dan tata bahasa. Baca sekali sehari di minggu terakhir.' }, bullets: E.map((e, k) => ({ en: e, id: I[k] })) };
        const rep = '"body": ' + JSON.stringify(val.body, null, 1).replace(/\n/g, '\n' + ind) + ',\n' + ind + '"bullets": ' + JSON.stringify(val.bullets, null, 1).replace(/\n/g, '\n' + ind);
        src = src.slice(0, open) + rep + src.slice(close); n++;
      } else console.error('12.14 split mismatch', E.length, I.length);
    }
  }
  if (!dry && n) fs.writeFileSync(file, src);
  console.log(slug + ': ' + n + ' visuals added' + (dry ? ' (dry run)' : ''));
}
