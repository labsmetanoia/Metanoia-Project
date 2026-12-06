#!/usr/bin/env node
/* Section pictures of The Pack, The Rope and The Route (the 21:9 picture at the top of a reading
   section) and the module heroes (the module's deck cover, from covers.js). Same rule as the decks: a photograph stays only when the section's own heading and text
   name what it shows (scripts/decks/images.json); otherwise the section gets a drawn strip of its
   own concepts (scripts/spots/build.js banner). Idempotent.  node scripts/spots/sections.js        */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), SPOTS = require('./build.js');
const CAT = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'decks', 'images.json'), 'utf8'));
const tok = s => ' ' + String(s || '').toLowerCase().replace(/<[^>]+>/g, ' ').replace(/[^a-z0-9+\-:/ ]/g, ' ').replace(/\s+/g, ' ') + ' ';
/* words → drawings, first hits win */
const WORDS = [
  [/\b(cv|resume|résumé)\b/, 'cv'], [/\binterview/, 'chair'], [/\b(salary|pay|rupiah|rp|compensation|bonus|thr)\b/, 'coin'], [/\b(saving|savings|budget|emergency fund)\b/, 'wallet'],
  [/\b(invest|investment|return|returns|portfolio)\b/, 'bars'], [/\b(manager|boss|atasan|supervisor)\b/, 'bust'], [/\b(team|colleague|peers|people)\b/, 'people'],
  [/\b(email|message|whatsapp|letter)\b/, 'mail'], [/\b(linkedin|profile|network|networking)\b/, 'network'], [/\b(test|psikotes|tpa|exam|aptitude)\b/, 'stopwatch'],
  [/\b(calendar|week|month|quarter|deadline|date)\b/, 'calendar'], [/\b(goal|target|kpi|objective)\b/, 'target'], [/\b(feedback|ask|question)\b/, 'bubble'],
  [/\b(promotion|promoted|level|grade|ladder)\b/, 'stairs'], [/\b(mentor|sponsor|relationship|trust)\b/, 'handshake'], [/\b(evidence|log|record|proof|document)\b/, 'doc'],
  [/\b(risk|protect|insurance|safety)\b/, 'shield'], [/\b(value|values|integrity)\b/, 'heart'], [/\b(decide|decision|choice|trade-off|weigh)\b/, 'scales'],
  [/\b(story|stories|narrative)\b/, 'book'], [/\b(present|presentation|slides|speak)\b/, 'screen'], [/\b(number|numbers|data|metric|measure)\b/, 'bars'],
  [/\b(ai|chatgpt|model|tool)\b/, 'robot'], [/\b(contract|offer|pkwt|pkwtt)\b/, 'contract'], [/\b(company|organisation|employer|bank)\b/, 'building'],
  [/\b(plan|design|map|route|trajectory|path)\b/, 'signpost'], [/\b(skill|skills|learn|learning)\b/, 'gear'], [/\b(time|hours|minutes)\b/, 'clock'],
  [/\b(idea|insight|lesson)\b/, 'lamp'], [/\b(search|research|find)\b/, 'magnifier'], [/\b(reputation|visible|visibility)\b/, 'megaphone'], [/\b(lead|leader|leadership)\b/, 'flag']
];
function drawings(sec) {
  const t = tok((sec.h && sec.h.en) + ' ' + (sec.body && sec.body.en || '')), out = [];
  if (sec.icon) out.push(SPOTS.drawingFor(sec.icon));
  WORDS.forEach(([re, d]) => { if (out.length < 5 && re.test(t) && out.indexOf(d) < 0) out.push(d); });
  ['lamp', 'doc', 'target', 'calendar', 'gear'].forEach(d => { if (out.length < 5 && out.indexOf(d) < 0) out.push(d); });
  return out;
}
function photoFor(sec) {
  const h = tok(sec.h && sec.h.en), t = tok(sec.body && sec.body.en && sec.body.en.slice(0, 600));
  let best = null, bs = 0;
  CAT.pool.forEach(p => { let s = 0; p.t.forEach(x => { const k = ' ' + x + ' '; if (h.indexOf(k) >= 0) s += 3; else if (t.indexOf(k) >= 0) s += 2; }); if (s > bs) { bs = s; best = p; } });
  return bs >= 5 ? best.f : null;   /* a section photograph must be named in the heading, or twice in the opening text */
}
/* sections drawn for their own story: lesson|heading → drawing */
const OWN = {
  'the-route|1.1|Two people, same desk': (look) => SPOTS.fork(look, 'desk2', ['stairs', 'doc', 'handshake'], ['clock', 'calendar'])
};
let kept = 0, drawn = 0, swapped = 0;
for (const slug of ['the-pack', 'the-rope', 'the-route']) {
  const P = path.join(ROOT, 'prototype', 'data', 'lms', slug + '.js'), look = slug.replace(/^the-/, '');
  global.window = {}; delete require.cache[P]; require(P); const C = window.MT_LMS[slug];
  let src = fs.readFileSync(P, 'utf8');
  /* the section pictures, in file order: each carries imgPos right after img */
  const want = [];
  C.modules.forEach(m => m.lessons.forEach(l => (l.sections || []).forEach(s => { if (s.img) want.push({ n: l.n, s }); })));
  let pos = 0;
  for (const w of want) {
    const re = /"img": "([^"]+)",(\s*)"imgPos": "([^"]*)"/g; re.lastIndex = pos;
    const m = re.exec(src); if (!m || m[1] !== w.s.img) throw new Error(slug + ' ' + w.n + ': section picture out of step (' + (m && m[1]) + ' vs ' + w.s.img + ')');
    const cur = m[1].replace('../../assets/', ''), ph = photoFor(w.s);
    let img, posv = m[3];
    const own = OWN[slug + '|' + w.n + '|' + (w.s.h && w.s.h.en)];
    if (own) { img = own(look); posv = 'center 50%'; drawn++; }
    else if (ph) { img = '../../assets/' + ph; if (ph === cur) kept++; else { swapped++; posv = 'center 40%'; } }
    else { img = SPOTS.banner(look, drawings(w.s)); posv = 'center 55%'; drawn++; }
    const rep = '"img": "' + img + '",' + m[2] + '"imgPos": "' + posv + '"';
    src = src.slice(0, m.index) + rep + src.slice(m.index + m[0].length); pos = m.index + rep.length;
  }
  /* module heroes: the same picture as the module's deck cover */
  const COV = require('./covers.js')[look];
  let hp = 0;
  C.modules.forEach((m, mi) => {
    if (!m.hero) return;
    const re = /"hero": "([^"]+)"/g; re.lastIndex = hp; const mm = re.exec(src);
    if (!mm || mm[1] !== m.hero) throw new Error(slug + ' module ' + (mi + 1) + ': hero out of step');
    const c = COV[mi + 1], img = typeof c === 'string' ? '../../assets/' + c : SPOTS.banner(look, c), rep = '"hero": "' + img + '"';
    src = src.slice(0, mm.index) + rep + src.slice(mm.index + mm[0].length); hp = mm.index + rep.length;
  });
  fs.writeFileSync(P, src);
}
console.log('section pictures: kept', kept, '· replaced by a fitting photograph', swapped, '· drawn', drawn);
