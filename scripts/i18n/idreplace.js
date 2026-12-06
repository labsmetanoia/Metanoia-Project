#!/usr/bin/env node
/* Phrase-level replacements in the Indonesian half of an LMS registry and of the authored deck sources.
   For terms whose literal rendering reads as translation (EDITORIAL-ID.md, glossary of The Pack, The Rope
   and The Route): each rule is a [regex, replacement] pair applied only inside "id" strings (registry) or
   the Indonesian side of "en || id" lines (deck sources). The English is never touched.
     node scripts/i18n/idreplace.js <rules.js> [--dry]        rules.js exports { files: [...], rules: [[re, str], ...] } */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const [rulesFile] = process.argv.slice(2), dry = process.argv.includes('--dry');
const R = require(path.resolve(rulesFile));
const hits = R.rules.map(() => 0);
const fix = s => { R.rules.forEach(([re, to], i) => { s = s.replace(re, function () { hits[i]++; return typeof to === 'function' ? to.apply(null, arguments) : to.replace(/\$(\d)/g, (_, k) => arguments[+k] || ''); }); }); return s; };
for (const rel of R.files) {
  const f = path.join(ROOT, rel), src = fs.readFileSync(f, 'utf8');
  let out;
  if (/\.js$|\.json$/.test(f)) out = src.replace(/("id":\s*")((?:[^"\\]|\\.)*)(")/g, (m, a, s, b) => a + fix(s) + b);
  else out = src.split('\n').map(ln => { const m = /^(\w+:\s.*?\s\|\|\s)(.*)$/.exec(ln); return m ? m[1] + fix(m[2]) : ln; }).join('\n');
  if (out !== src && !dry) fs.writeFileSync(f, out);
}
R.rules.forEach(([re], i) => console.log(String(hits[i]).padStart(5) + '  ' + re));
