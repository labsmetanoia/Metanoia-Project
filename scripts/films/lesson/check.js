#!/usr/bin/env node
/* Checks every lesson film page before it is rendered: the page builds in both languages without an error
   (every drawing exists, every piece is placed), it has subtitle cues, and no text was given in one language
   only. It loads the pages in Chromium without rendering frames, about a second a page.
     node scripts/films/lesson/check.js [page …]                                                            */
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const HERE = __dirname;
const pages = process.argv.slice(2).length ? process.argv.slice(2).map(p => path.resolve(p)) : fs.readdirSync(HERE).filter(f => /-\d+-\d+\.html$/.test(f)).sort().map(f => path.join(HERE, f));
(async () => {
  const br = await chromium.launch(); let bad = 0, secs = 0;
  for (const p of pages) {
    const errs = [], src = fs.readFileSync(p, 'utf8');
    for (const m of src.matchAll(/\['((?:[^'\\]|\\.)*)'\s*\]/g)) errs.push('one language only: ' + m[1].slice(0, 40));
    for (const lang of ['en', 'id']) {
      const pg = await br.newPage(); pg.on('pageerror', e => errs.push(lang + ': ' + String(e.message).slice(0, 140)));
      await pg.goto('file://' + p + '?lang=' + lang);
      const ok = await pg.waitForFunction('window.READY === true', null, { timeout: 8000 }).then(() => true, () => false);
      if (!ok) errs.push(lang + ': did not finish building');
      else { const f = await pg.evaluate(() => ({ n: (window.FILM.cues || []).length, s: window.FILM.seconds })); if (!f.n) errs.push(lang + ': no subtitle cues'); if (lang === 'id') secs += f.s; }
      await pg.close();
    }
    if (errs.length) { bad++; console.log(path.basename(p) + ': ' + errs.join(' | ')); }
  }
  await br.close();
  console.log(pages.length + ' film pages checked, ' + bad + ' with problems, ' + Math.round(secs / 60) + ' minutes of film');
  process.exit(bad ? 1 : 0);
})();
