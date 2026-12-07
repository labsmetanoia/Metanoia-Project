/* Metanoia Labs social kit: the visual system for Instagram and LinkedIn posts.
 *
 * Every post is led by a picture, not a paragraph: the first slide carries a headline, one line under it, and a
 * drawn exhibit (a chart, a mock-up of the thing the lesson is about, or a collage) from art.js. The slides after
 * it are built from cards, tables and timelines. Two looks alternate from post to post so the profile grid reads as
 * one set: "night" (navy, gold, a faint map grid) and "paper" (warm paper, navy ink, gold).
 *
 * The frame is the same on every slide: the series mark top-left (glyph, Metanoia | series name), the slide count
 * top-right, the site address bottom-left and the source lesson bottom-right. Type and colour are the site's own:
 * Playfair Display for headlines, Roboto Condensed for labels, Inter for text, Caveat for a handwritten note.
 *
 * slide(spec, ctx) → the HTML of one 1080 × 1350 slide.  page(slides) → a full document for the renderer.
 */
const fs = require('fs');
const path = require('path');
const A = require('./art.js');

const FONTS = path.resolve(__dirname, '../../prototype/assets/fonts');
const face = (family, file, weight, style) => {
  const b64 = fs.readFileSync(path.join(FONTS, file)).toString('base64');
  return `@font-face{font-family:'${family}';font-weight:${weight};font-style:${style || 'normal'};src:url(data:font/woff2;base64,${b64}) format('woff2')}`;
};
const FONT_CSS = [
  face('Playfair Display', 'playfair-display-600-normal-latin.woff2', 600), face('Playfair Display', 'playfair-display-700-normal-latin.woff2', 700),
  face('Playfair Display', 'playfair-display-600-italic-latin.woff2', 600, 'italic'),
  face('Roboto Condensed', 'roboto-condensed-100-900-normal-latin.woff2', '100 900'), face('Roboto Condensed', 'roboto-condensed-100-900-italic-latin.woff2', '100 900', 'italic'),
  face('Inter', 'inter-400-normal-latin.woff2', 400), face('Inter', 'inter-500-normal-latin.woff2', 500), face('Inter', 'inter-600-normal-latin.woff2', 600), face('Inter', 'inter-700-normal-latin.woff2', 700),
  face('Caveat', 'caveat-600-normal-latin.woff2', 600)
].join('\n');

const { C, esc, md, glyph, topo, ridge } = A;
const lockup = size => `<div class="lock">${glyph(size || 58)}<span class="lbar"></span><span class="wm"><span class="mark">Metanoia</span><span class="labs">Labs</span></span></div>`;
/* the numbers in a rewritten line are its evidence: mark them */
const nums = html => html.replace(/(Rp\s?)?\d[\d.,]*(?:[–-]\d[\d.,]*)?(?:\s(?:juta|million))?/g, m => `<mark>${m}</mark>`);
const lead = it => { const m = /^([^:]{2,44}):\s+(.*)$/s.exec(it); return m ? `<b>${md(m[1])}</b><span>${md(m[2])}</span>` : `<span class="solo">${md(it)}</span>`; };
const secs = t => { const m = /^(\d+)\s*(detik|sec|dtk|s)\b/i.exec(t); return m ? +m[1] : 0; };

/* ── the slide kinds ── */
const KIND = {
  /* the first slide: headline, one line under it, and the exhibit */
  cover: (s, ctx) => `<div class="head"><h1>${md(s.h)}</h1>${s.sub ? `<p class="deck">${md(s.sub)}</p>` : ''}</div><div class="stage"><div class="art" data-w="936" data-h="720">${A.draw(s.art || { type: 'summit' }, ctx)}</div></div>`,
  /* one idea: a number or a large figure, a heading, a paragraph, an optional quoted example */
  point: s => `${/^\d+$/.test(s.n || '') ? `<div class="ghostn">${esc(s.n)}</div>` : ''}${s.stat ? `<div class="stat"><b>${esc(s.stat.big)}</b><span>${md(s.stat.label)}</span></div>` : s.n ? `<div class="idx">${esc(s.n)}</div>` : ''}<h2>${md(s.h)}</h2>${s.p ? `<p class="body">${md(s.p)}</p>` : ''}${s.ex ? `<div class="quote"><i>“</i><p>${nums(md(s.ex.replace(/^“|”$/g, '')))}</p></div>` : ''}${s.hand ? `<p class="hand">${md(s.hand)}</p>` : ''}`,
  /* a heading and three to six rows; a row is "Lead: text" or plain text */
  list: s => `<h2>${md(s.h)}</h2>${s.p ? `<p class="body sm">${md(s.p)}</p>` : ''}<ul class="rows${s.items.length > 4 ? ' tight' : ''}">${s.items.map((it, i) => `<li><i>${s.ticks ? '✓' : String(i + 1).padStart(2, '0')}</i><div>${lead(it)}</div></li>`).join('')}</ul>${s.foot ? `<p class="foot">${md(s.foot)}</p>` : ''}`,
  /* before and after, with the reason */
  compare: s => `${s.h ? `<h2 class="sm">${md(s.h)}</h2>` : ''}<div class="cmp weak"><span class="chip"><u>✕</u>${esc(s.a.label)}</span><p>${md(s.a.text)}</p></div><div class="dn"><svg width="54" height="54" viewBox="0 0 54 54" fill="none"><circle cx="27" cy="27" r="26" fill="${C.gold}"/><path d="M27 14v24M16 28l11 11 11-11" stroke="#14100A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></div><div class="cmp good"><span class="chip"><u>✓</u>${esc(s.b.label)}</span><p>${nums(md(s.b.text))}</p></div>${s.why ? `<p class="foot">${md(s.why)}</p>` : ''}`,
  /* labelled cards, for example the same fact written three ways */
  cards: s => `<h2 class="sm">${md(s.h)}</h2>${s.cards.map(c => `<div class="cmp ${c.tone || 'plain'}"><span class="chip">${c.tone === 'good' ? '<u>✓</u>' : c.tone === 'weak' || c.tone === 'over' ? '<u>✕</u>' : ''}${esc(c.label)}</span><p>${c.tone === 'good' ? nums(md(c.text)) : md(c.text)}</p></div>`).join('')}${s.foot ? `<p class="foot">${md(s.foot)}</p>` : ''}`,
  /* a formula as blocks, with one worked line */
  formula: s => `<h2>${md(s.h)}</h2><div class="chips">${s.parts.map((p, i) => `${i ? '<b class="plus">+</b>' : ''}<span class="blk${/^\(/.test(p) ? ' opt' : ''}"><small>${String(i + 1).padStart(2, '0')}</small>${esc(p)}</span>`).join('')}</div>${s.ex ? `<div class="quote"><i>“</i><p>${nums(md(s.ex))}</p></div>` : ''}${s.p ? `<p class="body">${md(s.p)}</p>` : ''}`,
  /* an answer in timed or named parts: a time bar when the parts are timed, then the parts along a trail */
  script: s => {
    const t = s.parts.map(p => secs(p.tag)), timed = t.every(Boolean);
    return `<h2 class="sm">${md(s.h)}</h2>${timed ? `<div class="tbar">${s.parts.map((p, i) => `<span style="flex:${t[i]}" class="t${i}"><b>${t[i]}</b>${esc(p.label)}</span>`).join('')}</div>` : ''}<div class="parts">${s.parts.map(p => `<div class="part"><span class="badge${p.tag.length < 3 ? ' dot' : ''}">${esc(p.tag)}</span><div><b>${md(p.label)}</b><p>${md(p.text)}</p></div></div>`).join('')}</div>${s.foot ? `<p class="foot">${md(s.foot)}</p>` : ''}`;
  },
  /* a numbered grid, for example the stations of a hiring process */
  grid: s => `<h2 class="sm">${md(s.h)}</h2><ol class="grid">${s.items.map((it, i) => `<li><i>${i + 1}</i><span>${md(it)}</span></li>`).join('')}</ol>${s.foot ? `<p class="foot">${md(s.foot)}</p>` : ''}`,
  /* the last slide: what to do next, and where */
  cta: (s, ctx) => `<div class="cta-t"><h1 class="cta-h">${md(s.h)}</h1>${s.p ? `<p class="deck">${md(s.p)}</p>` : ''}<div class="url"><span>${esc(s.url || 'metanoialabs.net')}</span><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#14100A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></div>${s.small ? `<p class="small">${md(s.small)}</p>` : ''}</div><div class="cta-art">${A.closing(s.art || ctx.closing || 'climbers', ctx)}</div>`
};

/* ctx: { series, no, i, n, lang, seed, theme, source, closing } */
function slide(s, ctx) {
  const theme = s.kind === 'cta' ? 'night' : s.theme || ctx.theme || 'night', dark = theme === 'night';
  const c = Object.assign({}, ctx, { dark });
  const src = s.kind === 'cta' ? '' : `${ctx.lang === 'id' ? 'Sumber' : 'Source'}: ${ctx.source || 'metanoialabs.net'}${s.kind === 'cover' && s.art && s.art.illus ? (ctx.lang === 'id' ? ' · Ilustrasi' : ' · Illustration') : ''}`;
  return `<section class="slide ${theme} k-${s.kind}">` +
    topo(ctx.seed + ctx.i, 1080, 1350, dark ? C.gold : C.goldDeep, dark ? 0.1 : 0.13) +
    (s.kind === 'cover' || s.kind === 'cta' ? '' : ridge(ctx.seed + ctx.i * 3, dark)) +
    `<header><div class="ser">${glyph(46)}<span class="sb">Metanoia</span><i></i><span class="sn">${esc(ctx.series)}</span></div>${ctx.n > 1 ? `<span class="pg"><b>${String(ctx.i).padStart(2, '0')}</b>/${String(ctx.n).padStart(2, '0')}</span>` : ''}</header>` +
    `<main class="content"><div class="inner">${KIND[s.kind](s, c)}</div></main>` +
    `<footer><span class="site">metanoialabs.net</span>${s.kind === 'cover' && ctx.n > 1 ? `<span class="swipe">${esc(src)}<b>${ctx.lang === 'id' ? 'Geser' : 'Swipe'} ›››</b></span>` : `<span class="src">${esc(src)}</span>`}</footer></section>`;
}

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#222}
.slide{--s:1;--hs:1;position:relative;width:1080px;height:1350px;overflow:hidden;display:flex;flex-direction:column;padding:58px 72px 46px;font-family:'Inter',sans-serif;page-break-after:always;break-after:page}
.slide.night{--fg:${C.paper};--mut:#A9B6C8;--card:#131E34;--card2:#1B2946;--line:rgba(255,255,255,.1);--acc:${C.gold};--acct:${C.bright};--bar:#33466F;--ghost:rgba(255,255,255,.045);--weak:#18233B;--weakt:#9AA7BC;
  background:radial-gradient(70% 46% at 88% 2%,rgba(60,88,150,.42) 0%,rgba(60,88,150,0) 70%),radial-gradient(60% 40% at 0% 100%,rgba(201,168,76,.13) 0%,rgba(201,168,76,0) 70%),linear-gradient(180deg,#0D1528 0%,${C.navy} 45%,#070C18 100%);color:var(--fg)}
.slide.paper{--fg:${C.ink};--mut:#55647A;--card:#FFFFFF;--card2:#EDE5D7;--line:rgba(27,36,52,.13);--acc:${C.gold};--acct:${C.goldDeep};--bar:#C5CBD6;--ghost:rgba(27,36,52,.05);--weak:#E9E1D3;--weakt:#667083;
  background:radial-gradient(70% 46% at 88% 2%,#FFFDF8 0%,rgba(255,253,248,0) 70%),radial-gradient(60% 40% at 0% 100%,rgba(201,168,76,.2) 0%,rgba(201,168,76,0) 70%),${C.paper};color:var(--fg)}
.slide::before{content:'';position:absolute;inset:0;background-image:linear-gradient(var(--ghost) 1px,transparent 1px),linear-gradient(90deg,var(--ghost) 1px,transparent 1px);background-size:54px 54px;background-position:-1px -1px;pointer-events:none}
.topo,.ridge{position:absolute;pointer-events:none}.topo{inset:0}.ridge{left:0;bottom:0}
header{position:relative;display:flex;justify-content:space-between;align-items:center;height:50px;flex:none}
.ser{display:flex;align-items:center;gap:14px;font:500 31px/1 'Roboto Condensed',sans-serif;letter-spacing:.01em}
.ser .sb{font-weight:300;letter-spacing:.02em}.ser i{width:2px;height:30px;background:currentColor;opacity:.35}.ser .sn{font-weight:700;color:var(--acct)}
.pg{font:500 24px/1 'Roboto Condensed',sans-serif;letter-spacing:.1em;color:var(--mut)}.pg b{color:var(--fg);font-weight:700}
main.content{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;padding:30px 0 20px}
.inner{max-height:100%}
.k-cover main.content,.k-cta main.content{justify-content:flex-start;padding:34px 0 8px}
.k-cta main.content{padding-top:54px}
.k-cta .deck{font-size:36px;margin-top:22px}
.k-cover .inner,.k-cta .inner{height:100%;display:flex;flex-direction:column}
footer{position:relative;flex:none;height:34px;display:flex;justify-content:space-between;align-items:flex-end;font:500 21px/1 'Roboto Condensed',sans-serif;letter-spacing:.06em;color:var(--mut)}
footer .site{font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--fg);opacity:.86}
.swipe{display:flex;align-items:flex-end;gap:22px}.swipe b{font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--acct);font-size:23px}
.lock{display:flex;align-items:center;gap:15px}.lbar{width:1.5px;height:46px;background:currentColor;opacity:.3}
.wm{display:flex;flex-direction:column;align-items:flex-end}
.mark{font:700 30px/1 'Roboto Condensed',sans-serif;letter-spacing:.3em;text-transform:uppercase;margin-right:-.3em}
.labs{font:700 12.5px/1 'Roboto Condensed',sans-serif;letter-spacing:.5em;text-transform:uppercase;margin-top:7px;margin-right:-.5em;color:${C.gold}}
.nb{white-space:nowrap}

/* headlines */
h1{font:700 calc(80px*var(--hs))/1.07 'Playfair Display',serif;letter-spacing:-.012em}
h1 em,h2 em{font-style:italic;font-weight:600;color:var(--acct)}
.hl{display:inline;background:${C.gold};color:#14100A;padding:0 .16em;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.paper .hl{background:${C.ink};color:${C.paper}}
.deck{font:400 italic calc(33px*var(--hs))/1.3 'Roboto Condensed',sans-serif;color:var(--mut);margin-top:18px;max-width:900px}
.head{flex:none}
.stage{position:relative;flex:1;min-height:0;margin-top:26px}
.art{position:absolute;left:0;top:0;width:936px;height:720px;transform-origin:0 0}

/* inner slides */
h2{font:700 calc(62px*var(--s))/1.1 'Playfair Display',serif;letter-spacing:-.01em}
h2.sm{font-size:calc(50px*var(--s))}
.idx{font:600 italic calc(120px*var(--s))/.9 'Playfair Display',serif;color:transparent;-webkit-text-stroke:2.5px var(--acc);margin-bottom:22px}
.ghostn{position:absolute;right:-40px;bottom:-250px;font:700 620px/1 'Playfair Display',serif;color:transparent;-webkit-text-stroke:3px var(--acc);opacity:.16;letter-spacing:-.04em;pointer-events:none}
.k-point .inner{position:static}
.stat{display:flex;align-items:baseline;gap:22px;margin-bottom:20px}.stat b{font:700 calc(190px*var(--s))/.86 'Playfair Display',serif;color:var(--acct);letter-spacing:-.03em}.stat span{font:600 italic calc(46px*var(--s))/1.1 'Playfair Display',serif}
.body{font:400 calc(36px*var(--s))/1.44 'Inter',sans-serif;margin-top:26px;padding-left:26px;border-left:5px solid var(--acc)}
.body.sm{font-size:calc(31px*var(--s));color:var(--mut);border:0;padding:0;margin-top:14px}
.body em,.rows em,.cmp em,.part em,.foot em,.quote em{font-style:normal;font-weight:700;color:var(--acct)}
.quote{position:relative;margin-top:30px;padding:calc(34px*var(--s)) 36px calc(32px*var(--s)) 96px;background:var(--card);border:1px solid var(--line);border-radius:22px;box-shadow:0 18px 40px rgba(0,0,0,.18);font:400 calc(32px*var(--s))/1.46 'Inter',sans-serif}
.quote i{position:absolute;left:26px;top:6px;font:700 120px/1 'Playfair Display',serif;font-style:normal;color:var(--acc)}
mark{background:linear-gradient(transparent 58%,rgba(201,168,76,.6) 58% 94%,transparent 94%);color:inherit;font-weight:700;padding:0 .05em}
.night mark{background:none;color:${C.bright}}
.hand{font:600 calc(48px*var(--s))/1.1 'Caveat',cursive;color:var(--acct);transform:rotate(-2deg);transform-origin:left;margin-top:30px}
.rows{list-style:none;margin-top:30px;display:flex;flex-direction:column;gap:calc(16px*var(--s))}
.rows li{display:flex;gap:24px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:20px;padding:calc(20px*var(--s)) 26px;box-shadow:0 10px 26px rgba(0,0,0,.1)}
.rows i{flex:none;width:calc(66px*var(--s));height:calc(66px*var(--s));border-radius:16px;background:linear-gradient(135deg,${C.bright},${C.gold} 55%,#A8842E);color:#14100A;font:600 calc(30px*var(--s))/1 'Playfair Display',serif;font-style:normal;display:flex;align-items:center;justify-content:center}
.rows div{flex:1;font:400 calc(30px*var(--s))/1.36 'Inter',sans-serif}
.rows b{display:block;font:700 calc(32px*var(--s))/1.22 'Inter',sans-serif;margin-bottom:4px}
.rows span{color:var(--mut)}.rows span.solo{color:var(--fg);font-weight:500;font-size:calc(32px*var(--s))}
.rows.tight{gap:calc(12px*var(--s))}.rows.tight li{padding:calc(14px*var(--s)) 24px}
.foot{font:500 italic calc(30px*var(--s))/1.38 'Roboto Condensed',sans-serif;margin-top:24px;color:var(--mut);padding-left:22px;border-left:4px solid var(--acc)}
.cmp{position:relative;margin-top:calc(40px*var(--s));padding:calc(40px*var(--s)) 34px calc(28px*var(--s));border-radius:22px;font:400 calc(32px*var(--s))/1.42 'Inter',sans-serif}
.cmp .chip{position:absolute;top:calc(-20px*var(--s));left:26px;display:flex;align-items:center;gap:10px;border-radius:99px;font:700 calc(22px*var(--s))/1 'Roboto Condensed',sans-serif;letter-spacing:.14em;text-transform:uppercase;padding:10px 18px 9px 12px}
.cmp .chip u{text-decoration:none;width:calc(26px*var(--s));height:calc(26px*var(--s));border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:calc(17px*var(--s));letter-spacing:0}
.cmp.weak{background:var(--weak);color:var(--weakt);border:2px dashed rgba(127,140,165,.5)}.cmp.weak .chip{background:#5C6880;color:#fff}.cmp.weak .chip u{background:rgba(255,255,255,.22)}
.cmp.over{background:rgba(181,96,63,.16);color:var(--fg);border:2px dashed rgba(181,96,63,.6)}.cmp.over .chip{background:#B5603F;color:#fff}.cmp.over .chip u{background:rgba(255,255,255,.22)}
.cmp.good{background:linear-gradient(160deg,#16233D,${C.navy});color:${C.paper};border:2.5px solid ${C.gold};box-shadow:0 22px 46px rgba(0,0,0,.26)}.cmp.good .chip{background:${C.gold};color:#14100A}.cmp.good .chip u{background:#14100A;color:${C.bright}}
.cmp.good mark{background:none;color:${C.bright}}
.cmp.plain{background:var(--card);border:1px solid var(--line);box-shadow:0 12px 30px rgba(0,0,0,.12)}.cmp.plain .chip{background:${C.ink};color:${C.bright};padding-left:18px;border:1px solid rgba(240,216,120,.4)}
.dn{display:flex;justify-content:center;margin:calc(14px*var(--s)) 0 calc(-22px*var(--s));position:relative;z-index:2}.dn svg{width:calc(54px*var(--s));height:calc(54px*var(--s))}
.chips{display:flex;align-items:stretch;gap:10px;margin-top:34px}
.chips .blk{display:flex;flex-direction:column;gap:10px;background:var(--card);border:1px solid var(--line);border-top:5px solid ${C.gold};border-radius:14px;font:700 calc(26px*var(--s))/1.14 'Inter',sans-serif;padding:16px 16px 18px;box-shadow:0 10px 24px rgba(0,0,0,.12);flex:1 1 0;min-width:0}
.chips .blk small{font:700 calc(19px*var(--s))/1 'Roboto Condensed',sans-serif;letter-spacing:.14em;color:var(--acct)}
.chips .blk.opt{border-style:dashed;border-top-style:dashed;background:transparent;box-shadow:none;color:var(--mut)}
.chips .plus{align-self:center;font:700 calc(34px*var(--s))/1 'Roboto Condensed',sans-serif;color:var(--acct)}
.tbar{display:flex;gap:6px;margin-top:26px;height:calc(100px*var(--s))}
.tbar span{display:flex;flex-direction:column;justify-content:center;padding:0 18px;border-radius:14px;font:700 calc(21px*var(--s))/1.1 'Roboto Condensed',sans-serif;letter-spacing:.1em;text-transform:uppercase;overflow:hidden;white-space:nowrap}
.tbar b{font:700 calc(36px*var(--s))/1 'Playfair Display',serif;letter-spacing:0;margin-bottom:5px}
.tbar .t0{background:var(--bar);color:var(--fg)}.tbar .t1{background:linear-gradient(135deg,${C.bright},${C.gold} 60%,#A8842E);color:#14100A}.tbar .t2{background:${C.goldDeep};color:#fff}
.parts{position:relative;display:flex;flex-direction:column;gap:calc(22px*var(--s));margin-top:28px}
.parts::before{content:'';position:absolute;left:calc(66px*var(--s));top:20px;bottom:20px;border-left:3px dashed var(--acc);opacity:.6}
.part{position:relative;display:flex;gap:26px;align-items:flex-start}
.badge{flex:none;width:calc(134px*var(--s));text-align:center;background:linear-gradient(135deg,${C.bright},${C.gold} 55%,#A8842E);color:#14100A;border-radius:99px;font:700 calc(24px*var(--s))/1 'Roboto Condensed',sans-serif;letter-spacing:.06em;text-transform:uppercase;padding:14px 8px 13px;margin-top:10px;box-shadow:0 0 0 7px var(--bgc,transparent)}
.badge.dot{width:calc(78px*var(--s));height:calc(78px*var(--s));margin-left:calc(28px*var(--s));margin-right:calc(28px*var(--s));padding:0;display:flex;align-items:center;justify-content:center;font:700 calc(38px*var(--s))/1 'Playfair Display',serif;letter-spacing:0;margin-top:6px}
.night .badge{--bgc:#0C1426}.paper .badge{--bgc:${C.paper}}
.part>div{flex:1;background:var(--card);border:1px solid var(--line);border-radius:20px;padding:calc(18px*var(--s)) 26px calc(20px*var(--s));box-shadow:0 10px 26px rgba(0,0,0,.1)}
.part b{display:block;font:700 calc(33px*var(--s))/1.2 'Inter',sans-serif}
.part p{font:400 calc(29px*var(--s))/1.4 'Inter',sans-serif;margin-top:6px;color:var(--mut)}
.grid{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:calc(12px*var(--s)) 18px;margin-top:28px}
.grid li{display:flex;align-items:center;gap:16px;background:var(--card);border:1px solid var(--line);border-radius:99px;padding:calc(10px*var(--s)) 22px calc(10px*var(--s)) 10px;font:600 calc(28px*var(--s))/1.15 'Roboto Condensed',sans-serif;box-shadow:0 8px 20px rgba(0,0,0,.1)}
.grid li i{flex:none;font:700 calc(24px*var(--s))/1 'Roboto Condensed',sans-serif;font-style:normal;border:3px solid ${C.gold};color:var(--acct);border-radius:50%;width:calc(50px*var(--s));height:calc(50px*var(--s));display:flex;align-items:center;justify-content:center}
.grid li:last-child{grid-column:1/-1;background:linear-gradient(135deg,${C.bright},${C.gold} 55%,#A8842E);color:#14100A;border:0}.grid li:last-child i{border-color:#14100A;color:#14100A}

/* closing slide */
.cta-t{flex:none;position:relative;z-index:2}
.cta-h{font-size:calc(92px*var(--hs))}
.url{display:inline-flex;align-items:center;gap:18px;margin-top:34px;background:linear-gradient(135deg,${C.bright},${C.gold} 55%,#A8842E);color:#14100A;border-radius:99px;font:700 36px/1 'Roboto Condensed',sans-serif;letter-spacing:.08em;padding:22px 30px 21px 36px;box-shadow:0 16px 40px rgba(201,168,76,.28)}
.small{font:400 27px/1.4 'Roboto Condensed',sans-serif;color:var(--mut);margin-top:22px;max-width:760px}
.cta-art{position:relative;flex:1;min-height:0}
@page{size:1080px 1350px;margin:0}
`;
/* Covers and closings: shrink the headline until the block above the exhibit is short enough, then scale the exhibit
   into the room that is left. Other slides: grow or shrink the type until the content fills the slide. */
const FIT = `document.querySelectorAll('.slide').forEach(function(sl){var cover=sl.classList.contains('k-cover'),cta=sl.classList.contains('k-cta');
if(cover||cta){var hd=sl.querySelector(cover?'.head':'.cta-t'),lim=cover?330:600,hs=1;while(hd.offsetHeight>lim&&hs>0.62){hs-=0.02;sl.style.setProperty('--hs',hs.toFixed(2));}
 sl.setAttribute('data-scale',hs.toFixed(2));sl.setAttribute('data-over',hd.offsetHeight>lim?'1':'0');
 if(cover){var st=sl.querySelector('.stage'),a=st.querySelector('.art'),w=+a.getAttribute('data-w'),h=+a.getAttribute('data-h'),h1=hd.querySelector('h1'),k;
  var fit=function(){k=Math.min(st.clientWidth/w,st.clientHeight/h,1.14);return st.clientHeight-h*k;};
  while(fit()>44&&hs<1.2){sl.style.setProperty('--hs',(hs+0.02).toFixed(2));if(hd.offsetHeight>lim||h1.offsetHeight>parseFloat(getComputedStyle(h1).fontSize)*1.07*3.1||fit()<30){sl.style.setProperty('--hs',hs.toFixed(2));break;}hs+=0.02;}
  var spare=fit();a.style.transform='translate('+((st.clientWidth-w*k)/2).toFixed(1)+'px,'+(spare*0.42).toFixed(1)+'px) scale('+k.toFixed(3)+')';sl.setAttribute('data-art',k.toFixed(2));sl.setAttribute('data-scale',hs.toFixed(2));}
 return;}
var m=sl.querySelector('main.content'),inn=sl.querySelector('.inner'),cs=getComputedStyle(m),room=m.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom),s=1.3;sl.style.setProperty('--s',s);
while(inn.scrollHeight>room*(s>1?0.92:1)&&s>0.6){s-=0.02;sl.style.setProperty('--s',s.toFixed(2));}sl.setAttribute('data-scale',s.toFixed(2));sl.setAttribute('data-over',inn.scrollHeight>room?'1':'0');});`;

function page(slidesHtml, extraCss) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${FONT_CSS}${CSS}${A.CSS}${extraCss || ''}</style></head><body>${slidesHtml.join('')}<script>${FIT}</script></body></html>`;
}

module.exports = { slide, page, lockup, glyph, topo, md, esc, C, FONT_CSS, CSS, ART_CSS: A.CSS, art: A };
