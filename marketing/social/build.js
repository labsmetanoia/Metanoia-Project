/* Renders the social kit into marketing/social/out/ (not committed: run this to rebuild it).
 *
 *   node marketing/social/build.js                 everything
 *   node marketing/social/build.js posts           the carousels only   (also: profile, reels, preview)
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
 * out/preview/instagram-grid.png                                    how the Instagram profile looks after four weeks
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
      const html = K.page(slides.map((s, i) => K.slide(s, { series: M.SERIES[p.series][lang], no: p.no, i: i + 1, n: slides.length, lang, seed: n * 13 + 5, theme: p.look, closing: p.closing, source: p.source })));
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
    K.topo(11, 1128, 191, K.C.gold, 0.16) + `<div class="mt im-mountain"></div><div class="b"><div class="l">${K.lockup(54)}</div><div class="r"><b>The map you were <em>never given.</em></b><span>Career preparation for students, graduates and early professionals · metanoialabs.net</span></div></div>`,
    `${K.ART_CSS}.mt{position:absolute;right:-90px;bottom:-40px;width:600px;height:225px;background-position:center;background-size:contain;background-repeat:no-repeat;opacity:.95;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 34%);mask-image:linear-gradient(90deg,transparent 0,#000 34%)}.b{position:absolute;inset:0;display:flex;align-items:center;gap:44px;padding:0 0 0 300px}.lock{display:flex;align-items:center;gap:14px}.lbar{width:1.5px;height:44px;background:currentColor;opacity:.3}.wm{display:flex;flex-direction:column;align-items:flex-end}.mark{font:700 25px/1 'Roboto Condensed';letter-spacing:.3em;text-transform:uppercase;margin-right:-.3em}.labs{font:700 12px/1 'Roboto Condensed';letter-spacing:.5em;text-transform:uppercase;margin-top:7px;margin-right:-.5em;color:${K.C.gold}}.r{display:flex;flex-direction:column;gap:9px}.r b{font:700 31px/1.1 'Playfair Display',serif;white-space:nowrap;color:${K.C.paper}}.r em{font-style:italic;font-weight:600;color:${K.C.bright}}.r span{font:400 15.5px/1.2 'Roboto Condensed';letter-spacing:.05em;color:${K.C.mutedD};max-width:330px}`,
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
  const frame = (r, poster) => `<!doctype html><html><head><meta charset="utf-8"><style>${K.FONT_CSS}*{box-sizing:border-box;margin:0;padding:0}body{width:1080px;height:1920px;overflow:hidden;position:relative;color:${K.C.paper};
      background:radial-gradient(70% 36% at 88% 2%,rgba(60,88,150,.42) 0%,rgba(60,88,150,0) 70%),radial-gradient(70% 30% at 0% 100%,rgba(201,168,76,.16) 0%,rgba(201,168,76,0) 70%),linear-gradient(180deg,#0D1528 0%,${K.C.navy} 45%,#070C18 100%)}
    body::before{content:'';position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.045) 1px,transparent 1px);background-size:54px 54px}
    .topo{position:absolute;inset:0}
    .ser{position:absolute;left:70px;top:250px;display:flex;align-items:center;gap:14px;font:500 34px/1 'Roboto Condensed',sans-serif}.ser .sb{font-weight:300}.ser i{width:2px;height:32px;background:currentColor;opacity:.35}.ser .sn{font-weight:700;color:${K.C.bright}}
    .lesson{position:absolute;right:70px;top:258px;font:600 24px/1 'Roboto Condensed',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:${K.C.mutedD}}
    h1{position:absolute;left:70px;right:70px;top:330px;height:240px;display:flex;align-items:flex-end;font:700 76px/1.08 'Playfair Display',serif;letter-spacing:-.012em}h1 em{font-style:italic;font-weight:600;color:${K.C.bright}}
    .v{position:absolute;left:0;top:612px;width:1080px;height:608px;background:#000 center/cover no-repeat;box-shadow:0 -4px 0 ${K.C.gold},0 4px 0 ${K.C.gold},0 40px 80px rgba(0,0,0,.5)}
    .play{position:absolute;left:470px;top:1150px;width:140px;height:140px;border-radius:50%;background:linear-gradient(135deg,${K.C.bright},${K.C.gold} 55%,#A8842E);display:flex;align-items:center;justify-content:center;padding-left:8px;box-shadow:0 0 0 12px rgba(11,17,32,.85),0 24px 50px rgba(0,0,0,.5)}
    .under{position:absolute;left:0;right:0;top:1330px;text-align:center}.under b{display:block;font:600 italic 58px/1.1 'Playfair Display',serif;color:${K.C.bright}}.under span{display:block;margin-top:16px;font:600 26px/1 'Roboto Condensed',sans-serif;letter-spacing:.16em;text-transform:uppercase;color:${K.C.mutedD}}
    .foot{position:absolute;left:70px;right:70px;top:1570px;display:flex;justify-content:space-between;align-items:center;font:700 25px/1 'Roboto Condensed',sans-serif;letter-spacing:.14em;text-transform:uppercase}.foot span:last-child{color:${K.C.bright}}
    </style></head><body>${K.topo(r.week * 9, 1080, 1920, K.C.gold, 0.1)}<div class="ser">${K.glyph(50)}<span class="sb">Metanoia</span><i></i><span class="sn">${K.esc(M.SERIES.minute.id)}</span></div><span class="lesson">${K.esc(r.source)}</span><h1><span>${K.md(r.title.id)}</span></h1><div class="v"${poster ? ` style="background-image:url(data:image/jpeg;base64,${poster})"` : ''}></div>${poster ? `<div class="play"><svg width="64" height="64" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="#14100A"/></svg></div><div class="under"><b>Tonton satu menit</b><span>Film pelajaran · teks Indonesia</span></div>` : ''}<div class="foot"><span>metanoialabs.net</span><span>Basecamp gratis</span></div></body></html>`;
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

/* ── the Instagram profile grid after four weeks: the pinned post first, then newest first ── */
async function preview(br, man) {
  const dir = mk(path.join(OUT, 'preview')), order = { trail: 0, ba: 1, room: 2 }, ig = man.posts.filter(p => p.channel === 'instagram'), seq = [];
  for (const w of [1, 2, 3, 4]) {
    ig.filter(p => p.week === w).sort((a, b) => order[a.series] - order[b.series]).forEach(p => seq.push({ src: `${p.dir}/01.png` }));
    const r = man.reels.find(x => x.week === w); if (r) seq.push({ src: r.cover, reel: true });
  }
  const tiles = ig.filter(p => p.week === 0).map(p => ({ src: `${p.dir}/01.png` })).concat(seq.reverse());
  const uri = f => `data:image/png;base64,${fs.readFileSync(path.join(OUT, f)).toString('base64')}`;
  const ctx = await br.newContext({ viewport: { width: 1080, height: 800 }, deviceScaleFactor: 1 }); const page = await ctx.newPage();
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>*{box-sizing:border-box;margin:0}body{width:1080px;background:#fff;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}div{aspect-ratio:4/5;background:center/cover no-repeat}div.reel{background-size:100% auto;background-position:center 46%}</style></head><body>${tiles.map(t => `<div class="${t.reel ? 'reel' : ''}" style="background-image:url(${uri(t.src)})"></div>`).join('')}</body></html>`, { waitUntil: 'load' });
  await page.screenshot({ path: path.join(dir, 'instagram-grid.png'), fullPage: true }); await ctx.close();
  console.log('preview', tiles.length, 'tiles');
  return { file: 'preview/instagram-grid.png', tiles: tiles.length };
}

(async () => {
  mk(OUT);
  const br = await chromium.launch({ executablePath: process.env.CHROME || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined) });
  const mf = path.join(OUT, 'manifest.json'); const man = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, 'utf8')) : {};
  if (what === 'all' || what === 'posts') { const l = await carousels(br); man.posts = only ? (man.posts || []).filter(x => x.id !== only).concat(l) : l; }
  if (what === 'all' || what === 'profile') man.profile = await profile(br);
  if (what === 'all' || what === 'reels') { const l = await reels(br); man.reels = only ? (man.reels || []).filter(x => x.id !== only).concat(l) : l; }
  if ((what === 'all' || what === 'preview') && man.posts && man.reels) man.preview = await preview(br, man);
  man.calendar = M.calendar; man.series = M.SERIES;
  fs.writeFileSync(mf, JSON.stringify(man, null, 1));
  await br.close();
  if (warn.length) { console.log('\nCheck these slides:'); warn.forEach(w => console.log('  ' + w)); process.exitCode = 1; } else console.log('every slide fits');
})().catch(e => { console.error(e); process.exit(1); });
