/* Writes out/index.html: one page that shows the whole kit in posting order, with each caption ready to copy and
 * each post ready to save. Run after build.js:  node marketing/social/gallery.js
 * The page reads nothing at view time except the pictures, PDFs and films beside it in out/.
 */
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, 'out');
const man = JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8'));

const DAY = { instagram: { trail: 'Monday', ba: 'Wednesday', room: 'Friday', minute: 'Sunday' }, linkedin: { trail: 'Tuesday', ba: 'Wednesday', room: 'Thursday' } };
const ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const items = [];
man.posts.forEach(p => items.push({ kind: 'post', channel: p.channel, week: p.week, day: p.week ? DAY[p.channel][p.series] : 'First post, pinned', series: p.seriesName + (p.no ? ' ' + p.no : ''), title: p.title, dir: p.dir, files: p.files, pdf: p.pdf, pages: p.slides, caption: p.caption, source: p.source, id: p.channel + '-' + p.id }));
man.reels.forEach(r => items.push({ kind: 'reel', channel: 'instagram', week: r.week, day: 'Sunday', series: man.series.minute.id, title: r.title, video: r.video, cover: r.cover, caption: r.caption, source: r.source, mb: r.mb, id: 'reel-' + r.id }));
items.sort((a, b) => a.week - b.week || ORDER.indexOf(a.day) - ORDER.indexOf(b.day) || (a.channel < b.channel ? -1 : 1));

const copy = {
  igName: 'Metanoia Labs · Persiapan Karier',
  igBio: 'Peta karier yang tidak pernah kamu terima 🧭\nCV, ATS, wawancara, 90 hari pertama\nBasecamp gratis, selamanya 👇',
  igLink: 'https://metanoialabs.net/?utm_source=instagram&utm_medium=social&utm_campaign=bio',
  liTagline: 'Career preparation for students, graduates and early professionals. The map you were never given.',
  liAbout: 'Most of what decides a job search is rarely taught: how a CV is actually read, how an interview answer is scored, how a role is filled before it is ever posted.\n\nMetanoia Labs is career preparation for students, graduates and early professionals. Five products, one system:\n\nThe Map: know yourself and how you work\nThe Pack: CV, ATS, LinkedIn, letters, tests\nThe Rope: interview practice, through to the offer\nThe Route: the first 90 days and after\nThe Compass: your readiness, read from evidence\n\nLessons in English and Bahasa Indonesia, with short films, practice tools and worked examples.\n\nBasecamp is free, always. A membership pass opens the five products, paid once, with no automatic renewal.\n\nmetanoialabs.net',
  liLink: 'https://metanoialabs.net/?utm_source=linkedin&utm_medium=social&utm_campaign=page'
};
const data = JSON.stringify({ items, profile: man.profile, copy, preview: man.preview || null }).replace(/</g, '\\u003c');

const html = `<title>Metanoia Social Kit</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Playfair+Display:wght@600;700&family=Roboto+Condensed:wght@500;700&display=swap">
<style>
/* layout: a working board in posting order; each row is one post, its slides to the left, its words and actions to the right */
:root{--bg:#F5EFE6;--surface:#FFFDF8;--ink:#1B2434;--muted:#5A6474;--line:#DDD3C2;--gold:#8B6914;--gold-fill:#C9A84C;--on-gold:#14100A;--navy:#0B1120;--on-navy:#F5EFE6;--ig:#7A3E6B;--li:#1F5A8C;
  --display:'Playfair Display',Georgia,serif;--label:'Roboto Condensed','Arial Narrow',sans-serif;--text:'Inter',system-ui,sans-serif}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#070D18;--surface:#0F1828;--ink:#F5EFE6;--muted:#A9B6C8;--line:#24324A;--gold:#E8C766;--gold-fill:#C9A84C;--on-gold:#14100A;--navy:#16233B;--on-navy:#F5EFE6;--ig:#E3A5D3;--li:#8FC3EE;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#070D18;--surface:#0F1828;--ink:#F5EFE6;--muted:#A9B6C8;--line:#24324A;--gold:#E8C766;--gold-fill:#C9A84C;--on-gold:#14100A;--navy:#16233B;--on-navy:#F5EFE6;--ig:#E3A5D3;--li:#8FC3EE;color-scheme:dark}
*{box-sizing:border-box}
body{background:var(--bg);color:var(--ink);font:400 16px/1.55 var(--text);padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));padding-block:28px 64px}
.wrap{max-width:1120px;margin:0 auto;display:flex;flex-direction:column;gap:44px}
h1{font:700 clamp(2rem,5vw,3rem)/1.08 var(--display);margin:0;text-wrap:balance}
h2{font:700 1.7rem/1.15 var(--display);margin:0;text-wrap:balance}
h3{font:600 1.05rem/1.3 var(--text);margin:0}
p{margin:0}
.kick{font:700 .8rem/1 var(--label);letter-spacing:.16em;text-transform:uppercase;color:var(--gold)}
.lead{color:var(--muted);max-width:66ch;font-size:1.05rem}
header.top{display:flex;flex-direction:column;gap:14px}
.facts{display:flex;flex-wrap:wrap;gap:8px 22px;font:500 .95rem/1.3 var(--label);letter-spacing:.04em;color:var(--muted)}
.facts b{color:var(--ink);font-weight:700}
nav{display:flex;flex-wrap:wrap;gap:8px}
nav a{font:700 .82rem/1 var(--label);letter-spacing:.12em;text-transform:uppercase;text-decoration:none;color:var(--ink);border:1.5px solid var(--line);padding:10px 14px}
nav a:hover,nav a:focus-visible{border-color:var(--gold);outline:none}
section{display:flex;flex-direction:column;gap:18px}
.look{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:26px;align-items:start}.look img{width:100%;height:auto;border:1px solid var(--line)}
@media (max-width:820px){.look{grid-template-columns:minmax(0,1fr)}}
.steps{margin:0;padding-left:1.3em;display:flex;flex-direction:column;gap:8px;max-width:70ch}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px}
.asset{display:flex;flex-direction:column;gap:8px;min-width:0}
.asset img{width:100%;height:170px;object-fit:contain;background:var(--navy)}
.asset small{color:var(--muted);font-size:.84rem;line-height:1.4}
.copyrow{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px}
.box{background:var(--surface);border:1px solid var(--line);padding:16px;display:flex;flex-direction:column;gap:10px;min-width:0}
pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:400 .93rem/1.5 var(--text);color:var(--ink);max-height:300px;overflow:auto}
.week{display:flex;flex-direction:column;gap:16px}
.post{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:22px;background:var(--surface);border:1px solid var(--line);padding:18px}
@media (max-width:820px){.post{grid-template-columns:minmax(0,1fr)}}
.meta{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;font:700 .8rem/1 var(--label);letter-spacing:.12em;text-transform:uppercase}
.ch{padding:6px 9px;color:var(--bg)}.ch.instagram{background:var(--ig)}.ch.linkedin{background:var(--li)}
.meta .day{color:var(--ink)}.meta .ser{color:var(--gold)}
.words{display:flex;flex-direction:column;gap:12px;min-width:0}
.strip{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:8px;min-width:0}
.strip img,.strip video{flex:none;height:min(430px,62vh);width:auto;max-width:none;scroll-snap-align:start;background:var(--navy)}
.strip video{aspect-ratio:9/16}
.strip:focus-visible{outline:2px solid var(--gold);outline-offset:3px}
.hint{font-size:.84rem;color:var(--muted)}
.row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
button{font:700 .82rem/1 var(--label);letter-spacing:.1em;text-transform:uppercase;padding:12px 16px;border:1.5px solid var(--gold-fill);background:transparent;color:var(--ink);cursor:pointer}
button.go{background:var(--gold-fill);color:var(--on-gold)}
button:hover{filter:brightness(1.08)}button:focus-visible{outline:2px solid var(--ink);outline-offset:2px}button[disabled]{opacity:.55;cursor:default}
.said{font-size:.85rem;color:var(--muted)}
</style>
<div class="wrap">
  <header class="top">
    <span class="kick">Metanoia Labs · social kit · month one</span>
    <h1>Four weeks of posts, in the order they go out</h1>
    <p class="lead">Instagram in Indonesian, LinkedIn in English. Every post opens on a picture: a chart, a mock-up or a collage, in the site's own navy, gold and paper, and written from a lesson. Copy the caption, save the files, post.</p>
    <p class="facts" id="facts"></p>
    <nav aria-label="Sections"><a href="#look">The look</a><a href="#setup">Set-up</a><a href="#profile">Profile</a><a href="#week-0">First post</a><a href="#week-1">Week 1</a><a href="#week-2">Week 2</a><a href="#week-3">Week 3</a><a href="#week-4">Week 4</a></nav>
  </header>

  <section id="look">
    <span class="kick">The look</span>
    <h2>The profile after four weeks</h2>
    <div class="look"><img id="gridimg" alt="The Instagram profile grid after four weeks: seventeen covers in navy, gold and paper" loading="lazy">
      <ul class="steps">
        <li><b>A picture first.</b> Each cover shows the thing the lesson is about: a ranked applicant list, a CV with one line rewritten, a 60-second clock, a scoresheet, a route up the mountain.</li>
        <li><b>Two looks, alternating.</b> Night navy and warm paper take turns from post to post, so the grid reads as one set.</li>
        <li><b>Collage from your own pictures.</b> Hands, the compass, the climbers and the mountain are cut from the site's photographs and artwork; the photographs are set in monochrome on a gold disc.</li>
        <li><b>One frame.</b> Series mark top-left, slide count top-right, the site address and the source lesson along the bottom.</li>
        <li><b>The site's own type.</b> Playfair Display headlines with one phrase in gold italic, Roboto Condensed labels, Inter text, Caveat for a note by hand.</li>
      </ul></div>
  </section>

  <section id="setup">
    <span class="kick">Set-up</span>
    <h2>Before the first post</h2>
    <ol class="steps">
      <li>Create the Instagram account as a professional account, named <b>@metanoialabs</b> (<b>@metanoia.labs</b> is taken by someone else).</li>
      <li>Create the LinkedIn page “Metanoia Labs” at <b>linkedin.com/company/metanoialabs</b>. A different company with the same name holds <b>/company/metanoia-labs</b>.</li>
      <li>Upload the profile pictures and the LinkedIn banner below, and paste the bio, tagline and About text.</li>
      <li>Publish the “Start here” carousel on both and pin it. Then follow the weeks.</li>
    </ol>
    <p class="hint">Rhythm: Instagram on Monday, Wednesday, Friday and Sunday; LinkedIn on Tuesday, Wednesday and Thursday. On LinkedIn, post the PDF as a document and put the website link in the first comment, not in the post.</p>
  </section>

  <section id="profile">
    <span class="kick">Profile</span>
    <h2>Pictures and profile text</h2>
    <div class="grid" id="assets"></div>
    <div class="copyrow" id="copy"></div>
  </section>

  <div id="weeks" class="wrap" style="gap:44px"></div>
</div>
<script type="application/json" id="data">${data}</script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"></script>
<script>
(function () {
  var D = JSON.parse(document.getElementById('data').textContent), saver = null;
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  var said = function (node, text) { node.textContent = text; };
  function copyBtn(text, label) {
    var b = el('button', null, label || 'Copy caption'); b.type = 'button';
    b.addEventListener('click', function () {
      var done = function () { var t = b.textContent; b.textContent = 'Copied'; setTimeout(function () { b.textContent = t; }, 1500); };
      navigator.clipboard.writeText(text).then(done, function () { var pre = b.closest('.box, .words').querySelector('pre'); if (pre) { var r = document.createRange(); r.selectNodeContents(pre); var s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = 'Selected: press copy'; } });
    });
    return b;
  }
  /* saving needs the viewer's permission to hand over a file; where that is not offered, the buttons stay hidden */
  function saveBtn(label, make, note) {
    var b = el('button', 'go', label); b.type = 'button'; b.hidden = true; b.setAttribute('data-save', '');
    b.addEventListener('click', function () {
      if (!saver) return; b.disabled = true; said(note, 'Preparing…');
      Promise.resolve().then(make).then(function (f) { return saver.save(f); }).then(function () { said(note, 'Saved.'); }, function (e) {
        var c = e && e.code; said(note, c === 'declined' ? 'Not saved.' : c === 'rate_limited' ? 'One save at a time: try again in a moment.' : c === 'host_unavailable' || c === 'unavailable' ? 'This app cannot save files. Open the page in a browser on a computer.' : 'Could not prepare the file. Try again.');
      }).then(function () { b.disabled = false; });
    });
    return b;
  }
  var blob = function (url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error('missing ' + url); return r.blob(); }); };
  var one = function (url, name) { return function () { return blob(url).then(function (b) { return { filename: name, data: b }; }); }; };
  function zip(name, files, texts) {
    return function () {
      var z = new JSZip();
      Object.keys(texts || {}).forEach(function (k) { z.file(k, texts[k]); });
      return Promise.all(files.map(function (f) { return blob(f[0]).then(function (b) { z.file(f[1], b); }); })).then(function () { return z.generateAsync({ type: 'blob', compression: 'STORE' }); }).then(function (b) { return { filename: name, data: b }; });
    };
  }

  var gi = document.getElementById('gridimg'); if (D.preview) gi.src = D.preview.file; else document.getElementById('look').hidden = true;

  /* profile */
  var assets = document.getElementById('assets');
  D.profile.forEach(function (a) {
    var c = el('div', 'asset'), img = el('img'); img.src = a.file; img.alt = a.name; img.loading = 'lazy';
    var note = el('span', 'said');
    c.appendChild(img); c.appendChild(el('h3', null, a.name)); c.appendChild(el('small', null, a.size + ' px. ' + a.note));
    c.appendChild(saveBtn('Save', one(a.file, a.name), note)); c.appendChild(note); assets.appendChild(c);
  });
  var copy = document.getElementById('copy');
  [['Instagram name field', D.copy.igName], ['Instagram bio', D.copy.igBio], ['Instagram link', D.copy.igLink], ['LinkedIn tagline', D.copy.liTagline], ['LinkedIn About', D.copy.liAbout], ['LinkedIn website field', D.copy.liLink]].forEach(function (x) {
    var b = el('div', 'box'); b.appendChild(el('h3', null, x[0])); b.appendChild(el('pre', null, x[1])); var r = el('div', 'row'); r.appendChild(copyBtn(x[1], 'Copy')); b.appendChild(r); copy.appendChild(b);
  });

  /* the weeks */
  var weeks = document.getElementById('weeks'), n = { ig: 0, li: 0, reel: 0 };
  [0, 1, 2, 3, 4].forEach(function (w) {
    var sec = el('section', 'week'); sec.id = 'week-' + w;
    sec.appendChild(el('span', 'kick', w ? 'Week ' + w : 'Before week 1'));
    sec.appendChild(el('h2', null, w ? 'Week ' + w : 'The first post, pinned on both'));
    D.items.filter(function (i) { return i.week === w; }).forEach(function (i) {
      var card = el('article', 'post'), strip = el('div', 'strip'), words = el('div', 'words'), meta = el('div', 'meta');
      strip.tabIndex = 0; strip.setAttribute('aria-label', 'Slides of ' + i.title);
      if (i.kind === 'reel') {
        n.reel++; var v = el('video'); v.controls = true; v.preload = 'none'; v.poster = i.cover; v.src = i.video; v.playsInline = true; strip.appendChild(v);
      } else {
        if (i.channel === 'instagram') n.ig++; else n.li++;
        i.files.forEach(function (f, k) { var im = el('img'); im.src = i.dir + '/' + f; im.alt = i.title + ', slide ' + (k + 1); im.loading = 'lazy'; strip.appendChild(im); });
      }
      meta.appendChild(el('span', 'ch ' + i.channel, i.channel === 'instagram' ? 'Instagram' : 'LinkedIn'));
      meta.appendChild(el('span', 'day', i.day)); meta.appendChild(el('span', 'ser', i.series));
      words.appendChild(meta); words.appendChild(el('h3', null, i.title));
      words.appendChild(el('p', 'hint', i.kind === 'reel' ? 'Reel, 1080 × 1920, ' + i.mb + ' MB, subtitles burned in. Source: ' + i.source + '.' : i.channel === 'linkedin' ? 'Document post: a PDF of ' + i.pages + ' pages (the cover is shown). Source: ' + i.source + '.' : 'Carousel of ' + i.pages + ' slides, 1080 × 1350. Scroll sideways to see them. Source: ' + i.source + '.'));
      words.appendChild(el('pre', null, i.caption));
      var row = el('div', 'row'), note = el('span', 'said'), base = 'metanoia-w' + i.week + '-' + i.id;
      row.appendChild(copyBtn(i.caption, i.channel === 'linkedin' ? 'Copy post text' : 'Copy caption'));
      if (i.kind === 'reel') { row.appendChild(saveBtn('Save reel', one(i.video, base + '.mp4'), note)); row.appendChild(saveBtn('Save cover', one(i.cover, base + '-cover.png'), note)); }
      else if (i.channel === 'linkedin') row.appendChild(saveBtn('Save PDF', one(i.dir + '/' + i.pdf, base + '.pdf'), note));
      else row.appendChild(saveBtn('Save slides (zip)', zip(base + '.zip', i.files.map(function (f) { return [i.dir + '/' + f, f]; }), { 'caption.txt': i.caption }), note));
      row.appendChild(note); words.appendChild(row);
      card.appendChild(strip); card.appendChild(words); sec.appendChild(card);
    });
    weeks.appendChild(sec);
  });
  var facts = document.getElementById('facts');
  [[n.ig, 'Instagram carousels'], [n.reel, 'reels'], [n.li, 'LinkedIn documents'], [D.profile.length, 'profile assets']].forEach(function (f) { var s = el('span'); s.appendChild(el('b', null, String(f[0]))); s.appendChild(document.createTextNode(' ' + f[1])); facts.appendChild(s); });

  if (window.claude && window.claude.use) window.claude.use('downloads').then(function (d) { if (!d) return; saver = d; [].forEach.call(document.querySelectorAll('[data-save]'), function (b) { b.hidden = false; }); });
})();
</script>
`;
fs.writeFileSync(path.join(OUT, 'index.html'), html);

/* the files the page needs beside it, for publishing */
const files = [];
man.posts.forEach(p => { p.files.forEach(f => files.push(`${p.dir}/${f}`)); if (p.pdf) files.push(`${p.dir}/${p.pdf}`); });
man.reels.forEach(r => { files.push(r.video, r.cover); });
man.profile.forEach(a => files.push(a.file));
if (man.preview) files.push(man.preview.file);
fs.writeFileSync(path.join(OUT, 'files.json'), JSON.stringify(files));
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB,', files.length, 'files beside it,', (files.reduce((s, f) => s + fs.statSync(path.join(OUT, f)).size, 0) / 1048576).toFixed(0) + ' MB');
