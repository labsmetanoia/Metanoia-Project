#!/usr/bin/env node
/* The Route · Read-first decks → composed slide specs.
   Engine and authored form: scripts/decks/engine.js. The decks are authored
   whole in decks/m01..m09.txt (action title, emphasis, subtitle, items or two
   columns, key takeaway). Run:  node scripts/route-decks/compose.js  (idempotent) */
'use strict';
require('../decks/engine.js')({
  extend: true,
  key: 'the-route',
  registry: 'prototype/data/lms/the-route.js',
  dir: __dirname,
  pool: 'scripts/decks/images.json',
  product: { en: 'The Route', id: 'The Route' },
  bg: require('../spots/covers.js').route
});
