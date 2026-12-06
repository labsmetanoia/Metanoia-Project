#!/usr/bin/env node
/* Keeps assets/asset-manifest.json in step with the drawn pictures in assets/lms/spots: one "Owned" row per file,
   rows of files that no longer exist removed. Run after the composers and sections.js.  node scripts/spots/manifest.js */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..', 'prototype'), M = path.join(ROOT, 'assets', 'asset-manifest.json'), DIR = path.join(ROOT, 'assets', 'lms', 'spots');
const man = JSON.parse(fs.readFileSync(M, 'utf8'));
const files = []; (function walk(d) { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.svg$/.test(f)) files.push(path.relative(ROOT, p).split(path.sep).join('/')); } })(DIR);
const have = new Set(files);
const before = man.assets.length;
man.assets = man.assets.filter(a => !/^assets\/lms\/spots\//.test(a.file) || have.has(a.file));
const listed = new Set(man.assets.map(a => a.file));
let added = 0;
files.sort().forEach(f => {
  const bytes = fs.statSync(path.join(ROOT, f)).size;
  const row = listed.has(f) ? man.assets.find(a => a.file === f) : null;
  if (row) { row.bytes = bytes; return; }
  man.assets.push({ file: f, bytes, category: 'illustration', people: 'no', source: 'Metanoia Labs (created in-repo: scripts/spots/build.js)', licence: 'Owned', licence_proof: 'n/a — drawn for this project from the lesson films\' drawing kit', model_release: 'n/a', status: 'documented', notes: 'Lesson slide illustration drawn by scripts/films/talk/kit.js and scripts/films/module/base.js shapes in the product palette. No third-party artwork.' });
  added++;
});
fs.writeFileSync(M, JSON.stringify(man, null, 2) + '\n');
console.log('manifest: ' + files.length + ' drawings listed (' + added + ' added, ' + (before + added - man.assets.length) + ' removed)');
