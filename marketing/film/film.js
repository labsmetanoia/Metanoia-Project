/* The Metanoia Labs brand film: thirty seconds, cut from the site's own footage, with type from the social design
 * system and an original score (score.py).
 *
 *   node marketing/film/film.js            both languages
 *   node marketing/film/film.js id         Indonesian only (also: en)
 *   node marketing/film/film.js id still   one frame every second, for review, no video
 *
 * Writes marketing/film/out/metanoia-labs-intro-<lang>.mp4 (1920 x 1080, 24 frames a second), a lighter
 * -web.mp4 of the same picture for embedding in a page, and a poster.
 * Needs Playwright with Chromium, ffmpeg, and python3 with numpy.
 *
 * How it is made: every shot's frames are pulled from the footage with ffmpeg; a page draws the film one frame at
 * a time (footage, grade, type, graphics) for a given time t; each frame is photographed and the pictures are
 * joined to the score. The score runs at 120 beats a minute, so every cut is on a beat.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = (() => { try { return require('playwright-core'); } catch (e) { return require('playwright'); } })();
const K = require('../social/kit.js');
const C = K.C;

const ASSETS = path.resolve(__dirname, '../../prototype/assets'), OUT = path.join(__dirname, 'out'), WORK = path.join(OUT, '_work');
const [only, mode] = process.argv.slice(2);
const FPS = 24, DUR = 30;
const mk = d => { fs.mkdirSync(d, { recursive: true }); return d; };

/* the cut: [id, clip, start in the clip, start in the film, end in the film, where the slow push-in aims, how far the picture sits down].
   Four clips carry their generator's mark low on the right; sitting those 95px lower puts it behind the letterbox. */
const SHOTS = [
  ['grad', 'fresh-graduate-hero', 0.4, 1.5, 3.0, '50% 60%'],
  ['worry', 'fresh-graduate-hero', 6.6, 3.0, 5.0, '40% 40%'],
  ['tired', 'for-mentor', 0.2, 5.0, 6.5, '50% 40%', 95],
  ['call', '01-call-v2', 1.0, 8.5, 10.0, '60% 50%'],
  ['call2', '01-call-v2', 6.0, 10.0, 11.5, '50% 45%'],
  ['prep', '02-prep', 2.0, 11.5, 13.0, '50% 55%', 95],
  ['mentor', 'for-mentor', 3.15, 13.0, 14.5, '50% 50%', 95],
  ['climb', '03-climb', 4.0, 14.5, 16.0, '45% 40%'],
  ['camp', '04-basecamp', 1.0, 16.0, 17.5, '50% 60%', 95],
  ['summit', '05-summit', 6.4, 19.5, 22.5, '45% 35%']
];
const SPLIT = [['sp1', 'student-hero', 4.3], ['sp2', 'fresh-graduate-hero', 0.5], ['sp3', 'early-professional-hero', 9.2]];   // 17.5 to 19.5

const T = {
  id: { grad: 'Kamu lulus.', worry: 'Puluhan lamaran. <em>Tanpa kabar.</em>', tired: 'Kamu tidak gagal.', mark: 'Kamu belum diberi <em>petanya.</em>',
    call: ['Metanoia Labs', 'Persiapan karier, <em>sebagai satu ekspedisi.</em>'], five: ['5', 'produk, satu sistem'], prep: ['The Map · The Pack', 'Kenali dirimu. Siapkan CV-mu.'],
    tools: ['7', 'alat latihan', ['ATS Checker', 'Interview Specialist', 'Test Lab']], climb: ['The Rope', 'Latihan wawancara, sampai tawaran.'], films: ['186', 'film pelajaran, dua bahasa'],
    split: ['Pelajar', 'Lulusan baru', 'Profesional muda'], summit: ['The Route', 'Sampai <em>90 hari pertamamu</em> bekerja.'], wall: 'Lima produk. <em>Satu peta.</em>',
    forw: 'Untuk', who: ['pelajar', 'lulusan baru', 'profesional muda', 'kamu.'], tag: 'Peta karier yang tidak pernah kamu terima.', cta: 'Mulai gratis', free: 'Basecamp gratis, selamanya' },
  en: { grad: 'You graduated.', worry: 'Dozens of applications. <em>Into silence.</em>', tired: 'You are not failing.', mark: 'You were never given <em>the map.</em>',
    call: ['Metanoia Labs', 'Career preparation, <em>as one expedition.</em>'], five: ['5', 'products, one system'], prep: ['The Map · The Pack', 'Know yourself. Build your CV.'],
    tools: ['7', 'practice tools', ['ATS Checker', 'Interview Specialist', 'Test Lab']], climb: ['The Rope', 'Interview practice, through to the offer.'], films: ['186', 'lesson films, two languages'],
    split: ['Students', 'Graduates', 'Early professionals'], summit: ['The Route', 'Through <em>your first 90 days</em> at work.'], wall: 'Five products. <em>One map.</em>',
    forw: 'For', who: ['students', 'graduates', 'early professionals', 'you.'], tag: 'The career map you were never given.', cta: 'Start free', free: 'Basecamp is free, always' }
};

/* ── footage → frames ── */
function frames() {
  const ex = (id, clip, ss, d) => { const dir = path.join(WORK, 'f', id), key = path.join(dir, 'from.txt'), from = clip + ' ' + ss + ' ' + d;
    if (fs.existsSync(key) && fs.readFileSync(key, 'utf8') === from) return; fs.rmSync(dir, { recursive: true, force: true }); mk(dir);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', String(ss), '-t', String(d + 0.2), '-i', path.join(ASSETS, clip + '.mp4'), '-vf', 'fps=24,scale=1920:1080:flags=lanczos,unsharp=5:5:0.5', '-q:v', '3', path.join(dir, '%04d.jpg')]); fs.writeFileSync(key, from); };
  SHOTS.forEach(([id, clip, ss, a, b]) => ex(id, clip, ss, b - a));
  SPLIT.forEach(([id, clip, ss]) => ex(id, clip, ss, 2));
  const wall = mk(path.join(WORK, 'wall')), posters = fs.readdirSync(path.join(ASSETS, 'lms/films')).filter(f => /-id-poster\.jpg$/.test(f)).sort();
  const pick = []; for (let i = 0; i < 108; i++) pick.push(posters[Math.floor(i * posters.length / 108 + (i * 37) % 3) % posters.length]);
  pick.forEach((f, i) => { const o = path.join(wall, i + '.jpg'); if (!fs.existsSync(o)) execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(ASSETS, 'lms/films', f), '-vf', 'scale=320:180', '-q:v', '4', o]); });
}

/* ── the page that draws one frame ── */
function html(lang) {
  const L = T[lang], F = 'file://' + path.join(WORK, 'f'), W = 'file://' + path.join(WORK, 'wall');
  const b64 = (f, type) => `data:image/${type};base64,${fs.readFileSync(f).toString('base64')}`;
  const ov = (a, b, cls, inner, extra) => `<div class="ov ${cls}" data-a="${a}" data-b="${b}"${extra || ''}>${inner}</div>`;
  const cap = (a, b, label, line) => ov(a, b, 'cap', `<span class="lab">${label}</span><p class="line">${line}</p>`);
  const fig = (a, b, n, unit) => ov(a, b, 'fig', `<b>${n}</b><span>${unit}</span>`);
  const PRODUCTS = ['The Map', 'The Pack', 'The Rope', 'The Route', 'The Compass'];
  const GLYPH = (id, sw) => `<svg id="${id}" viewBox="0 0 40 40" fill="none"><defs><linearGradient id="${id}g" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#C97B1E"/><stop offset="55%" stop-color="#E8C766"/><stop offset="100%" stop-color="#FFD98A"/></linearGradient></defs><circle class="gc" cx="20" cy="20" r="18.2" stroke="url(#${id}g)" stroke-width="${sw * 0.66}" pathLength="100"/><path class="gp" d="M9 26.5 L15.5 13 L20 20 L24.5 11 L31 26.5" stroke="url(#${id}g)" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" pathLength="100"/><circle class="gd" cx="24.5" cy="11" r="1.9" fill="#F59E0B"/></svg>`;
  return `<!doctype html><html><head><meta charset="utf-8"><style>${K.FONT_CSS}
*{box-sizing:border-box;margin:0;padding:0}
body{width:1920px;height:1080px;overflow:hidden;background:#000;color:${C.paper};font-family:'Inter',sans-serif}
#pic{position:absolute;left:0;top:138px;width:1920px;height:804px;overflow:hidden;background:#05080F}
.bg{position:absolute;left:0;top:-138px;width:1920px;height:1080px;object-fit:cover;filter:contrast(1.07) saturate(.8) brightness(.93);will-change:transform}
.panel{position:absolute;top:0;height:804px;overflow:hidden}.panel .bg{top:-138px}
#grade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,17,32,.34) 0%,rgba(11,17,32,.05) 34%,rgba(11,17,32,.1) 60%,rgba(7,11,22,.72) 100%),radial-gradient(120% 90% at 50% 45%,rgba(0,0,0,0) 52%,rgba(3,5,12,.6) 100%);mix-blend-mode:normal}
#tint{position:absolute;inset:0;background:linear-gradient(120deg,rgba(18,34,74,.26),rgba(201,168,76,.1));mix-blend-mode:soft-light}
#grain{position:absolute;inset:-200px;background-size:320px 320px;opacity:.1;background-image:url(${b64(path.join(__dirname, '../social/art/grain.png'), 'png')})}
.bar{position:absolute;left:0;width:1920px;height:138px;background:#000;z-index:50}
.ov{position:absolute;will-change:transform,opacity}
em{font-style:italic;font-weight:500;color:${C.lit}}
.small{left:120px;bottom:76px;font:500 80px/1.08 'Playfair Display',serif;letter-spacing:-.025em;text-shadow:0 2px 24px rgba(0,0,0,.6)}
.big{left:120px;right:120px;bottom:78px;font:500 138px/1.0 'Playfair Display',serif;letter-spacing:-.035em;text-shadow:0 4px 40px rgba(0,0,0,.6)}
.centre{left:0;right:0;text-align:center;font:500 124px/1.04 'Playfair Display',serif;letter-spacing:-.035em;text-shadow:0 4px 40px rgba(0,0,0,.7)}
.cap{left:120px;bottom:72px;max-width:1560px}.cap .lab,.lab{display:block;font:700 30px/1 'Roboto Condensed',sans-serif;letter-spacing:.3em;text-transform:uppercase;color:${C.lit};margin-bottom:22px;text-shadow:0 2px 16px rgba(0,0,0,.7)}
.cap .line{font:500 94px/1.04 'Playfair Display',serif;letter-spacing:-.03em;text-shadow:0 3px 30px rgba(0,0,0,.65)}
.fig{left:120px;bottom:64px;display:flex;align-items:baseline;gap:30px;text-shadow:0 4px 40px rgba(0,0,0,.6)}.fig b{font:500 330px/.8 'Playfair Display',serif;letter-spacing:-.05em;color:${C.lit}}.fig span{font:500 84px/1.02 'Playfair Display',serif;letter-spacing:-.03em;max-width:1240px}
.chip{position:absolute;right:120px;background:rgba(11,17,32,.78);border:1.5px solid rgba(232,199,102,.55);color:${C.paper};font:600 44px/1 'Playfair Display',serif;letter-spacing:-.01em;padding:20px 38px 23px;border-radius:99px;backdrop-filter:blur(6px)}
.chip i{font:700 21px/1 'Roboto Condensed',sans-serif;font-style:normal;letter-spacing:.22em;color:${C.lit};margin-right:16px;vertical-align:4px}
.card{position:absolute;width:380px;height:214px;border-radius:10px;overflow:hidden;box-shadow:0 30px 70px rgba(0,0,0,.6),0 0 0 1.5px rgba(232,199,102,.55);background:${C.navy} center/cover}
.tool{position:absolute;background:${C.sheet};color:${C.ink};padding:22px 28px 24px;box-shadow:0 30px 60px rgba(0,0,0,.55);font:600 42px/1 'Playfair Display',serif;letter-spacing:-.01em}.tool small{display:block;font:600 17px/1 'Roboto Condensed',sans-serif;letter-spacing:.24em;text-transform:uppercase;color:#7C8696;margin-bottom:12px}
#s1{position:absolute;inset:0;background:radial-gradient(60% 80% at 62% 50%,#16233D 0%,#070B16 60%,#000 100%)}
#compass{position:absolute;left:1010px;top:150px;width:700px;height:504px;background:center/contain no-repeat url(${b64(path.join(ASSETS, 'nav-compass.png'), 'png')});filter:drop-shadow(0 40px 60px rgba(0,0,0,.7))}
#sweep{position:absolute;inset:0;background:radial-gradient(40% 60% at var(--x) 40%,rgba(255,217,138,.2),rgba(255,217,138,0) 70%)}
#mark{position:absolute;left:0;right:0;top:96px;height:330px;display:flex;justify-content:center}#mark svg{width:300px;height:300px;filter:drop-shadow(0 0 50px rgba(232,199,102,.55))}
.gc,.gp{stroke-dasharray:100;stroke-dashoffset:var(--d,100)}
.div{position:absolute;top:0;width:8px;height:804px;background:#000;z-index:5}
.who{position:absolute;bottom:64px;font:700 36px/1 'Roboto Condensed',sans-serif;letter-spacing:.26em;text-transform:uppercase;color:#fff;text-shadow:0 2px 20px rgba(0,0,0,.9),0 0 60px rgba(0,0,0,.8);z-index:6}
#wall{position:absolute;left:0;top:-3px;width:1920px;height:810px;display:grid;grid-template-columns:repeat(12,160px);grid-auto-rows:90px;transform-origin:50% 50%}#wall img{width:160px;height:90px;display:block;filter:saturate(.6) brightness(.66) contrast(1.08)}
#wallt{position:absolute;inset:0;background:radial-gradient(70% 90% at 50% 50%,rgba(11,17,32,.56),rgba(7,11,22,.9));}
#wmark{position:absolute;left:0;right:0;top:70px;display:flex;justify-content:center}#wmark svg{width:360px;height:360px;filter:drop-shadow(0 0 60px rgba(232,199,102,.5))}
#end{position:absolute;inset:0;background:${C.paper};color:${C.navy}}#end .gr{position:absolute;inset:0;background-image:linear-gradient(rgba(11,17,32,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(11,17,32,.05) 1px,transparent 1px);background-size:54px 54px}
#lock{position:absolute;left:0;right:0;top:96px;display:flex;justify-content:center;align-items:center;gap:32px}#lock svg{width:150px;height:150px}
#lock .wmk{font:700 88px/1 'Roboto Condensed',sans-serif;letter-spacing:.3em;margin-right:-.1em}#lock i{width:4px;height:88px;background:${C.gold}}#lock .lb{font:600 54px/1 'Roboto Condensed',sans-serif;letter-spacing:.5em;color:${C.goldDeep}}
#for{position:absolute;left:0;right:0;top:316px;text-align:center;font:500 118px/1.05 'Playfair Display',serif;letter-spacing:-.035em}#for em{color:${C.goldDeep}}
#tag{position:absolute;left:0;right:0;top:480px;text-align:center;font:400 46px/1.3 'Inter',sans-serif;color:#4C5667}
#cta{position:absolute;left:0;right:0;top:600px;display:flex;justify-content:center;align-items:center;gap:30px}#cta .btn{background:${C.gold};color:${C.navy};font:600 50px/1 'Inter',sans-serif;letter-spacing:-.01em;padding:32px 46px;display:flex;gap:28px}#cta .fr{font:700 26px/1.5 'Roboto Condensed',sans-serif;letter-spacing:.26em;text-transform:uppercase;color:#5F6979;text-align:left}
.cm{position:absolute;width:26px;height:26px;border:0 solid rgba(11,17,32,.4)}
</style></head><body>
<div id="pic">
  <img class="bg" id="bg">
  <div id="split">${SPLIT.map((s, i) => `<div class="panel" style="left:${i * 640}px;width:640px"><img class="bg" id="${s[0]}" style="left:${[-560, -640, -700][i]}px"></div>`).join('')}<i class="div" style="left:636px"></i><i class="div" style="left:1276px"></i>${L.split.map((w, i) => `<span class="who" style="left:${i * 640 + 48}px">${w}</span>`).join('')}</div>
  <div id="s1"><div id="compass"></div><div id="sweep"></div></div>
  <div id="wallbox"><div id="wall">${Array.from({ length: 108 }, (_, i) => `<img src="${W}/${i}.jpg">`).join('')}</div><div id="wallt"></div><div id="wmark">${GLYPH('wg', 2.2)}</div></div>
  <div id="grade"></div><div id="tint"></div>
  <div id="mark">${GLYPH('mg', 2.4)}</div>
  ${ov(1.7, 3.0, 'small', L.grad)}${ov(3.2, 5.0, 'small', L.worry)}${ov(5.2, 6.5, 'big', L.tired)}
  ${ov(7.1, 8.5, 'centre', L.mark, ' style="top:450px"')}
  ${cap(8.7, 10.0, L.call[0], L.call[1])}${fig(10.1, 11.5, L.five[0], L.five[1])}
  ${PRODUCTS.map((p, i) => ov(10.25 + i * 0.16, 11.5, 'chip', `<i>0${i + 1}</i>${p}`, ` style="top:${60 + i * 108}px" data-x="60"`)).join('')}
  ${cap(11.7, 13.0, L.prep[0], L.prep[1])}
  ${fig(13.1, 14.5, L.tools[0], L.tools[1])}${L.tools[2].map((t, i) => ov(13.25 + i * 0.18, 14.5, 'tool', `<small>${lang === 'id' ? 'Alat' : 'Tool'} 0${i + 1}</small>${t}`, ` style="right:${[110, 600, 1120][i]}px;top:${[44, 56, 40][i]}px;transform-origin:center" data-rot="${[-3, 2, -2][i]}"`)).join('')}
  ${cap(14.7, 16.0, L.climb[0], L.climb[1])}
  ${fig(16.1, 17.5, L.films[0], L.films[1])}${[7, 31, 58, 83].map((n, i) => ov(16.2 + i * 0.14, 17.5, 'card', '', ` style="right:${[90, 520, 300, 950][i]}px;top:${[36, 66, 268, 44][i]}px;background-image:url(${W}/${n}.jpg)" data-drift="${[14, -10, 10, -14][i]}"`)).join('')}
  ${cap(19.8, 22.5, L.summit[0], L.summit[1])}
  ${ov(23.3, 26.0, 'centre', L.wall, ' style="top:500px"')}
  <div id="end"><div class="gr"></div><div id="lock">${GLYPH('eg', 2.4)}<span class="wmk">METANOIA</span><i></i><span class="lb">LABS</span></div><div id="for"></div><p id="tag">${L.tag}</p><div id="cta"><div class="btn"><span>metanoialabs.net</span><b>→</b></div><p class="fr">${L.cta}<br>${L.free}</p></div>
    <i class="cm" style="left:40px;top:30px;border-left-width:2px;border-top-width:2px"></i><i class="cm" style="right:40px;top:30px;border-right-width:2px;border-top-width:2px"></i><i class="cm" style="left:40px;bottom:30px;border-left-width:2px;border-bottom-width:2px"></i><i class="cm" style="right:40px;bottom:30px;border-right-width:2px;border-bottom-width:2px"></i></div>
  <div id="grain"></div>
</div>
<div class="bar" style="top:0"></div><div class="bar" style="bottom:0"></div>
<script>
var SHOTS=${JSON.stringify(SHOTS)},SPLIT=${JSON.stringify(SPLIT)},F=${JSON.stringify(F)},L=${JSON.stringify({ forw: L.forw, who: L.who })};
var $=function(i){return document.getElementById(i)},cl=function(x){return x<0?0:x>1?1:x},E=function(x){x=cl(x);return 1-Math.pow(1-x,3)},IO=function(x){x=cl(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
var pad=function(n){return String(n).padStart(4,'0')},show=function(e,on){e.style.display=on?'':'none'};
function glyph(id,p){var s=$(id);s.querySelector('.gc').style.setProperty('--d',100-100*IO(p/.7));s.querySelector('.gp').style.setProperty('--d',100-100*IO((p-.25)/.6));s.querySelector('.gd').style.opacity=E((p-.8)/.2);}
window.draw=function(t){var wait=[],bg=$('bg'),shot=null;
  SHOTS.forEach(function(s){if(t>=s[3]&&t<s[4])shot=s;});
  var held=t>=6.5&&t<8.5; if(held)shot=SHOTS[2];
  show(bg,!!shot);
  if(shot){var a=shot[3],b=shot[4],n=held?Math.round((b-a)*24):Math.min(Math.round((b-a)*24),Math.floor((t-a)*24)+1),src=F+'/'+shot[0]+'/'+pad(n)+'.jpg';
    if(bg.getAttribute('src')!==src){bg.src=src;wait.push(bg.decode().catch(function(){}));}
    var k=held?1.12:1.05+.055*(t-a)/(b-a);bg.style.transformOrigin=shot[5];bg.style.transform='translateY('+(shot[6]||0)+'px) scale('+k.toFixed(4)+')';
    bg.style.filter=held?'blur(16px) brightness(.34) saturate(.6)':'contrast(1.07) saturate(.8) brightness(.93)';}
  var sp=t>=17.5&&t<19.5;show($('split'),sp);
  if(sp)SPLIT.forEach(function(s,i){var im=$(s[0]),n=Math.min(48,Math.floor((t-17.5)*24)+1),src=F+'/'+s[0]+'/'+pad(n)+'.jpg';if(im.getAttribute('src')!==src){im.src=src;wait.push(im.decode().catch(function(){}));}
    var p=E((t-17.5+.22-i*.1)/.45);im.parentNode.style.transform='translateY('+((1-p)*50).toFixed(1)+'px)';im.parentNode.style.opacity=p;im.style.transform='scale('+(1.04+.03*(t-17.5)).toFixed(4)+')';});
  [].forEach.call(document.querySelectorAll('.who'),function(w,i){w.style.opacity=E((t-17.75-i*.1)/.35);});
  show($('s1'),t<1.5);if(t<1.5){$('s1').style.opacity=E(t/.5);$('compass').style.transform='rotate('+(-14+t*9).toFixed(2)+'deg) scale('+(1+.05*t).toFixed(3)+')';$('sweep').style.setProperty('--x',(30+t*36)+'%');}
  show($('mark'),held);if(held)glyph('mg',(t-6.5)/1.0);
  var wl=t>=22.5&&t<26;show($('wallbox'),wl);if(wl){var z=3.1-2.1*IO((t-22.5)/2.9);$('wall').style.transform='scale('+z.toFixed(4)+')';$('wallt').style.opacity=.4+.5*E((t-24.2)/1.2);show($('wmark'),t>=24.4);glyph('wg',(t-24.4)/1.1);}
  show($('grade'),t>=1.5&&t<26);show($('tint'),t>=1.5&&t<26);
  [].forEach.call(document.querySelectorAll('.ov'),function(e){var a=+e.dataset.a,b=+e.dataset.b,on=t>=a&&t<b;show(e,on);if(!on)return;
    var p=E((t-a)/.5),q=E((b-t)/.22);e.style.opacity=Math.min(p,q);
    var tr=e.dataset.x?'translateX('+((1-p)*(+e.dataset.x)).toFixed(1)+'px)':'translateY('+((1-p)*30).toFixed(1)+'px)';
    if(e.dataset.rot)tr+=' rotate('+e.dataset.rot+'deg)';if(e.dataset.drift)tr+=' translateY('+((t-a)*(+e.dataset.drift)).toFixed(1)+'px) scale('+(0.94+.06*p).toFixed(3)+')';e.style.transform=tr;});
  var en=t>=26;show($('end'),en);if(en){var u=t-26;glyph('eg',u/.9);$('lock').style.opacity=E((u+.15)/.35);
    [].forEach.call($('lock').children,function(c,i){if(i)c.style.opacity=E((u-.3-i*.08)/.4);});
    var idx=Math.min(3,Math.floor((u-.7)/.5));var f=$('for');f.style.opacity=u<.7?0:1;
    if(u>=.7){var loc=(u-.7)-idx*.5,pp=idx<3?E(loc/.2):E(loc/.3);f.innerHTML=L.forw+' <em style="display:inline-block;opacity:'+pp.toFixed(3)+';transform:translateY('+((1-pp)*22).toFixed(1)+'px)">'+L.who[idx]+'</em>';}
    $('tag').style.opacity=E((u-2.4)/.5);$('cta').style.opacity=E((u-2.8)/.5);$('cta').style.transform='translateY('+((1-E((u-2.8)/.5))*20).toFixed(1)+'px)';}
  /* film grain moves over the footage, lightly: every frame of it costs file size. On the end card it holds still, as paper. */
  var gt=t>=26?0:t;$('grain').style.transform='translate('+((gt*24*37)%160)+'px,'+((gt*24*53)%160)+'px)';$('grain').style.opacity=t>=26?.13:.045;
  return Promise.all(wait);};
</script></body></html>`;
}

(async () => {
  mk(OUT); mk(WORK); frames();
  const score = path.join(WORK, 'score.wav'); execFileSync('python3', [path.join(__dirname, 'score.py'), score]);
  const br = await chromium.launch({ executablePath: process.env.CHROME || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined) });
  for (const lang of ['id', 'en']) {
    if (only && only !== 'all' && only !== lang) continue;
    const page = await br.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const file = path.join(WORK, `film-${lang}.html`); fs.writeFileSync(file, html(lang));
    await page.goto('file://' + file); await page.evaluate(() => document.fonts.ready);
    const dir = mk(path.join(WORK, 'out-' + lang)); const step = mode === 'still' ? FPS / 2 : 1;
    for (let i = 0; i < DUR * FPS; i += step) { await page.evaluate(t => window.draw(t), i / FPS); await page.screenshot({ path: path.join(dir, String(mode === 'still' ? i / step : i).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: mode === 'still' ? 70 : 95 }); }
    await page.close();
    if (mode === 'still') { console.log('stills', lang, dir); continue; }
    const out = path.join(OUT, `metanoia-labs-intro-${lang}.mp4`);
    const enc = (to, v, ab) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(dir, '%04d.jpg'), '-i', score, '-t', String(DUR), '-c:v', 'libx264', '-preset', 'slow', ...v, '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', ab, '-movflags', '+faststart', to]);
    enc(out, ['-crf', '20'], '192k');                                                            /* the master, for uploading */
    enc(out.replace('.mp4', '-web.mp4'), ['-crf', '23', '-maxrate', '3400k', '-bufsize', '6800k'], '128k'); /* under 15 MB, for a web page */
    fs.copyFileSync(path.join(dir, String(Math.round(7.9 * FPS)).padStart(4, '0') + '.jpg'), path.join(OUT, `metanoia-labs-intro-${lang}-poster.jpg`));
    console.log('film', lang, (fs.statSync(out).size / 1048576).toFixed(1) + ' MB', 'web', (fs.statSync(out.replace('.mp4', '-web.mp4')).size / 1048576).toFixed(1) + ' MB');
  }
  await br.close();
})().catch(e => { console.error(e); process.exit(1); });
