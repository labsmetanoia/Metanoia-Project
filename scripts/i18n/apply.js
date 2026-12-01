#!/usr/bin/env node
/**
 * Apply an editorial patch to the Indonesian text of an LMS registry.
 *
 *   node scripts/i18n/apply.js <slug> <patch.txt> [--lesson <n>] [--dry]
 *
 * A patch is plain text: a line "#<key>" (the key extract.js printed), then the new Indonesian text on
 * the following line(s) up to the next "#<key>" or a blank line. "\n" stands for a line break inside a
 * text. Every occurrence of the pair is updated (with --lesson, only inside that lesson: short labels such
 * as "Attention" recur across lessons with different meanings). The English is never changed.
 *
 * Refuses a patch whose text loses or gains an HTML tag, an arrow, or a {placeholder} compared with the
 * text it replaces, and reports keys it could not find (already changed, or mistyped).
 */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..', 'prototype', 'data', 'lms');
const [slug, patchFile] = process.argv.slice(2);
const dry = process.argv.includes('--dry');
const li = process.argv.indexOf('--lesson'), only = li > 0 ? process.argv[li + 1] : null;
if (!slug || !patchFile) { console.error('usage: apply.js <slug> <patch.txt> [--dry]'); process.exit(2); }
const file = path.join(ROOT, slug + '.js');
const src = fs.readFileSync(file, 'utf8');
global.window = {};
require(file);
const C = window.MT_LMS[slug];
const key = (en, id) => crypto.createHash('sha1').update(en + '\u0000' + id).digest('hex').slice(0, 8);

const patch = new Map();
let cur = null;
for (const line of fs.readFileSync(patchFile, 'utf8').split('\n')) {
  const m = /^#([0-9a-f]{8})\b/.exec(line);
  if (m) { cur = m[1]; patch.set(cur, []); continue; }
  if (cur && line.trim()) patch.get(cur).push(line);
  else if (!line.trim()) cur = null;
}
const tags = s => (s.match(/<\/?[a-z][^>]*>|\{[a-zA-Z_]+\}|→|&[a-z]+;/g) || []).sort().join(' ');
const used = new Set(), bad = [];
let changed = 0;
function walk(o) {
  if (Array.isArray(o)) return o.forEach(walk);
  if (!o || typeof o !== 'object') return;
  if (typeof o.en === 'string' && typeof o.id === 'string') {
    const k = key(o.en, o.id);
    if (patch.has(k)) {
      const next = patch.get(k).join(' ').replace(/\\n/g, '\n').trim();
      used.add(k);
      if (!next) bad.push(k + ' is empty');
      else if (tags(next) !== tags(o.id)) bad.push(k + ' tags differ: [' + tags(o.id) + '] → [' + tags(next) + ']');
      else if (next !== o.id) { o.id = next; changed++; }
    }
  }
  for (const k of Object.keys(o)) if (k !== 'en' && k !== 'id') walk(o[k]);
}
if (only) C.modules.forEach(m => m.lessons.forEach(l => { if (l.n === only) walk(l); })); else walk(C);
const missing = [...patch.keys()].filter(k => !used.has(k));
if (missing.length) console.error('not found: ' + missing.join(' '));
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.error(patch.size + ' entries, ' + changed + ' strings changed' + (dry ? ' (dry run)' : ''));
if (dry) process.exit(missing.length ? 1 : 0);
const i = src.indexOf('{', src.indexOf("window.MT_LMS['" + slug + "']")), j = src.lastIndexOf('}');
fs.writeFileSync(file, src.slice(0, i) + JSON.stringify(C, null, 1) + src.slice(j + 1));
process.exit(missing.length ? 1 : 0);
