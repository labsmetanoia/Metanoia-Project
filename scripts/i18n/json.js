#!/usr/bin/env node
/**
 * The same editorial pass for a plain JSON file with { en, id } pairs (the film specs in
 * scripts/films/collage/specs).
 *
 *   node scripts/i18n/json.js extract <file.json>             numbered pairs, as extract.js prints them
 *   node scripts/i18n/json.js apply <file.json> <patch.txt>   "#<key>" lines followed by the new Indonesian text
 *
 * A patch may not change the number of *stars* (the gold words on a caption card), tags or arrows.
 */
'use strict';
const fs = require('fs'), crypto = require('crypto');
const [cmd, file, patchFile] = process.argv.slice(2);
if (!cmd || !file) { console.error('usage: json.js extract|apply <file.json> [patch.txt]'); process.exit(2); }
const raw = fs.readFileSync(file, 'utf8'), doc = JSON.parse(raw);
const key = (en, id) => crypto.createHash('sha1').update(en + '\u0000' + id).digest('hex').slice(0, 8);
const marks = s => (s.match(/<\/?[a-z][^>]*>|\*|→/g) || []).sort().join('');
const pairs = [];
(function walk(o, p) {
  if (Array.isArray(o)) return o.forEach((v, i) => walk(v, p + '[' + i + ']'));
  if (!o || typeof o !== 'object') return;
  if (typeof o.en === 'string' && typeof o.id === 'string') pairs.push({ o, p });
  for (const k of Object.keys(o)) if (k !== 'en' && k !== 'id') walk(o[k], p ? p + '.' + k : k);
})(doc, '');
if (cmd === 'extract') {
  for (const { o, p } of pairs) if (o.en !== o.id) console.log('#' + key(o.en, o.id) + '  ' + p + '\nEN: ' + o.en + '\nID: ' + o.id + '\n');
  process.exit(0);
}
const patch = new Map(); let cur = null;
for (const line of fs.readFileSync(patchFile, 'utf8').split('\n')) {
  const m = /^#([0-9a-f]{8})\b/.exec(line);
  if (m) { cur = m[1]; patch.set(cur, []); } else if (cur && line.trim()) patch.get(cur).push(line); else cur = null;
}
const used = new Set(), bad = []; let changed = 0;
for (const { o } of pairs) {
  const k = key(o.en, o.id); if (!patch.has(k)) continue;
  const next = patch.get(k).join(' ').trim(); used.add(k);
  if (!next) bad.push(k + ' is empty'); else if (marks(next) !== marks(o.id)) bad.push(k + ' marks differ: ' + o.id + ' → ' + next); else if (next !== o.id) { o.id = next; changed++; }
}
const missing = [...patch.keys()].filter(k => !used.has(k));
if (missing.length) console.error('not found: ' + missing.join(' '));
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
const indent = (/^\{\n( +)"/.exec(raw) || [0, ' '])[1].length;
fs.writeFileSync(file, JSON.stringify(doc, null, indent) + (raw.endsWith('\n') ? '\n' : ''));
console.error(patch.size + ' entries, ' + changed + ' strings changed');
process.exit(missing.length ? 1 : 0);
