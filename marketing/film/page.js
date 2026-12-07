/* Writes out/index.html: a page for watching the brand film in both languages. Run after film.js. */
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, 'out');
const mb = f => (fs.statSync(path.join(OUT, f)).size / 1048576).toFixed(1);
const ROWS = [['0.0', 'The compass in the dark', '', ''], ['1.5', 'Graduation', 'Kamu lulus.', 'You graduated.'], ['3.0', 'At home with the letters', 'Puluhan lamaran. Tanpa kabar.', 'Dozens of applications. Into silence.'], ['5.0', 'Head in hand', 'Kamu tidak gagal.', 'You are not failing.'], ['6.5', 'The glyph draws itself', 'Kamu belum diberi petanya.', 'You were never given the map.'], ['8.5', 'A walker with a map', 'Persiapan karier, sebagai satu ekspedisi.', 'Career preparation, as one expedition.'], ['10.0', 'The same walk, closer', '5 produk, satu sistem', '5 products, one system'], ['11.5', 'The team over the map', 'Kenali dirimu. Siapkan CV-mu.', 'Know yourself. Build your CV.'], ['13.0', 'A mentor at the table', '7 alat latihan', '7 practice tools'], ['14.5', 'The climb', 'Latihan wawancara, sampai tawaran.', 'Interview practice, through to the offer.'], ['16.0', 'Basecamp at night', '186 film pelajaran, dua bahasa', '186 lesson films, two languages'], ['17.5', 'Three panels', 'Pelajar · Lulusan baru · Profesional muda', 'Students · Graduates · Early professionals'], ['19.5', 'The summit at sunrise', 'Sampai 90 hari pertamamu bekerja.', 'Through your first 90 days at work.'], ['22.5', 'The wall of lesson films', 'Lima produk. Satu peta.', 'Five products. One map.'], ['26.0', 'End card', 'Untuk kamu. Peta karier yang tidak pernah kamu terima.', 'For you. The career map you were never given.']];
const TAKEN = [['Opens cold on one object in the dark', 'Opens on the compass'], ['A person in their own world; the product arrives as a glowing icon', 'A graduate and the silence after the applications; the glyph draws itself in gold'], ['Three proof points set large in gold over the action', 'Three figures that are true today: 5 products, 7 practice tools, 186 lesson films'], ['The product seen in use between the proof points', 'The products named over the expedition'], ['A three-way split screen of the people it is for', 'Students, graduates, early professionals'], ['A wall of alumni portraits that pulls back', 'A wall of the lesson films that pulls back to the glyph'], ['A light end card: logo, a line whose last word rotates, one action', 'Paper end card: lockup, “Untuk … kamu”, the address'], ['Letterboxed; a cut about every 1.7 seconds, on the beat', 'The same frame; fourteen cuts, each on a beat of the score']];
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const html = `<title>Metanoia Labs Brand Film</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Playfair+Display:ital,wght@0,500;0,600;1,500&family=Roboto+Condensed:wght@600;700&display=swap">
<style>
/* layout: the film first, full width; under it what was taken from the reference, then the cut line by line */
:root{--bg:#F5EFE6;--surface:#FCFAF5;--ink:#0B1120;--muted:#4C5667;--line:#DDD3C2;--gold:#8B6914;--fill:#C9A84C;--on-fill:#0B1120;
  --display:'Playfair Display',Georgia,serif;--label:'Roboto Condensed','Arial Narrow',sans-serif;--text:'Inter',system-ui,sans-serif}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#070B16;--surface:#0F1828;--ink:#F5EFE6;--muted:#B4BDCB;--line:#24324A;--gold:#E8C766;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#070B16;--surface:#0F1828;--ink:#F5EFE6;--muted:#B4BDCB;--line:#24324A;--gold:#E8C766;color-scheme:dark}
*{box-sizing:border-box}
body{background:var(--bg);color:var(--ink);font:400 16px/1.55 var(--text);padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));padding-block:28px 64px}
.wrap{max-width:1040px;margin:0 auto;display:flex;flex-direction:column;gap:40px}
h1{font:500 clamp(2rem,5.4vw,3.2rem)/1.04 var(--display);letter-spacing:-.03em;margin:0;text-wrap:balance}h1 em{color:var(--gold)}
h2{font:600 1.5rem/1.15 var(--display);letter-spacing:-.015em;margin:0}
p{margin:0}.kick{font:700 .8rem/1 var(--label);letter-spacing:.2em;text-transform:uppercase;color:var(--gold)}
.lead{color:var(--muted);max-width:64ch;font-size:1.05rem}
header,section{display:flex;flex-direction:column;gap:14px}
.tabs{display:flex;gap:8px;flex-wrap:wrap}
button{font:700 .82rem/1 var(--label);letter-spacing:.12em;text-transform:uppercase;padding:12px 16px;border:1.5px solid var(--fill);background:transparent;color:var(--ink);cursor:pointer}
button[aria-pressed="true"],button.go{background:var(--fill);color:var(--on-fill)}button:focus-visible{outline:2px solid var(--ink);outline-offset:2px}button[disabled]{opacity:.55}
video{width:100%;height:auto;aspect-ratio:16/9;background:#000;display:block}
.row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.said{font-size:.86rem;color:var(--muted)}
.tw{overflow-x:auto}table{border-collapse:collapse;width:100%;min-width:560px;font-size:.95rem}
th,td{text-align:left;vertical-align:top;padding:10px 12px 10px 0;border-top:1px solid var(--line)}th{font:700 .76rem/1.2 var(--label);letter-spacing:.14em;text-transform:uppercase;color:var(--muted);border-top:0}
td.t{font-variant-numeric:tabular-nums;color:var(--gold);white-space:nowrap;font-weight:600}td.m{color:var(--muted)}
ul{margin:0;padding-left:1.2em;display:flex;flex-direction:column;gap:6px;max-width:70ch}
</style>
<div class="wrap">
  <header>
    <span class="kick">Metanoia Labs · brand film · 30 seconds</span>
    <h1>You were never given <em>the map.</em></h1>
    <p class="lead">An introduction to Metanoia Labs for Instagram, LinkedIn and the website: who it is for, what it offers, and where to start. In Indonesian and English, 1920 × 1080, with an original score.</p>
  </header>
  <section>
    <div class="tabs" role="group" aria-label="Language"><button type="button" id="b-id" aria-pressed="true">Bahasa Indonesia</button><button type="button" id="b-en" aria-pressed="false">English</button></div>
    <video id="v" controls playsinline preload="metadata" poster="metanoia-labs-intro-id-poster.jpg" src="metanoia-labs-intro-id-web.mp4"></video>
    <div class="row"><button type="button" class="go" id="save" hidden>Save this version</button><span class="said" id="said">Web copy, 1920 × 1080: Indonesian ${mb('metanoia-labs-intro-id-web.mp4')} MB · English ${mb('metanoia-labs-intro-en-web.mp4')} MB</span></div>
  </section>
  <section>
    <span class="kick">Observe, emulate, adapt</span>
    <h2>What was taken from the reference</h2>
    <div class="tw"><table><thead><tr><th>The reference</th><th>This film</th></tr></thead><tbody>${TAKEN.map(r => `<tr><td class="m">${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table></div>
    <p class="lead">Not taken: its voice-over, its claims of users and alumni, its colours and type. The film states only what is true of Metanoia Labs today.</p>
  </section>
  <section>
    <span class="kick">The cut</span>
    <h2>Shot by shot</h2>
    <div class="tw"><table><thead><tr><th>Time</th><th>Picture</th><th>Indonesian</th><th>English</th></tr></thead><tbody>${ROWS.map(r => `<tr><td class="t">${r[0]}</td><td class="m">${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td></tr>`).join('')}</tbody></table></div>
  </section>
  <section>
    <span class="kick">Notes</span>
    <h2>Things to know</h2>
    <ul><li>There is no voice-over: the words are on screen and the score carries the pace. A recorded voice can be laid over it.</li><li>The footage is the website's own. It shows people, and its licence records are still to be completed, as for the site. Four clips carry a small four-point star low on the right, the kind of mark a video generator leaves; the film frames those shots so the mark sits behind the letterbox.</li><li>This page plays a lighter copy of each film. The full-quality masters are separate files, for uploading to Instagram and LinkedIn.</li><li>The score is original, made for this film; nothing in it is sampled or licensed.</li><li>Every figure can be counted on the platform: five products, seven practice tools, 186 lesson films.</li></ul>
  </section>
</div>
<script>
(function () {
  var v = document.getElementById('v'), lang = 'id', saver = null, said = document.getElementById('said'), save = document.getElementById('save');
  function pick(l) { lang = l; ['id', 'en'].forEach(function (x) { document.getElementById('b-' + x).setAttribute('aria-pressed', String(x === l)); }); v.pause(); v.poster = 'metanoia-labs-intro-' + l + '-poster.jpg'; v.src = 'metanoia-labs-intro-' + l + '-web.mp4'; }
  document.getElementById('b-id').addEventListener('click', function () { pick('id'); });
  document.getElementById('b-en').addEventListener('click', function () { pick('en'); });
  save.addEventListener('click', function () {
    if (!saver) return; save.disabled = true; said.textContent = 'Preparing…'; var name = 'metanoia-labs-intro-' + lang + '.mp4';
    fetch(name.replace('.mp4', '-web.mp4')).then(function (r) { if (!r.ok) throw new Error('missing'); return r.blob(); }).then(function (b) { return saver.save({ filename: name, data: b }); }).then(function () { said.textContent = 'Saved.'; }, function (e) {
      var c = e && e.code; said.textContent = c === 'declined' ? 'Not saved.' : c === 'rate_limited' ? 'One save at a time: try again in a moment.' : c === 'host_unavailable' || c === 'unavailable' ? 'This app cannot save files. Open the page in a browser on a computer.' : 'Could not prepare the file. Try again.';
    }).then(function () { save.disabled = false; });
  });
  if (window.claude && window.claude.use) window.claude.use('downloads').then(function (d) { if (!d) return; saver = d; save.hidden = false; });
})();
</script>
`;
fs.writeFileSync(path.join(OUT, 'index.html'), html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
