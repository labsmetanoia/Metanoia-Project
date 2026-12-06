#!/usr/bin/env node
/* Shows and patches the Indonesian half of the authored deck sources (the "en || id" lines of
   scripts/{pack,route}-decks/decks/*.txt and scripts/rope-decks/enrich/*.txt, and the "en"/"id" pairs of
   scripts/rope-decks/story/*.json). The English is never touched.
     node scripts/i18n/deckpatch.js show <file> [from] [to]     numbered pairs, compact
     node scripts/i18n/deckpatch.js apply <patch.txt>           apply; refuses a line whose English changed
   Patch format, one block per line to change:
     @<file>:<line> <first 24 characters of the English>
     <the new Indonesian>
   A block written "@:<line>" uses the file of the block before it.                                                                                   */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const [cmd, a1, a2, a3] = process.argv.slice(2);
const parse = ln => { let m = /^(\w+):\s(.*?)\s\|\|\s(.*)$/.exec(ln); if (m) return { kind: 'txt', key: m[1], en: m[2], id: m[3] }; m = /^(.*"en":\s*")((?:[^"\\]|\\.)*)(",\s*"id":\s*")((?:[^"\\]|\\.)*)(".*)$/.exec(ln); if (m) return { kind: 'json', pre: m[1], en: m[2], mid: m[3], id: m[4], post: m[5] }; return null; };
if (cmd === 'show') {
  const f = path.resolve(ROOT, a1), lines = fs.readFileSync(f, 'utf8').split('\n'), from = +(a2 || 1), to = +(a3 || lines.length);
  for (let i = from - 1; i < Math.min(to, lines.length); i++) {
    const ln = lines[i]; if (/^@/.test(ln)) { console.log(ln); continue; }
    const p = parse(ln); if (!p || p.en === p.id && /^[A-Z0-9 ·:+\-\/%.,()]+$/.test(p.en)) continue;
    console.log((i + 1) + ' ' + (p.key || '') + '| ' + p.en + '\n    = ' + p.id);
  }
} else if (cmd === 'apply') {
  const blocks = fs.readFileSync(a1, 'utf8').split(/\n(?=@)/).map(b => b.trim()).filter(Boolean);
  const byFile = {}; let bad = 0, done = 0, last = '';
  for (const b of blocks) {
    const m = /^@(\S*):(\d+)\s?(.*)\n([\s\S]+)$/.exec(b); if (!m) { console.log('unreadable block: ' + b.slice(0, 60)); bad++; continue; }
    if (m[1]) last = m[1]; else m[1] = last;
    (byFile[m[1]] = byFile[m[1]] || []).push({ line: +m[2], start: m[3].trim(), id: m[4].trim().replace(/\n+/g, ' ') });
  }
  for (const rel of Object.keys(byFile)) {
    const f = path.resolve(ROOT, rel), lines = fs.readFileSync(f, 'utf8').split('\n');
    for (const p of byFile[rel]) {
      const ln = lines[p.line - 1], q = ln && parse(ln);
      if (!q) { console.log(rel + ':' + p.line + ': not a pair'); bad++; continue; }
      if (p.start && q.en.slice(0, p.start.length) !== p.start) { console.log(rel + ':' + p.line + ': English does not start with "' + p.start + '"'); bad++; continue; }
      const id = q.kind === 'json' ? p.id.replace(/\\?"/g, '\\"') : p.id;
      lines[p.line - 1] = q.kind === 'txt' ? q.key + ': ' + q.en + ' || ' + id : q.pre + q.en + q.mid + id + q.post;
      done++;
    }
    fs.writeFileSync(f, lines.join('\n'));
  }
  console.log(done + ' lines rewritten' + (bad ? ', ' + bad + ' refused' : ''));
  process.exit(bad ? 1 : 0);
} else { console.log('usage: deckpatch.js show <file> [from] [to] | apply <patch>'); process.exit(2); }
