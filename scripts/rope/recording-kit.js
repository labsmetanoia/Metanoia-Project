#!/usr/bin/env node
/* The Rope · Interview Specialist — the recording kit's scripts.
 *
 *   node scripts/rope/recording-kit.js            write docs/rope-video/scripts/*.csv
 *   node scripts/rope/recording-kit.js --check    report only (exit 1 when the files are stale)
 *
 * For each interviewer (hr, manager, exec) and language (en, id) it lists every line the interviewer
 * can say, from the live data: the greeting, the bridges between questions, the case briefs, every
 * question of every path and of the question bank, and the farewell. Each row has the clip key the
 * player looks for, the file name to record it under, a priority, and the exact words.
 *   priority 1  greeting, bridges, farewell, and the questions of the paths this interviewer fronts
 *   priority 2  the questions of the other paths (members can switch interviewer)
 *   priority 3  the rest of the question bank (custom sessions)
 * Lines that are not recorded are read by the voice, so the kit can be filmed in stages. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), P = (...a) => path.join(ROOT, 'prototype', ...a);
global.window = {};
['data/rope/questions.js', 'data/rope/questions-v3.js', 'data/rope/paths.js', 'data/rope/paths-more.js'].forEach(f => require(P(f)));
const B = window.MT_ROPE_QBANK, SP = window.MT_ROPE_PATHS;
if (SP.meta && SP.meta.total !== SP.paths.length) { console.log('data/rope/paths.js meta.total is ' + SP.meta.total + ' but there are ' + SP.paths.length + ' paths: update it'); process.exit(1); }
const sim = fs.readFileSync(P('products/the-rope/js/rope-sim.js'), 'utf8');
function literal(name, open, close) {
  const at = sim.indexOf('var ' + name + ' = ' + open);
  if (at < 0) throw new Error('cannot find ' + name + ' in rope-sim.js');
  let i = at + ('var ' + name + ' = ').length, depth = 0;
  for (let j = i; j < sim.length; j++) { const c = sim[j]; if (c === open) depth++; else if (c === close && --depth === 0) return Function('"use strict"; return (' + sim.slice(i, j + 1) + ');')(); }
  throw new Error('unbalanced ' + name);
}
const PERSONAS = literal('PERSONAS', '[', ']'), BRIDGES = literal('BRIDGES', '{', '}');
const bank = {}; B.questions.forEach(q => { bank[q.id] = q; });
/* the warm-up opener and the closing invitation are written in rope-sim.js (framePhases) */
const FRAME = {};
['greet', 'close_qs'].forEach(id => {
  const m = sim.match(new RegExp("id: '" + id + "', phase: '\\w+'[\\s\\S]*?q: (\\{ en: '(?:[^'\\\\]|\\\\.)*', id: '(?:[^'\\\\]|\\\\.)*' \\})"));
  if (!m) throw new Error('cannot find the ' + id + ' line in rope-sim.js');
  FRAME[id] = Function('return (' + m[1] + ');')();
});
const file = key => key.replace(/[:]/g, '-').replace(/[^a-zA-Z0-9_-]/g, '_') + '.mp4';
const csvCell = v => /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);

const outDir = path.join(ROOT, 'docs', 'rope-video', 'scripts');
const check = process.argv.includes('--check');
let stale = 0, summary = [];
for (const per of PERSONAS) {
  for (const lang of ['en', 'id']) {
    const rows = [], seen = new Set();
    const add = (key, pri, text, note) => { if (!text || seen.has(key)) return; seen.add(key); rows.push([key, file(key), pri, text.replace(/\s+/g, ' ').trim(), note || '']); };
    add('greet', 1, per.greet[lang], 'Opening line, said once at the start');
    add('q:greet', 1, FRAME.greet[lang], 'Warm-up, straight after the opening line');
    const br = (BRIDGES[per.id] || BRIDGES.hr)[lang];
    ['good', 'thin', 'any'].forEach(k => (br[k] || []).forEach((t, i) => add('bridge:' + k + ':' + (i + 1), 1, t, k === 'good' ? 'After a strong answer' : k === 'thin' ? 'After a thin answer' : 'Neutral, between questions')));
    const own = SP.paths.filter(p => p.persona === per.id), other = SP.paths.filter(p => p.persona !== per.id);
    const pathQs = (list, pri) => list.forEach(p => {
      (p.cases || []).forEach(cid => { const c = SP.cases[cid]; if (c && c.brief) add('brief:' + cid, pri, c.brief[lang], 'Case brief · ' + p.title.en); });
      (p.sections || []).forEach(s => s.qs.forEach(q => { const qq = q.ref ? bank[q.ref] : q; if (qq && qq.q) add('q:' + (q.ref || q.id), pri, qq.q[lang], p.title.en); }));
    });
    pathQs(own, 1); pathQs(other, 2);
    B.questions.forEach(q => add('q:' + q.id, 3, q.q[lang], 'Question bank · ' + (q.cat || '')));
    add('q:close_qs', 1, FRAME.close_qs[lang], 'The candidate’s questions, near the end');
    add('farewell', 1, per.bye[lang], 'Closing line, said once at the end');
    rows.sort((a, b) => a[2] - b[2]);
    const words = rows.reduce((t, r) => t + r[3].split(/\s+/).length, 0);
    const p1 = rows.filter(r => r[2] === 1);
    const body = '﻿key,file,priority,text,context\n' + rows.map(r => r.map(csvCell).join(',')).join('\n') + '\n';
    const out = path.join(outDir, per.id + '-' + lang + '.csv');
    const cur = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
    if (cur !== body) { stale++; if (!check) { fs.mkdirSync(outDir, { recursive: true }); fs.writeFileSync(out, body); } }
    /* about 2.4 words a second when reading naturally, plus a second of silence either side of each take */
    const mins = n => Math.round((n.reduce((t, r) => t + r[3].split(/\s+/).length, 0) / 2.4 + n.length * 2) / 60);
    summary.push(`${per.id}-${lang}: ${rows.length} lines (${p1.length} priority 1), about ${mins(p1)} min of footage for priority 1 and ${mins(rows)} min for everything`);
  }
}
console.log(summary.join('\n'));
if (check && stale) { console.log(stale + ' script file(s) out of date: run node scripts/rope/recording-kit.js'); process.exit(1); }
