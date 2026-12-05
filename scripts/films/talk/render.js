#!/usr/bin/env node
/* Renders a talk picture (scripts/films/talk/<name>.html) over the sound of a recorded film.
     node scripts/films/talk/render.js <page.html> <film-with-the-sound.mp4> <out.mp4> [--stills t1,t2,…] [--fps 24] [--crf 27]
   The page exposes render(t) and DUR; every frame is drawn by setting the time, so the result is
   the same on every run. The picture is encoded once, at the weight of the other lesson films,
   and the sound is copied from the recorded film without re-encoding. */
const { chromium } = require('playwright'); const { spawn, execFileSync } = require('child_process'); const path = require('path'); const fs = require('fs');
const args = process.argv.slice(2); const flag = n => { const i = args.indexOf('--' + n); return i === -1 ? null : args.splice(i, 2)[1]; };
const stills = flag('stills'), fps = +(flag('fps') || 24), crf = flag('crf') || '27'; const [page, sound, out] = args;
(async () => {
  const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }); const p = await ctx.newPage();
  p.on('pageerror', e => { console.error('PAGE ERROR', String(e)); process.exit(1); });
  await p.goto('file://' + path.resolve(page)); await p.waitForFunction('window.READY === true');
  const dur = await p.evaluate('window.DUR');
  if (stills) { for (const t of stills.split(',')) { await p.evaluate(x => window.render(x), +t); await p.screenshot({ path: `${out}-${(+t).toFixed(1).padStart(6, '0')}.png` }); } await br.close(); return; }
  const n = Math.ceil(dur * fps), tmp = out + '.picture.mp4';
  const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', crf, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < n; i++) {
    await p.evaluate(x => window.render(x), i / fps);
    const buf = await p.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 480 === 0) console.log(`frame ${i}/${n}`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await br.close();
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', tmp, '-i', sound, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-movflags', '+faststart', out]); fs.unlinkSync(tmp);
  console.log('wrote', out);
})();
