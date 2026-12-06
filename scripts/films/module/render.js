#!/usr/bin/env node
/* Renders a module film (scripts/films/module/<film>.html) in English and Bahasa Indonesia.
     node scripts/films/module/render.js <page.html> [--lang en,id] [--out dir] [--stills t1,t2,… | beats] [--fps 24] [--crf 27] [--abr 128k]
   Writes to prototype/assets/lms/films/ (or --out):
     <id>-<lang>.mp4          1280 x 720, H.264 with AAC sound
     <id>-<lang>.vtt          the spoken lines of the film, for subtitles
     <id>-<lang>-poster.jpg   the frame at the film's poster time
     <id>-script.md           the lines in both languages and the source note
   The page exposes render(t), DUR and FILM (cues for the sound and the subtitles); every frame is
   drawn by setting the time, so the result is the same on every run. The music and the effects
   are computed by ../collage/audio.py from the film's own timeline. */
const { chromium } = require('playwright'); const { spawn, execFileSync } = require('child_process'); const path = require('path'); const fs = require('fs'); const os = require('os');
const args = process.argv.slice(2); const flag = n => { const i = args.indexOf('--' + n); return i === -1 ? null : args.splice(i, 2)[1]; };
const stills = flag('stills'), fps = +(flag('fps') || 24), crf = flag('crf') || '27', abr = flag('abr') || '128k', langs = (flag('lang') || 'en,id').split(',');
const ROOT = path.resolve(__dirname, '..', '..', '..'), OUT = path.resolve(flag('out') || path.join(ROOT, 'prototype', 'assets', 'lms', 'films')); const [page] = args;
if (!page) { console.error('usage: render.js <page.html> [--lang en,id] [--out dir] [--stills t1,t2]'); process.exit(2); }
const stamp = s => { const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000), sec = Math.floor(ms % 60000 / 1000); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`; };
const STYLE = { pack: 'kit', rope: 'room', route: 'ascent' };
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mfilm-'));
  const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 }); const scripts = {}; let meta = null;
  for (const lang of langs) {
    const p = await ctx.newPage(); p.on('pageerror', e => { console.error('PAGE ERROR', String(e)); process.exit(1); });
    await p.goto('file://' + path.resolve(page) + '?lang=' + lang); await p.waitForFunction('window.READY === true');
    const F = await p.evaluate('window.FILM'); meta = F.meta; const base = path.join(OUT, `${meta.id}-${lang}`);
    if (stills) { for (const t of (stills === 'beats' ? F.ends : stills.split(','))) { await p.evaluate(x => window.render(x), +t); await p.screenshot({ path: `${base}-${(+t).toFixed(1).padStart(5, '0')}.png` }); } await p.close(); continue; }
    /* sound: each film takes its key and tempo from its module, and its band from its product */
    const cues = path.join(TMP, lang + '.json'), wav = path.join(TMP, lang + '.wav'); fs.writeFileSync(cues, JSON.stringify(F));
    const key = ((meta.module * 3 + meta.id.length) % 7) - 3, bpm = (meta.look === 'rope' ? 88 : meta.look === 'route' ? 96 : 108) + (meta.module % 4) * 3;
    execFileSync('python3', [path.join(__dirname, '..', 'collage', 'audio.py'), cues, wav, String(key), String(bpm), STYLE[meta.look] || 'map'], { stdio: ['ignore', 'ignore', 'inherit'] });
    const n = Math.ceil(F.seconds * fps), posterAt = Math.round((meta.poster || 3) * fps), t0 = Date.now();
    const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-i', wav, '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', crf, '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', abr, '-shortest', '-movflags', '+faststart', base + '.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
    const closed = new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg exited ' + c)))));
    for (let i = 0; i < n; i++) {
      await p.evaluate(x => window.render(x), i / fps); const buf = await p.screenshot({ type: 'jpeg', quality: 94 });
      if (i === posterAt) fs.writeFileSync(base + '-poster.jpg', buf);
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    }
    ff.stdin.end(); await closed; await p.close();
    fs.writeFileSync(base + '.vtt', 'WEBVTT\n\n' + F.cues.map((c, i) => `${i + 1}\n${stamp(c.start)} --> ${stamp(c.end)}\n${c.text}\n`).join('\n'));
    scripts[lang] = F; console.log(`${path.basename(base)}.mp4  ${F.seconds.toFixed(1)} s  ${(fs.statSync(base + '.mp4').size / 1048576).toFixed(1)} MB  in ${Math.round((Date.now() - t0) / 1000)} s`);
  }
  await br.close(); if (stills) return;
  const fromVtt = lang => { try { const cues = fs.readFileSync(path.join(OUT, `${meta.id}-${lang}.vtt`), 'utf8').split(/\n\n+/).map(b => /(\d\d):(\d\d):(\d\d)\.(\d+) --> (\d\d):(\d\d):(\d\d)\.(\d+)\n([\s\S]+)/.exec(b)).filter(Boolean).map(m => ({ start: +m[1] * 3600 + +m[2] * 60 + +m[3] + +m[4] / 1000, text: m[9].trim() })); return cues.length ? { cues, seconds: cues[cues.length - 1].start } : null; } catch (e) { return null; } };
  const title = l => { const t = meta.title; return Array.isArray(t) ? (l === 'id' ? t[1] : t[0]) : t; };
  let md = `# ${title('en')}\n\nFilm \`${meta.id}\` · ${meta.product.replace(/\b(\w)(\w*)/g, (m, a, b) => a + b.toLowerCase())} module ${meta.module} · original illustrated film with music and sound effects\n\n**Source note.** Written for this module from its own lessons. The story, the people and the setting are invented by Metanoia Labs. Every picture is drawn by scripts/films/talk/kit.js and scripts/films/module/base.js; the music and the sound effects are synthesised by scripts/films/collage/audio.py. No third-party script, footage, picture, voice or sound.\n`;
  for (const lang of ['en', 'id']) { const sc = scripts[lang] || fromVtt(lang); if (!sc) continue; md += `\n## ${lang === 'id' ? 'Bahasa Indonesia' : 'English'}\n\n` + sc.cues.map(c => `- \`${stamp(c.start).slice(3, 8)}\` ${c.text}`).join('\n') + '\n'; }
  fs.writeFileSync(path.join(OUT, `${meta.id}-script.md`), md);
})().catch(e => { console.error(e); process.exit(1); });
