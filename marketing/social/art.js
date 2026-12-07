/* The collage: what a post shows above its headline.
 *
 * The language is cut-and-paste paper on a desk: photographs torn out in grainy monochrome, torn sheets of trail
 * gold, white paper notes carrying the exhibit (a checklist, a ranked list, a scoresheet, a line struck out and
 * rewritten), held with tape or a paperclip, and one cut-out object. Gold comes only from paper and type; the
 * pictures are always monochrome. Pieces are in art/ (see art/prep.py).
 *
 * A cover collage is drawn in a 936 × 640 box that kit.js scales into the space above the headline. Wording comes
 * from the content file, so each works in both languages; `illus: true` marks an exhibit with made-up rows.
 */
const fs = require('fs');
const path = require('path');

const C = { navy: '#0B1120', deep: '#050A12', gold: '#C9A84C', lit: '#E8C766', bright: '#F0D878', goldDeep: '#8B6914', rim: '#EFE3B8', paper: '#F5EFE6', sheet: '#FCFAF5', ink: '#1B2434', mutedD: '#A9B6C8', mutedL: '#5A6A80', rust: '#B5603F' };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* *phrase* is the emphasis (gold italic); a line break stays a line break; a hyphenated word does not break */
const md = s => esc(s).replace(/([A-Za-z0-9À-ɏ]+(?:-[A-Za-z0-9À-ɏ]+)+)/g, '<span class="nb">$1</span>').replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
const nums = html => html.replace(/(Rp\s?)?\d[\d.,]*(?:[–-]\d[\d.,]*)?(?:\s(?:juta|million))?/g, m => `<mark>${m}</mark>`);
function rng(seed) { let x = (seed * 2654435761 + 12345) % 4294967296 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }

/* the official glyph */
let gid = 0;
function glyph(size) {
  const id = 'lg' + (++gid);
  return `<svg class="glyph" width="${size}" height="${size}" viewBox="0 0 40 40" fill="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#C97B1E"/><stop offset="55%" stop-color="#E8C766"/><stop offset="100%" stop-color="#FFD98A"/></linearGradient></defs><circle cx="20" cy="20" r="18.2" stroke="url(#${id})" stroke-width="1.6" opacity=".9"/><path d="M9 26.5 L15.5 13 L20 20 L24.5 11 L31 26.5" stroke="url(#${id})" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24.5" cy="11" r="1.9" fill="#F59E0B"/></svg>`;
}

/* ── pictures ── */
const PHOTOS = ['trail', 'ridge', 'summit', 'peak', 'offer', 'stairs', 'towers', 'doors', 'crew', 'notes', 'map', 'pin', 'deal', 'arrow', 'target', 'range', 'rope', 'gear'];
const CUTS = ['handshake', 'point', 'pen', 'dart', 'steps', 'pack', 'mountain', 'climbers', 'compass'];
const uri = (f, type) => `url(data:image/${type};base64,${fs.readFileSync(path.join(__dirname, 'art', f)).toString('base64')})`;
const IMG_CSS = PHOTOS.map(n => `.ph-${n}{background-image:${uri('ph-' + n + '.webp', 'webp')}}`).concat(CUTS.map(n => `.im-${n}{background-image:${uri(n + '.webp', 'webp')}}`), `.grain{background-image:${uri('grain.png', 'png')}}`).join('\n');
const RATIO = { handshake: 445 / 609, point: 507 / 747, pen: 577 / 391, dart: 537 / 754, steps: 694 / 494, pack: 675 / 864, mountain: 464 / 1227, climbers: 413 / 1035, compass: 395 / 554 };

/* ── torn paper ── */
function tornPts(w, h, seed, amp, step, inset) {
  const r = rng(seed), pts = [], j = () => inset + r() * amp + (r() < 0.14 ? r() * amp * 1.7 : 0), s = () => step * (0.55 + r() * 0.9);
  for (let x = 0; x < w; x += s()) pts.push([x, j()]);
  for (let y = 0; y < h; y += s()) pts.push([w - j(), y]);
  for (let x = w; x > 0; x -= s()) pts.push([x, h - j()]);
  for (let y = h; y > 0; y -= s()) pts.push([j(), y]);
  return 'polygon(' + pts.map(p => p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px').join(',') + ')';
}
const P = (x, y, w, h) => `left:${x}px;top:${y}px;${w != null ? `width:${w}px;` : ''}${h != null ? `height:${h}px;` : ''}`;
let tid = 0;
/* o: { x, y, w, h, rot, kind: 'photo' | 'gold' | 'paper', img, pos, html, z, rough, flat } */
function torn(o) {
  const seed = o.seed || (++tid) * 17 + Math.round(o.w + o.h), amp = o.rough || (o.kind === 'paper' ? 5 : 10), rim = o.kind === 'gold' ? 'rim-g' : 'rim-p';
  const fill = o.kind === 'photo' ? `<div class="tf ph-${o.img}" style="clip-path:${tornPts(o.w, o.h, seed + 1, amp, 15, 7)};background-position:${o.pos || 'center'}${o.size ? ';background-size:' + o.size : ''}"></div>`
    : `<div class="tf ${o.kind === 'gold' ? 'fill-g' : 'fill-p'}" style="clip-path:${tornPts(o.w, o.h, seed + 1, amp, 15, o.kind === 'paper' ? 2 : 7)}"></div>`;
  return `<div class="tw${o.flat ? ' flat' : ''}" style="${P(o.x, o.y, o.w, o.h)}${o.rot ? `transform:rotate(${o.rot}deg);` : ''}${o.z ? `z-index:${o.z};` : ''}">${o.kind === 'paper' ? '' : `<div class="tf ${rim}" style="clip-path:${tornPts(o.w, o.h, seed, amp, 17, 0)}"></div>`}${fill}${o.html ? `<div class="tc">${o.html}</div>` : ''}</div>`;
}
const cut = (n, x, y, w, extra) => `<div class="im im-${n}" style="${P(x, y, w, Math.round(w * RATIO[n]))}${extra || ''}"></div>`;
const tape = (x, y, w, rot, z) => `<i class="tape" style="${P(x, y, w || 120, 34)}transform:rotate(${rot == null ? -5 : rot}deg);z-index:${z || 6}"></i>`;
const clip = (x, y, rot) => `<svg class="pclip" style="${P(x, y)}transform:rotate(${rot || 18}deg)" width="46" height="96" viewBox="0 0 46 96" fill="none"><path d="M33 24v46a13 13 0 01-26 0V20a9.5 9.5 0 0119 0v46a4.5 4.5 0 01-9 0V26" stroke="#8E9299" stroke-width="4.2" stroke-linecap="round"/><path d="M33 24v46a13 13 0 01-26 0V20a9.5 9.5 0 0119 0v46a4.5 4.5 0 01-9 0V26" stroke="#E4E6EA" stroke-width="1.4" stroke-linecap="round"/></svg>`;
const dots = (x, y, cols, rows) => `<div class="dots" style="${P(x, y, cols * 22, rows * 22)}"></div>`;
const pixels = (x, y) => `<div class="pix" style="${P(x, y)}"><i style="left:0;top:22px"></i><i class="d" style="left:22px;top:0;width:30px;height:30px"></i><i style="left:52px;top:30px;width:16px;height:16px"></i><i class="k" style="left:60px;top:8px"></i><i style="left:12px;top:52px;width:14px;height:14px"></i></div>`;
/* marks made with a gold marker */
const TICK = `<svg class="tick" width="40" height="34" viewBox="0 0 40 34" fill="none"><path d="M4 17 L14 29 L36 3" stroke="${C.gold}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const strike = w => `<svg class="strike" width="${w}" height="26" viewBox="0 0 ${w} 26" fill="none" preserveAspectRatio="none"><path d="M3 16 C${w * 0.25} 6, ${w * 0.5} 22, ${w * 0.75} 10 S ${w - 8} 14, ${w - 3} 9" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>`;
const arrow = (x, y, w, rot) => `<svg class="arw" style="${P(x, y)}transform:rotate(${rot || 0}deg)" width="${w || 110}" height="${(w || 110) * 0.8}" viewBox="0 0 110 88" fill="none"><path d="M6 12 C52 4, 86 26, 88 70" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><path d="M66 56 L88 74 L102 48" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const check = (items, label) => `${label ? `<h6>${esc(label)}</h6>` : ''}<ul class="chk">${items.map(([t, on]) => `<li class="${on ? 'on' : ''}"><i>${on ? TICK : ''}</i><span>${md(t)}</span></li>`).join('')}</ul>`;
const note = (o, html) => `<div class="note" style="${P(o.x, o.y, o.w, o.h)}${o.rot ? `transform:rotate(${o.rot}deg);` : ''}z-index:${o.z || 4}">${html}</div>`;

/* what is written on the paper note of a cover */
const NOTE = {
  check: a => check(a.items, a.label),
  /* a ranked applicant list: bars for the match, one row marked, a line where a busy reader stops */
  rank: a => `<h6>${esc(a.label)}</h6><div class="rk">${[96, 91, 88, 84, 71, 64].map((p, i) => `${i === 4 ? `<div class="fold"><span>${esc(a.fold)}</span></div>` : ''}<div class="rk-r${i === 2 ? ' you' : ''}${i > 3 ? ' dim' : ''}"><b>${i + 1}</b><span>${i === 2 ? esc(a.you) + TICK : '<s></s>'}</span><u><i style="width:${p}%"></i></u><em>${p}%</em></div>`).join('')}</div>`,
  /* a CV page: the top half shaded, the rest fading */
  cvpage: a => `<div class="cvz"><span>${esc(a.zone)}</span></div><div class="cvl"><s style="width:52%;height:22px;opacity:.9"></s><s style="width:70%"></s></div>${[4, 4, 3, 3].map((n, k) => `<div class="cvl" style="opacity:${[1, 1, .45, .25][k]}"><s class="g" style="width:30%"></s>${Array.from({ length: n }, (_, i) => `<s style="width:${[92, 80, 88, 66][i]}%"></s>`).join('')}</div>`).join('')}`,
  /* an interviewer's scoresheet: five marks, two answers, a score under each */
  score: a => `<h6>${esc(a.label)}</h6><div class="ss hd"><span></span><b>${esc(a.a)}</b><b>${esc(a.b)}</b></div>${a.marks.map((m, i) => `<div class="ss"><span>${esc(m)}</span><i>${i === 0 ? TICK : ''}</i><i>${i < 4 ? TICK : ''}</i></div>`).join('')}<div class="ss tot"><span>${esc(a.score)}</span><b>2</b><b class="hi">4</b></div>`,
  /* a short message, as written */
  message: a => `<h6>${esc(a.label)}</h6><p class="msg">${esc(a.msg)}</p>`
};

const COVER = {
  /* the opening post: a torn photograph of the trail, climbers on torn gold, the compass, a label slip */
  desk(a) {
    return dots(820, 0, 5, 4) + pixels(10, 70) + torn({ x: 0, y: 190, w: 300, h: 360, kind: 'gold', seed: 5 }) + torn({ x: 214, y: 26, w: 706, h: 470, kind: 'photo', img: 'trail', pos: '60% 40%', seed: 9 }) + tape(380, 6, 130, -3) +
      cut('climbers', -34, 150, 420, 'z-index:5') + cut('compass', 560, 318, 400, 'z-index:5') +
      note({ x: 26, y: 470, w: 290, rot: -3, z: 6 }, `<h6 class="gold">${esc(a.label[0])}</h6><p class="lab">${esc(a.label[1])}</p>`);
  },
  /* a torn photograph, torn gold behind it, and a paper note carrying the exhibit */
  noteshot(a) {
    const n = a.note, w = n.w || 440, y = n.y == null ? 250 : n.y;
    return dots(0, 0, 6, 3) + torn({ x: 446, y: 270, w: 490, h: 370, kind: 'gold', seed: a.seed || 3 }) + torn({ x: 214, y: 0, w: 640, h: 450, kind: 'photo', img: a.photo, pos: a.pos, seed: (a.seed || 3) + 4 }) +
      (a.side ? torn({ x: 792, y: 110, w: 144, h: 300, kind: 'photo', img: a.side, pos: a.sidePos, seed: 31, rot: 1.5 }) : '') +
      note({ x: 0, y, w, rot: n.rot == null ? -4 : n.rot, z: 5 }, NOTE[n.type](n)) + (n.tape ? tape(40, y - 20, 130, -8, 7) : clip(w - 62, y - 44, 16)) +
      (a.cut ? cut(a.cut, a.cutX == null ? 600 : a.cutX, a.cutY == null ? 330 : a.cutY, a.cutW || 380, 'z-index:7') : '');
  },
  /* one line struck out and its replacement, on torn gold, with a hand holding the pen */
  swap(a) {
    const three = a.c;
    return torn({ x: 0, y: 90, w: 580, h: three ? 550 : 480, kind: 'gold', seed: 13 }) + torn({ x: 400, y: 0, w: 536, h: 420, kind: 'photo', img: a.photo, pos: a.pos, seed: 21 }) + tape(40, 76, 150, -7, 7) +
      torn({ x: 44, y: 124, w: 450, h: a.ah || 180, kind: 'paper', rot: -3.5, seed: 41, z: 5, html: `<h6>${esc(a.a.label)}</h6><p class="old">${esc(a.a.text)}</p>` }) +
      `<div class="arwc" style="z-index:7">${arrow(210, three ? 282 : 306, 104, 8)}</div>` +
      torn({ x: 300, y: three ? 292 : 330, w: a.cut ? 470 : 540, h: a.bh || (a.cut ? 270 : 236), kind: 'paper', rot: 2, seed: 47, z: 6, html: `<h6 class="gold">${esc(a.b.label)}</h6><p class="new">${nums(esc(a.b.text))}</p>` }) +
      (three ? torn({ x: 30, y: 486, w: 450, h: a.ch || 150, kind: 'paper', rot: -2, seed: 53, z: 5, html: `<h6>${esc(a.c.label)}</h6><p class="old">${esc(a.c.text)}</p>` }) : '') +
      (a.cut ? cut(a.cut, a.cutX == null ? 764 : a.cutX, a.cutY == null ? 420 : a.cutY, a.cutW || 270, 'z-index:8') : '');
  },
  /* numbered strips beside a torn photograph (drawn for the gold ground) */
  strips(a) {
    const n = a.items.length, gap = n > 3 ? 116 : 168, top = n > 3 ? 30 : 84;
    return torn({ x: 316, y: 0, w: 620, h: 600, kind: 'photo', img: a.photo, pos: a.pos, seed: 61 }) + clip(452, top - 34, 14) +
      a.items.map((it, i) => torn({ x: [0, 46, 4, 60, 14][i % 5], y: top + i * gap, w: [470, 440, 480, 430, 500][i % 5], h: n > 3 ? 98 : 130, kind: 'paper', rot: [-2.5, 1.5, -1, 2, -1.5][i % 5], seed: 70 + i * 6, z: 5, html: `<div class="strip${n > 3 ? '' : ' big'}"><b>${esc(it[0])}</b><span>${md(it[1])}</span></div>` })).join('');
  },
  /* the picture above a single large figure */
  number(a) {
    return dots(830, 0, 5, 3) + torn({ x: 0, y: 40, w: 560, h: 390, kind: 'photo', img: a.photo, pos: a.pos, seed: 81 }) + torn({ x: 430, y: 90, w: 500, h: 380, kind: 'gold', seed: 85 }) +
      (a.side ? torn({ x: 560, y: 60, w: 330, h: 300, kind: 'photo', img: a.side, pos: a.sidePos, seed: 89, rot: 2, z: 3 }) : '') +
      (a.cut ? cut(a.cut, a.cutX == null ? 380 : a.cutX, a.cutY == null ? 150 : a.cutY, a.cutW || 560, 'z-index:5') : '');
  }
};
const draw = (a, ctx) => (COVER[a.type] || COVER.desk)(a, ctx);

/* the picture on a Structured cover: the gold disc, a photograph as a card, one cut-out, a small before-and-after card */
function structCover(a, ctx) {
  return `<div class="disc" style="${P(190, 0, 560, 560)}"></div>` + dots(0, 470, 6, 5) +
    `<div class="pcard ph-${ctx.photo}" style="${P(60, 190, 700, 440)}background-position:${ctx.pos || 'center'}"></div>` +
    (a.a ? `<div class="mini" style="${P(566, 36, 370)}"><h6>${esc(a.a.label)} → ${esc(a.b.label)}</h6><p class="o">${esc(a.a.text)}</p><p class="n">${nums(esc(a.b.text))}</p></div>` : '') +
    cut(a.cut || 'pen', a.cut === 'handshake' ? 520 : 650, a.cut === 'handshake' ? 340 : 280, a.cut === 'handshake' ? 440 : 300, 'z-index:6');
}

/* a small torn picture for the top corner of an inner page */
const thumb = (img, seed, w, h, pos) => `<div class="thumb" style="width:${w || 380}px;height:${h || 230}px">${torn({ x: 14, y: 14, w: (w || 380) - 14, h: (h || 230) - 14, kind: 'gold', seed: seed + 2, flat: 1 })}${torn({ x: 0, y: 0, w: (w || 380) - 16, h: (h || 230) - 18, kind: 'photo', img, pos, seed })}</div>`;
/* the collage on a closing page: torn gold, a paper slip with the lesson, a hand or an object */
function closing(a, ctx) {
  return `<div class="cl">` + torn({ x: 380, y: 0, w: 556, h: 370, kind: 'gold', seed: 97 }) + torn({ x: 250, y: 50, w: 500, h: 260, kind: 'paper', rot: -4, seed: 99, z: 4, html: ctx.source === 'metanoialabs.net' ? `<h6>Basecamp</h6><p class="les">${ctx.lang === 'id' ? 'Gratis, selamanya' : 'Free, always'}</p><p class="lab">metanoialabs.net</p>` : `<h6>${esc(ctx.lang === 'id' ? 'Pelajaran' : 'Lesson')}</h6><p class="les">${esc(ctx.source)}</p><p class="lab">${esc(ctx.series)}</p>` }) + tape(274, 40, 130, -9, 6) +
    cut(a.cut || 'pen', a.cut === 'handshake' ? 560 : a.cut === 'climbers' ? 470 : a.cut === 'compass' ? 600 : 690, a.cut === 'climbers' ? 190 : 150, a.cut === 'handshake' ? 420 : a.cut === 'climbers' ? 500 : a.cut === 'compass' ? 360 : 290, 'z-index:7') + `</div>`;
}

const CSS_REST = `
.coll>*,.cl>*{position:absolute}
.tw{filter:drop-shadow(0 16px 18px rgba(6,9,18,.3))}.tw.flat{filter:none}
.tf,.tc{position:absolute;inset:0}.tf{background-size:cover;background-repeat:no-repeat}
.rim-p{background:#FBF8F1}.rim-g{background:${C.rim}}.fill-g{background:${C.gold}}.fill-p{background:${C.sheet}}
.gold .rim-g{background:#E4D090}.gold .fill-g{background:${C.navy}}
.tc{padding:26px 30px;color:${C.ink};overflow:hidden}
.im-mountain{-webkit-mask-image:linear-gradient(180deg,#000 58%,transparent 88%);mask-image:linear-gradient(180deg,#000 58%,transparent 88%)}
.im{background-size:contain;background-repeat:no-repeat;background-position:center;filter:drop-shadow(0 18px 20px rgba(6,9,18,.34))}
.tape{background:rgba(201,168,76,.86);clip-path:polygon(0 8%,3% 0,6% 10%,100% 0,97% 30%,100% 55%,97% 78%,100% 100%,4% 100%,0 80%,3% 55%,0 30%);box-shadow:0 2px 3px rgba(0,0,0,.12)}
.gold .tape{background:rgba(11,17,32,.8)}
.pclip{z-index:8;filter:drop-shadow(0 3px 3px rgba(0,0,0,.3))}
.dots{background-image:radial-gradient(var(--dot) 2.4px,transparent 2.9px);background-size:22px 22px}
.pix{width:90px;height:70px}.pix i{position:absolute;width:22px;height:22px;background:${C.gold}}.pix i.d{background:${C.goldDeep}}.pix i.k{background:var(--fg)}
.note{position:absolute;background:${C.sheet};color:${C.ink};padding:30px 34px 32px;box-shadow:0 20px 26px rgba(6,9,18,.26),0 1px 0 rgba(0,0,0,.06)}
h6{font:600 17.5px/1 'Roboto Condensed',sans-serif;letter-spacing:.24em;text-transform:uppercase;color:#7C8696;margin-bottom:16px}h6.gold{color:${C.goldDeep}}
.lab{font:500 17px/1.2 'Roboto Condensed',sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#7C8696}
.chk em{font-style:normal;font-weight:700}.chk{list-style:none;display:flex;flex-direction:column;gap:15px}.chk li{display:flex;align-items:flex-start;gap:16px;font:500 26px/1.24 'Inter',sans-serif}
.chk i{position:relative;flex:none;width:25px;height:25px;border:2.5px solid ${C.ink};margin-top:3px}.chk .tick{position:absolute;left:-3px;top:-13px}
.tick{flex:none}.strike{position:absolute;left:-6px;top:.32em;color:${C.ink};opacity:.82}
s{display:block;height:12px;border-radius:6px;background:${C.ink};opacity:.16;text-decoration:none}s.g{background:${C.gold};opacity:1}
.rk{display:flex;flex-direction:column;gap:14px}.rk-r{display:grid;grid-template-columns:30px 146px 1fr 62px;align-items:center;gap:14px;font:600 26px/1 'Inter',sans-serif}
.rk-r b{font:500 italic 32px/1 'Playfair Display',serif;color:${C.goldDeep}}.rk-r span{position:relative;display:flex;align-items:center;gap:6px}.rk-r span s{width:104px}.rk-r .tick{width:26px;height:22px;margin-top:-6px}
.rk-r u{height:16px;background:rgba(27,36,52,.1);text-decoration:none}.rk-r u i{display:block;height:100%;background:#B9BEC8}.rk-r.you u i{background:${C.gold}}.rk-r em{font:600 24px/1 'Roboto Condensed',sans-serif;font-style:normal;text-align:right;color:#5A6474}
.rk-r.dim{opacity:.4}.fold{display:flex;align-items:center;gap:10px;color:${C.rust};margin:2px 0}.fold::before,.fold::after{content:'';flex:1;border-top:2px dashed currentColor}.fold span{font:600 15.5px/1 'Roboto Condensed',sans-serif;letter-spacing:.14em;text-transform:uppercase}
.cvz{position:absolute;left:0;right:0;top:0;height:50%;background:rgba(201,168,76,.24);border-bottom:2.5px dashed ${C.goldDeep}}.cvz span{position:absolute;left:18px;bottom:10px;font:600 15px/1 'Roboto Condensed',sans-serif;letter-spacing:.18em;text-transform:uppercase;color:${C.goldDeep}}
.cvl{position:relative;display:flex;flex-direction:column;gap:10px;margin-bottom:22px}
.ss{display:grid;grid-template-columns:1fr 88px 88px;align-items:center;height:53px;border-top:1px solid rgba(27,36,52,.14);font:500 26px/1 'Inter',sans-serif}
.ss.hd{height:30px;border:0}.ss.hd b{font:600 14px/1 'Roboto Condensed',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#7C8696;text-align:center}
.ss i{position:relative;justify-self:center;width:24px;height:24px;border:2.5px solid ${C.ink}}.ss i .tick{position:absolute;left:-3px;top:-13px}
.ss.tot{height:86px;font:600 16px/1 'Roboto Condensed',sans-serif;letter-spacing:.2em;text-transform:uppercase;color:#7C8696}.ss.tot b{font:500 62px/1 'Playfair Display',serif;letter-spacing:-.03em;text-align:center;color:#9AA1AD}.ss.tot b.hi{color:${C.goldDeep}}
.msg{font:400 25.5px/1.44 'Inter',sans-serif}
.old{font:500 27px/1.34 'Inter',sans-serif;color:#7C8696;text-decoration:line-through;text-decoration-color:${C.ink};text-decoration-thickness:3px}.new{font:500 33px/1.22 'Playfair Display',serif;letter-spacing:-.012em}
.tc mark,.note mark{background:linear-gradient(transparent 56%,rgba(201,168,76,.6) 56% 94%,transparent 94%);color:inherit;font-weight:600}
.arwc{left:0;top:0}.arw{position:absolute;color:${C.navy}}
.strip{display:flex;align-items:center;gap:20px;height:100%;margin:-26px -30px;padding:0 30px}.strip b{font:500 italic 60px/1 'Playfair Display',serif;color:${C.goldDeep};letter-spacing:-.02em}.strip span{font:600 35px/1.1 'Playfair Display',serif;letter-spacing:-.012em}
.strip.big b{font-size:78px}.strip.big span{font-size:42px}
.strip em{font-style:normal}
.thumb{position:relative;flex:none}.thumb>*{position:absolute}
.disc{border-radius:50%;background:radial-gradient(circle at 34% 28%,${C.bright} 0%,${C.gold} 48%,#A8842E 100%);box-shadow:0 30px 80px rgba(201,168,76,.28)}
.pcard{background-size:cover;border-radius:6px;box-shadow:0 26px 50px rgba(6,9,18,.4);border:1px solid rgba(255,255,255,.12)}
.mini{background:${C.sheet};color:${C.ink};border-radius:14px;padding:20px 22px;box-shadow:0 20px 40px rgba(6,9,18,.34);z-index:5}.mini h6{font-size:15px;margin-bottom:12px}
.mini .o{font:500 19px/1.3 'Inter',sans-serif;color:#7C8696;text-decoration:line-through;text-decoration-color:${C.ink}}.mini .n{font:600 24px/1.22 'Playfair Display',serif;margin-top:8px}.mini mark{background:linear-gradient(transparent 56%,rgba(201,168,76,.6) 56% 94%,transparent 94%);color:inherit}
.cl{position:absolute;inset:0}.les{font:500 46px/1.05 'Playfair Display',serif;letter-spacing:-.02em;margin:6px 0 16px}
`;

const CSS = IMG_CSS + CSS_REST;
/* the same styles with the pictures loaded from addresses instead of being embedded (the design system's previews) */
const cssWith = urlOf => PHOTOS.map(n => `.ph-${n}{background-image:url(${urlOf('photo-' + n)})}`).concat(CUTS.map(n => `.im-${n}{background-image:url(${urlOf('cutout-' + n)})}`), `.grain{background-image:${uri('grain.png', 'png')}}`).join('\n') + CSS_REST;

module.exports = { cssWith, C, esc, md, nums, glyph, draw, closing, structCover, thumb, torn, tape, clip, dots, check, TICK, strike, arrow, CSS, PHOTOS, CUTS };
