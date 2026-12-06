#!/usr/bin/env node
/* The Rope · Interview Specialist — import recorded interviewer footage.
 *
 *   node scripts/rope/import-clips.js <folder>            transcode and register
 *   node scripts/rope/import-clips.js <folder> --dry-run  list what would happen
 *
 * <folder> holds the recordings as <persona>/<lang>/<file>, with the file names from the kit's
 * scripts (docs/rope-video/scripts/<persona>-<lang>.csv), e.g. hr/en/q-hr01.mov, plus an optional
 * silent listening loop <persona>/idle.mov. Any common video format works.
 * Each recording is transcoded with ffmpeg to a web clip (H.264, 1280×720, 25 fps, AAC, fast start,
 * loudness-normalised) under prototype/assets/lms/interviewers/<persona>/<lang>/, which the media
 * workflow publishes to the media host like the lesson films, and the clips block of
 * prototype/data/rope/media.js is rewritten so the player uses them. Lines without a clip are still
 * read by the voice. Only footage of people who signed the release in docs/rope-video/README.md
 * may be imported. */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const src = process.argv[2], dry = process.argv.includes('--dry-run');
if (!src || !fs.existsSync(src)) { console.error('usage: node scripts/rope/import-clips.js <folder> [--dry-run]'); process.exit(2); }
const OUT = path.join(ROOT, 'prototype', 'assets', 'lms', 'interviewers'), MEDIA = path.join(ROOT, 'prototype', 'data', 'rope', 'media.js');
const URL_BASE = '../../assets/lms/interviewers/';
const VIDEO = /\.(mov|mp4|m4v|mkv|webm|avi|mts)$/i;
function readCsv(f) {
  const rows = {}; if (!fs.existsSync(f)) return rows;
  fs.readFileSync(f, 'utf8').replace(/^﻿/, '').split('\n').slice(1).forEach(line => {
    if (!line.trim()) return; const cells = []; let cur = '', q = false;
    for (let i = 0; i < line.length; i++) { const c = line[i]; if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; } else if (c === '"') q = true; else if (c === ',') { cells.push(cur); cur = ''; } else cur += c; }
    cells.push(cur); rows[cells[1].replace(/\.mp4$/, '')] = { key: cells[0], text: cells[3] };
  });
  return rows;
}
function encode(inp, out, loop) {
  const args = ['-y', '-loglevel', 'error', '-i', inp, '-vf', 'scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=25', '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];
  if (loop) args.push('-an'); else args.push('-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '96k', '-ac', '1');
  args.push(out);
  execFileSync('ffmpeg', args, { stdio: 'inherit' });
}
const text = fs.readFileSync(MEDIA, 'utf8');
const m = text.match(/\/\* clips:begin[^\n]*\n([\s\S]*?)\n\s*\/\* clips:end \*\//);
if (!m) { console.error('media.js has no clips markers'); process.exit(1); }
const recorded = JSON.parse('{' + m[1].trim().replace(/,\s*$/, '') + '}').recorded || {};
let n = 0, skipped = [];
for (const persona of fs.readdirSync(src)) {
  const pdir = path.join(src, persona); if (!fs.statSync(pdir).isDirectory()) continue;
  const rec = recorded[persona] = recorded[persona] || { clips: {} };
  for (const f of fs.readdirSync(pdir)) {
    const full = path.join(pdir, f);
    if (/^idle\./i.test(f) && VIDEO.test(f)) {
      const out = path.join(OUT, persona, 'idle.mp4'); n++;
      console.log((dry ? 'would encode ' : 'encode ') + full + ' → ' + path.relative(ROOT, out));
      if (!dry) { fs.mkdirSync(path.dirname(out), { recursive: true }); encode(full, out, true); }
      rec.idle = { src: [URL_BASE + persona + '/idle.mp4'] }; continue;
    }
    if (!fs.statSync(full).isDirectory() || !/^(en|id)$/.test(f)) continue;
    const lang = f, script = readCsv(path.join(ROOT, 'docs', 'rope-video', 'scripts', persona + '-' + lang + '.csv'));
    for (const clip of fs.readdirSync(full)) {
      if (!VIDEO.test(clip)) continue;
      const base = clip.replace(VIDEO, ''), row = script[base];
      if (!row) { skipped.push(path.join(persona, lang, clip) + ' (not in the script)'); continue; }
      const out = path.join(OUT, persona, lang, base + '.mp4'); n++;
      console.log((dry ? 'would encode ' : 'encode ') + path.join(persona, lang, clip) + ' → ' + row.key);
      if (!dry) { fs.mkdirSync(path.dirname(out), { recursive: true }); encode(path.join(full, clip), out, false); }
      const c = rec.clips[row.key] = rec.clips[row.key] || {};
      c[lang] = { src: [URL_BASE + persona + '/' + lang + '/' + base + '.mp4'], text: row.text };
    }
  }
}
if (skipped.length) console.log('skipped:\n  ' + skipped.join('\n  '));
if (!dry) {
  const block = '"recorded": ' + JSON.stringify(recorded, null, 2).replace(/\n/g, '\n  ') + ',';
  fs.writeFileSync(MEDIA, text.replace(m[1], '  ' + block));
  console.log(n + ' clip(s) imported; media.js updated. Add the new files to assets/asset-manifest.json with the signed release, then commit.');
} else console.log(n + ' clip(s) would be imported.');
