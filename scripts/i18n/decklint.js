#!/usr/bin/env node
/* Indonesian quality lint for the authored deck sources of The Pack, The Rope and The Route
   (scripts/{pack,route}-decks/decks/*.txt, scripts/rope-decks/{story,enrich}/*). Flags lines that are likely
   to read as translation: meaning lost (the Indonesian far shorter than the English), English left in, long
   sentences, and the constructions docs/EDITORIAL-ID.md rules out. Prints a count per rule, or the lines.
     node scripts/i18n/decklint.js [--list rule] [--file path]                                             */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const files = [];
['pack-decks/decks', 'route-decks/decks', 'rope-decks/enrich', 'rope-decks/story'].forEach(d => { const D = path.join(ROOT, d); if (fs.existsSync(D)) fs.readdirSync(D).filter(f => /\.(txt|json)$/.test(f)).sort().forEach(f => files.push(path.join(D, f))); });
const RULES = {
  short: (en, id) => en.length > 60 && id.length < en.length * 0.55,
  same: (en, id) => en.length > 12 && en === id && !/^[A-Z0-9 ·:+\-\/%.,()]+$/.test(en),
  long: (en, id) => id.split(/[.!?;:]\s/).some(s => s.split(/\s+/).length > 30),
  yangmana: (en, id) => /\byang mana\b|\bdi mana\s+(?:kamu|ia|dia|mereka|kita|saya|orang)\b/i.test(id),
  melakukan: (en, id) => /\bmelakukan\s+(?:pe|peng|pem|pen|per)\w+an\b/i.test(id),
  adalahtentang: (en, id) => /\badalah tentang\b|\bdalam rangka\b|\bmerupakan\b/i.test(id),
  tak: (en, id) => /\btak\b/i.test(id),
  anda: (en, id) => /\bAnda\b/.test(id) && !/[“"]/.test(id),
  pekan: (en, id) => /\bpekan\b/i.test(id) && !/akhir pekan/i.test(id),
  secara: (en, id) => (id.match(/\bsecara\b/gi) || []).length >= 2,
  english: (en, id) => { const w = (id.match(/\b(the|and|with|for|your|you|of|to|is|are|not|this|that|which)\b/g) || []).length; return w >= 2; },
  alih: (en, id) => /\balih-alih\b/i.test(id)
};
const pairs = [];
for (const f of files) {
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  lines.forEach((ln, i) => {
    let en, id;
    const m = /^(\w+):\s(.*?)\s\|\|\s(.*)$/.exec(ln);
    if (m) { en = m[2]; id = m[3]; }
    else { const j = /"en":\s*"((?:[^"\\]|\\.)*)",\s*"id":\s*"((?:[^"\\]|\\.)*)"/.exec(ln); if (j) { en = j[1]; id = j[2]; } }
    if (en !== undefined) pairs.push({ f: path.relative(ROOT, f), line: i + 1, key: m ? m[1] : 'json', en, id });
  });
}
const args = process.argv.slice(2), list = args.indexOf('--list') >= 0 ? args[args.indexOf('--list') + 1] : null, only = args.indexOf('--file') >= 0 ? args[args.indexOf('--file') + 1] : null;
const counts = {}; let flagged = 0;
for (const p of pairs) {
  if (only && p.f.indexOf(only) < 0) continue;
  const hit = Object.keys(RULES).filter(r => RULES[r](p.en, p.id));
  if (hit.length) flagged++;
  hit.forEach(r => { counts[r] = (counts[r] || 0) + 1; if (list === r || list === 'all') console.log(p.f + ':' + p.line + ' [' + hit.join(',') + ']\n  EN: ' + p.en + '\n  ID: ' + p.id); });
}
if (!list) { console.log(pairs.length + ' pairs, ' + flagged + ' flagged'); console.log(JSON.stringify(counts)); }
