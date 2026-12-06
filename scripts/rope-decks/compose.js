#!/usr/bin/env node
/* The Rope · Read-first decks → composed slide specs.
   Engine and authored form: scripts/decks/engine.js. Inputs in this folder:
   story/*.json (action titles, layouts), enrich/*.txt (emphasis, descriptions,
   labels, icons). Run:  node scripts/rope-decks/compose.js  (idempotent) */
'use strict';
require('../decks/engine.js')({
  extend: true,
  key: 'the-rope',
  registry: 'prototype/data/lms/the-rope.js',
  dir: __dirname,
  pool: 'scripts/decks/images.json',
  bg: require('../spots/covers.js').rope
});
