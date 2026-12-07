/* Metanoia Labs social kit: the visual system for Instagram and LinkedIn posts.
 *
 * One frame for every slide (series tag top-left, slide count top-right, the logo lockup bottom-left, a source or the
 * site address bottom-right), in the site's own palette and type: night navy, trail gold and paper; Playfair Display
 * for headlines, Roboto Condensed and Inter for text, Caveat for a handwritten note. The contour lines and the
 * dashed trail come from the lesson films. Everything is drawn here: no stock pictures, no outside fonts.
 *
 * slide(spec, ctx) → the HTML of one 1080 × 1350 slide.  page(slides) → a full document for the renderer.
 */
const fs = require('fs');
const path = require('path');

const FONTS = path.resolve(__dirname, '../../prototype/assets/fonts');
const face = (family, file, weight, style) => {
  const b64 = fs.readFileSync(path.join(FONTS, file)).toString('base64');
  return `@font-face{font-family:'${family}';font-weight:${weight};font-style:${style || 'normal'};src:url(data:font/woff2;base64,${b64}) format('woff2')}`;
};
const FONT_CSS = [
  face('Playfair Display', 'playfair-display-600-normal-latin.woff2', 600), face('Playfair Display', 'playfair-display-700-normal-latin.woff2', 700),
  face('Playfair Display', 'playfair-display-600-italic-latin.woff2', 600, 'italic'),
  face('Roboto Condensed', 'roboto-condensed-100-900-normal-latin.woff2', '100 900'), face('Roboto Condensed', 'roboto-condensed-100-900-italic-latin.woff2', '100 900', 'italic'),
  face('Inter', 'inter-400-normal-latin.woff2', 400), face('Inter', 'inter-600-normal-latin.woff2', 600), face('Inter', 'inter-700-normal-latin.woff2', 700),
  face('Caveat', 'caveat-600-normal-latin.woff2', 600)
].join('\n');

const C = { navy: '#0B1120', deep: '#050A12', card: '#111B2E', gold: '#C9A84C', bright: '#F0D878', goldDeep: '#8B6914', paper: '#F5EFE6', ink: '#1B2434', mutedD: '#A9B6C8', mutedL: '#5A6A80' };

const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* *phrase* is the emphasis (gold on navy, a gold underline on paper); a line break stays a line break */
const md = s => esc(s).replace(/([A-Za-z0-9\u00c0-\u024f]+(?:-[A-Za-z0-9\u00c0-\u024f]+)+)/g, '<span class="nb">$1</span>').replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');

/* ── drawn elements ── */
function rng(seed) { let x = seed * 2654435761 % 4294967296 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
/* map contour lines around two off-centre peaks */
function topo(seed, w, h, stroke, opacity) {
  const r = rng(seed + 7), out = [];
  const peaks = [[w * (0.78 + r() * 0.3), h * (0.02 + r() * 0.2), 9], [w * (-0.12 + r() * 0.3), h * (0.72 + r() * 0.3), 8]];
  peaks.forEach(([cx, cy, rings]) => {
    const a = 0.08 + r() * 0.07, b = 0.04 + r() * 0.05, p1 = r() * 6.28, p2 = r() * 6.28;
    for (let k = 1; k <= rings; k++) {
      const R = 70 + k * (62 + r() * 10), pts = [];
      for (let i = 0; i <= 72; i++) { const t = i / 72 * Math.PI * 2, rr = R * (1 + a * Math.sin(3 * t + p1) + b * Math.sin(5 * t + p2 + k * 0.2)); pts.push((cx + rr * Math.cos(t)).toFixed(1) + ',' + (cy + rr * Math.sin(t) * 0.82).toFixed(1)); }
      out.push(`<polyline points="${pts.join(' ')}" />`);
    }
  });
  return `<svg class="topo" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none" stroke="${stroke}" stroke-width="1.6" opacity="${opacity}" aria-hidden="true">${out.join('')}</svg>`;
}
/* the dashed trail with waypoints, climbing to a summit ring */
function trail(seed, w, h, dark) {
  const r = rng(seed + 31), n = 5, pts = [];
  for (let i = 0; i < n; i++) pts.push([40 + i * (w - 150) / (n - 1), h - 40 - i * (h - 90) / (n - 1) - (i && i < n - 1 ? (r() - 0.5) * 70 : 0)]);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < n; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; d += ` C${x0 + 70},${y0 - 10} ${x1 - 80},${y1 + 30} ${x1},${y1}`; }
  const line = dark ? 'rgba(245,239,230,.55)' : 'rgba(27,36,52,.6)';
  const dots = pts.slice(0, -1).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${dark ? C.navy : C.paper}" stroke="${line}" stroke-width="3"/>`).join('');
  const [sx, sy] = pts[n - 1];
  return `<svg class="trail" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none" aria-hidden="true"><path d="${d}" stroke="${line}" stroke-width="3.5" stroke-dasharray="4 14" stroke-linecap="round"/>${dots}<circle cx="${sx}" cy="${sy}" r="24" stroke="${C.gold}" stroke-width="3.5"/><circle cx="${sx}" cy="${sy}" r="8.5" fill="${C.gold}"/></svg>`;
}
/* the official lockup: glyph | bar | METANOIA LABS */
let gid = 0;
function glyph(size) {
  const id = 'lg' + (++gid);
  return `<svg class="glyph" width="${size}" height="${size}" viewBox="0 0 40 40" fill="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#C97B1E"/><stop offset="55%" stop-color="#E8C766"/><stop offset="100%" stop-color="#FFD98A"/></linearGradient></defs><circle cx="20" cy="20" r="18.2" stroke="url(#${id})" stroke-width="1.6" opacity=".9"/><path d="M9 26.5 L15.5 13 L20 20 L24.5 11 L31 26.5" stroke="url(#${id})" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24.5" cy="11" r="1.9" fill="#F59E0B"/></svg>`;
}
const lockup = size => `<div class="lock">${glyph(size || 58)}<span class="lbar"></span><span class="wm"><span class="mark">Metanoia</span><span class="labs">Labs</span></span></div>`;

/* ── the slide kinds ── */
const KIND = {
  /* the first slide: headline with one emphasised phrase, a line under it, an optional handwritten note */
  cover: s => `<div class="kick">${esc(s.kick || '')}</div><h1>${md(s.h)}</h1>${s.sub ? `<p class="sub">${md(s.sub)}</p>` : ''}${s.hand ? `<p class="hand">${md(s.hand)}</p>` : ''}`,
  /* one idea: a number, a heading, a paragraph, an optional example card */
  point: s => `${s.n ? `<div class="num">${esc(s.n)}</div>` : ''}<h2>${md(s.h)}</h2>${s.p ? `<p class="body">${md(s.p)}</p>` : ''}${s.ex ? `<div class="ex">${md(s.ex)}</div>` : ''}${s.hand ? `<p class="hand">${md(s.hand)}</p>` : ''}`,
  /* a heading and three to six rows; a row is "Lead: text" or plain text */
  list: s => `<h2>${md(s.h)}</h2>${s.p ? `<p class="body">${md(s.p)}</p>` : ''}<ul class="rows">${s.items.map((it, i) => { const m = /^([^:]{2,42}):\s+(.*)$/s.exec(it); return `<li><i>${s.ticks ? '✓' : String(i + 1).padStart(2, '0')}</i><span>${m ? `<b>${md(m[1])}</b>${md(m[2])}` : md(it)}</span></li>`; }).join('')}</ul>${s.foot ? `<p class="foot">${md(s.foot)}</p>` : ''}`,
  /* before and after, with the reason */
  compare: s => `${s.h ? `<h2 class="sm">${md(s.h)}</h2>` : ''}<div class="cmp weak"><span class="chip">${esc(s.a.label)}</span><p>${md(s.a.text)}</p></div><div class="cmp good"><span class="chip">${esc(s.b.label)}</span><p>${md(s.b.text)}</p></div>${s.why ? `<p class="foot">${md(s.why)}</p>` : ''}`,
  /* labelled cards, for example the same fact written three ways */
  cards: s => `<h2 class="sm">${md(s.h)}</h2>${s.cards.map(c => `<div class="cmp ${c.tone || 'plain'}"><span class="chip">${esc(c.label)}</span><p>${md(c.text)}</p></div>`).join('')}${s.foot ? `<p class="foot">${md(s.foot)}</p>` : ''}`,
  /* a formula as chips, with one worked line */
  formula: s => `<h2>${md(s.h)}</h2><div class="chips">${s.parts.map((p, i) => `<span class="grp">${i ? '<b class="plus">+</b>' : ''}<span>${esc(p)}</span></span>`).join('')}</div>${s.ex ? `<div class="ex">${md(s.ex)}</div>` : ''}${s.p ? `<p class="body">${md(s.p)}</p>` : ''}`,
  /* an answer in timed or named parts */
  script: s => `<h2 class="sm">${md(s.h)}</h2><div class="parts">${s.parts.map(p => `<div class="part"><span class="badge">${esc(p.tag)}</span><div><b>${md(p.label)}</b><p>${md(p.text)}</p></div></div>`).join('')}</div>${s.foot ? `<p class="foot">${md(s.foot)}</p>` : ''}`,
  /* a numbered grid, for example the stations of a hiring process */
  grid: s => `<h2 class="sm">${md(s.h)}</h2><ol class="grid">${s.items.map((it, i) => `<li><i>${i + 1}</i>${md(it)}</li>`).join('')}</ol>${s.foot ? `<p class="foot">${md(s.foot)}</p>` : ''}`,
  /* the last slide: what to do next, and where */
  cta: s => `<h1 class="cta-h">${md(s.h)}</h1>${s.p ? `<p class="sub">${md(s.p)}</p>` : ''}<div class="url">${esc(s.url || 'metanoialabs.net')}</div>${s.small ? `<p class="small">${md(s.small)}</p>` : ''}`
};

/* ctx: { series, no, i, n, lang, seed, swipe } */
function slide(s, ctx) {
  const dark = s.theme ? s.theme === 'dark' : (s.kind === 'cover' || s.kind === 'cta');
  const right = s.kind === 'cover' && ctx.n > 1 ? `<span class="swipe">${esc(ctx.swipe)} →</span>` : `<span class="src">${esc(s.src || 'metanoialabs.net')}</span>`;
  return `<section class="slide ${dark ? 'dark' : 'paper'} k-${s.kind}">` +
    topo(ctx.seed + ctx.i, 1080, 1350, dark ? C.gold : C.goldDeep, dark ? 0.16 : 0.2) +
    (s.kind === 'cover' || s.kind === 'cta' ? trail(ctx.seed, 1080, 330, dark) : '') +
    `<header><span class="tag">${esc(ctx.series)}${ctx.no ? ' · ' + esc(ctx.no) : ''}</span>${ctx.n > 1 ? `<span class="count">${ctx.i}/${ctx.n}</span>` : ''}</header>` +
    `<main class="content"><div class="inner">${KIND[s.kind](s)}</div></main>` +
    `<footer>${lockup(58)}${right}</footer></section>`;
}

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#222}
.slide{--s:1;position:relative;width:1080px;height:1350px;overflow:hidden;display:flex;flex-direction:column;padding:70px 84px 60px;font-family:'Inter',sans-serif;page-break-after:always;break-after:page}
.slide.dark{background:radial-gradient(120% 90% at 85% 0%,#16233B 0%,${C.navy} 46%,${C.deep} 100%);color:${C.paper}}
.slide.paper{background:${C.paper};color:${C.ink}}
.slide.paper::before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(139,105,20,.045) 0 1px,transparent 1px 46px);pointer-events:none}
.topo{position:absolute;inset:0;pointer-events:none}
.trail{position:absolute;left:0;bottom:150px;pointer-events:none;opacity:.9}
header{position:relative;display:flex;justify-content:space-between;align-items:center;height:56px;flex:none}
.tag{display:inline-block;background:${C.gold};color:#14100A;font:700 25px/1 'Roboto Condensed',sans-serif;letter-spacing:.16em;text-transform:uppercase;padding:13px 18px 12px;transform:rotate(-1.2deg);box-shadow:0 3px 0 rgba(0,0,0,.18)}
.count{font:600 25px/1 'Roboto Condensed',sans-serif;letter-spacing:.12em;opacity:.6}
main.content{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;padding:34px 0 26px}
.k-cover main.content,.k-cta main.content{justify-content:flex-start;padding-top:74px;padding-bottom:300px}
.inner{max-height:100%}
footer{position:relative;flex:none;height:74px;display:flex;justify-content:space-between;align-items:flex-end}
.lock{display:flex;align-items:center;gap:15px}
.lbar{width:1.5px;height:46px;background:currentColor;opacity:.3}
.wm{display:flex;flex-direction:column;align-items:flex-end}
.mark{font:700 30px/1 'Roboto Condensed',sans-serif;letter-spacing:.3em;text-transform:uppercase;margin-right:-.3em}
.labs{font:700 12.5px/1 'Roboto Condensed',sans-serif;letter-spacing:.5em;text-transform:uppercase;margin-top:7px;margin-right:-.5em;color:${C.gold}}
.paper .labs{color:${C.goldDeep}}
.src,.swipe{font:500 23px/1.25 'Roboto Condensed',sans-serif;letter-spacing:.06em;opacity:.66;text-align:right;max-width:560px}
.swipe{font-weight:700;font-size:26px;letter-spacing:.14em;text-transform:uppercase;opacity:1;color:${C.bright}}
.kick{font:600 30px/1.2 'Roboto Condensed',sans-serif;letter-spacing:.2em;text-transform:uppercase;color:${C.gold};margin-bottom:26px}
h1{font:700 calc(100px*var(--s))/1.08 'Playfair Display',serif;letter-spacing:-.005em}
h1 em,h2 em{font-style:normal}
.dark h1 em,.dark h2 em{color:${C.bright}}
.paper h1 em,.paper h2 em{background:linear-gradient(transparent 62%,rgba(201,168,76,.55) 62% 92%,transparent 92%);padding:0 .06em}
.sub{font:400 calc(40px*var(--s))/1.36 'Roboto Condensed',sans-serif;margin-top:30px;color:${C.mutedD};max-width:860px}
.paper .sub{color:${C.mutedL}}
.hand{font:600 calc(50px*var(--s))/1.1 'Caveat',cursive;color:${C.gold};transform:rotate(-2.5deg);transform-origin:left;margin-top:34px}
.paper .hand{color:${C.goldDeep}}
.num{font:600 italic calc(104px*var(--s))/1 'Playfair Display',serif;color:${C.gold};margin-bottom:16px}
h2{font:700 calc(64px*var(--s))/1.12 'Playfair Display',serif}
h2.sm{font-size:calc(52px*var(--s));margin-bottom:8px}
.body{font:400 calc(38px*var(--s))/1.42 'Inter',sans-serif;margin-top:28px}
.body em,.rows em,.cmp em,.part em,.foot em,.ex em{font-style:normal;font-weight:700}
.ex{margin-top:32px;padding:26px 30px;border-left:8px solid ${C.gold};background:#fff;box-shadow:0 2px 0 rgba(27,36,52,.08);font:400 calc(34px*var(--s))/1.42 'Inter',sans-serif}
.dark .ex{background:${C.card};color:${C.paper}}
.rows{list-style:none;margin-top:30px;display:flex;flex-direction:column;gap:calc(24px*var(--s))}
.rows li{display:flex;gap:22px;align-items:flex-start;font:400 calc(35px*var(--s))/1.36 'Inter',sans-serif}
.rows i{flex:none;font:700 calc(26px*var(--s))/1 'Roboto Condensed',sans-serif;font-style:normal;background:${C.ink};color:${C.bright};min-width:calc(56px*var(--s));height:calc(48px*var(--s));display:flex;align-items:center;justify-content:center;letter-spacing:.06em;margin-top:2px}
.rows b{display:block;font-weight:700;margin-bottom:4px}
.foot{font:500 calc(31px*var(--s))/1.4 'Roboto Condensed',sans-serif;margin-top:26px;color:${C.mutedL}}
.dark .foot{color:${C.mutedD}}
.cmp{position:relative;margin-top:calc(46px*var(--s));padding:calc(40px*var(--s)) 32px calc(28px*var(--s));font:400 calc(34px*var(--s))/1.4 'Inter',sans-serif}
.cmp .chip{position:absolute;top:calc(-19px*var(--s));left:24px;font:700 calc(23px*var(--s))/1 'Roboto Condensed',sans-serif;letter-spacing:.16em;text-transform:uppercase;padding:9px 14px 8px}
.cmp.weak{background:#E7E0D3;color:#5A6474}.cmp.weak .chip{background:#5A6474;color:#fff}
.cmp.over{background:#EBDCD3;color:#6B4A3C}.cmp.over .chip{background:#8A4B32;color:#fff}
.cmp.good{background:${C.navy};color:${C.paper};box-shadow:inset 0 0 0 3px ${C.gold}}.cmp.good .chip{background:${C.gold};color:#14100A}
.cmp.plain{background:#fff;box-shadow:inset 0 0 0 2px rgba(27,36,52,.14)}.cmp.plain .chip{background:${C.ink};color:${C.bright}}
.chips{display:flex;flex-wrap:wrap;align-items:center;gap:14px 12px;margin-top:34px}
.nb{white-space:nowrap}
.chips .grp{display:inline-flex;align-items:center;gap:12px}
.chips .grp>span{background:${C.navy};color:${C.paper};font:700 calc(32px*var(--s))/1 'Roboto Condensed',sans-serif;letter-spacing:.04em;padding:17px 22px 16px}
.chips .plus{font:700 calc(38px*var(--s))/1 'Roboto Condensed',sans-serif;color:${C.goldDeep}}
.parts{display:flex;flex-direction:column;gap:calc(26px*var(--s));margin-top:26px}
.part{display:flex;gap:24px;align-items:flex-start}
.badge{flex:none;min-width:calc(132px*var(--s));text-align:center;background:${C.gold};color:#14100A;font:700 calc(25px*var(--s))/1 'Roboto Condensed',sans-serif;letter-spacing:.08em;text-transform:uppercase;padding:14px 12px 13px;margin-top:4px}
.part b{display:block;font:700 calc(35px*var(--s))/1.2 'Inter',sans-serif}
.part p{font:400 calc(32px*var(--s))/1.4 'Inter',sans-serif;margin-top:8px}
.grid{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:calc(14px*var(--s)) 22px;margin-top:30px}
.grid li{display:flex;align-items:center;gap:16px;background:#fff;box-shadow:inset 0 0 0 2px rgba(27,36,52,.12);padding:calc(15px*var(--s)) 18px;font:600 calc(30px*var(--s))/1.2 'Roboto Condensed',sans-serif}
.grid li i{flex:none;font:700 calc(24px*var(--s))/1 'Roboto Condensed',sans-serif;font-style:normal;background:${C.ink};color:${C.bright};width:calc(44px*var(--s));height:calc(44px*var(--s));display:flex;align-items:center;justify-content:center}
.cta-h{font-size:calc(80px*var(--s))}
.url{display:inline-block;margin-top:40px;background:${C.gold};color:#14100A;font:700 calc(40px*var(--s))/1 'Roboto Condensed',sans-serif;letter-spacing:.08em;padding:22px 30px 20px}
.small{font:400 calc(30px*var(--s))/1.4 'Roboto Condensed',sans-serif;color:${C.mutedD};margin-top:24px}
@page{size:1080px 1350px;margin:0}
`;
/* shrink the type of a slide, a little at a time, until its content fits the space between header and footer */
const FIT = `document.querySelectorAll('.slide').forEach(function(sl){var m=sl.querySelector('main.content'),inn=sl.querySelector('.inner'),cs=getComputedStyle(m),room=m.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom),top=sl.classList.contains('k-cover')||sl.classList.contains('k-cta')?1.12:1.3,s=top;sl.style.setProperty('--s',s);while(inn.scrollHeight>room*(s>1?0.9:1)&&s>0.6){s-=0.02;sl.style.setProperty('--s',s.toFixed(2));}sl.setAttribute('data-scale',s.toFixed(2));sl.setAttribute('data-over',inn.scrollHeight>room?'1':'0');});`;

function page(slidesHtml, extraCss) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${FONT_CSS}${CSS}${extraCss || ''}</style></head><body>${slidesHtml.join('')}<script>${FIT}</script></body></html>`;
}

module.exports = { slide, page, lockup, glyph, topo, trail, md, esc, C, FONT_CSS };
