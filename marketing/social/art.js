/* The exhibits: what a post shows instead of saying it.
 *
 * Each cover carries one drawn exhibit in a 936 × 720 box that kit.js scales into the space under the headline:
 * a chart, a mock-up of the thing the lesson is about (a ranked applicant list, a CV, a scoresheet, a phone
 * message), or a collage. The collage pieces in art/ are cut from the site's own photographs and artwork
 * (see art/prep.py): photographs in cool monochrome, the gold artwork in its own colour.
 *
 * Wording comes from the content file, so every exhibit works in both languages. Where an exhibit shows
 * made-up rows or bars to explain a mechanism, the content marks it `illus` and the slide says "Illustration".
 */
const fs = require('fs');
const path = require('path');

const C = { navy: '#0B1120', deep: '#050A12', card: '#111B2E', gold: '#C9A84C', bright: '#F0D878', goldDeep: '#8B6914', paper: '#F5EFE6', ink: '#1B2434', mutedD: '#A9B6C8', mutedL: '#5A6A80', rust: '#B5603F', steel: '#4A62A0' };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* *phrase* is the emphasis (gold italic); ==phrase== is a highlighted box; a line break stays a line break */
const md = s => esc(s).replace(/([A-Za-z0-9À-ɏ]+(?:-[A-Za-z0-9À-ɏ]+)+)/g, '<span class="nb">$1</span>').replace(/==([^=]+)==/g, '<span class="hl">$1</span>').replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
const nums = html => html.replace(/(Rp\s?)?\d[\d.,]*(?:[–-]\d[\d.,]*)?(?:\s(?:juta|million))?/g, m => `<mark>${m}</mark>`);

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
  return `<svg class="topo" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none" stroke="${stroke}" stroke-width="1.5" opacity="${opacity}" aria-hidden="true">${out.join('')}</svg>`;
}
/* a far range of hills along the bottom edge of a slide */
function hills(seed, w, h, base, amp, step) {
  const r = rng(seed), pts = [`0,${h}`]; let y = base;
  for (let x = 0; x <= w; x += step) { y += (r() - 0.5) * amp; y = Math.max(h * 0.12, Math.min(h * 0.85, y)); pts.push(`${x},${y.toFixed(1)}`); }
  return pts.concat(`${w},${h}`).join(' ');
}
function ridge(seed, dark) {
  const a = dark ? ['#16223C', '#101A30'] : ['#E9DFCC', '#E0D4BC'];
  return `<svg class="ridge" viewBox="0 0 1080 150" width="1080" height="150" aria-hidden="true"><polygon points="${hills(seed + 3, 1080, 150, 70, 58, 46)}" fill="${a[0]}" opacity=".9"/><polygon points="${hills(seed + 11, 1080, 150, 108, 40, 38)}" fill="${a[1]}"/></svg>`;
}
/* the official glyph */
let gid = 0;
function glyph(size) {
  const id = 'lg' + (++gid);
  return `<svg class="glyph" width="${size}" height="${size}" viewBox="0 0 40 40" fill="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#C97B1E"/><stop offset="55%" stop-color="#E8C766"/><stop offset="100%" stop-color="#FFD98A"/></linearGradient></defs><circle cx="20" cy="20" r="18.2" stroke="url(#${id})" stroke-width="1.6" opacity=".9"/><path d="M9 26.5 L15.5 13 L20 20 L24.5 11 L31 26.5" stroke="url(#${id})" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24.5" cy="11" r="1.9" fill="#F59E0B"/></svg>`;
}

/* ── collage pieces and small ornaments ── */
const IMG = ['handshake', 'point', 'pen', 'dart', 'steps', 'pack', 'mountain', 'climbers', 'compass'];
const IMG_CSS = IMG.map(n => `.im-${n}{background-image:url(data:image/webp;base64,${fs.readFileSync(path.join(__dirname, 'art', n + '.webp')).toString('base64')})}`).join('\n');
const P = (x, y, w, h) => `left:${x}px;top:${y}px;${w != null ? `width:${w}px;` : ''}${h != null ? `height:${h}px;` : ''}`;
const im = (n, x, y, w, h, extra) => `<div class="im im-${n}" style="${P(x, y, w, h)}${extra || ''}"></div>`;
const sun = (x, y, d, o) => `<div class="sun" style="${P(x, y, d, d)}opacity:${o || 1}"></div>`;
const ring = (x, y, d) => `<div class="ring" style="${P(x, y, d, d)}"></div>`;
const dots = (x, y, w, h) => `<div class="dots" style="${P(x, y, w, h)}"></div>`;
const bars = (x, y) => `<div class="tally" style="${P(x, y)}"><i></i><i></i><i></i><i></i><i></i></div>`;
const chev = (x, y) => `<div class="chev" style="${P(x, y)}">››››</div>`;
const note = (t, x, y, rot, w, align) => `<div class="scrib" style="${P(x, y, w)}transform:rotate(${rot || -3}deg);text-align:${align || 'left'}">${md(t)}</div>`;
/* a hand-drawn arrow from (x1,y1) curving to (x2,y2) */
const arrow = (x1, y1, x2, y2, bend) => {
  const mx = (x1 + x2) / 2 + (bend || 0) * (y2 - y1) / 4, my = (y1 + y2) / 2 - (bend || 0) * (x2 - x1) / 4, ang = Math.atan2(y2 - my, x2 - mx), h = 15;
  return `<svg class="arw" width="936" height="720" viewBox="0 0 936 720" fill="none" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M${x1},${y1} Q${mx.toFixed(0)},${my.toFixed(0)} ${x2},${y2}"/><path d="M${(x2 - h * Math.cos(ang - 0.5)).toFixed(1)},${(y2 - h * Math.sin(ang - 0.5)).toFixed(1)} L${x2},${y2} L${(x2 - h * Math.cos(ang + 0.5)).toFixed(1)},${(y2 - h * Math.sin(ang + 0.5)).toFixed(1)}"/></svg>`;
};
const pol = (cx, cy, r, deg) => { const a = (deg - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
const arc = (cx, cy, r, a0, a1) => { const [x0, y0] = pol(cx, cy, r, a0), [x1, y1] = pol(cx, cy, r, a1); return `M${x0.toFixed(1)},${y0.toFixed(1)} A${r},${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(1)},${y1.toFixed(1)}`; };
const GOLDGRAD = id => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.bright}"/><stop offset=".55" stop-color="${C.gold}"/><stop offset="1" stop-color="#A8842E"/></linearGradient>`;
const skel = (w, o) => `<s style="width:${w}px${o ? ';opacity:' + o : ''}"></s>`;

const ART = {
  /* a ranked applicant list in a window, with a hand choosing from the top of it (the machine sorts, a person decides) */
  rank(a) {
    const rows = [[96], [91], [88, 1], [84], [71], [64], [52]];
    return dots(600, 500, 300, 190) + sun(640, 40, 330, 0.92) + ring(610, 10, 390) +
      `<div class="win" style="${P(0, 34, 706, 652)}"><div class="win-bar"><i></i><i></i><i></i><span>${esc(a.title)}</span></div>
        <div class="win-tools"><span class="pill on">✓ ${esc(a.filter)}</span><span class="pill">${esc(a.sort)} ↓</span></div>
        <div class="rk">${rows.map(([pct, you], i) => `${i === 4 ? `<div class="fold"><span>${esc(a.fold)}</span></div>` : ''}<div class="rk-row${you ? ' you' : ''}${i > 3 ? ' dim' : ''}"><b>${String(i + 1).padStart(2, '0')}</b><span class="av">${you ? '★' : ''}</span><span class="nm">${you ? esc(a.you) : skel(120 + (i * 37) % 70) + skel(70 + (i * 53) % 60, 0.5)}</span><span class="trk"><u style="width:${pct}%"></u></span><em>${pct}%</em></div>`).join('')}</div></div>` +
      im('point', 668, 62, 470, 319) + note(a.note, 640, 420, -4, 300) + arrow(770, 420, 700, 352, -1) + bars(866, 640);
  },
  /* a CV sheet with one line struck out and rewritten, annotated by hand */
  rewrite(a) {
    return sun(560, 300, 420, 0.9) + dots(-30, 520, 200, 220) +
      `<div class="sheet" style="${P(18, 6, 700, 690)}transform:rotate(-2.2deg)"><div class="sh-top"><s style="width:250px;height:24px;background:${C.ink}"></s><s style="width:170px"></s></div>
        <h5>${esc(a.section)}</h5><div class="sh-role"><b>${esc(a.role)}</b><span>${esc(a.period)}</span></div>
        <div class="sh-li old"><span class="tg">${esc(a.b)}</span><p>${esc(a.before)}</p></div>
        <div class="sh-li new"><span class="tg">${esc(a.a)}</span><p>${nums(esc(a.after))}</p></div>
        <div class="sh-sk">${skel(520)}${skel(430)}${skel(480)}</div></div>` +
      im('pen', 690, 318, 280, 413) + a.notes.map((t, i) => note(t, 744, 14 + i * 84, -3 + i * 2, 230)).join('') + arrow(738, 44, 692, 130, 1);
  },
  /* sixty seconds as a stopwatch ring in three parts */
  clock(a, ctx) {
    const cx = 292, cy = 392, r = 212, w = 80, seg = [[0, a.parts[0].sec], [a.parts[0].sec, a.parts[0].sec + a.parts[1].sec], [a.parts[0].sec + a.parts[1].sec, 60]];
    const col = ctx.dark ? [C.steel, 'url(#cg)', C.paper] : [C.ink, 'url(#cg)', C.goldDeep], tcol = ctx.dark ? ['#fff', '#14100A', '#14100A'] : ['#fff', '#14100A', '#fff'];
    let ticks = '';
    for (let i = 0; i < 60; i++) { const [x0, y0] = pol(cx, cy, r + 58, i * 6), [x1, y1] = pol(cx, cy, r + (i % 5 ? 68 : 80), i * 6); ticks += `<path d="M${x0.toFixed(1)},${y0.toFixed(1)} L${x1.toFixed(1)},${y1.toFixed(1)}" stroke-width="${i % 5 ? 2 : 4}"/>`; }
    return `<svg class="abs" width="620" height="720" viewBox="0 0 620 720" fill="none"><defs>${GOLDGRAD('cg')}</defs>
        <rect x="${cx - 26}" y="54" width="52" height="38" rx="8" fill="${C.gold}"/><rect x="${cx - 44}" y="34" width="88" height="26" rx="13" fill="${C.gold}"/>
        <g stroke="${ctx.dark ? 'rgba(255,255,255,.36)' : 'rgba(27,36,52,.4)'}" stroke-linecap="round">${ticks}</g>
        ${seg.map(([s0, s1], i) => `<path d="${arc(cx, cy, r, s0 * 6 + 1.6, s1 * 6 - 1.6)}" stroke="${col[i]}" stroke-width="${w}"/>`).join('')}
        ${seg.map(([s0, s1], i) => { const [x, y] = pol(cx, cy, r, (s0 + s1) * 3); return `<text x="${x.toFixed(1)}" y="${(y + 15).toFixed(1)}" text-anchor="middle" font-family="Playfair Display" font-weight="700" font-size="44" fill="${tcol[i]}">${a.parts[i].sec}</text>`; }).join('')}
        <text x="${cx}" y="${cy + 38}" text-anchor="middle" font-family="Playfair Display" font-weight="700" font-size="150" fill="currentColor">60</text>
        <text x="${cx}" y="${cy + 88}" text-anchor="middle" font-family="Roboto Condensed" font-weight="700" font-size="28" letter-spacing="7" fill="${ctx.dark ? C.bright : C.goldDeep}">${esc(a.unit.toUpperCase())}</text></svg>` +
      `<div class="legend" style="${P(574, 108, 362)}">${a.parts.map((p, i) => `<div class="lg lg${i}"><div><b>${esc(p.label)}</b><em>${p.sec} ${esc(a.unit)}</em></div><p>${esc(p.text)}</p></div>`).join('')}</div>` + chev(600, 40) + bars(840, 660);
  },
  /* a CV page: the top half carries the decision, the rest fades; beside it the time the first read takes */
  page(a, ctx) {
    const blk = (n, o) => `<div class="pg-sec" style="opacity:${o}"><h6></h6>${Array.from({ length: n }, (_, i) => skel([400, 360, 420, 300, 380][i % 5])).join('')}</div>`;
    return sun(528, 24, 400, 1) + ring(494, -10, 468) +
      `<div class="sheet cvp" style="${P(10, 8, 500, 700)}transform:rotate(-1.6deg)"><div class="zone"><span>${esc(a.zone)}</span></div>
        <div class="pg-hd"><s style="width:240px;height:28px;background:${C.ink}"></s><s style="width:330px;height:12px"></s></div>${blk(3, 1)}${blk(4, 1)}${blk(4, 0.4)}${blk(3, 0.25)}<div class="fade"></div>
        <svg class="abs" width="500" height="700" viewBox="0 0 500 700" fill="none"><path d="M70,58 L372,150 L96,268" stroke="${C.goldDeep}" stroke-width="3" stroke-dasharray="3 11" stroke-linecap="round"/>${[[70, 58], [372, 150], [96, 268]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="23" fill="${C.gold}" stroke="#fff" stroke-width="4"/><text x="${x}" y="${y + 9}" text-anchor="middle" font-family="Roboto Condensed" font-weight="700" font-size="25" fill="#14100A">${i + 1}</text>`).join('')}</svg></div>` +
      `<div class="big" style="${P(566, 108, 380)}"><b>&lt;1</b><i>${esc(a.unit)}</i><p>${md(a.stat)}</p></div>` + note(a.note, 566, 618, -3, 330) + arrow(556, 650, 514, 420, -1) + dots(780, 600, 160, 110);
  },
  /* a recruiter's search and two results: the default headline and the rewritten one */
  profile(a) {
    const card = (cls, tag, html, y, h) => `<div class="pf ${cls}" style="${P(0, y, 936, h)}"><div class="pf-av">N</div><div class="pf-tx"><div class="pf-nm"><b>Nadia</b>${skel(90)}<span class="tg">${esc(tag)}</span></div><p>${html}</p></div></div>`;
    const cut = a.after.slice(0, 70), rest = a.after.slice(70), hit = new RegExp('(' + a.query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'i');
    return `<div class="search" style="${P(0, 6, 936, 92)}"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg><span>${esc(a.query)}</span><u>${esc(a.who)}</u></div>` +
      card('old', a.b, esc(a.before), 138, 196) + card('new', a.a, `${esc(cut).replace(hit, '<mark>$1</mark>')}<span class="rest">${esc(rest)}</span>`, 372, 258) +
      `<div class="rule70" style="${P(190, 598, 520)}"><i></i><span>${esc(a.rule)}</span></div>` + note(a.note, 560, 640, -2, 380) + arrow(552, 660, 500, 628, 1) + dots(-24, 632, 170, 100) + bars(840, 652);
  },
  /* three rising steps (research, experience, contribution) under a dart on its target */
  rec(a) {
    const hgt = [330, 430, 530];
    return sun(40, -10, 300, 0.9) + im('dart', -30, 6, 440, 313) + note(a.note, 400, 40, -3, 300) + arrow(396, 78, 330, 150, -1) +
      a.parts.map((p, i) => `<div class="stair${i === 0 ? ' first' : ''}" style="${P(i * 318, 720 - hgt[i], 300, hgt[i])}"><b>${esc(p.tag)}</b><h6>${esc(p.label)}</h6><p>${esc(p.text)}</p><u>${String(i + 1).padStart(2, '0')}</u></div>`).join('') + chev(700, 96);
  },
  /* an interviewer's scoresheet: five marks down the side, two answers across, a score under each */
  scoresheet(a) {
    const A1 = [1, 0, 0, 0, 0], B1 = [1, 1, 1, 1, 0], cell = v => `<span class="ck ${v ? 'y' : 'n'}">${v ? '✓' : '–'}</span>`;
    const scale = n => `<div class="sc5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div>`;
    return dots(760, 30, 200, 160) + sun(700, 440, 300, 0.9) +
      `<div class="win sheet2" style="${P(0, 8, 770)}"><div class="win-bar"><i></i><i></i><i></i><span>${esc(a.title)}</span></div>
        <div class="ss-q">${esc(a.q)}</div>
        <div class="ss-r hd"><span></span><b>${esc(a.a)}</b><b>${esc(a.b)}</b></div>
        ${a.marks.map((m, i) => `<div class="ss-r"><span>${esc(m)}</span>${cell(A1[i])}${cell(B1[i])}</div>`).join('')}
        <div class="ss-r tot"><span>${esc(a.score)}</span><div class="lo"><b>2</b>${scale(2)}</div><div class="hi"><b>4</b>${scale(4)}</div></div></div>` +
      im('pen', 730, 310, 290, 428) + bars(830, 236);
  },
  /* the message on a phone, with what makes it easy to answer */
  chat(a) {
    const side = (t, x, y, right) => `<div class="call${right ? ' r' : ''}" style="${P(x, y, 226)}"><i></i><span>${esc(t)}</span></div>`;
    return sun(250, 120, 440, 0.55) + dots(-10, 560, 210, 150) + dots(760, 20, 180, 130) +
      `<div class="phone" style="${P(238, 0, 460, 760)}"><div class="ph-hd"><span class="pf-av">H</span><div><b>${esc(a.to)}</b><small>${esc(a.role)}</small></div></div>
        <div class="ph-day">${esc(a.day)}</div><div class="bub">${esc(a.msg)}<small>${esc(a.time)} <u>✓✓</u></small></div><div class="ph-count">${esc(a.count)}</div>
        <div class="ph-in"><span></span><i>➤</i></div></div>` +
      side(a.notes[0], 0, 150) + side(a.notes[1], 0, 370) + side(a.notes[2], 710, 250, 1) + side(a.notes[3], 710, 470, 1);
  },
  /* five steps of an answer, the third lit: the step that is scored; climbers above */
  ladder(a) {
    return sun(60, 0, 300, 0.9) + im('climbers', -46, 8, 640, 257) +
      a.parts.map((p, i) => { const h = 170 + i * 92; return `<div class="rung${i === a.lit ? ' lit' : ''}" style="${P(i * 189, 720 - h, 180, h)}"><b>${i + 1}</b><h6>${md(p)}</h6></div>`; }).join('') +
      note(a.note, 196, 300, -4, 250, 'right') + arrow(452, 352, 470, 430, -1) + chev(690, 60);
  },
  /* the hiring route as a trail up a mountain, one marker per station */
  route(a, ctx) {
    const N = [[70, 640], [300, 640], [530, 640], [760, 640], [846, 490], [622, 490], [398, 490], [174, 490], [210, 338], [440, 338], [670, 338], [596, 196], [468, 74]];
    const fillA = ctx.dark ? '#16233E' : '#E7DCC8', fillB = ctx.dark ? '#1E2E50' : '#DDD0B8', snow = ctx.dark ? '#2B3F6B' : '#F9F4EA';
    let d = `M${N[0][0]},${N[0][1]}`; for (let i = 1; i < N.length; i++) { const [x0, y0] = N[i - 1], [x1, y1] = N[i]; d += y0 === y1 ? ` L${x1},${y1}` : ` C${x0 + (x1 > x0 ? 60 : -60) * (i === 4 || i === 8 || i === 11 ? -1.4 : 0.6)},${y0 - 40} ${x1 + (i === 4 ? 70 : i === 8 ? -70 : i === 11 ? 70 : 20)},${y1 + 60} ${x1},${y1}`; }
    return `<svg class="abs" width="936" height="720" viewBox="0 0 936 720" fill="none"><defs>${GOLDGRAD('rg')}</defs>
        <polygon points="-60,760 190,360 300,440 468,20 640,410 760,330 1000,760" fill="${fillA}"/><polygon points="120,760 468,20 560,250 505,230 468,300 430,220 380,250" fill="${fillB}" opacity=".85"/>
        <polygon points="468,20 512,120 486,104 468,140 452,100 428,116" fill="${snow}"/>
        <path d="${d}" stroke="url(#rg)" stroke-width="5" stroke-dasharray="2 14" stroke-linecap="round"/>
        <path d="M468,74 V8" stroke="${C.gold}" stroke-width="4" stroke-linecap="round"/><path d="M468,8 L520,24 L468,42Z" fill="${C.gold}"/>
        ${N.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="24" fill="${i === 12 ? C.gold : ctx.dark ? C.navy : '#fff'}" stroke="${C.gold}" stroke-width="3.5"/><text x="${x}" y="${y + 8.5}" text-anchor="middle" font-family="Roboto Condensed" font-weight="700" font-size="24" fill="${i === 12 ? '#14100A' : ctx.dark ? C.bright : C.ink}">${i + 1}</text>`).join('')}</svg>` +
      N.map(([x, y], i) => i === 12 ? `<div class="stn top" style="${P(x + 40, y - 30, 250)}">${esc(a.stations[i])}</div>` : `<div class="stn" style="${P(x - 105, y + 31, 210)}">${esc(a.stations[i])}</div>`).join('');
  },
  /* a gauge with three zones and the needle on the middle one, over the line that sits there */
  meter(a, ctx) {
    const cx = 468, cy = 372, r = 286;
    return `<svg class="abs" width="936" height="420" viewBox="0 0 936 420" fill="none"><defs>${GOLDGRAD('mg')}</defs>
        <path d="${arc(cx, cy, r, -88, -31)}" stroke="${ctx.dark ? C.steel : '#8E99AE'}" stroke-width="84"/><path d="${arc(cx, cy, r, -29, 29)}" stroke="url(#mg)" stroke-width="84"/><path d="${arc(cx, cy, r, 31, 88)}" stroke="${C.rust}" stroke-width="84"/>
        ${Array.from({ length: 19 }, (_, i) => { const [x0, y0] = pol(cx, cy, r - 60, -90 + i * 10), [x1, y1] = pol(cx, cy, r - 74, -90 + i * 10); return `<path d="M${x0.toFixed(1)},${y0.toFixed(1)} L${x1.toFixed(1)},${y1.toFixed(1)}" stroke="${ctx.dark ? 'rgba(255,255,255,.4)' : 'rgba(27,36,52,.4)'}" stroke-width="3" stroke-linecap="round"/>`; }).join('')}
        <path d="M${cx - 13},${cy} L${cx},${cy - 232} L${cx + 13},${cy}Z" fill="currentColor"/><circle cx="${cx}" cy="${cy}" r="30" fill="${C.gold}"/><circle cx="${cx}" cy="${cy}" r="11" fill="${C.navy}"/></svg>` +
      `<div class="zl" style="${P(40, 160, 220)}transform:rotate(-58deg)">${esc(a.zones[0])}</div><div class="zl mid" style="${P(358, 62, 220)}">${esc(a.zones[1])}</div><div class="zl" style="${P(676, 160, 220)}transform:rotate(58deg)">${esc(a.zones[2])}</div>` +
      `<div class="mcard" style="${P(0, 436, 936, 270)}"><span class="tg">✓ ${esc(a.zones[1])}</span><small>${esc(a.what)}</small><p>${nums(esc(a.good))}</p></div>`;
  },
  /* where a salary figure comes from: the sources as ranges, and the band where they overlap */
  range(a) {
    const rows = [[22, 88], [40, 78], [30, 84]], b0 = 40, b1 = 78;
    return `<div class="win rg" style="${P(0, 0, 936, 474)}"><div class="win-bar"><i></i><i></i><i></i><span>${esc(a.title)}</span></div>
        <div class="rg-body"><div class="rg-band" style="left:calc(288px + (100% - 328px)*${b0 / 100});width:calc((100% - 328px)*${(b1 - b0) / 100})"><b>${esc(a.band)}</b><small>${esc(a.unit)}</small></div>
        <div class="rg-floor" style="left:calc(288px + (100% - 328px)*.09)"><span>${esc(a.floor)}</span></div>
        ${rows.map(([x0, x1], i) => `<div class="rg-row"><span>${esc(a.sources[i])}</span><div class="rg-trk"><u style="left:${x0}%;width:${x1 - x0}%"></u></div></div>`).join('')}</div></div>` +
      sun(566, 430, 320, 0.92) + im('handshake', 500, 448, 440, 322) + note(a.note, 20, 520, -3, 440) + dots(0, 630, 200, 90) + bars(430, 650);
  },
  /* the opening post: the mountain, the compass, and the five products as stations on the way up */
  summit(a) {
    return ring(548, -42, 420) + ring(588, -2, 340) + im('compass', 560, 0, 400, 288) + im('mountain', -120, 300, 1176, 441, 'z-index:0;-webkit-mask-image:radial-gradient(86% 96% at 36% 18%,#000 58%,transparent 84%);mask-image:radial-gradient(86% 96% at 36% 18%,#000 58%,transparent 84%);') +
      a.products.map((p, i) => `<div class="prod" style="${P(0 + i * 26, 14 + i * 80)}z-index:2"><b>${String(i + 1).padStart(2, '0')}</b><span>${esc(p[0])}</span><em>${esc(p[1])}</em></div>`).join('');
  }
};
const draw = (a, ctx) => (ART[a.type] || ART.summit)(a, ctx);

/* the picture on a closing slide */
function closing(name) {
  const W = 936;
  const set = {
    climbers: sun(500, 10, 420, 0.85) + ring(466, -24, 488) + `<div class="im im-climbers" style="left:-60px;bottom:-30px;width:1060px;height:425px"></div>`,
    mountain: sun(300, 0, 400, 0.7) + ring(266, -34, 468) + `<div class="im im-mountain" style="left:-150px;bottom:-40px;width:1240px;height:465px"></div>`,
    handshake: sun(330, 10, 420, 0.9) + ring(296, -24, 488) + `<div class="im im-handshake" style="left:170px;bottom:10px;width:640px;height:468px"></div>`,
    pen: sun(380, -10, 460, 0.9) + ring(346, -44, 528) + `<div class="im im-pen" style="left:470px;bottom:-70px;width:400px;height:590px"></div>` + dots(60, 190, 260, 200),
    steps: sun(238, -20, 460, 0.9) + ring(204, -54, 528) + `<div class="im im-steps" style="left:258px;bottom:-70px;width:420px;height:590px"></div>` + dots(720, 200, 220, 180),
    pack: sun(300, 0, 440, 0.85) + `<div class="im im-pack" style="left:170px;bottom:-30px;width:600px;height:469px"></div>`,
    dart: sun(320, 0, 420, 0.9) + `<div class="im im-dart" style="left:150px;bottom:0;width:640px;height:456px"></div>`,
    compass: sun(300, 10, 400, 0.5) + `<div class="im im-compass" style="left:200px;bottom:20px;width:560px;height:403px"></div>`
  };
  return `<div class="cl" style="width:${W}px">${set[name] || set.climbers}${bars(0, 40)}${chev(820, 30)}</div>`;
}

const CSS = `
${IMG_CSS}
.art>*,.cl>*{position:absolute}
.abs{position:absolute;left:0;top:0}
.im{background-size:contain;background-repeat:no-repeat;background-position:center;filter:drop-shadow(0 22px 30px rgba(0,0,0,.34))}
.sun{border-radius:50%;background:radial-gradient(circle at 34% 30%,${C.bright} 0%,${C.gold} 46%,#9A7526 100%)}
.ring{border-radius:50%;border:2px solid ${C.gold};opacity:.55}
.dots{background-image:radial-gradient(var(--acc) 2.6px,transparent 3px);background-size:22px 22px;opacity:.5}
.tally{display:flex;gap:8px}.tally i{width:7px;height:54px;background:var(--acct);border-radius:2px}
.chev{font:700 46px/1 'Roboto Condensed',sans-serif;letter-spacing:.04em;color:var(--acct);opacity:.85}
.scrib{font:600 40px/1.05 'Caveat',cursive;color:var(--acct);transform-origin:left top}
.arw{left:0;top:0;stroke:var(--acct);pointer-events:none}
.cl{position:absolute;left:0;top:0;bottom:0}
.tg{display:inline-block;border-radius:99px;font:700 17px/1 'Roboto Condensed',sans-serif;letter-spacing:.14em;text-transform:uppercase;padding:7px 13px 6px}
s{display:block;height:13px;border-radius:7px;background:currentColor;opacity:.2;text-decoration:none}

/* windows: the frame for lists, sheets and charts */
.win{background:var(--card);border:1px solid var(--line);border-radius:26px;box-shadow:0 34px 70px rgba(0,0,0,.34);overflow:hidden;color:var(--fg)}
.win-bar{display:flex;align-items:center;gap:9px;height:60px;padding:0 24px;background:var(--card2);border-bottom:1px solid var(--line)}
.win-bar i{width:13px;height:13px;border-radius:50%;background:var(--bar)}.win-bar i:first-child{background:${C.gold}}
.win-bar span{margin-left:12px;font:700 21px/1 'Roboto Condensed',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--mut)}
.win-tools{display:flex;gap:12px;padding:18px 24px 6px}
.pill{border:1.5px solid var(--line);border-radius:99px;font:600 21px/1 'Roboto Condensed',sans-serif;letter-spacing:.04em;padding:10px 18px 9px;color:var(--mut)}.pill.on{background:rgba(201,168,76,.16);border-color:${C.gold};color:var(--acct)}
.rk{padding:10px 24px 0;display:flex;flex-direction:column;gap:9px}
.rk-row{display:flex;align-items:center;gap:16px;height:60px;padding:0 18px;border-radius:16px;background:var(--ghost);border:1.5px solid transparent}
.rk-row>b{font:700 23px/1 'Roboto Condensed',sans-serif;color:var(--mut);width:30px}
.rk-row .av{width:38px;height:38px;border-radius:50%;background:var(--bar);display:flex;align-items:center;justify-content:center;font-size:19px;color:#14100A}
.rk-row .nm{width:168px;display:flex;flex-direction:column;gap:7px;font:700 25px/1 'Inter',sans-serif}
.rk-row .trk{flex:1;height:18px;border-radius:9px;background:var(--ghost);overflow:hidden}.rk-row .trk u{display:block;height:100%;border-radius:9px;background:var(--bar)}
.rk-row em{font:700 25px/1 'Roboto Condensed',sans-serif;font-style:normal;width:58px;text-align:right}
.rk-row.you{background:rgba(201,168,76,.15);border-color:${C.gold}}.rk-row.you>b,.rk-row.you em{color:var(--acct)}.rk-row.you .av{background:${C.gold}}.rk-row.you .trk u{background:linear-gradient(90deg,#A8842E,${C.gold},${C.bright})}
.rk-row.dim{opacity:.42}
.fold{display:flex;align-items:center;gap:14px;margin:5px 0;color:${C.rust}}.night .fold{color:#E08A66}.fold::before,.fold::after{content:'';flex:1;border-top:2.5px dashed currentColor}.fold span{font:700 19px/1 'Roboto Condensed',sans-serif;letter-spacing:.1em;text-transform:uppercase}

/* paper sheets */
.sheet{background:#FCFAF5;color:${C.ink};border-radius:8px;box-shadow:0 36px 70px rgba(0,0,0,.38),0 2px 0 rgba(0,0,0,.06);padding:44px 46px;overflow:hidden}
.paper .sheet{box-shadow:0 30px 60px rgba(27,36,52,.22),0 0 0 1px rgba(27,36,52,.08)}
.sh-top{display:flex;flex-direction:column;gap:12px;padding-bottom:24px;border-bottom:3px solid ${C.ink}}
.sheet h5{font:700 19px/1 'Roboto Condensed',sans-serif;letter-spacing:.2em;color:${C.goldDeep};margin-top:26px}
.sh-role{display:flex;justify-content:space-between;align-items:baseline;margin-top:12px;font:700 25px/1.2 'Inter',sans-serif}.sh-role span{font:500 19px/1 'Roboto Condensed',sans-serif;letter-spacing:.06em;color:#7A8597}
.sh-li{position:relative;margin-top:22px;padding:30px 20px 18px 22px;border-radius:12px}
.sh-li .tg{position:absolute;left:14px;top:-13px}
.sh-li.old{background:#EFEAE0;color:#8B8577}.sh-li.old p{font:400 24px/1.4 'Inter',sans-serif;text-decoration:line-through;text-decoration-color:${C.rust};text-decoration-thickness:3px}.sh-li.old .tg{background:#7A8597;color:#fff}
.sh-li.new{background:#fff;box-shadow:0 0 0 2.5px ${C.gold},0 14px 30px rgba(139,105,20,.18)}.sh-li.new p{font:500 24px/1.44 'Inter',sans-serif}.sh-li.new .tg{background:${C.gold};color:#14100A}
.sheet mark{background:linear-gradient(transparent 52%,rgba(240,216,120,.95) 52% 96%,transparent 96%);color:${C.ink};font-weight:700}
.sh-sk{display:flex;flex-direction:column;gap:13px;margin-top:26px}
.cvp{padding:40px 44px}.pg-hd{display:flex;flex-direction:column;gap:14px;padding-bottom:20px;border-bottom:3px solid ${C.ink}}
.pg-sec{display:flex;flex-direction:column;gap:11px;margin-top:24px}.pg-sec h6{width:150px;height:13px;border-radius:7px;background:${C.gold}}
.zone{position:absolute;left:0;right:0;top:0;height:52%;background:rgba(201,168,76,.2);border-bottom:3px dashed ${C.goldDeep}}.zone span{position:absolute;right:14px;bottom:12px;background:${C.goldDeep};color:#fff;border-radius:99px;font:700 17px/1 'Roboto Condensed',sans-serif;letter-spacing:.12em;text-transform:uppercase;padding:8px 14px 7px}
.fade{position:absolute;left:0;right:0;bottom:0;height:40%;background:linear-gradient(180deg,rgba(252,250,245,0),#FCFAF5 92%)}
.big b{display:block;font:700 236px/.84 'Playfair Display',serif;letter-spacing:-.04em;color:${C.ink}}.big i{display:block;font:600 italic 70px/1 'Playfair Display',serif;margin-top:8px;color:${C.ink}}.big p{font:400 27px/1.36 'Inter',sans-serif;color:var(--mut);margin-top:64px;max-width:370px}

/* clock legend */
.lg{padding:20px 0 20px 26px;border-left:8px solid var(--bar);margin-bottom:20px}.lg>div{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
.lg b{font:700 36px/1 'Playfair Display',serif}.lg em{font:700 21px/1 'Roboto Condensed',sans-serif;font-style:normal;letter-spacing:.08em;text-transform:uppercase;color:var(--acct);white-space:nowrap}
.lg p{font:400 23px/1.36 'Inter',sans-serif;color:var(--mut);margin-top:9px}
.night .lg0{border-color:${C.steel}}.lg1{border-color:${C.gold}}.night .lg2{border-color:${C.paper}}.paper .lg0{border-color:${C.ink}}.paper .lg2{border-color:${C.goldDeep}}

/* search and profile cards */
.search{display:flex;align-items:center;gap:20px;padding:0 34px;border-radius:99px;background:var(--card);border:2px solid ${C.gold};box-shadow:0 20px 44px rgba(0,0,0,.22);font:500 33px/1 'Inter',sans-serif}.search svg{color:var(--acct)}.search u{margin-left:auto;text-decoration:none;font:700 18px/1 'Roboto Condensed',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--mut)}
.pf{display:flex;gap:26px;align-items:flex-start;padding:30px 32px;border-radius:24px;background:var(--card);border:1px solid var(--line);box-shadow:0 20px 44px rgba(0,0,0,.2)}
.pf-av{flex:none;width:104px;height:104px;border-radius:50%;background:linear-gradient(135deg,#31446F,#16233D);color:${C.bright};display:flex;align-items:center;justify-content:center;font:700 50px/1 'Playfair Display',serif;border:3px solid ${C.gold}}
.pf-tx{flex:1;min-width:0}.pf-nm{display:flex;align-items:center;gap:14px}.pf-nm b{font:700 31px/1 'Inter',sans-serif}.pf-nm .tg{margin-left:auto}
.pf p{font:500 28px/1.38 'Inter',sans-serif;margin-top:14px}
.pf.old{opacity:.9}.pf.old p{color:var(--mut);text-decoration:line-through;text-decoration-color:${C.rust};text-decoration-thickness:3px}.pf.old .tg{background:#5C6880;color:#fff}.pf.old .pf-av{filter:grayscale(1);opacity:.6}
.pf.new{border:2.5px solid ${C.gold};box-shadow:0 30px 60px rgba(0,0,0,.3)}.pf.new .tg{background:${C.gold};color:#14100A}.pf.new p{font-weight:600;font-size:30px}.pf .rest{opacity:.4}
.pf mark{background:rgba(201,168,76,.34);color:inherit;border-radius:5px;padding:0 .12em}
.rule70{display:flex;flex-direction:column;gap:8px}.rule70 i{height:12px;border:3px solid var(--acct);border-top:0}.rule70 span{font:700 19px/1 'Roboto Condensed',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--acct)}

/* steps */
.stair{background:var(--card);border:1px solid var(--line);border-top:7px solid ${C.gold};border-radius:20px 20px 0 0;padding:20px 26px;box-shadow:0 26px 50px rgba(0,0,0,.26);overflow:hidden}
.stair b{display:block;font:700 112px/.95 'Playfair Display',serif;color:var(--acct)}.stair h6{font:700 30px/1.15 'Inter',sans-serif;margin-top:8px}.stair p{font:400 22.5px/1.36 'Inter',sans-serif;color:var(--mut);margin-top:9px}
.stair u{position:absolute;right:20px;top:22px;text-decoration:none;font:700 20px/1 'Roboto Condensed',sans-serif;letter-spacing:.14em;color:var(--mut)}
.rung{background:var(--card);border:1px solid var(--line);border-radius:18px 18px 0 0;padding:16px 16px;box-shadow:0 22px 44px rgba(0,0,0,.24)}
.rung b{display:block;font:600 italic 58px/1 'Playfair Display',serif;color:var(--acct)}.rung h6{font:700 24px/1.16 'Inter',sans-serif;margin-top:8px}
.rung.lit{background:linear-gradient(160deg,${C.bright},${C.gold} 50%,#A8842E);color:#14100A;border:0}.rung.lit b{color:#14100A}

/* scoresheet */
.sheet2 .ss-q{padding:18px 26px 6px;font:600 italic 25px/1.3 'Playfair Display',serif}
.ss-r{display:grid;grid-template-columns:1fr 190px 190px;align-items:center;height:64px;padding:0 26px;border-top:1px solid var(--line);font:600 27px/1.1 'Inter',sans-serif}
.ss-r.hd{height:54px;border-top:0}.ss-r.hd b{text-align:center;font:700 19px/1 'Roboto Condensed',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--mut)}
.ck{justify-self:center;width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:700 25px/1 'Inter',sans-serif}.ck.y{background:${C.gold};color:#14100A}.ck.n{border:2.5px dashed var(--bar);color:var(--mut)}
.ss-r.tot{height:172px;background:var(--card2);font:700 21px/1 'Roboto Condensed',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--mut)}
.tot>div{justify-self:center;display:flex;flex-direction:column;align-items:center;gap:10px}.tot b{font:700 92px/.9 'Playfair Display',serif;letter-spacing:0;color:var(--mut)}.tot .hi b{color:var(--acct)}
.sc5{display:flex;gap:6px}.sc5 i{width:17px;height:17px;border-radius:50%;border:2.5px solid var(--bar)}.sc5 i.on{background:var(--mut);border-color:var(--mut)}.hi .sc5 i.on{background:${C.gold};border-color:${C.gold}}

/* phone */
.phone{background:#FBF8F2;color:${C.ink};border:11px solid #25324F;border-radius:60px 60px 0 0;border-bottom:0;box-shadow:0 40px 80px rgba(0,0,0,.42);overflow:hidden}
.ph-hd{display:flex;align-items:center;gap:16px;padding:30px 24px 18px;background:${C.navy};color:${C.paper}}.ph-hd .pf-av{width:62px;height:62px;font-size:29px;border-width:2px}.ph-hd b{display:block;font:700 25px/1.1 'Inter',sans-serif}.ph-hd small{font:500 17px/1 'Roboto Condensed',sans-serif;letter-spacing:.08em;color:${C.mutedD}}
.ph-day{margin:18px auto 0;width:max-content;background:#E9E2D5;border-radius:99px;font:600 15px/1 'Roboto Condensed',sans-serif;letter-spacing:.1em;text-transform:uppercase;padding:7px 14px;color:#6B7486}
.bub{margin:16px 18px 0 46px;background:linear-gradient(160deg,#1B2A49,${C.navy});color:${C.paper};border-radius:26px 26px 6px 26px;padding:20px 22px 12px;font:400 21.5px/1.44 'Inter',sans-serif;box-shadow:0 14px 26px rgba(11,17,32,.28)}
.bub small{display:block;text-align:right;margin-top:8px;font:500 15px/1 'Roboto Condensed',sans-serif;color:${C.mutedD}}.bub u{text-decoration:none;color:${C.bright}}
.ph-count{margin:14px 18px 0 auto;width:max-content;background:${C.gold};color:#14100A;border-radius:99px;font:700 18px/1 'Roboto Condensed',sans-serif;letter-spacing:.12em;text-transform:uppercase;padding:9px 16px 8px}
.ph-in{position:absolute;left:18px;right:18px;bottom:26px;display:flex;gap:12px;align-items:center}.ph-in span{flex:1;height:54px;border-radius:27px;background:#EDE7DB}.ph-in i{width:54px;height:54px;border-radius:50%;background:${C.gold};display:flex;align-items:center;justify-content:center;font-style:normal;font-size:22px;color:#14100A}
.call{display:flex;flex-direction:column;gap:10px;align-items:flex-end;text-align:right;font:700 25px/1.2 'Inter',sans-serif}.call i{width:100%;height:3px;background:linear-gradient(90deg,transparent,${C.gold})}.call.r{align-items:flex-start;text-align:left}.call.r i{background:linear-gradient(270deg,transparent,${C.gold})}

/* route */
.stn{text-align:center;font:600 20.5px/1.14 'Roboto Condensed',sans-serif;letter-spacing:.01em}
.stn.top{text-align:left;font:700 27px/1.1 'Roboto Condensed',sans-serif;color:var(--acct)}

/* meter */
.zl{text-align:center;font:700 24px/1 'Roboto Condensed',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#fff;transform-origin:center}.zl.mid{color:#14100A}
.mcard{background:var(--card);border:2.5px solid ${C.gold};border-radius:24px;padding:40px 36px 26px;box-shadow:0 30px 60px rgba(0,0,0,.28)}.mcard .tg{position:absolute;left:28px;top:-17px;background:${C.gold};color:#14100A;font-size:19px;padding:9px 16px 8px}
.mcard small{display:block;font:700 19px/1 'Roboto Condensed',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--mut)}.mcard p{font:500 33px/1.38 'Inter',sans-serif;margin-top:12px}.mcard mark{background:none;color:var(--acct);font-weight:700}

/* salary ranges */
.rg-body{position:relative;padding:118px 40px 30px 34px}
.rg-row{display:flex;align-items:center;height:84px}.rg-row span{width:254px;font:600 26px/1.15 'Inter',sans-serif}
.rg-trk{position:relative;flex:1;height:30px;border-radius:15px;background:var(--ghost)}.rg-trk u{position:absolute;top:0;bottom:0;border-radius:15px;background:var(--fg);opacity:.78}
.rg-band{position:absolute;top:22px;bottom:22px;border-radius:18px;background:linear-gradient(180deg,rgba(240,216,120,.5),rgba(201,168,76,.2));border:2.5px solid ${C.gold};text-align:center;padding-top:10px}
.rg-band b{display:block;font:700 44px/1 'Playfair Display',serif;color:var(--fg);white-space:nowrap;margin:0 -80px}.rg-band small{display:block;font:700 17px/1 'Roboto Condensed',sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--acct);margin:8px -60px 0}
.rg-floor{position:absolute;top:112px;bottom:26px;border-left:3px dashed ${C.rust}}.night .rg-floor{border-color:#E08A66}.rg-floor span{position:absolute;left:10px;top:-8px;width:150px;font:700 16px/1.1 'Roboto Condensed',sans-serif;letter-spacing:.1em;text-transform:uppercase;color:${C.rust}}.night .rg-floor span{color:#E08A66}

/* the five products */
.prod{display:flex;align-items:center;gap:16px;background:var(--card);border:1px solid var(--line);border-radius:99px;padding:10px 26px 10px 10px;box-shadow:0 16px 34px rgba(0,0,0,.3);white-space:nowrap}
.prod b{width:50px;height:50px;border-radius:50%;background:linear-gradient(135deg,${C.bright},${C.gold} 55%,#A8842E);color:#14100A;display:flex;align-items:center;justify-content:center;font:700 22px/1 'Roboto Condensed',sans-serif}
.prod span{font:700 29px/1 'Playfair Display',serif}.prod em{font:500 22px/1 'Roboto Condensed',sans-serif;font-style:normal;color:var(--mut);letter-spacing:.02em}
`;

module.exports = { C, esc, md, glyph, topo, ridge, draw, closing, CSS };
