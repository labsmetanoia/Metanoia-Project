/* Writes the life-skills modules (6 and 7) into The Map: the lesson registry, the module assessments.
   Idempotent: modules 6 and 7 are replaced whole each run; nothing else in either file changes. (They were first
   published as 7 and 8, after the bonus module; the bonus module, Virtual Job Simulations, is now Module 8.)

     node scripts/lessons/life-skills/apply.js          writes
     node scripts/lessons/life-skills/apply.js --check  exits 1 if the files are not up to date

   The authored source is this folder: modules.js (module titles), 6-1.js … 7-3.js (one lesson each),
   assess.js (the module assessments). Films are rendered from scripts/films/collage/specs/the-map-6-*.json
   and the-map-7-*.json; a lesson names its film and length, and this script refuses a film that is missing
   (--no-films writes the lessons before the films exist). Each film file also gets its row in the asset
   licence manifest, in the words the other lesson films of The Map use. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const check = process.argv.includes('--check');
const REG = path.join(ROOT, 'prototype/data/lms/the-map.js'), ASSESS = path.join(ROOT, 'prototype/data/assess/the-map.js');
const MODULES = require('./modules.js'), BANK = require('./assess.js');
const NUMS = MODULES.map(m => m.num);
const MANIFEST = path.join(ROOT, 'prototype/assets/asset-manifest.json'), noFilms = process.argv.includes('--no-films');

function rewrite(file, marker, key, change) {
  const src = fs.readFileSync(file, 'utf8'), i = src.indexOf(marker);
  if (i < 0) throw new Error('marker not found in ' + file);
  global.window = {}; delete require.cache[file]; require(file);
  const obj = global.window[key]['the-map'];
  change(obj);
  const out = src.slice(0, i + marker.length) + JSON.stringify(obj, null, 1) + src.slice(src.lastIndexOf('}') + 1);
  if (out === src) return false;
  if (!check) fs.writeFileSync(file, out);
  return true;
}

/* A knowledge check shows its options in the order written, and an author tends to write the right one second.
   So the right answer of each check is moved to a set position, different from one question to the next. */
const SPOTS = [2, 0, 3, 1, 0, 2, 1, 3];
let spot = 0;
function spread(lesson) {
  const checks = (lesson.checks || []).map(c => {
    const to = SPOTS[spot++ % SPOTS.length] % c.options.length, options = c.options.slice();
    [options[to], options[c.correct]] = [options[c.correct], options[to]];
    return Object.assign({}, c, { options, correct: to });
  });
  return Object.assign({}, lesson, { checks });
}

const problems = [], filmGaps = [], filmFiles = [];
const modules = MODULES.map(m => {
  const lessons = m.lessons.map(f => require('./' + f)).map(spread);
  for (const l of lessons) {
    if (String(l.n).split('.')[0] !== String(m.num)) problems.push(`${l.n} is not in module ${m.num}`);
    for (const v of l.videos || []) for (const lang of ['en', 'id']) for (const k of ['src', 'poster', 'captions']) {
      const f = path.join(ROOT, 'prototype/products/the-map', v[k][lang]);
      if (!fs.existsSync(f)) filmGaps.push(`${l.n}: film file missing: ${path.relative(ROOT, f)}`);
      else filmFiles.push({ file: path.relative(path.join(ROOT, 'prototype'), f), bytes: fs.statSync(f).size, lang, kind: k, spec: 'the-map-' + String(l.n).replace('.', '-') });
    }
    for (const c of l.checks || []) if (!(c.correct >= 0 && c.correct < c.options.length)) problems.push(`${l.n}: a check has no valid answer`);
  }
  return Object.assign({}, m.meta, { num: m.num, lessons });
});
for (const n of NUMS) {
  const b = BANK[String(n)];
  if (!b) { problems.push('no assessment for module ' + n); continue; }
  for (const q of b.mcq) if (!(q.correct >= 0 && q.correct < q.opts.length)) problems.push(`assessment ${n}: a question has no valid answer`);
}
if (!noFilms) problems.push(...filmGaps);
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }

/* the asset licence manifest: one row per film file, kept beside the other films of The Map */
function manifestRows() {
  const src = fs.readFileSync(MANIFEST, 'utf8'), man = JSON.parse(src);
  const DRAWN = 'Drawn by scripts/films/collage/engine.html from shapes and open-licence fonts (Playfair Display, Caveat, Roboto Condensed, JetBrains Mono).';
  const rows = filmFiles.map(f => {
    const L = f.lang === 'en' ? 'English' : 'Bahasa Indonesia', id = path.basename(f.file).replace(/-(en|id)(-poster)?\.(mp4|vtt|jpg)$/, '');
    const notes = f.kind === 'src' ? `Lesson film, ${L}, with music and sound effects. ${DRAWN} Music and effects synthesised by scripts/films/collage/audio.py (no samples). No third-party script, footage, picture, voice or sound.`
      : f.kind === 'poster' ? `The title card of the film, for the player, ${L}. ${DRAWN} No third-party script, footage, picture or sound.`
      : `The script lines of the film with their times, ${L}. Written for this lesson.`;
    return { file: f.file, bytes: f.bytes, category: f.kind === 'src' ? 'video' : 'own-artwork', people: 'no',
      source: `Metanoia Labs (created in-repo: scripts/films/collage/render.js from scripts/films/collage/specs/${f.spec}.json)`,
      licence: 'Owned', licence_proof: `n/a — written, drawn, scored and rendered for this project; see ${id}-script.md`, model_release: 'n/a', status: 'documented', notes };
  }).sort((x, y) => x.file < y.file ? -1 : 1);
  const mine = new Set(rows.map(r => r.file));
  /* a row for a film of these modules whose file is gone (a film renamed with its lesson) goes with the file */
  const gone = r => /^assets\/lms\/films\/map-[6-9]-\d/.test(r.file) && !fs.existsSync(path.join(ROOT, 'prototype', r.file));
  const rest = man.assets.filter(r => !mine.has(r.file) && !gone(r));
  let at = -1; rest.forEach((r, i) => { if (/^assets\/lms\/films\/map-/.test(r.file)) at = i; });
  man.assets = rest.slice(0, at + 1).concat(rows, rest.slice(at + 1));
  const out = JSON.stringify(man, null, 2) + '\n';
  if (out === src) return false;
  if (!check) fs.writeFileSync(MANIFEST, out);
  return true;
}

const a = rewrite(REG, "window.MT_LMS['the-map'] = ", 'MT_LMS', reg => {
  reg.modules = reg.modules.filter(m => !NUMS.includes(m.num)).concat(modules).sort((x, y) => x.num - y.num);
});
const b = rewrite(ASSESS, "window.MT_ASSESS['the-map'] = ", 'MT_ASSESS', bank => { for (const n of NUMS) bank[String(n)] = BANK[String(n)]; });
const c = manifestRows();
console.log(`registry ${a ? (check ? 'OUT OF DATE' : 'written') : 'up to date'} · assessments ${b ? (check ? 'OUT OF DATE' : 'written') : 'up to date'} · film rows ${c ? (check ? 'OUT OF DATE' : 'written') : 'up to date'} (${filmFiles.length}) · modules ${NUMS.join(', ')} · ${modules.reduce((s, m) => s + m.lessons.length, 0)} lessons`);
if (check && (a || b || c)) process.exit(1);
