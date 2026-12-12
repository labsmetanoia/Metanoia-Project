/* Metanoia Labs social kit: the frame and the page layouts for Instagram and LinkedIn posts.
 *
 * The rules are written out in DESIGN-SYSTEM.md; this file and art.js are their implementation.
 *
 * Every page is 1080 × 1350 on one of three grounds (paper, night, gold) with paper grain over it, crop marks in
 * the corners, the lockup top-left, the series and its number top-right, and under a hairline the site address
 * and the post's code. A cover is a collage above a headline whose last words are in gold italic; inner pages are
 * editorial: a large numeral, a headline, rows between hairlines, paper notes. The closing page is always night.
 *
 * slide(spec, ctx) → the HTML of one page.  page(slides) → a full document for the renderer.
 */
const fs = require('fs');
const path = require('path');
const A = require('./art.js');

const FONTS = path.resolve(__dirname, '../../prototype/assets/fonts');
const face = (family, file, weight, style) => `@font-face{font-family:'${family}';font-weight:${weight};font-style:${style || 'normal'};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(FONTS, file)).toString('base64')}) format('woff2')}`;
const FONT_CSS = [
  face('Playfair Display', 'playfair-display-500-normal-latin.woff2', 500), face('Playfair Display', 'playfair-display-600-normal-latin.woff2', 600), face('Playfair Display', 'playfair-display-700-normal-latin.woff2', 700),
  face('Playfair Display', 'playfair-display-500-italic-latin.woff2', 500, 'italic'), face('Playfair Display', 'playfair-display-600-italic-latin.woff2', 600, 'italic'),
  face('Roboto Condensed', 'roboto-condensed-100-900-normal-latin.woff2', '100 900'),
  face('Inter', 'inter-400-normal-latin.woff2', 400), face('Inter', 'inter-500-normal-latin.woff2', 500), face('Inter', 'inter-600-normal-latin.woff2', 600)
].join('\n');

const { C, esc, md, nums, glyph } = A;
const brand = size => `<div class="brand">${glyph(size || 52)}<span class="wmk">Metanoia</span><i></i><span class="lb">Labs</span></div>`;
const lead = it => { const m = /^([^:]{2,44}):\s+(.*)$/s.exec(it); return m ? `<b>${md(m[1])}</b><span>${md(m[2])}</span>` : `<b class="solo">${md(it)}</b>`; };
const tag = t => { const m = /^(\d+)\s+(\S.*)$/.exec(t); return m ? `${m[1]}<small>${esc(m[2])}</small>` : esc(t); };
const top = (left, s, ctx, w, h) => `<div class="top">${left}${ctx.photo && !s.nothumb ? A.thumb(ctx.photo, ctx.seed + ctx.i * 7, w, h, ctx.pos) : ''}</div>`;
const slip = (cls, label, text, rot) => `<div class="slip ${cls}" style="transform:rotate(${rot}deg)">${cls === 'new' ? '<i class="tape tp"></i>' : ''}<h6${cls === 'new' ? ' class="gold"' : ''}>${esc(label)}</h6><p>${cls === 'new' ? nums(md(text)) : md(text)}</p></div>`;

const KIND = {
  /* the first page: the collage, then the headline and one line under it; or one large figure and a statement */
  cover: (s, ctx) => `<div class="stage"><div class="coll" data-w="936" data-h="${s.fig ? 500 : 640}">${A.draw(s.art, ctx)}</div></div>` +
    (s.fig ? `<div class="head"><div class="fig"><span>${esc(s.fig)}</span></div><p class="state">${md(s.h)}</p>${s.cap ? `<p class="cap">${esc(s.cap)}</p>` : ''}</div>`
      : `<div class="head">${s.art.illus ? `<p class="cap">${ctx.lang === 'id' ? 'Ilustrasi' : 'Illustration'}</p>` : ''}<h1>${md(s.h)}</h1>${s.sub ? `<p class="deck">${md(s.sub)}</p>` : ''}</div>`),
  /* one idea: a large numeral, a torn picture, a headline, a paragraph, an optional quoted example on a paper note */
  point: (s, ctx) => `${s.ex ? '' : top(/^\d+$/.test(s.n || '') ? `<div class="bignum">${esc(s.n)}</div>` : `<div class="bignum arrowed">→</div>`, s, ctx)}<h2>${md(s.h)}</h2>${s.p ? `<p class="body">${md(s.p)}</p>` : ''}${s.ex ? `<div class="slip new quote" style="transform:rotate(-1.2deg)"><i class="tape tp"></i><p>${nums(md(s.ex))}</p></div>` : ''}`,
  /* a headline and three to six rows between hairlines; a row is "Lead: text" or plain text */
  list: (s, ctx) => `${top(`<h2>${md(s.h)}</h2>`, Object.assign({ nothumb: s.items.length > 4 }, s), ctx, 300, 190)}${s.p ? `<p class="body sm">${md(s.p)}</p>` : ''}<ul class="rows">${s.items.map((it, i) => `<li><i>${s.ticks ? A.TICK : i + 1}</i><div>${lead(it)}</div></li>`).join('')}</ul>${s.foot ? `<p class="foot">${md(s.foot)}</p>` : ''}`,
  /* before and after as two paper slips, with the reason */
  compare: s => `${s.h ? `<h2 class="sm">${md(s.h)}</h2>` : ''}<div class="slips">${slip('old', s.a.label, s.a.text, -1.4)}<div class="dn">${A.arrow(0, 0, 84, 62)}</div>${slip('new', s.b.label, s.b.text, 1)}</div>${s.why ? `<p class="foot">${md(s.why)}</p>` : ''}`,
  /* labelled slips, for example the same fact written three ways */
  cards: s => `<h2 class="sm">${md(s.h)}</h2><div class="slips tight">${s.cards.map((c, i) => slip(c.tone === 'good' ? 'new' : c.tone === 'plain' ? 'plain' : 'old', c.label, c.text, [-1.2, 1, -0.8][i % 3])).join('')}</div>${s.foot ? `<p class="foot">${md(s.foot)}</p>` : ''}`,
  /* a formula as paper tags, with one worked line */
  formula: (s, ctx) => `${top(`<h2>${md(s.h)}</h2>`, s, ctx, 300, 190)}<div class="tags">${s.parts.map((p, i) => `${i ? '<b class="plus">+</b>' : ''}<span class="tg${/^\(/.test(p) ? ' opt' : ''}" style="transform:rotate(${[-2, 1.5, -1, 2, -1.5][i % 5]}deg)">${esc(p)}</span>`).join('')}</div>${s.p ? `<p class="body">${md(s.p)}</p>` : ''}`,
  /* an answer in timed or named parts */
  script: (s, ctx) => `${top(`<h2>${md(s.h)}</h2>`, Object.assign({ nothumb: s.parts.length > 3 }, s), ctx, 300, 190)}<ul class="rows parts">${s.parts.map(p => `<li><i>${tag(p.tag)}</i><div><b>${md(p.label)}</b><span>${md(p.text)}</span></div></li>`).join('')}</ul>${s.foot ? `<p class="foot">${md(s.foot)}</p>` : ''}`,
  /* a numbered grid, for example the stations of a hiring process */
  grid: s => `<h2 class="sm">${md(s.h)}</h2><ol class="grid">${s.items.map((it, i) => `<li><i>${i + 1}</i><span>${md(it)}</span></li>`).join('')}</ol>${s.foot ? `<p class="foot">${md(s.foot)}</p>` : ''}`,
  /* the last page: what to do next, and where */
  cta: (s, ctx) => `<div class="cta-art">${A.closing({ cut: ctx.cut }, ctx)}</div><div class="cta-t"><h1>${md(s.h)}</h1>${s.p ? `<p class="deck">${md(s.p)}</p>` : ''}<div class="go"><div class="btn"><span>${esc(s.url || 'metanoialabs.net')}</span><b>→</b></div><p class="capn">${ctx.lang === 'id' ? 'Basecamp gratis<br>selamanya' : 'Basecamp is free<br>always'}</p></div>${s.small ? `<p class="small">${md(s.small)}</p>` : ''}</div>`
};

/* ── the Structured family: the headline on top, cards and tables under it, on alternating dark and light tiles ── */
const scard = (cls, label, text, serif) => `<div class="card ${cls}"><span class="plabel">${esc(label)}</span><p class="${serif ? 'sf' : ''}">${serif ? nums(md(text)) : md(text)}</p></div>`;
const shead = (s, extra) => `<div class="head"><h1>${md(s.h)}</h1>${s.sub || extra ? `<p class="sub">${md(s.sub || extra)}</p>` : ''}</div>`;
const SKIND = {
  cover: (s, ctx) => `${shead(s)}<div class="stage"><div class="coll" data-w="936" data-h="660">${A.structCover(s.art, ctx)}</div></div><div class="chips">${[ctx.series, ctx.source, 'metanoialabs.net'].map(c => `<span>${esc(c)}</span>`).join('')}</div>`,
  compare: s => `${shead(s, s.why)}<div class="ba"><div class="bah"><span class="hp">${esc(s.a.label)}</span><i></i><span class="hp on">${esc(s.b.label)}</span></div><div class="bar"><div class="card old"><p>${md(s.a.text)}</p></div><i>→</i><div class="card new"><p class="sf">${nums(md(s.b.text))}</p></div></div></div>`,
  cards: s => `${shead(s, s.foot)}<div class="stack">${s.cards.map(c => scard(c.tone === 'good' ? 'new' : c.tone === 'plain' ? 'plain' : 'old', c.label, c.text, c.tone === 'good' || c.tone === 'plain')).join('')}</div>`,
  list: s => `${shead(s, s.p)}<div class="stack">${s.items.map((it, i) => `<div class="card num"><b>${s.ticks ? '✓' : i + 1}</b><div>${lead(it)}</div></div>`).join('')}</div>${s.foot ? `<p class="sfoot">${md(s.foot)}</p>` : ''}`,
  script: s => `${shead(s)}<div class="stack">${s.parts.map(p => `<div class="card num"><b>${tag(p.tag)}</b><div><b>${md(p.label)}</b><span>${md(p.text)}</span></div></div>`).join('')}</div>${s.foot ? `<p class="sfoot">${md(s.foot)}</p>` : ''}`,
  formula: s => `${shead(s)}<div class="fchips">${s.parts.map((p, i) => `${i ? '<i>+</i>' : ''}<span class="${/^\(/.test(p) ? 'opt' : ''}">${esc(p)}</span>`).join('')}</div>${s.p ? `<div class="card plain"><p>${md(s.p)}</p></div>` : ''}`,
  point: s => `${shead(s)}${s.p ? `<div class="card plain big"><p>${md(s.p)}</p></div>` : ''}${s.ex ? `<div class="card new"><p class="sf">${nums(md(s.ex))}</p></div>` : ''}`,
  grid: s => `${shead(s, s.foot)}<div class="sgrid">${s.items.map((it, i) => `<div class="card num sm"><b>${i + 1}</b><div><b class="solo">${md(it)}</b></div></div>`).join('')}</div>`,
  cta: (s, ctx) => `${shead({ h: s.h, sub: s.p })}<div class="go"><div class="btn"><span>${esc(s.url || 'metanoialabs.net')}</span><b>→</b></div><span class="chip1">${ctx.lang === 'id' ? 'Gratis' : 'Free'}</span></div><div class="chips left"><span>${ctx.lang === 'id' ? 'Basecamp gratis, selamanya' : 'Basecamp is free, always'}</span></div>${s.small ? `<p class="small">${md(s.small)}</p>` : ''}<div class="stage"><div class="coll" data-w="936" data-h="420"><div class="disc" style="left:330px;top:120px;width:420px;height:420px;position:absolute"></div><div class="im im-${ctx.cut || 'pen'}" style="position:absolute;left:${ctx.cut === 'handshake' ? 420 : ctx.cut === 'climbers' ? 330 : 560}px;top:${ctx.cut === 'climbers' ? 150 : 90}px;width:${ctx.cut === 'handshake' ? 460 : ctx.cut === 'climbers' ? 600 : 300}px;height:${ctx.cut === 'handshake' ? 336 : ctx.cut === 'climbers' ? 240 : 443}px"></div></div></div>`
};
function structured(s, ctx) {
  const tile = ctx.i % 2 ? 'dark' : 'light', last = ctx.i === ctx.n;
  return `<section class="slide st ${tile} ${tile === 'dark' ? 'night' : 'paper'} k-${s.kind}"><div class="gridbg"></div>` +
    `<header><div class="brand">${glyph(46)}<span class="wmk">Metanoia</span><i></i><span class="lb">${esc(ctx.series)}</span></div>${s.kind === 'cover' && ctx.no ? `<b class="pill">No. ${esc(ctx.no)}</b>` : ''}</header>` +
    `<main class="content"><div class="inner">${(SKIND[s.kind] || SKIND.point)(s, ctx)}</div></main>` +
    `<footer>${brand(34)}<span class="pgn">${ctx.i} / ${ctx.n}</span><span class="srcl">${last ? 'metanoialabs.net' : esc((ctx.lang === 'id' ? 'Sumber: ' : 'Source: ') + ctx.source)}</span></footer><div class="grain"></div></section>`;
}

/* ctx: { series, code, no, i, n, lang, seed, ground, source, photo, pos, cut, family } */
function slide(s, ctx) {
  if (ctx.family === 'structured') return structured(s, ctx);
  const ground = s.kind === 'cta' ? 'night' : s.kind === 'cover' ? (ctx.ground || 'paper') : 'paper';
  const last = ctx.i === ctx.n;
  return `<section class="slide ${ground} k-${s.kind}${s.fig ? ' k-fig' : ''}"><div class="gridbg"></div><i class="cm tl"></i><i class="cm tr"></i><i class="cm bl"></i><i class="cm br"></i>` +
    `<header>${brand(52)}<div class="ser"><span>${esc(ctx.series)}</span>${s.kind === 'cover' && ctx.no ? `<b class="pill">No. ${esc(ctx.no)}</b>` : ''}</div></header>` +
    `<main class="content"><div class="inner">${KIND[s.kind](s, ctx)}</div></main>` +
    `<footer><span>metanoialabs.net</span><span class="code">ML · ${esc(ctx.code)}${ctx.n > 1 ? `<b>${String(ctx.i).padStart(2, '0')} / ${String(ctx.n).padStart(2, '0')}</b>` : ''}${last ? '' : '<u>→</u>'}</span></footer><div class="grain"></div></section>`;
}

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#222}
.slide{--s:1;--hs:1;position:relative;width:1080px;height:1350px;overflow:hidden;display:flex;flex-direction:column;padding:58px 72px 0;font-family:'Inter',sans-serif;background:var(--bg);color:var(--fg);page-break-after:always;break-after:page}
.slide.paper{--bg:${C.paper};--fg:${C.navy};--mut:#4C5667;--acct:${C.goldDeep};--line:rgba(11,17,32,.17);--dot:rgba(11,17,32,.42);--gridc:rgba(11,17,32,.05);--lab:#5F6979}
.slide.night{--bg:${C.navy};--fg:${C.paper};--mut:#B4BDCB;--acct:${C.lit};--line:rgba(245,239,230,.2);--dot:rgba(245,239,230,.45);--gridc:rgba(255,255,255,.045);--lab:#9AA6B8;background:radial-gradient(90% 60% at 50% 30%,#111A2E 0%,${C.navy} 60%,#070B16 100%)}
.slide.gold{--bg:${C.gold};--fg:${C.navy};--mut:#2B2613;--acct:#FFFDF6;--line:rgba(11,17,32,.34);--dot:rgba(11,17,32,.5);--gridc:rgba(11,17,32,.06);--lab:#3A3318}
.gridbg{position:absolute;left:0;right:0;top:132px;bottom:104px;background-image:linear-gradient(var(--gridc) 1px,transparent 1px),linear-gradient(90deg,var(--gridc) 1px,transparent 1px);background-size:54px 54px;-webkit-mask-image:linear-gradient(180deg,#000 0,#000 52%,transparent 78%);mask-image:linear-gradient(180deg,#000 0,#000 52%,transparent 78%)}
.grain{position:absolute;inset:0;background-size:320px 320px;opacity:.13;pointer-events:none;z-index:20}.night .grain{opacity:.1}
.cm{position:absolute;width:20px;height:20px;border:0 solid var(--lab);opacity:.6}.cm.tl{left:26px;top:26px;border-left-width:1.5px;border-top-width:1.5px}.cm.tr{right:26px;top:26px;border-right-width:1.5px;border-top-width:1.5px}.cm.bl{left:26px;bottom:26px;border-left-width:1.5px;border-bottom-width:1.5px}.cm.br{right:26px;bottom:26px;border-right-width:1.5px;border-bottom-width:1.5px}
header{position:relative;display:flex;justify-content:space-between;align-items:center;height:48px;flex:none;z-index:3}
.brand{display:flex;align-items:center;gap:13px;white-space:nowrap;flex:none}.brand .wmk{font:700 30px/1 'Roboto Condensed',sans-serif;letter-spacing:.3em;text-transform:uppercase;margin-right:-.12em}.brand i{width:2px;height:32px;background:${C.gold}}.gold .brand i{background:${C.navy}}
.brand .lb{font:600 19px/1 'Roboto Condensed',sans-serif;letter-spacing:.5em;text-transform:uppercase;color:var(--acct)}.gold .brand .lb{color:${C.navy}}
.ser{display:flex;align-items:center;gap:18px;font:700 22px/1 'Roboto Condensed',sans-serif;letter-spacing:.26em;text-transform:uppercase}
.pill{border:1.5px solid currentColor;border-radius:99px;padding:8px 15px 7px;font-weight:700;font-size:18px;letter-spacing:.2em}
main.content{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;justify-content:flex-start;padding:64px 0 34px;z-index:2}
.inner{max-height:100%}
.k-cover main.content,.k-cta main.content{justify-content:flex-start;padding:26px 0 30px}
.k-cover .inner,.k-cta .inner{height:100%;display:flex;flex-direction:column}
footer{position:relative;flex:none;height:102px;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:flex-start;padding-top:24px;font:500 19px/1 'Roboto Condensed',sans-serif;letter-spacing:.22em;text-transform:uppercase;color:var(--lab);z-index:3}
footer .code{display:flex;gap:20px;align-items:center}footer b{font-weight:700;color:var(--fg);letter-spacing:.14em}footer u{text-decoration:none;font-size:22px;letter-spacing:0;margin-top:-3px}
.nb{white-space:nowrap}

/* cover */
.stage{position:relative;flex:1;min-height:0}
.coll{position:absolute;left:0;top:0;width:936px;transform-origin:0 0}
.head{flex:none;padding-top:26px}
h1{font:500 calc(96px*var(--hs))/1.02 'Playfair Display',serif;letter-spacing:-.035em}
h1 em,h2 em,.state em{font-style:italic;font-weight:500;color:var(--acct);letter-spacing:-.02em}
.deck{font:400 calc(34px*var(--hs))/1.38 'Inter',sans-serif;color:var(--mut);margin-top:24px;max-width:860px}
.cap{font:500 17px/1 'Roboto Condensed',sans-serif;letter-spacing:.26em;text-transform:uppercase;color:var(--lab);margin-bottom:22px}
.fig{font:500 250px/.86 'Playfair Display',serif;letter-spacing:-.045em;color:var(--acct);white-space:nowrap;margin-left:-8px}
.state{font:500 calc(56px*var(--hs))/1.1 'Playfair Display',serif;letter-spacing:-.02em;margin-top:26px}
.k-fig .cap{margin:26px 0 0}

/* inner pages */
.top{display:flex;justify-content:space-between;align-items:flex-start;gap:30px;margin-bottom:calc(30px*var(--s))}
.bignum{font:500 calc(230px*var(--s))/.8 'Playfair Display',serif;letter-spacing:-.05em;color:${C.gold};margin-left:-10px;padding-top:10px}.bignum.arrowed{font-size:calc(150px*var(--s));letter-spacing:0}
h2{font:500 calc(80px*var(--s))/1.04 'Playfair Display',serif;letter-spacing:-.035em}
.top h2{flex:1;padding-top:6px}
h2.sm{font-size:calc(58px*var(--s));margin-bottom:calc(12px*var(--s))}
.body{font:400 calc(35px*var(--s))/1.44 'Inter',sans-serif;color:var(--mut);margin-top:calc(30px*var(--s))}
.body.sm{font-size:calc(31px*var(--s));margin-top:0}
.body em,.rows em,.slip em,.foot em{font-style:normal;font-weight:600;color:var(--fg)}
.rows{list-style:none;margin-top:calc(30px*var(--s));border-bottom:1px solid var(--line)}
.rows li{display:flex;gap:34px;align-items:flex-start;padding:calc(30px*var(--s)) 0;border-top:1px solid var(--line)}
.rows i{flex:none;width:70px;font:500 italic calc(58px*var(--s))/1 'Playfair Display',serif;color:var(--acct)}.rows i .tick{width:calc(48px*var(--s));height:calc(41px*var(--s));margin-top:6px}
.rows.parts i{width:126px;font-size:calc(60px*var(--s));letter-spacing:-.03em}.rows i small{display:block;font:600 16px/1 'Roboto Condensed',sans-serif;font-style:normal;letter-spacing:.22em;text-transform:uppercase;margin-top:8px}
.rows div{flex:1;font:400 calc(30px*var(--s))/1.4 'Inter',sans-serif;color:var(--mut)}
.rows b{display:block;font:600 calc(41px*var(--s))/1.14 'Playfair Display',serif;letter-spacing:-.015em;color:var(--fg);margin-bottom:8px}.rows b.solo{margin:6px 0 0;font-size:calc(38px*var(--s))}
.foot{font:400 calc(29px*var(--s))/1.42 'Inter',sans-serif;color:var(--mut);margin-top:calc(28px*var(--s));padding-left:24px;border-left:4px solid ${C.gold}}
.slips{display:flex;flex-direction:column;margin-top:calc(26px*var(--s));padding:0 6px}
.slip{position:relative;background:${C.sheet};color:${C.ink};padding:calc(30px*var(--s)) 36px calc(32px*var(--s));box-shadow:0 18px 26px rgba(6,9,18,.2),0 1px 0 rgba(0,0,0,.05);font:400 calc(31px*var(--s))/1.42 'Inter',sans-serif}
.slip h6{margin-bottom:14px}
.slip.old{color:#77808F;width:88%}.slip.old p{text-decoration:line-through;text-decoration-color:rgba(11,17,32,.55);text-decoration-thickness:2.5px}
.slip.new{align-self:flex-end;width:94%;font:500 calc(34px*var(--s))/1.34 'Playfair Display',serif;letter-spacing:-.008em}.slip.plain{width:96%}
.slip.quote{width:100%;margin-top:calc(34px*var(--s));font-size:calc(33px*var(--s))}
.slip mark{background:linear-gradient(transparent 56%,rgba(201,168,76,.6) 56% 94%,transparent 94%);color:inherit;font-weight:600}
.tp{position:absolute;left:34px;top:-17px;width:128px;height:34px;transform:rotate(-4deg)}
.dn{position:relative;height:calc(62px*var(--s));margin:calc(2px*var(--s)) 0 calc(-6px*var(--s)) 120px;z-index:3}.dn .arw{position:absolute;color:${C.gold}}
.slips.tight .slip{margin-top:calc(22px*var(--s))}.slips.tight .slip.old{align-self:flex-start}.slips.tight .slip.new{align-self:flex-end}
.tags{display:flex;flex-wrap:wrap;align-items:center;gap:16px 12px;margin-top:calc(20px*var(--s))}
.tg{display:inline-block;background:${C.sheet};color:${C.ink};font:600 calc(35px*var(--s))/1 'Playfair Display',serif;letter-spacing:-.01em;padding:18px 24px 20px;box-shadow:0 12px 18px rgba(6,9,18,.18)}
.tg.opt{background:transparent;box-shadow:none;border:2px dashed var(--line);color:var(--mut)}
.plus{font:500 italic calc(50px*var(--s))/1 'Playfair Display',serif;color:var(--acct)}
.grid{list-style:none;display:grid;grid-template-columns:1fr 1fr;column-gap:44px;margin-top:calc(22px*var(--s));border-bottom:1px solid var(--line)}
.grid li{display:flex;align-items:center;gap:20px;min-height:calc(84px*var(--s));border-top:1px solid var(--line);font:600 calc(29px*var(--s))/1.12 'Playfair Display',serif;letter-spacing:-.01em}
.grid li i{flex:none;width:52px;font:500 italic calc(42px*var(--s))/1 'Playfair Display',serif;color:var(--acct)}
.grid li:last-child{grid-column:1/-1}

/* closing page */
.cta-art{position:relative;flex:none;height:430px}
.cta-t{position:relative;z-index:9;padding-top:30px}
.go{display:flex;align-items:center;gap:26px;margin-top:42px}
.btn{display:flex;align-items:center;gap:30px;background:${C.gold};color:${C.navy};font:600 42px/1 'Inter',sans-serif;letter-spacing:-.01em;padding:32px 40px}.btn b{font-weight:500}
.capn{font:600 17px/1.5 'Roboto Condensed',sans-serif;letter-spacing:.24em;text-transform:uppercase;color:var(--lab)}
.small{font:400 26px/1.45 'Inter',sans-serif;color:var(--lab);margin-top:30px;max-width:800px}

/* ── Structured family ── */
.st{padding:56px 64px 0}
.st.dark{background:radial-gradient(70% 46% at 100% 0%,rgba(201,168,76,.3) 0%,rgba(201,168,76,0) 70%),linear-gradient(180deg,#0E1629 0%,${C.navy} 50%,#070B16 100%)}
.st.light{background:radial-gradient(70% 46% at 100% 0%,rgba(201,168,76,.26) 0%,rgba(201,168,76,0) 70%),linear-gradient(180deg,#FCFAF5 0%,${C.paper} 62%,#EBE2D2 100%)}
.st .gridbg{top:0;bottom:0;-webkit-mask-image:none;mask-image:none}
.st header .brand .wmk{font-size:27px}.st header .brand .lb{font:700 17px/1 'Roboto Condensed',sans-serif;letter-spacing:.3em}
.st main.content{padding:40px 0 26px}.st.k-cover main.content,.st.k-cta main.content{padding:40px 0 20px}
.st .head{padding-top:0;flex:none}
.st.k-cover .inner,.st.k-cta .inner{height:100%;display:flex;flex-direction:column}
.st.light h1{line-height:1.2}
.st h1{font:700 calc(80px*var(--hs)*min(var(--s),1.1))/1.06 'Playfair Display',serif;letter-spacing:-.022em}
.st.dark h1 em{font-style:normal;font-weight:700;color:${C.lit}}
.st.light h1 em{font-style:normal;font-weight:700;color:${C.navy};background:${C.gold};padding:0 .14em;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.st .sub{font:500 italic calc(31px*var(--s))/1.32 'Playfair Display',serif;opacity:.86;margin-top:20px;max-width:900px}
.st .stage{margin-top:14px}
.st .card{border-radius:18px;padding:calc(26px*var(--s)) 30px;font:400 calc(30px*var(--s))/1.38 'Inter',sans-serif}
.st.dark .card{background:rgba(255,255,255,.055);border:1.5px solid rgba(255,255,255,.1)}
.st.light .card{background:rgba(255,255,255,.82);border:1.5px solid rgba(11,17,32,.09);box-shadow:0 8px 20px rgba(60,40,0,.06)}
.st .card p{color:var(--mut)}.st .card p.sf{font:600 calc(36px*var(--s))/1.2 'Playfair Display',serif;letter-spacing:-.01em;color:var(--fg)}
.st .card.old p{text-decoration:line-through;text-decoration-color:var(--acct);text-decoration-thickness:2.5px}
.st .card.new{border-color:${C.gold}}.st .card mark{background:none;color:var(--acct);font-weight:inherit}
.st .card.big p{font-size:calc(36px*var(--s));color:var(--fg)}
.st .stack{display:flex;flex-direction:column;gap:18px;margin-top:calc(34px*var(--s))}
.st .stack .card{flex:0 0 auto}
.st .plabel{display:inline-block;align-self:flex-start;font:700 15px/1 'Roboto Condensed',sans-serif;letter-spacing:.2em;text-transform:uppercase;border-radius:99px;padding:8px 14px 7px;margin-bottom:14px;background:rgba(127,140,165,.24);color:var(--mut)}
.st .card.new .plabel{background:${C.gold};color:${C.navy}}
.st .card.num{display:flex;align-items:center;gap:28px}.st .card.num>b{flex:none;min-width:70px;font:700 calc(88px*var(--s))/.95 'Playfair Display',serif;letter-spacing:-.03em;color:var(--acct);text-align:center}.st .card.num>b small{display:block;font:700 14px/1 'Roboto Condensed',sans-serif;letter-spacing:.2em;text-transform:uppercase;margin-top:6px}
.st .card.num div{flex:1;color:var(--mut)}.st .card.num div b{display:block;font:600 calc(40px*var(--s))/1.12 'Playfair Display',serif;letter-spacing:-.01em;color:var(--fg);margin-bottom:6px}.st .card.num div b.solo{margin:0;font-size:calc(30px*var(--s))}
.st .card.num.sm{padding:calc(12px*var(--s)) 22px;gap:18px}.st .card.num.sm>b{min-width:46px;font-size:calc(44px*var(--s))}
.st .sgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:calc(28px*var(--s))}.st .sgrid .card:last-child{grid-column:1/-1}
.st .ba{margin-top:calc(34px*var(--s))}.st .bah,.st .bar{display:grid;grid-template-columns:1fr 44px 1.55fr;align-items:stretch;gap:0}
.st .hp{text-align:center;border-radius:99px;font:700 16px/1 'Roboto Condensed',sans-serif;letter-spacing:.24em;text-transform:uppercase;padding:13px 0 12px;background:rgba(127,140,165,.22)}.st .hp.on{background:${C.gold};color:${C.navy}}
.st .bar{margin-top:14px}.st .bar>i{align-self:center;text-align:center;font-style:normal;font-size:26px;color:var(--acct)}.st .bar .card{display:flex;align-items:center;min-height:calc(300px*var(--s))}
.st .sfoot{font:500 italic calc(28px*var(--s))/1.36 'Playfair Display',serif;opacity:.8;margin-top:22px}
.st .chips{display:flex;flex-wrap:wrap;gap:12px;flex:none;margin-top:10px}.st .chips span,.st .chip1{font:600 21px/1 'Inter',sans-serif;border-radius:99px;padding:12px 20px;border:1.5px solid rgba(201,168,76,.5);background:rgba(201,168,76,.14);color:var(--acct)}
.st.light .chips span,.st.light .chip1{color:${C.goldDeep}}
.st .fchips{display:flex;flex-wrap:wrap;align-items:center;gap:14px 12px;margin:calc(34px*var(--s)) 0 22px}.st .fchips span{font:600 calc(34px*var(--s))/1 'Playfair Display',serif;border-radius:14px;padding:18px 24px 20px;background:${C.gold};color:${C.navy}}.st .fchips span.opt{background:transparent;border:2px dashed var(--line);color:var(--mut)}.st .fchips i{font:500 italic 44px/1 'Playfair Display',serif;color:var(--acct)}
.st .go{margin-top:34px}.st .btn{border-radius:12px;box-shadow:0 10px 30px rgba(201,168,76,.3)}
.st.k-cta .chips{margin-top:18px}
.st footer{border:0;height:92px;align-items:center;padding:0 0 26px}.st footer .brand .wmk{font-size:19px}.st footer .brand .lb{font-size:12px}.st footer .brand i{height:20px;width:1.5px}.st footer .brand{gap:9px}
.st .pgn{font:600 16px/1 'Roboto Condensed',sans-serif;letter-spacing:.18em;color:var(--fg)}.st .srcl{font:400 16px/1.3 'Inter',sans-serif;letter-spacing:0;text-transform:none;opacity:.7}
@page{size:1080px 1350px;margin:0}
`;
/* Covers and closings: shrink the headline until it takes three lines or fewer and the block is short enough, then
   scale the collage into the room above it. A large figure is shrunk until it fits the width. Inner pages: grow or
   shrink the type until the content fills the page. */
const FIT = `document.querySelectorAll('.slide').forEach(function(sl){var cover=sl.classList.contains('k-cover'),cta=sl.classList.contains('k-cta');
if(cover||cta){var hd=sl.querySelector(cover?'.head':'.cta-t')||sl.querySelector('.head'),h1=hd.querySelector('h1'),lim=cover?(sl.classList.contains('k-fig')?600:470):640,hs=1,over=function(){return hd.offsetHeight>lim||(h1&&h1.offsetHeight>parseFloat(getComputedStyle(h1).fontSize)*1.02*3.1);};
 var fg=sl.querySelector('.fig');if(fg){var sp=fg.firstChild,fs=250;while(sp.offsetWidth>940&&fs>90){fs-=4;fg.style.fontSize=fs+'px';}}
 while(over()&&hs>0.6){hs-=0.02;sl.style.setProperty('--hs',hs.toFixed(2));}
 sl.setAttribute('data-scale',hs.toFixed(2));sl.setAttribute('data-over',over()?'1':'0');
 if(sl.querySelector('.stage')){var st=sl.querySelector('.stage'),a=st.querySelector('.coll'),w=+a.getAttribute('data-w'),h=+a.getAttribute('data-h'),k=Math.min(st.clientWidth/w,st.clientHeight/h,1.1);a.style.height=h+'px';a.style.transform='translate('+((st.clientWidth-w*k)/2).toFixed(1)+'px,'+((st.clientHeight-h*k)*0.5).toFixed(1)+'px) scale('+k.toFixed(3)+')';sl.setAttribute('data-art',k.toFixed(2));}
 return;}
var m=sl.querySelector('main.content'),inn=sl.querySelector('.inner'),cs=getComputedStyle(m),room=m.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom),s=sl.classList.contains('st')?1.5:1.16;sl.style.setProperty('--s',s);
while(inn.scrollHeight>room*(s>1?0.94:1)&&s>0.6){s-=0.02;sl.style.setProperty('--s',s.toFixed(2));}sl.setAttribute('data-scale',s.toFixed(2));sl.setAttribute('data-over',inn.scrollHeight>room+1?'1':'0');});`;

function page(slidesHtml, extraCss) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${FONT_CSS}${CSS}${A.CSS}${extraCss || ''}</style></head><body>${slidesHtml.join('')}<script>${FIT}</script></body></html>`;
}

module.exports = { slide, page, brand, glyph, md, esc, C, FONT_CSS, CSS, ART_CSS: A.CSS, FIT, art: A };
