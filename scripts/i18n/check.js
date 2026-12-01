#!/usr/bin/env node
/**
 * Checks on the Indonesian text of an LMS registry after an editorial pass.
 *
 *   node scripts/i18n/check.js <slug> [--terms]
 *
 * Fails when a composed slide's gold phrase (`em`) is not part of its Indonesian title (the deck would
 * lose its emphasis), or when an Indonesian text carries different HTML tags than its English.
 * --terms also counts the wordings the editorial guide retires (prototype/data/lms/EDITORIAL-ID.md).
 */
'use strict';
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', 'prototype', 'data', 'lms');
const slug = process.argv[2];
if (!slug) { console.error('usage: check.js <slug> [--terms]'); process.exit(2); }
global.window = {};
require(path.join(ROOT, slug + '.js'));
const C = window.MT_LMS[slug];
const RETIRED = [/\bkemunduran/i, /\bputaran pemulihan/i, /\bcorong/i, /\bangka dasar/i, /\bnormalkan/i, /\bAnda\b/, /\byang mana\b/i, /\bmelakukan (pe|ke)\w+an\b/i, /\bdua otot\b/i];
const tags = s => (s.match(/<\/?[a-z][a-z0-9]*/gi) || []).map(t => t.toLowerCase()).sort().join(' ');
const bad = [], counts = RETIRED.map(() => 0);
function walk(o, p) {
  if (Array.isArray(o)) return o.forEach((v, i) => walk(v, p + '[' + i + ']'));
  if (!o || typeof o !== 'object') return;
  if (typeof o.en === 'string' && typeof o.id === 'string') {
    if (tags(o.en) !== tags(o.id)) bad.push('tags: ' + p);
    RETIRED.forEach((r, i) => { if (r.test(o.id)) counts[i]++; });
  }
  if (o.t && o.em && typeof o.t.id === 'string' && typeof o.em.id === 'string' && o.em.id && o.t.id.indexOf(o.em.id) < 0) bad.push('em not in title: ' + p + ' · "' + o.em.id + '" ⊄ "' + o.t.id + '"');
  for (const k of Object.keys(o)) if (k !== 'en' && k !== 'id') walk(o[k], p + '.' + k);
}
C.modules.forEach(m => m.lessons.forEach(l => walk(l, l.n)));
if (process.argv.includes('--terms')) RETIRED.forEach((r, i) => console.log(String(counts[i]).padStart(5) + '  ' + r));
if (bad.length) { console.error(bad.slice(0, 60).join('\n')); console.error(bad.length + ' problem(s)'); process.exit(1); }
console.log('ok');
