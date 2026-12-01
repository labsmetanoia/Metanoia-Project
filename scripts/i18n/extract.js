#!/usr/bin/env node
/**
 * Editorial pass over the Indonesian text of an LMS registry (prototype/data/lms/<slug>.js).
 *
 *   node scripts/i18n/extract.js <slug> <lesson|module:N|all> [scope] > work.txt
 *
 * Prints every bilingual pair in the chosen lessons as a numbered block:
 *     #<key>  (xN where the same pair occurs N times)  <first path>
 *     EN: …
 *     ID: …
 * Identical pairs are listed once; the key is a short hash of the English and Indonesian text, so it
 * stays valid while other strings change. An editor writes the new Indonesian into a patch file
 * (see apply.js) and never touches the English.
 *
 * scope: deck (the Read-first deck) · film (lesson film titles, intro, outro) · body (the lesson itself)
 *        · earlier (the earlier decks and film blocks) · all (default)
 */
'use strict';
const path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..', 'prototype', 'data', 'lms');
const [slug, sel = 'all', scope = 'all'] = process.argv.slice(2);
if (!slug) { console.error('usage: extract.js <slug> <lesson|module:N|all> [deck|film|body|earlier|all]'); process.exit(2); }
global.window = {};
require(path.join(ROOT, slug + '.js'));
const C = window.MT_LMS[slug];

const SCOPE = {
  deck: p => /^readFirst\b/.test(p),
  film: p => /^(videos|videosIntro|videosOutro|videosKicker)\b/.test(p),
  earlier: p => /^(material|videoBlocks|caseEarlier|checksEarlier|sectionsEarlier|earlier)\b/i.test(p),
};
SCOPE.body = p => !SCOPE.deck(p) && !SCOPE.film(p) && !SCOPE.earlier(p);
SCOPE.all = () => true;
const inScope = SCOPE[scope] || SCOPE.all;
const key = (en, id) => crypto.createHash('sha1').update(en + '\u0000' + id).digest('hex').slice(0, 8);

const seen = new Map();
function walk(o, p) {
  if (Array.isArray(o)) return o.forEach((v, i) => walk(v, p + '[' + i + ']'));
  if (!o || typeof o !== 'object') return;
  if (typeof o.en === 'string' && typeof o.id === 'string') {
    const top = p.slice(p.indexOf(':') + 1);
    if (inScope(top) && o.en.trim() && o.en !== o.id) {
      const k = key(o.en, o.id);
      if (!seen.has(k)) seen.set(k, { en: o.en, id: o.id, paths: [] });
      seen.get(k).paths.push(p);
    }
  }
  for (const k of Object.keys(o)) if (k !== 'en' && k !== 'id') walk(o[k], p + (p.endsWith(':') ? '' : '.') + k);
}
C.modules.forEach(m => {
  const want = sel === 'all' || sel === 'module:' + m.num || m.lessons.some(l => l.n === sel);
  if (!want) return;
  if (sel === 'all' || sel === 'module:' + m.num) walk({ title: m.title, overview: m.overview, outcome: m.outcome }, 'M' + m.num + ':');
  m.lessons.forEach(l => { if (sel === 'all' || sel === 'module:' + m.num || l.n === sel) walk(l, 'L' + l.n + ':'); });
});
let words = 0;
for (const [k, v] of seen) {
  words += v.id.split(/\s+/).length;
  console.log('#' + k + (v.paths.length > 1 ? ' x' + v.paths.length : '') + '  ' + v.paths[0]);
  console.log('EN: ' + v.en.replace(/\n/g, '\\n'));
  console.log('ID: ' + v.id.replace(/\n/g, '\\n'));
  console.log('');
}
console.error(seen.size + ' pairs, ' + words + ' Indonesian words');
