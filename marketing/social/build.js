/* Renders the social kit into marketing/social/out/ (not committed: run this to rebuild it).
 *
 *   node marketing/social/build.js                 everything
 *   node marketing/social/build.js posts           the carousels only   (also: profile, reels, preview)
 *   node marketing/social/build.js posts t1-ats    one post
 *   ALL_JPG=1 …                                    also writes every LinkedIn slide as a picture (the document post needs only the PDF)
 *
 * Needs Playwright with Chromium; the reels also need ffmpeg and, once, a TrueType copy of the caption font:
 *   pip install fonttools brotli   (the build converts prototype/assets/fonts/inter-600 itself)
 *
 * out/instagram/<week>-<series>-<slug>/01.jpg …  + caption.txt      1080 × 1350, Indonesian
 * out/linkedin/<week>-<series>-<slug>/<slug>.pdf + 01.jpg + post.txt  the same slides in English, as a document post
 * out/reels/<week>-<film>.mp4 + cover.jpg + caption.txt             1080 × 1920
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
      const slides = p.slides[lang], name = `${wk}-${p.series}-${p.slug}`, dir = mk(path.join(OUT, channel, name)), sc = M.SERIES[p.series].code[lang];
      const html = K.page(slides.map((s, i) => K.slide(s, { series: M.SERIES[p.series][lang], code: p.no ? `${sc}-${p.no}` : sc, no: p.no, i: i + 1, n: slides.length, lang, seed: n * 13 + 5, ground: p.ground, source: p.source, photo: p.photo, pos: p.pos, cut: p.end, family: p.family })));
      await page.setContent(html, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready);
      const els = await page.$$('.slide'); const files = [], shots = [];
      for (const [i, el] of els.entries()) {
        const f = String(i + 1).padStart(2, '0') + '.jpg';
        const st = await el.evaluate(e => ({ scale: +e.getAttribute('data-scale'), over: e.getAttribute('data-over') === '1' }));
        if (st.over || st.scale < 0.72) warn.push(`${channel}/${name}/${f}: ${st.over ? 'TEXT DOES NOT FIT' : 'small type'} (scale ${st.scale})`);
        const buf = await el.screenshot({ type: 'jpeg', quality: 92 }); shots.push(buf);
        if (channel === 'instagram' || i === 0 || process.env.ALL_JPG) { fs.writeFileSync(path.join(dir, f), buf); files.push(f); }
      }
      let pdf = null;
      if (channel === 'linkedin') {   /* the document is made from the pictures, so it looks exactly like them */
        pdf = p.slug + '.pdf';
        await page.setContent(`<!doctype html><html><head><style>*{margin:0}@page{size:1080px 1350px;margin:0}img{display:block;width:1080px;height:1350px;page-break-after:always}</style></head><body>${shots.map(b => `<img src="data:image/jpeg;base64,${b.toString('base64')}">`).join('')}</body></html>`, { waitUntil: 'load' });
        await page.pdf({ path: path.join(dir, pdf), width: '1080px', height: '1350px', printBackground: true, preferCSSPageSize: true });
      }
      fs.writeFileSync(path.join(dir, channel === 'instagram' ? 'caption.txt' : 'post.txt'), p.caption[lang] + '\n');
      list.push({ id: p.id, channel, lang, week: p.week, series: p.series, seriesName: M.SERIES[p.series][lang], no: p.no, title: (slides[0].fig ? slides[0].fig + '. ' : '') + plain(slides[0].h), dir: `${channel}/${name}`, files, pdf, slides: slides.length, caption: p.caption[lang], source: p.source, ground: p.ground, family: p.family || 'collage' });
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
const A = K.art;
const NIGHT = `--bg:${K.C.navy};--fg:${K.C.paper};--mut:#B4BDCB;--acct:${K.C.lit};--line:rgba(245,239,230,.2);--dot:rgba(245,239,230,.45);--lab:#9AA6B8;background:radial-gradient(90% 70% at 50% 30%,#111A2E 0%,${K.C.navy} 60%,#070B16 100%);color:${K.C.paper}`;
const BASE = `${K.FONT_CSS}${K.CSS}${K.ART_CSS}body{position:relative;overflow:hidden;${NIGHT}}.abs>*{position:absolute}.grain{z-index:30}`;
async function profile(br) {
  const dir = mk(path.join(OUT, 'profile')); const list = [];
  const shot = async (name, w, h, scale, body, css, note) => {
    const ctx = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale }); const p = await ctx.newPage();
    await p.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${BASE}body{width:${w}px;height:${h}px}${css || ''}</style></head><body>${body}<div class="grain"></div></body></html>`, { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready); await p.screenshot(name.endsWith('.jpg') ? { path: path.join(dir, name), type: 'jpeg', quality: 93 } : { path: path.join(dir, name) }); await ctx.close();
    list.push({ file: 'profile/' + name, name, size: `${w * scale} × ${h * scale}`, note });
  };
  const mark = size => `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center">${K.glyph(size)}</div>`;
  await shot('avatar-1080.png', 1080, 1080, 1, mark(700), '.grain{display:none}', 'Instagram profile picture. The mark sits inside the circle Instagram crops to.');
  await shot('avatar-400.png', 400, 400, 1, mark(270), '.grain{display:none}', 'LinkedIn page logo.');
  await shot('linkedin-banner-1128x191.png', 1128, 191, 2,
    `<div class="b">${K.brand(34)}<div class="r"><span class="k">Career preparation · English and Bahasa Indonesia</span><b>The map you were <em>never given.</em></b><div class="chips"><i>CV and ATS</i><i>Interviews</i><i>The first 90 days</i></div></div></div>` +
    `<div class="abs" style="position:absolute;right:0;top:0;width:214px;height:191px">${A.torn({ x: 60, y: 44, w: 146, h: 126, kind: 'gold', seed: 7, rough: 6 })}${A.torn({ x: 0, y: 20, w: 150, h: 112, kind: 'photo', img: 'trail', pos: '60% 40%', seed: 12, rough: 6 })}<div class="im im-compass" style="left:96px;top:84px;width:116px;height:83px"></div></div>`,
    `.b{position:absolute;inset:0;display:flex;align-items:center;gap:30px;padding-left:300px}.brand{gap:9px}.brand .wmk{font-size:17px}.brand .lb{font-size:11px}.brand i{height:20px;width:1.5px}.r{display:flex;flex-direction:column;gap:9px}.k{font:600 9px/1 'Roboto Condensed';letter-spacing:.24em;text-transform:uppercase;color:${K.C.lit}}.r b{font:500 28px/1.05 'Playfair Display',serif;letter-spacing:-.03em;white-space:nowrap}.r em{font-style:italic;color:${K.C.lit}}.chips{display:flex;gap:8px;margin-top:3px}.chips i{font:600 10px/1 'Inter';font-style:normal;border:1px solid rgba(232,199,102,.5);background:rgba(201,168,76,.14);color:${K.C.bright};border-radius:99px;padding:6px 11px}.tw{filter:drop-shadow(0 6px 8px rgba(6,9,18,.4))}.grain{opacity:.08}`,
    'LinkedIn page cover, at twice the size LinkedIn asks for. The left 300 px stay clear for the logo that overlaps the cover.');
  for (const [key, id] of [['start', 'Mulai'], ['cv', 'CV & ATS'], ['room', 'Wawancara'], ['films', 'Satu Menit'], ['free', 'Gratis']]) {
    await shot(`highlight-${key}.jpg`, 1080, 1920, 1,
      `<div class="abs" style="position:absolute;left:270px;top:690px;width:540px;height:540px">${A.torn({ x: 0, y: 0, w: 540, h: 540, kind: 'gold', seed: key.length * 9, rot: -3 })}<svg style="left:140px;top:140px" width="260" height="260" viewBox="0 0 24 24" fill="none" stroke="${K.C.navy}" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">${ICONS[key]}</svg></div>`,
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
  const frame = (r, poster) => `<!doctype html><html><head><meta charset="utf-8"><style>${BASE}body{width:1080px;height:1920px}
    .cm{opacity:.5}header{position:absolute;left:72px;right:72px;top:250px}
    h1{position:absolute;left:72px;right:72px;top:330px;height:230px;display:flex;align-items:flex-end;font:500 80px/1.03 'Playfair Display',serif;letter-spacing:-.035em}
    .g{position:absolute;left:0;top:560px;width:1080px;height:720px}.g>*{position:absolute}
    .v{position:absolute;left:0;top:612px;width:1080px;height:608px;background:#000 center/cover no-repeat;z-index:5}
    .play{position:absolute;left:470px;top:1150px;width:140px;height:140px;border-radius:50%;background:${K.C.gold};display:flex;align-items:center;justify-content:center;padding-left:8px;box-shadow:0 0 0 12px ${K.C.navy},0 24px 50px rgba(0,0,0,.5);z-index:8}
    .under{position:absolute;left:0;right:0;top:1340px;text-align:center}.under b{display:block;font:500 italic 62px/1.1 'Playfair Display',serif;letter-spacing:-.02em;color:${K.C.lit}}.under span{display:block;margin-top:18px;font:600 22px/1 'Roboto Condensed',sans-serif;letter-spacing:.26em;text-transform:uppercase;color:#9AA6B8}
    footer{position:absolute;left:72px;right:72px;top:1560px;height:auto}
    </style></head><body><i class="cm tl" style="top:210px"></i><i class="cm tr" style="top:210px"></i><i class="cm bl" style="bottom:270px"></i><i class="cm br" style="bottom:270px"></i>
    <header>${K.brand(52)}<div class="ser"><span>${K.esc(M.SERIES.minute.id)}</span><b class="pill">${K.esc(r.source)}</b></div></header><h1><span>${K.md(r.title.id)}</span></h1>
    <div class="g">${A.torn({ x: 30, y: 0, w: 1020, h: 720, kind: 'gold', seed: r.week * 5 + 3 })}${A.tape(70, 28, 170, -6, 7)}</div><div class="v"${poster ? ` style="background-image:url(data:image/jpeg;base64,${poster})"` : ''}></div>
    ${poster ? `<div class="play"><svg width="64" height="64" viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="${K.C.navy}"/></svg></div><div class="under"><b>Tonton satu menit</b><span>Film pelajaran · teks Indonesia</span></div>` : ''}
    <footer><span>metanoialabs.net</span><span class="code">ML · ${M.SERIES.minute.code.id}-0${r.week}</span></footer>${poster ? '<div class="grain"></div>' : ''}</body></html>`;
  for (const r of M.reels) {
    if (only && r.id !== only) continue;
    const base = path.join(FILMS, r.film + '-id'), name = `w${r.week}-${r.film}`, bg = path.join(dir, name + '-frame.png'), cover = path.join(dir, name + '-cover.jpg'), out = path.join(dir, name + '.mp4'), sub = path.join(dir, name + '.ass');
    await page.setContent(frame(r, null), { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: bg });
    await page.setContent(frame(r, fs.readFileSync(base + '-poster.jpg').toString('base64')), { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: cover, type: 'jpeg', quality: 92 });
    fs.writeFileSync(sub, ass(base + '.vtt'));
    const esc = p => p.replace(/\\/g, '/').replace(/:/g, '\\:');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-framerate', '30', '-i', bg, '-i', base + '.mp4', '-filter_complex',
      `[1:v]scale=1080:608,fps=30[v];[0:v][v]overlay=0:612:shortest=1,subtitles=${esc(sub)}:fontsdir=${esc(fonts)}[o]`, '-map', '[o]', '-map', '1:a?', '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', out]);
    fs.unlinkSync(bg); fs.unlinkSync(sub);
    fs.writeFileSync(path.join(dir, name + '-caption.txt'), r.caption.id + '\n');
    list.push({ id: r.id, week: r.week, title: plain(r.title.id), video: `reels/${name}.mp4`, cover: `reels/${name}-cover.jpg`, caption: r.caption.id, source: r.source, mb: +(fs.statSync(out).size / 1048576).toFixed(1) });
    console.log('reel', r.id, list[list.length - 1].mb + ' MB');
  }
  await ctx.close(); return list;
}

/* ── the Instagram profile grid after four weeks: the pinned post first, then newest first ── */
async function preview(br, man) {
  const dir = mk(path.join(OUT, 'preview')), order = { trail: 0, ba: 1, room: 2 }, ig = man.posts.filter(p => p.channel === 'instagram'), seq = [];
  for (const w of [1, 2, 3, 4]) {
    ig.filter(p => p.week === w).sort((a, b) => order[a.series] - order[b.series]).forEach(p => seq.push({ src: `${p.dir}/01.jpg` }));
    const r = man.reels.find(x => x.week === w); if (r) seq.push({ src: r.cover, reel: true });
  }
  const tiles = ig.filter(p => p.week === 0).map(p => ({ src: `${p.dir}/01.jpg` })).concat(seq.reverse());
  const uri = f => `data:image/${f.endsWith('.jpg') ? 'jpeg' : 'png'};base64,${fs.readFileSync(path.join(OUT, f)).toString('base64')}`;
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
