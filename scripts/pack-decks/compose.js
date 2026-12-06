#!/usr/bin/env node
/* The Pack · Read-first decks → composed slide specs (Lessons 1.2 to 9.5 and 12.1 to 12.19; 1.1 shows the
   supplied image decks). Engine and authored form: scripts/decks/engine.js. The decks are
   authored whole in decks/m01..m09.txt and m12.txt. Run:  node scripts/pack-decks/compose.js  (idempotent) */
'use strict';
require('../decks/engine.js')({
  extend: true,
  key: 'the-pack',
  registry: 'prototype/data/lms/the-pack.js',
  dir: __dirname,
  pool: 'scripts/decks/images.json',
  product: { en: 'The Pack', id: 'The Pack' },
  bg: require('../spots/covers.js').pack
});
