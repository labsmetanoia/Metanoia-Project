/* Renders the social kit into marketing/social/out/ (not committed: run this to rebuild it).
 *
 *   node marketing/social/build.js                 everything
 *   node marketing/social/build.js posts           the carousels only   (also: profile, reels)
 *   node marketing/social/build.js posts t1-ats    one post
 *   ALL_PNG=1 …                                    also writes every LinkedIn slide as a picture (the document post needs only the PDF)
 *
 * Needs Playwright with Chromium; the reels also need ffmpeg and, once, a TrueType copy of the caption font:
 *   pip install fonttools brotli   (the build converts prototype/assets/fonts/inter-600 itself)
 *
 * out/instagram/<week>-<series>-<slug>/01.png …  + caption.txt      1080 × 1350, Indonesian
 * out/linkedin/<week>-<series>-<slug>/<slug>.pdf + 01.png + post.txt  the same slides in English, as a document post
 * out/reels/<week>-<film>.mp4 + cover.png + caption.txt             1080 × 1920
 * out/profile/…                                                     avatars, LinkedIn banner, highlight covers
 * out/manifest.json                                                 everything above, for the gallery page
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = (() => { try { return require('playwright-core'); } catch (e) { return require('playwright'); } })();
const K = require('./kit.js');
const M = require('./content/month-01.js');

const OUT = path.join(__dirname, 'out');
const FILMS = path.resolve(__dirname, '../../prototype/assets/lms/films');
const [what = 'all', only] = process.argv.slice(2);
const mk = d => { fs.mkdirSync(d, { recursive: true }); return d; };
const plain = s => String(s).replace(/\*/g, '');
const warn = [];

async function carousels(br) {
  const ctx = await br.newContext({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const list = [];
  for (const [n, p] of M.posts.entries()) {
    if (only && p.id !== only) continue;
    const wk = p.week ? 'w' + p.week : 'w0';
    for (const [lang, channel] of [['id', 'instagram'], ['en', 'linkedin']]) {
      const slides = p.slides[lang], name = `${wk}-${p.series}-${p.slug}`, dir = mk(path.join(OUT, channel, name));
      const html = K.page(slides.map((s, i) => K.slide(s, { series: M.SERIES[p.series][lang], no: p.no, i: i + 1, n: slides.length, lang, seed: n * 13 + 5, swipe: lang === 'id' ? 'Geser' : 'Swipe' })));
      await page.setContent(html, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready);
      const els = await page.$$('.slide'); const files = [];
      for (const [i, el] of els.entries()) {
        const f = String(i + 1).padStart(2, '0') + '.png';
        const st = await el.evaluate(e => ({ scale: +e.getAttribute('data-scale'), over: e.getAttribute('data-over') === '1' }));
        if (st.over || st.scale < 0.74) warn.push(`${channel}/${name}/${f}: ${st.over ? 'TEXT DOES NOT FIT' : 'small type'} (scale ${st.scale})`);
        if (channel === 'instagram' || i === 0 || process.env.ALL_PNG) { await el.screenshot({ path: path.join(dir, f) }); files.push(f); }
      }
      let pdf = null;
      if (channel === 'linkedin') { pdf = p.slug + '.pdf'; await page.pdf({ path: path.join(dir, pdf), width: '1080px', height: '1350px', printBackground: true, preferCSSPageSize: true }); }
      fs.writeFileSync(path.join(dir, channel === 'instagram' ? 'caption.txt' : 'post.txt'), p.caption[lang] + '\n');
      list.push({ id: p.id, channel, lang, week: p.week, series: p.series, seriesName: M.SERIES[p.series][lang], no: p.no, title: plain(slides[0].h), dir: `${channel}/${name}`, files, pdf, slides: slides.length, caption: p.caption[lang], source: p.source });
    }
    console.log('post', p.id);
  }
  await ctx.close(); return list;
}

/* ── profile pictures, the LinkedIn banner, Instagram highlight covers ── */
const ICONS = {
  start: '<path d="M12 21s-6-5.4-6-10a6 6 0 1112 0c0 4.6-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/>',
  cv: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M9.5 12h6M9.5 15.5h6M9.5 8.5h2"/>',
  room: '<path d="M4 6h16v10H10l-4 3.5V16H4z"/><path d="M8 10h8M8 12.8h5"/>',
  films: '<rect x="3.5" y="5" width="17" height="14" rx="1.5"/><path d="M10 9.2v5.6l5-2.8z"/>',
  free: '<path d="M3.5 18.5L9 8l3.5 5.5L15 9.5l5.5 9z"/><circle cx="15" cy="6" r="1.6"/>'
};
async function profile(br) {
  const dir = mk(path.join(OUT, 'profile')); const list = [];
  const shot = async (name, w, h, scale, body, css, note) => {
    const ctx = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale }); const p = await ctx.newPage();
    await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${K.FONT_CSS}*{box-sizing:border-box;margin:0;padding:0}body{width:${w}px;height:${h}px;overflow:hidden;position:relative;background:radial-gradient(120% 100% at 80% 0%,#16233B 0%,${K.C.navy} 48%,${K.C.deep} 100%);color:${K.C.paper};font-family:'Roboto Condensed',sans-serif}.topo{position:absolute;inset:0}${css || ''}</style></head><body>${body}</body></html>`, { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: path.join(dir, name) }); await ctx.close();
    list.push({ file: 'profile/' + name, name, size: `${w * scale} × ${h * scale}`, note });
  };
  const mark = size => `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center">${K.glyph(size)}</div>`;
  await shot('avatar-1080.png', 1080, 1080, 1, K.topo(3, 1080, 1080, K.C.gold, 0.12) + mark(700), '', 'Instagram profile picture. The mark sits inside the circle Instagram crops to.');
  await shot('avatar-400.png', 400, 400, 1, mark(270), '', 'LinkedIn page logo.');
  await shot('linkedin-banner-1128x191.png', 1128, 191, 2,
    K.topo(11, 1128, 191, K.C.gold, 0.2) + `<div class="b"><div class="l">${K.lockup(54)}</div><div class="r"><b>The map you were never given.</b><span>Career preparation for students, graduates and early professionals · metanoialabs.net</span></div></div>`,
    `.b{position:absolute;inset:0;display:flex;align-items:center;justify-content:flex-end;gap:46px;padding:0 54px 0 300px}.lock{display:flex;align-items:center;gap:14px}.lbar{width:1.5px;height:44px;background:currentColor;opacity:.3}.wm{display:flex;flex-direction:column;align-items:flex-end}.mark{font:700 25px/1 'Roboto Condensed';letter-spacing:.3em;text-transform:uppercase;margin-right:-.3em}.labs{font:700 12px/1 'Roboto Condensed';letter-spacing:.5em;text-transform:uppercase;margin-top:7px;margin-right:-.5em;color:${K.C.gold}}.r{display:flex;flex-direction:column;gap:9px;text-align:right}.r b{font:700 33px/1.1 'Playfair Display',serif;white-space:nowrap;color:${K.C.paper}}.r span{font:400 17px/1.2 'Roboto Condensed';letter-spacing:.05em;color:${K.C.mutedD}}`,
    'LinkedIn page cover, at twice the size LinkedIn asks for. The left 300 px stay clear for the logo that overlaps the cover.');
  for (const [key, id, en] of [['start', 'Mulai', 'Start'], ['cv', 'CV & ATS', 'CV & ATS'], ['room', 'Wawancara', 'Interviews'], ['films', 'Satu Menit', 'One Minute'], ['free', 'Gratis', 'Free']]) {
    await shot(`highlight-${key}.png`, 1080, 1920, 1,
      K.topo(key.length * 7, 1080, 1920, K.C.gold, 0.14) + `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center"><div style="width:520px;height:520px;border-radius:50%;border:5px solid ${K.C.gold};display:flex;align-items:center;justify-content:center"><svg width="250" height="250" viewBox="0 0 24 24" fill="none" stroke="${K.C.bright}" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${ICONS[key]}</svg></div></div>`,
      '', `Instagram highlight cover: “${id}”.`);
  }
  console.log('profile', list.length); return list;
}

/* ── reels: the film in a vertical frame, its subtitles set large underneath ── */
const sec = t => { const p = t.split(':').map(parseFloat); return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1]; };
const assTime = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = (s % 60).toFixed(2).padStart(5, '0'); return `${h}:${String(m).padStart(2, '0')}:${x}`; };
function ass(vtt) {
  const cues = [];
  fs.readFileSync(vtt, 'utf8').replace(/\r/g, '').split(/\n\n+/).forEach(b => { const m = /([\d:.]+)\s*-->\s*([\d:.]+)[^\n]*\n([\s\S]+)/.exec(b); if (m) cues.push([sec(m[1]), sec(m[2]), m[3].replace(/<[^>]+>/g, '').replace(/\s*\n\s*/g, ' ').trim()]); });
  return `[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nWrapStyle: 0\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, Italic, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV\nStyle: S,Inter SemiBold,50,&H00E6EFF5,&H00120A05,&H00000000,0,0,1,0,0,8,90,90,1262\n\n[Events]\nFormat: Layer, Start, End, Style, Text\n` +
    cues.map(c => `Dialogue: 0,${assTime(c[0])},${assTime(c[1])},S,${c[2]}`).join('\n') + '\n';
}
function captionFont() {
  const dir = mk(path.join(OUT, '_fonts')), ttf = path.join(dir, 'Inter-SemiBold.ttf');
  if (!fs.existsSync(ttf)) execFileSync('python3', ['-c', 'import sys;from fontTools.ttLib import TTFont;f=TTFont(sys.argv[1]);f.flavor=None;f.save(sys.argv[2])', path.resolve(FILMS, '../../fonts/inter-600-normal-latin.woff2'), ttf]);
  return dir;
}
async function reels(br) {
  const dir = mk(path.join(OUT, 'reels')), fonts = captionFont(), list = [];
  const ctx = await br.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  const frame = (r, poster) => `<!doctype html><html><head><meta charset="utf-8"><style>${K.FONT_CSS}*{box-sizing:border-box;margin:0;padding:0}body{width:1080px;height:1920px;overflow:hidden;position:relative;background:radial-gradient(120% 70% at 85% 0%,#16233B 0%,${K.C.navy} 46%,${K.C.deep} 100%);color:${K.C.paper}}.topo{position:absolute;inset:0}
    .tag{position:absolute;left:70px;top:258px;background:${K.C.gold};color:#14100A;font:700 27px/1 'Roboto Condensed';letter-spacing:.16em;text-transform:uppercase;padding:14px 19px 13px;transform:rotate(-1.2deg)}
    h1{position:absolute;left:70px;right:70px;top:340px;height:230px;display:flex;align-items:flex-end;font:700 62px/1.1 'Playfair Display',serif}h1 em{font-style:normal;color:${K.C.bright}}
    .v{position:absolute;left:0;top:612px;width:1080px;height:608px;background:#000 center/cover no-repeat;box-shadow:0 0 0 3px ${K.C.gold}}
    .foot{position:absolute;left:70px;right:70px;top:1560px;display:flex;justify-content:space-between;align-items:center}.lock{display:flex;align-items:center;gap:15px}.lbar{width:1.5px;height:46px;background:currentColor;opacity:.3}.wm{display:flex;flex-direction:column;align-items:flex-end}.mark{font:700 27px/1 'Roboto Condensed';letter-spacing:.3em;text-transform:uppercase;margin-right:-.3em}.labs{font:700 12.5px/1 'Roboto Condensed';letter-spacing:.5em;text-transform:uppercase;margin-top:7px;margin-right:-.5em;color:${K.C.gold}}.src{font:500 24px/1 'Roboto Condensed';letter-spacing:.08em;color:${K.C.mutedD}}
    </style></head><body>${K.topo(r.week * 9, 1080, 1920, K.C.gold, 0.14)}<span class="tag">${K.esc(M.SERIES.minute.id)} · ${K.esc(r.source)}</span><h1><span>${K.md(r.title.id)}</span></h1><div class="v"${poster ? ` style="background-image:url(data:image/jpeg;base64,${poster})"` : ''}></div><div class="foot">${K.lockup(58)}<span class="src">metanoialabs.net</span></div></body></html>`;
  for (const r of M.reels) {
    if (only && r.id !== only) continue;
    const base = path.join(FILMS, r.film + '-id'), name = `w${r.week}-${r.film}`, bg = path.join(dir, name + '-frame.png'), cover = path.join(dir, name + '-cover.png'), out = path.join(dir, name + '.mp4'), sub = path.join(dir, name + '.ass');
    await page.setContent(frame(r, null), { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: bg });
    await page.setContent(frame(r, fs.readFileSync(base + '-poster.jpg').toString('base64')), { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: cover });
    fs.writeFileSync(sub, ass(base + '.vtt'));
    const esc = p => p.replace(/\\/g, '/').replace(/:/g, '\\:');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-framerate', '30', '-i', bg, '-i', base + '.mp4', '-filter_complex',
      `[1:v]scale=1080:608,fps=30[v];[0:v][v]overlay=0:612:shortest=1,subtitles=${esc(sub)}:fontsdir=${esc(fonts)}[o]`, '-map', '[o]', '-map', '1:a?', '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out]);
    fs.unlinkSync(bg); fs.unlinkSync(sub);
    fs.writeFileSync(path.join(dir, name + '-caption.txt'), r.caption.id + '\n');
    list.push({ id: r.id, week: r.week, title: plain(r.title.id), video: `reels/${name}.mp4`, cover: `reels/${name}-cover.png`, caption: r.caption.id, source: r.source, mb: +(fs.statSync(out).size / 1048576).toFixed(1) });
    console.log('reel', r.id, list[list.length - 1].mb + ' MB');
  }
  await ctx.close(); return list;
}

(async () => {
  mk(OUT);
  const br = await chromium.launch({ executablePath: process.env.CHROME || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined) });
  const mf = path.join(OUT, 'manifest.json'); const man = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, 'utf8')) : {};
  if (what === 'all' || what === 'posts') { const l = await carousels(br); man.posts = only ? (man.posts || []).filter(x => x.id !== only).concat(l) : l; }
  if (what === 'all' || what === 'profile') man.profile = await profile(br);
  if (what === 'all' || what === 'reels') { const l = await reels(br); man.reels = only ? (man.reels || []).filter(x => x.id !== only).concat(l) : l; }
  man.calendar = M.calendar; man.series = M.SERIES;
  fs.writeFileSync(mf, JSON.stringify(man, null, 1));
  await br.close();
  if (warn.length) { console.log('\nCheck these slides:'); warn.forEach(w => console.log('  ' + w)); process.exitCode = 1; } else console.log('every slide fits');
})().catch(e => { console.error(e); process.exit(1); });
