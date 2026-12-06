#!/usr/bin/env node
/* Looks at the picture of every lesson and module film before it is rendered: at the end of every beat, in both
   languages, every visible text is measured. Fails when a text runs off the frame, sits in the band kept for
   the subtitles, is drawn very small, or lies over another text. (The closing card is drawn over the pulled-back
   journey on purpose, so the last beat is not compared.) About two minutes for all films.
     node scripts/films/lesson/frame-check.js [name prefix, e.g. route-9]                                     */
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const dirs = [__dirname, path.join(__dirname, '..', 'module')];
const pages = []; dirs.forEach(d => fs.readdirSync(d).filter(f => /^(pack|rope|route)-[\d-]+\.html$/.test(f)).sort().forEach(f => pages.push(path.join(d, f))));
const only = process.argv[2];
(async () => {
  const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 1280, height: 720 } }); const out = [];
  for (const p of pages) {
    if (only && !path.basename(p).startsWith(only)) continue;
    for (const lang of ['en', 'id']) {
      const pg = await ctx.newPage(); await pg.goto('file://' + p + '?lang=' + lang); await pg.waitForFunction('window.READY === true', null, { timeout: 15000 });
      const ends = await pg.evaluate(() => window.FILM.ends);
      for (let k = 0; k < ends.length - 1; k++) {   // the last entry is the closing card over the pulled-back journey
        const t = Math.max(0, ends[k] - 0.6);
        const r = await pg.evaluate(t => {
          window.render(t);
          const vis = el => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentNode) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= parseFloat(cs.opacity === '' ? 1 : cs.opacity); const a = e.getAttribute && e.getAttribute('opacity'); if (a != null && a !== '') o *= parseFloat(a); } return o; };
          const items = [];
          document.querySelectorAll('#wrap text, #wrap .cap, #wrap [data-cap], #wrap foreignObject *').forEach(el => {
            const s = (el.textContent || '').trim(); if (!s || el.children.length) return;
            if (vis(el) < 0.45) return; const b = el.getBoundingClientRect(); if (b.width < 2 || b.height < 2) return;
            if (b.right < 0 || b.left > 1280 || b.bottom < 0 || b.top > 720) return;
            items.push({ s: s.slice(0, 40), l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom), fs: parseFloat(getComputedStyle(el).fontSize) || 0 });
          });
          return items;
        }, t);
        const bad = [];
        r.forEach(x => {
          if (x.l < 6 || x.r > 1274) bad.push(['off the side', x]);
          if (x.t < 4 || x.b > 716) bad.push(['off top/bottom', x]);
          if (x.b > 585 && x.t > 150 && x.fs >= 15) bad.push(['in the subtitle band', x]);
          if (x.fs >= 13 && (x.b - x.t) < 11) bad.push(['rendered very small', x]);
        });
        for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) {
          const a = r[i], c = r[j]; const w = Math.min(a.r, c.r) - Math.max(a.l, c.l), h = Math.min(a.b, c.b) - Math.max(a.t, c.t);
          if (w > 14 && h > 10 && !(a.fs === c.fs && h < 0.62 * Math.min(a.b - a.t, c.b - c.t)) && w * h > 0.3 * Math.min((a.r - a.l) * (a.b - a.t), (c.r - c.l) * (c.b - c.t))) bad.push(['text over text', a, c]);
        }
        bad.forEach(b => out.push({ page: path.basename(p, '.html'), lang, beat: k + 1, t, kind: b[0], a: b[1], c: b[2] }));
      }
      await pg.close();
    }
  }
  await br.close();
  const byKind = {}; out.forEach(o => { byKind[o.kind.replace(/ \d+px/, '')] = (byKind[o.kind.replace(/ \d+px/, '')] || 0) + 1; });
  console.log(pages.length, 'pages;', out.length, 'flags', JSON.stringify(byKind));
  const pagesBad = {}; out.forEach(o => { pagesBad[o.page] = (pagesBad[o.page] || 0) + 1; }); console.log(Object.keys(pagesBad).length, 'pages flagged');
  /* a name tag under a figure may touch the top of the subtitle band; anything else fails the check */
  const real = out.filter(o => !(o.kind === 'in the subtitle band' && o.a.b <= 590));
  real.slice(0, 40).forEach(o => console.log(' ', o.page, o.lang, 'beat ' + o.beat, o.kind + ':', JSON.stringify(o.a.s), o.c ? '× ' + JSON.stringify(o.c.s) : ''));
  if (real.length) process.exit(1);
})();
