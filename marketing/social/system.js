/* Writes the files of the Metanoia Labs Social Design System (the published reference with tokens, components
 * and the brand book) into out/_ds/sys/project/, ready to publish to the design-system artifact.
 *
 *   node marketing/social/system.js
 *
 * The words come from design-system/*.md, the values from this file (they mirror kit.js and art.js), the
 * component previews are drawn by kit.js itself, and the pictures are the ones already uploaded to the system
 * (design-system/blobs.json holds their ids).
 */
const fs = require('fs');
const path = require('path');
const K = require('./kit.js');
const A = K.art;
const M = require('./content/month-01.js');

const SRC = path.join(__dirname, 'design-system'), OUT = path.join(__dirname, 'out', '_ds', 'sys', 'project');
const FONTS = path.resolve(__dirname, '../../prototype/assets/fonts');
const BLOBS = JSON.parse(fs.readFileSync(path.join(SRC, 'blobs.json'), 'utf8'));
const put = (p, text) => { const f = path.join(OUT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
const blob = name => { for (const g of Object.keys(BLOBS)) for (const f of Object.keys(BLOBS[g])) if (f.replace(/\.\w+$/, '') === name) return '/_blob/' + BLOBS[g][f][0]; throw new Error('no upload named ' + name); };
const C = K.C;

/* ── tokens ── */
const col = (name, value, usage) => ({ name, value, usage });
const tokens = {
  name: 'Metanoia Labs Social', version: 1,
  color: { themes: [{ id: 'brand', name: 'Brand' }], tokens: [
    col('navy', C.navy, 'Dark ground of both families, and all text on `paper`, `sheet` and `gold`. `paper` reads on it at 16.5:1.'),
    col('navy-lift', '#111A2E', 'Centre of the soft light on a `navy` ground. Not a text colour.'),
    col('navy-deep', '#070B16', 'Edge of a `navy` ground. Not a text colour.'),
    col('paper', C.paper, 'Light ground of the Collage family, and the text colour on `navy`.'),
    col('paper-deep', '#EBE2D2', 'Bottom of the Structured light tile.'),
    col('sheet', C.sheet, 'Paper notes, slips, strips and tags; top of the Structured light tile.'),
    col('gold', C.gold, 'The one accent: torn sheets, tape, ticks, the button, the disc, the gold ground, the lead bar. `navy` reads on it at 8.2:1. Never text on `paper` or `sheet` (2.0:1).'),
    col('gold-lit', C.lit, 'Gold type on `navy`: the italic phrase, figures and numerals (11.5:1).'),
    col('gold-deep', C.goldDeep, 'Gold type on `paper` and `sheet`: the italic phrase, numerals, note labels. 4.4:1 on paper: display sizes only (24px and up).'),
    col('gold-bright', C.bright, 'Lit side of the gold disc; chip text on dark tiles (13.3:1).'),
    col('gold-shade', '#A8842E', 'Shadow side of the gold disc. Not a text colour.'),
    col('gold-rim', C.rim, 'The torn edge showing around a gold sheet.'),
    col('on-gold', '{navy}', 'Text and marks on a `gold` fill: the button, a gold box, the gold ground.'),
    col('on-gold-accent', '#FFFDF6', 'The italic closing phrase of a headline on a `gold` ground only. 2.2:1, below 3:1: see the Colour section.'),
    col('on-gold-muted', '#2B2613', 'Lede on a `gold` ground (6.6:1).'),
    col('ink', C.ink, 'Text on notes and slips (14.9:1 on `sheet`).'),
    col('text-lede', '#4C5667', 'Lede, body and row text on `paper` (6.5:1).'),
    col('text-on-navy', '#B4BDCB', 'Lede and body on `navy` (9.9:1).'),
    col('label', '#5F6979', 'Footer, labels and crop marks on `paper` (4.9:1).'),
    col('label-on-navy', '#9AA6B8', 'Footer, labels and crop marks on `navy` (7.6:1).'),
    col('note-label', '#7C8696', 'Small capitals on a note and struck-out lines (3.5:1 on `sheet`). Never copy a reader must read.'),
    col('bar-context', '#B9BEC8', 'Bars in a list or chart that are not the lead bar.'),
    col('rust', C.rust, 'One use: the dashed line where a busy reader stops, on a ranked list (4.3:1 on `sheet`, with its label).'),
    col('line', 'rgba(11,17,32,.17)', 'Hairlines on `paper` and `gold`: the footer rule and row dividers, 1px.'),
    col('line-on-navy', 'rgba(245,239,230,.2)', 'The same hairlines on `navy`.'),
    col('card-fill-dark', 'rgba(255,255,255,.055)', 'Card fill on Structured dark tiles.'),
    col('card-line-dark', 'rgba(255,255,255,.1)', 'Card border on Structured dark tiles, 1.5px.'),
    col('card-fill-light', 'rgba(255,255,255,.82)', 'Card fill on Structured light tiles.'),
    col('card-line-light', 'rgba(11,17,32,.09)', 'Card border on Structured light tiles, 1.5px.')
  ] },
  type: {
    fonts: [
      { family: 'Playfair Display', file: 'fonts/playfair-display-500-normal-latin.woff2', weight: '500', style: 'normal' },
      { family: 'Playfair Display', file: 'fonts/playfair-display-600-normal-latin.woff2', weight: '600', style: 'normal' },
      { family: 'Playfair Display', file: 'fonts/playfair-display-700-normal-latin.woff2', weight: '700', style: 'normal' },
      { family: 'Playfair Display', file: 'fonts/playfair-display-500-italic-latin.woff2', weight: '500', style: 'italic' },
      { family: 'Playfair Display', file: 'fonts/playfair-display-600-italic-latin.woff2', weight: '600', style: 'italic' },
      { family: 'Roboto Condensed', file: 'fonts/roboto-condensed-100-900-normal-latin.woff2', weight: '100 900', style: 'normal' },
      { family: 'Inter', file: 'fonts/inter-400-normal-latin.woff2', weight: '400', style: 'normal' },
      { family: 'Inter', file: 'fonts/inter-500-normal-latin.woff2', weight: '500', style: 'normal' },
      { family: 'Inter', file: 'fonts/inter-600-normal-latin.woff2', weight: '600', style: 'normal' }
    ],
    families: { display: '"Playfair Display", Georgia, serif', label: '"Roboto Condensed", "Arial Narrow", sans-serif', text: 'Inter, system-ui, sans-serif' },
    groups: [
      { name: 'Collage family', family: 'display', note: 'Sizes are pixels on the 1080 x 1350 post canvas. Playfair Display at weight 500 with tight tracking.', styles: [
        { name: 'collage-headline', fontSize: '96px', lineHeight: 1.02, fontWeight: 500, letterSpacing: '-0.035em', sample: 'The machine sorts. A person decides.', usage: 'Cover and closing headline, under the collage. Three lines at most; reduced to 60% at the least to fit. Closing phrase in italic gold.' },
        { name: 'collage-headline-em', fontSize: '96px', lineHeight: 1.02, fontWeight: 500, fontStyle: 'italic', letterSpacing: '-0.02em', sample: 'decides.', usage: 'The closing phrase: gold-deep on paper, gold-lit on navy, on-gold-accent on gold.' },
        { name: 'collage-number', fontSize: '250px', lineHeight: 0.86, fontWeight: 500, letterSpacing: '-0.045em', sample: '13 tahap', usage: 'A single figure with its unit, in gold-lit on navy; reduced until it fits one line.' },
        { name: 'collage-numeral', fontSize: '230px', lineHeight: 0.8, fontWeight: 500, letterSpacing: '-0.05em', sample: '01', usage: 'The gold numeral of a point page.' },
        { name: 'collage-page-headline', fontSize: '80px', lineHeight: 1.04, fontWeight: 500, letterSpacing: '-0.035em', sample: 'Three failures you control', usage: 'Headline of an inside page.' },
        { name: 'collage-statement', fontSize: '56px', lineHeight: 1.1, fontWeight: 500, letterSpacing: '-0.02em', sample: 'A researched range, not “up to you”.', usage: 'The sentence under a figure.' },
        { name: 'collage-row-title', fontSize: '41px', lineHeight: 1.14, fontWeight: 600, letterSpacing: '-0.015em', sample: 'Unreadable', usage: 'Row titles on list and parts pages.' },
        { name: 'collage-row-numeral', fontSize: '58px', lineHeight: 1, fontWeight: 500, fontStyle: 'italic', sample: '1 2 3', usage: 'Row numerals and tags, in gold-deep.' },
        { name: 'collage-slip', fontSize: '33px', lineHeight: 1.22, fontWeight: 500, letterSpacing: '-0.012em', sample: '“…zero findings for the first time in 3 years.”', usage: 'A rewritten line on a slip.' },
        { name: 'collage-lede', fontSize: '34px', lineHeight: 1.38, fontWeight: 400, family: 'text', sample: 'What actually happens before a person reads your CV.', usage: 'One or two lines under the headline, in text-lede or text-on-navy.' },
        { name: 'collage-body', fontSize: '35px', lineHeight: 1.44, fontWeight: 400, family: 'text', sample: 'An applicant tracking system parses your CV, indexes it, filters, ranks and presents.', usage: 'Paragraph on a point page.' },
        { name: 'collage-row-body', fontSize: '30px', lineHeight: 1.4, fontWeight: 400, family: 'text', sample: 'columns and tables scramble what the software reads', usage: 'Row text.' },
        { name: 'collage-series-label', fontSize: '22px', lineHeight: 1, fontWeight: 700, family: 'label', letterSpacing: '0.26em', sample: 'TRAIL NOTES', usage: 'Series name top right, capitals.' },
        { name: 'collage-pill', fontSize: '18px', lineHeight: 1, fontWeight: 700, family: 'label', letterSpacing: '0.2em', sample: 'NO. 01', usage: 'Issue number in the outlined pill, capitals.' },
        { name: 'collage-footer', fontSize: '19px', lineHeight: 1, fontWeight: 500, family: 'label', letterSpacing: '0.22em', sample: 'METANOIALABS.NET', usage: 'Footer address and file code, capitals, in label.' },
        { name: 'note-label', fontSize: '17.5px', lineHeight: 1, fontWeight: 600, family: 'label', letterSpacing: '0.24em', sample: 'APPLICANTS · SORTED BY MATCH', usage: 'Label at the top of a note or slip, capitals.' }
      ] },
      { name: 'Structured family', family: 'display', note: 'Playfair Display at weight 700: firmer strokes that hold beside cards and tables.', styles: [
        { name: 'structured-headline', fontSize: '80px', lineHeight: 1.06, fontWeight: 700, letterSpacing: '-0.022em', sample: 'From a duty to evidence.', usage: 'Headline at the top of the tile. Key phrase in gold-lit on dark, in a gold box on light (line height 1.2 there).' },
        { name: 'structured-sub', fontSize: '31px', lineHeight: 1.32, fontWeight: 500, fontStyle: 'italic', sample: 'One CV bullet, rewritten so a recruiter believes it in seconds.', usage: 'One or two lines of scope under the headline, at 86%.' },
        { name: 'structured-figure', fontSize: '88px', lineHeight: 0.95, fontWeight: 700, letterSpacing: '-0.03em', sample: '1 2 3', usage: 'Card numerals.' },
        { name: 'structured-card-title', fontSize: '40px', lineHeight: 1.12, fontWeight: 600, letterSpacing: '-0.01em', sample: 'Scale', usage: 'Card titles.' },
        { name: 'structured-conclusion', fontSize: '36px', lineHeight: 1.2, fontWeight: 600, letterSpacing: '-0.01em', sample: 'Rebuilt financial records after inheriting incomplete books…', usage: 'The rewritten line in a before-and-after table and on the card to keep.' },
        { name: 'structured-card-body', fontSize: '30px', lineHeight: 1.38, fontWeight: 400, family: 'text', sample: 'how many people, branches, participants', usage: 'Card text.' },
        { name: 'structured-series-label', fontSize: '17px', lineHeight: 1, fontWeight: 700, family: 'label', letterSpacing: '0.3em', sample: 'BEFORE → AFTER', usage: 'Series name in the lockup, capitals.' },
        { name: 'structured-chip', fontSize: '21px', lineHeight: 1, fontWeight: 600, family: 'text', sample: 'The Pack · 3.4', usage: 'Chips.' },
        { name: 'structured-page', fontSize: '16px', lineHeight: 1, fontWeight: 600, family: 'label', letterSpacing: '0.18em', sample: '2 / 5', usage: 'Page counter in the footer.' },
        { name: 'structured-source', fontSize: '16px', lineHeight: 1.3, fontWeight: 400, family: 'text', sample: 'Source: The Pack · 3.4', usage: 'Source line bottom right, at 70%.' }
      ] },
      { name: 'Lockup', family: 'label', note: 'The lockup is set in type beside the glyph. Keep the two parts in this ratio.', styles: [
        { name: 'lockup-name', fontSize: '30px', lineHeight: 1, fontWeight: 700, letterSpacing: '0.3em', sample: 'METANOIA', usage: 'The name, capitals. 30px in a Collage header, 27px in a Structured header, 19px in a Structured footer.' },
        { name: 'lockup-descriptor', fontSize: '19px', lineHeight: 1, fontWeight: 600, letterSpacing: '0.5em', sample: 'LABS', usage: 'The descriptor, capitals, at 0.63 of the name size, in the gold of the ground.' }
      ] }
    ]
  },
  spacing: { tokens: [
    { name: 'space-margin-collage', value: '72px', usage: 'Left and right margin of every Collage page.' },
    { name: 'space-margin-structured', value: '64px', usage: 'Left and right margin of every Structured tile.' },
    { name: 'space-header-top', value: '58px', usage: 'Top of the header row (56px in the Structured family).' },
    { name: 'space-footer', value: '102px', usage: 'Height of the Collage footer band under its hairline (92px in the Structured family).' },
    { name: 'space-crop-inset', value: '26px', usage: 'Distance of the crop marks from each corner; marks are 20px long, 1.5px thick.' },
    { name: 'space-grid', value: '54px', usage: 'Pitch of the faint grid behind the content.' },
    { name: 'space-dot-pitch', value: '22px', usage: 'Pitch of the dot field; dots are 2.4px in radius.' },
    { name: 'space-row', value: '30px', usage: 'Padding above and below a row between hairlines.' },
    { name: 'space-card-gap', value: '18px', usage: 'Gap between stacked cards.' },
    { name: 'space-card-pad', value: '26px', usage: 'Inner padding of a card (26px 30px).' },
    { name: 'space-note-pad', value: '30px', usage: 'Inner padding of a paper note (30px 34px).' },
    { name: 'space-grid-crop', value: '34px', usage: 'What Instagram trims from each side of a 4:5 post in the 3:4 profile grid. Keep type inside the margins.' }
  ] },
  radius: { tokens: [
    { name: 'radius-none', value: '0', usage: 'Everything in the Collage family: sheets are torn or square, never rounded.' },
    { name: 'radius-photo', value: '6px', usage: 'The photograph card of a Structured cover.' },
    { name: 'radius-cta', value: '12px', usage: 'The button in the Structured family.' },
    { name: 'radius-tag', value: '14px', usage: 'Formula tags and the small before-and-after card.' },
    { name: 'radius-card', value: '18px', usage: 'Cards on Structured tiles.' },
    { name: 'radius-pill', value: '99px', usage: 'Pills and chips.' }
  ] },
  shadow: { tokens: [
    { name: 'shadow-torn', value: '0 16px 18px rgba(6,9,18,.3)', usage: 'Under torn photographs, torn gold and slips.' },
    { name: 'shadow-cutout', value: '0 18px 20px rgba(6,9,18,.34)', usage: 'Under every cut-out.' },
    { name: 'shadow-note', value: '0 20px 26px rgba(6,9,18,.26), 0 1px 0 rgba(0,0,0,.06)', usage: 'Under a paper note lying on the collage.' },
    { name: 'shadow-card-light', value: '0 8px 20px rgba(60,40,0,.06)', usage: 'Cards on Structured light tiles. Dark tiles use no shadow.' },
    { name: 'shadow-disc', value: '0 30px 80px rgba(201,168,76,.28)', usage: 'Glow around the gold disc.' },
    { name: 'shadow-cta', value: '0 10px 30px rgba(201,168,76,.3)', usage: 'Glow under the gold button in the Structured family.' }
  ] },
  canvas: { note: 'Export sizes in pixels.', tokens: [
    { name: 'canvas-post-width', value: '1080px', usage: 'Every post and carousel page, both platforms.' },
    { name: 'canvas-post-height', value: '1350px', usage: 'Every post and carousel page (4:5).' },
    { name: 'canvas-reel-width', value: '1080px', usage: 'Reel, story and highlight cover.' },
    { name: 'canvas-reel-height', value: '1920px', usage: 'Reel, story and highlight cover.' },
    { name: 'canvas-banner-width', value: '2256px', usage: 'LinkedIn banner, twice the 1128px display width.' },
    { name: 'canvas-banner-height', value: '382px', usage: 'LinkedIn banner, twice the 191px display height.' },
    { name: 'canvas-profile', value: '1080px', usage: 'Profile picture, square; LinkedIn logo at 400px.' }
  ] },
  opacity: { note: 'Fixed strengths.', tokens: [
    { name: 'opacity-grain-light', value: '0.13', usage: 'Paper grain over paper and gold grounds.' },
    { name: 'opacity-grain-dark', value: '0.1', usage: 'Paper grain over navy.' },
    { name: 'opacity-tape', value: '0.86', usage: 'Gold tape.' },
    { name: 'opacity-sub', value: '0.86', usage: 'The italic sub of a Structured headline.' }
  ] }
};

/* ── previews: the pages as kit.js draws them, scaled down ── */
const FACES = tokens.type.fonts.map(f => `@font-face{font-family:"${f.family}";font-style:${f.style};font-weight:${f.weight};src:url(../../${f.file}) format("woff2")}`).join('\n');
const post = id => M.posts.find(p => p.id === id);
function page(id, i, o) {
  const p = post(id), lang = (o && o.lang) || 'en', slides = p.slides[lang], sc = M.SERIES[p.series].code[lang], fam = o && 'family' in o ? o.family : p.family;
  return K.slide(slides[i - 1], { series: M.SERIES[p.series][lang], code: p.no ? `${sc}-${p.no}` : sc, no: p.no, i, n: slides.length, lang, seed: M.posts.indexOf(p) * 13 + 5, ground: (o && o.ground) || p.ground, source: p.source, photo: p.photo, pos: p.pos, cut: p.end, family: fam });
}
const spec = (html, cap, k, w, h) => `<div><div class="spec" style="width:${Math.round((w || 1080) * k)}px;height:${Math.round((h || 1350) * k)}px"><div class="in" style="width:${w || 1080}px;height:${h || 1350}px;transform:scale(${k})">${html}</div></div><div class="pvn" style="max-width:${Math.round((w || 1080) * k)}px">${cap}</div></div>`;
const shot = (name, cap, k, w, h) => spec(`<img src="${blob(name)}" alt="" style="display:block;width:${w}px;height:${h}px">`, cap, k, w, h);
function preview(name, group, height, body, script) {
  return `<!-- @dsCard group="${group}" height=${height} width=1120 -->\n<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>${name}</title>\n<style>\n${FACES}\nhtml,body{margin:0;background:#DDD5C6}\n.pv{width:1120px;padding:24px;display:flex;gap:20px;flex-wrap:wrap;align-items:flex-start}\n.spec{position:relative;overflow:hidden;flex:none;box-shadow:0 2px 10px rgba(0,0,0,.2)}\n.spec>.in{position:absolute;left:0;top:0;transform-origin:0 0}\n.pvn{font:500 13px/1.4 Inter,system-ui,sans-serif;letter-spacing:.01em;color:#39414E;margin-top:8px}\n.bench{position:relative;width:1072px;height:330px;background:${C.paper};--dot:rgba(11,17,32,.42);--fg:${C.navy}}.bench>*{position:absolute}.bench .pvn{margin:0}\n</style>\n</head>\n<body>\n<div class="pv">\n${body}\n</div>\n${script === false ? '' : `<script>(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(function(){${K.FIT}});</script>\n`}</body>\n</html>\n`;
}
const k4 = 0.234, COMPONENTS = {
  CollageFrame: ['Collage family', 400, () => spec(page('t2-cv-read', 1), 'Cover on paper: lockup, series and issue pill, file code, page and arrow', k4) + spec(page('t1-ats', 1), 'Cover on navy', k4) + spec(page('i3-weakness', 1), 'Cover on gold: divider and “LABS” in navy', k4) + spec(page('t1-ats', 4), 'Inside page: no pill; the counter stays', k4),
    `The fixed frame of every Collage page: header, footer, crop marks, grid and grain.

**Provide:** ground, series label, issue number, file code, and the page counter.

- Header at \`space-header-top\`: lockup left; series label in \`collage-series-label\` and an outlined pill in \`collage-pill\` right. Inside pages drop the pill.
- Footer: a hairline in \`line\`, "METANOIALABS.NET" left, file code and page counter right ("ML · TN-01  01 / 06"), followed by an arrow on every page except the last.
- Crop marks at \`space-crop-inset\` in all four corners, in \`label\`.
- A faint grid at \`space-grid\` behind the collage, fading out above the headline; paper grain over the whole page.
- Margins \`space-margin-collage\` left and right.

**Do not** move the lockup, centre the header, or leave out the footer on any page.`],
  CollageCover: ['Collage family', 400, () => spec(page('intro', 1), 'Desk: the opening post', k4) + spec(page('t3-scored', 1), 'Note and photograph, with a hand', k4) + spec(page('b1-bullet', 1, { family: null, ground: 'paper' }), 'Swap: a line struck out and rewritten', k4) + spec(page('i1-opening', 1), 'Strips, on the gold ground', k4),
    `The first page of a Collage post: a collage above a headline whose closing phrase is in italic gold.

**Provide:** the arrangement (desk, note and photograph, swap, strips), one photograph, the exhibit's words, an optional cut-out, the headline with its closing phrase marked, and a lede of two lines.

- The collage takes about half the page and is drawn in a 936 x 640 field. Three to five pieces, turned 1 to 4 degrees, one of them gold.
- The exhibit sits on a \`sheet\` note or slip: a checklist, a ranked list, a scoresheet, a message, a CV page, or a struck-out line and its replacement.
- Headline in \`collage-headline\`, three lines at most; lede in \`collage-lede\`.
- An exhibit with made-up rows carries "ILLUSTRATION" above the headline.
- Grounds: \`paper\`, \`navy\` or \`gold\`. On \`gold\` use strips or a photograph only: no gold sheet.

**Do not** put the headline above the collage, use two cut-outs outside the desk arrangement, or let a hand cover the words on a slip.`],
  CollageNumber: ['Collage family', 400, () => spec(page('t4-stations', 1), 'A count with its unit', k4) + spec(page('i4-salary', 1), 'A range; the type is reduced to fit one line', k4),
    `A cover whose headline is one figure.

**Provide:** the figure with its unit, one sentence with its closing phrase marked, a source line, one photograph and one cut-out.

- The figure in \`collage-number\`, \`gold-lit\` on \`navy\`; reduced until it fits one line.
- The sentence in \`collage-statement\`; its closing phrase in italic gold.
- The source line in small capitals under it: the lesson, and what the figure is ("Example", "Gross a month, Jakarta").
- The collage is shorter (936 x 500): a torn photograph, a torn gold sheet and one cut-out.

**Do not** use a figure the lesson calls poorly sourced, or present an example figure without saying it is one.`],
  CollagePage: ['Collage family', 400, () => spec(page('t1-ats', 2), 'Point page: numeral, picture, headline, paragraph', k4) + spec(page('t1-ats', 4), 'List page: rows between hairlines', k4) + spec(page('i2-why-us', 3), 'Parts page: a tag in place of the numeral', k4) + spec(page('i1-opening', 4), 'Quote page: one note held by tape', k4),
    `The inside pages of a Collage carousel, always on \`paper\`.

**Provide:** the page kind (point, list, parts, quote, grid), its headline, and its rows or paragraph. The post's photograph is reused as the small torn picture.

- Point: a gold numeral in \`collage-numeral\` top-left, the small torn picture top-right, the headline in \`collage-page-headline\`, one paragraph in \`collage-body\`.
- List and parts: the headline with the picture beside it (dropped above four rows); rows between hairlines with an italic numeral or tag in \`collage-row-numeral\`, a title in \`collage-row-title\`, text in \`collage-row-body\`.
- Quote: the headline and one \`sheet\` note with tape; numbers in the quote are marked in gold.
- A foot line may close the page, with a \`gold\` rule at its left.
- Content starts under the header; unused space stays at the bottom.

**Do not** put more than six rows on a page, or two exhibits on one page.`],
  CollageElements: ['Collage family', 380, () => `<div class="bench">${A.dots(20, 16, 6, 3)}${A.torn({ x: 180, y: 20, w: 300, h: 210, kind: 'photo', img: 'ridge', seed: 11 })}${A.torn({ x: 380, y: 130, w: 220, h: 170, kind: 'gold', seed: 12 })}<div class="note" style="left:20px;top:110px;width:230px;transform:rotate(-4deg);z-index:5">${A.check([['Research', 1], ['Experience', 1], ['Contribution', 0]], 'Checklist')}</div>${A.clip(196, 70, 16)}${A.torn({ x: 640, y: 24, w: 300, h: 120, kind: 'paper', rot: -3, seed: 13, html: '<h6>Before</h6><p class="old">“Responsible for…”</p>' })}${A.tape(650, 10, 110, -7)}${A.torn({ x: 700, y: 170, w: 330, h: 96, kind: 'paper', rot: 2, seed: 14, html: '<div class="strip"><b>3</b><span>System</span></div>' })}<div class="im im-pen" style="left:930px;top:120px;width:150px;height:221px;z-index:6"></div></div><div class="pvn" style="width:100%">Dots · note with ticks and clip · torn photograph · torn gold · slip with tape · strip · cut-out</div>`,
    `The pieces a collage is made of.

**Provide:** which pieces, their order from back to front, and the words on the note.

- Torn photograph: black and white, a white torn border, \`shadow-torn\`.
- Torn gold sheet: \`gold\` with a \`gold-rim\` border. One per collage; none on a \`gold\` ground.
- Paper note: \`sheet\`, square-cut, \`shadow-note\`, a label in \`note-label\`. Carries the exhibit.
- Slip and strip: \`sheet\` with a lightly torn edge, for one line or one numbered part.
- Tape in \`gold\` at \`opacity-tape\` (in \`navy\` on a gold ground), or a grey paper clip: one or the other on a note.
- Cut-out with \`shadow-cutout\`: one per collage, overlapping two pieces.
- Dots at \`space-dot-pitch\` in one corner.
- Gold marker: a tick larger than its box. A struck-out line is \`note-label\` with a 3px \`ink\` line through it.

**Do not** round a corner, recolour a photograph, or add marks beyond the tick, the strike and the arrow.`, false],
  CallToAction: ['Collage family', 400, () => spec(page('i1-opening', 6), 'Collage closing: slip with the lesson, cut-out, square button', k4) + spec(page('b1-bullet', 5), 'Structured closing: rounded button, chip, disc', k4),
    `The last page of every carousel: one action and the address.

**Provide:** a headline that asks for one action, one line naming the lesson, and the address.

- Always on \`navy\`.
- Collage: a small collage top-right (torn gold, a slip with the lesson and series, one cut-out), the headline in \`collage-headline\`, a line in \`collage-lede\`, then the button.
- Structured: headline, italic sub, the button with one chip, then the disc with a cut-out.
- The button is \`gold\` with \`navy\` text and an arrow: square in Collage, \`radius-cta\` with \`shadow-cta\` in Structured.
- Beside or under it, "BASECAMP IS FREE, ALWAYS" in small capitals or a chip.
- No arrow in the footer: it is the last page.

**Do not** ask for two actions, add a second button, or write a price on this page.`],
  StructuredCover: ['Structured family', 400, () => spec(page('b1-bullet', 1), 'Before → After No. 01', k4) + spec(page('b4-three-ways', 1), 'No. 04', k4) + spec(page('b3-first-message', 1), 'No. 03', k4),
    `The first page of a Structured post: the headline on top, the picture under it, on the dark tile.

**Provide:** the headline with its key phrase marked, an italic sub, one photograph, one cut-out, and the old and new line for the small card.

- Header: the series lockup ("METANOIA | BEFORE → AFTER") left; the issue pill right.
- Headline in \`structured-headline\`, key phrase in \`gold-lit\`; sub in \`structured-sub\`.
- Picture: the gold disc, the photograph as a card with \`radius-photo\`, one cut-out resting on it, and a small \`sheet\` card with the old line struck through and the new line under it.
- Three chips at the bottom: series, source lesson, address.
- Footer: small lockup left, page counter centre, source right.

**Do not** tear the photograph, use a paper ground, or add a fourth chip.`],
  StructuredPage: ['Structured family', 400, () => spec(page('b1-bullet', 2), 'Before and after', k4) + spec(page('b1-bullet', 4), 'Numbered cards, with a gold box in the headline', k4) + spec(page('b4-three-ways', 2), 'Labelled cards: the version to keep is outlined in gold', k4) + spec(page('b1-bullet', 3), 'Formula tags', k4),
    `The inside pages of a Structured carousel, alternating light and dark tiles.

**Provide:** the page kind (before and after, numbered cards, labelled cards, formula) and its words.

- Tiles alternate from the dark cover: light, dark, light. An odd number of pages closes dark.
- Headline in \`structured-headline\`: key phrase in \`gold-lit\` on dark, in a \`gold\` box with \`navy\` text on light.
- Before and after: two header pills, the old line in a narrow card struck through in gold, an arrow, the new line in a wide card in \`structured-conclusion\` with its numbers in gold.
- Numbered cards: a numeral in \`structured-figure\`, a title in \`structured-card-title\`, text in \`structured-card-body\`. Five at most.
- Labelled cards: a small pill names each version; the one to keep has a \`gold\` border and a gold pill.
- Cards use \`radius-card\`, \`space-card-pad\`, \`space-card-gap\`.

**Do not** mix torn paper into this family, or strike through the line the reader should keep.`],
  Lockup: ['Identity and profile', 270, () => ['paper', 'night', 'gold'].map(g => `<div class="slide ${g}" style="width:330px;height:96px;padding:0 26px;justify-content:center;align-items:flex-start;flex:none">${K.brand(46)}</div>`).join('') + `<div class="slide st dark night" style="width:520px;height:96px;padding:0 26px;justify-content:center;align-items:flex-start;flex:none"><header style="height:auto"><div class="brand">${A.glyph(46)}<span class="wmk">Metanoia</span><i></i><span class="lb">Before → After</span></div></header></div>`,
    `The Metanoia Labs lockup: the glyph, the name in spaced capitals, a gold divider, the descriptor.

**Provide:** the ground; in the Structured family, the series name.

- Glyph at 52px beside "METANOIA" in \`lockup-name\`, a 2px divider, "LABS" in \`lockup-descriptor\`.
- The divider and "LABS" are \`gold\` on \`navy\`, \`gold-deep\` on \`paper\`, and \`navy\` on \`gold\`.
- Structured header: the descriptor is replaced by the series name in \`structured-series-label\`.
- Top-left of every post, reel and banner. Clear space: one glyph-height.
- The glyph file is \`assets/Logos/glyph.svg\`. Never redraw it.

**Do not** set the name in Playfair Display, stack the lockup, or place it on a photograph.`, false],
  Headline: ['Identity and profile', 330, () => ['paper', 'night', 'gold'].map((g, i) => `<div class="slide ${g} k-cover" style="width:340px;height:270px;padding:26px 28px;flex:none"><h1 style="font-size:50px">${['Praise is not <em>an answer.</em>', 'The machine sorts. A person <em>decides.</em>', 'Sixty seconds, three <em>parts.</em>'][i]}</h1><p class="deck" style="font-size:18px;margin-top:14px">${['On paper: gold-deep', 'On navy: gold-lit', 'On gold: on-gold-accent'][i]}</p></div>`).join('') + ['dark night', 'light paper'].map((g, i) => `<div class="slide st ${g}" style="width:340px;height:230px;padding:26px 28px;flex:none;--s:1;--hs:1"><h1 style="font-size:42px">${['From a duty to <em>evidence.</em>', 'Reporting what you did <em>is not boasting.</em>'][i]}</h1><p class="sub" style="font-size:17px;margin-top:12px">${['Structured, dark: key phrase in gold-lit', 'Structured, light: key phrase in a gold box'][i]}</p></div>`).join(''),
    `The headline and its one gold phrase.

**Provide:** the sentence, and which closing words carry the emphasis.

- Collage: \`collage-headline\`, sentence case with a full stop, the closing one to three words in \`collage-headline-em\`.
- Structured: \`structured-headline\`; the key phrase in \`gold-lit\` on dark tiles and in a \`gold\` box on light tiles.
- Three lines at most. About 45 characters.
- One gold phrase per headline; no bold, no capitals, no underline.

**Do not** set gold on \`paper\` in \`gold\` itself: use \`gold-deep\`.`, false],
  Ground: ['Identity and profile', 230, () => [['paper', 'paper'], ['night', 'navy'], ['gold', 'gold'], ['st dark night', 'Structured dark tile'], ['st light paper', 'Structured light tile']].map(([g, n]) => `<div><div class="slide ${g}" style="width:196px;height:150px;padding:0;flex:none"><div class="gridbg" style="top:0;bottom:0"></div><div class="grain"></div></div><div class="pvn">${n}</div></div>`).join(''),
    `The five grounds: three flat grounds for the Collage family and two tiles for the Structured family.

**Provide:** the ground, chosen by the rhythm of the feed.

- Collage: \`paper\`, \`navy\` (lit from \`navy-lift\` at the centre to \`navy-deep\` at the edge) and \`gold\`, each with the faint grid at \`space-grid\` and paper grain at \`opacity-grain-light\` or \`opacity-grain-dark\`.
- Structured: the dark tile is \`navy\` with a soft \`gold\` glow from the top-right; the light tile runs \`sheet\`, \`paper\`, \`paper-deep\` with the same glow.
- Alternate light and dark from post to post; \`gold\` at most once in six posts.

**Do not** use a photograph, a gradient of your own, or any other colour as a ground.`, false],
  ReelFrame: ['Identity and profile', 520, () => shot('reel-cover-one-minute', 'Reel cover, 1080 x 1920: the grid shows its centre', 0.24, 1080, 1920) + shot('instagram-grid', 'The profile grid after four weeks', 0.24, 1080, 2700 / 1),
    `The vertical frame for a lesson film: One Minute.

**Provide:** the film, its title with the closing phrase marked, and the lesson it comes from.

- 1080 x 1920 on \`navy\`. Lockup and series ("SATU MENIT") with the lesson in the pill; the title in \`collage-headline\` at 80px.
- The film sits across the full width at 16:9 on a torn \`gold\` sheet with one strip of tape. Subtitles are burned in under it in Inter 600.
- The cover adds a \`gold\` play button on the lower edge of the film and "Tonton satu menit" in italic \`gold-lit\`.
- Keep the title, film and play button inside the central 1080 x 1350, which is what the profile grid shows.

**Do not** crop the film, lay text over it, or post a reel without its cover.`, false],
  LinkedInBanner: ['Identity and profile', 250, () => shot('linkedin-banner-2256x382', 'LinkedIn banner, 2256 x 382. The left 600px stay clear for the logo', 0.475, 2256, 382),
    `The LinkedIn page cover.

**Provide:** nothing; it changes only when the positioning line changes.

- \`navy\` ground. From the left: 300px clear (at 1128 wide) for the logo that overlaps the cover; the lockup; a kicker in small gold capitals; the line "The map you were *never given.*"; three chips; a small collage at the right edge (torn photograph, torn gold, the compass).
- Export at \`canvas-banner-width\` by \`canvas-banner-height\`.

**Do not** put text in the left 300px, or use more than three chips.`, false],
  ProfileMark: ['Identity and profile', 260, () => `<div><img src="${blob('profile-mark-1080')}" alt="" style="display:block;width:190px;height:190px;border-radius:50%"><div class="pvn">Instagram: shown in a circle</div></div><div><img src="${blob('profile-mark-1080')}" alt="" style="display:block;width:190px;height:190px;border-radius:24px"><div class="pvn">LinkedIn: square with rounded corners</div></div><div><div style="width:190px;height:190px;background:${C.paper};display:flex;align-items:center;justify-content:center"><img src="${blob('glyph')}" alt="" style="width:120px;height:120px"></div><div class="pvn">The glyph alone (assets/Logos/glyph.svg)</div></div>`,
    `The profile picture on both platforms: the glyph on navy.

**Provide:** nothing; it does not change.

- \`assets/Logos/profile-mark-1080.png\` for Instagram, \`profile-mark-400.png\` for the LinkedIn logo.
- The glyph stays inside the central 70% so that a circle never cuts it.
- Instagram highlight covers use the same \`navy\` with one line icon in \`navy\` on a torn \`gold\` sheet: start, CV, interviews, films, free.

**Do not** add the name, a tagline or a seasonal mark to the profile picture.`, false]
};

/* ── write everything ── */
fs.rmSync(path.join(OUT, '..'), { recursive: true, force: true });
put('README.md', fs.readFileSync(path.join(SRC, 'README.md'), 'utf8'));
fs.readdirSync(SRC).filter(f => /^\d-.*\.md$/.test(f)).forEach(f => put('guide/' + f, fs.readFileSync(path.join(SRC, f), 'utf8')));
put('tokens.json', JSON.stringify(tokens, null, 1));
tokens.type.fonts.forEach(f => { const b = path.basename(f.file); fs.mkdirSync(path.join(OUT, 'fonts'), { recursive: true }); fs.copyFileSync(path.join(FONTS, b), path.join(OUT, 'fonts', b)); });
put('components/bundle.css', `/* Metanoia Labs social: the page and collage styles of marketing/social/kit.js and art.js */\n${K.CSS}\n${A.cssWith(blob)}\n`);
for (const [name, [group, height, body, readme, script]] of Object.entries(COMPONENTS)) { put(`components/${name}/README.md`, readme + '\n'); put(`components/${name}/preview.html`, preview(name, group, height, body(), script)); }
const GROUP_README = {
  References: 'The approved baseline designs. Match new work to these side by side before it is published.\n\n- Collage family: `collage-start-here-01` to `05`, the Trail Notes covers `collage-cover-trail-notes-01` to `03` and `collage-number-trail-notes-04`, The Interview Room covers `collage-cover-interview-room-01` to `03` and `collage-number-interview-room-04`, `collage-page-list`, `collage-page-parts`, `collage-closing`.\n- Structured family: `structured-before-after-01-p1` to `p5`, `structured-before-after-04-p2`.\n- `reel-cover-one-minute`, `linkedin-banner-2256x382`, `instagram-grid`.\n\nThese are the Instagram (Indonesian) versions. Replace a reference only when a new design is approved to take its place.\n',
  Logos: 'The Metanoia Labs glyph and the profile picture.\n\n- `glyph.svg`: the mountain glyph in its gold gradient. Use it beside the name in the lockup; never redraw it or change its colours.\n- `profile-mark-1080.png`: the profile picture for Instagram. `profile-mark-400.png`: the LinkedIn logo.\n\nThe lockup itself is set in type: see the Lockup component.\n',
  'Cut-outs': 'Black-and-white cut-outs on transparent backgrounds for collages, Structured covers, closing pages and the banner.\n\n- The work: `cutout-pen` (a hand with a pen), `cutout-point` (a pointing hand), `cutout-handshake`, `cutout-dart` (a dart on its target), `cutout-steps` (shoes at an arrow).\n- The expedition: `cutout-compass`, `cutout-climbers`, `cutout-mountain`, `cutout-pack`.\n\nApply `shadow-cutout` under every cut-out. Do not recolour them or scale one above the width of the canvas. Hands enter from an edge and point into the frame. New cut-outs must be black and white and show no faces and no third-party marks.\n',
  Photos: 'Black-and-white photographs with grain, for torn photographs and photograph cards.\n\n- The expedition: `photo-trail`, `photo-ridge`, `photo-summit`, `photo-peak`, `photo-range`, `photo-rope`, `photo-crew`, `photo-gear`, `photo-map`.\n- The work: `photo-pin`, `photo-notes`, `photo-target`, `photo-deal`, `photo-offer`, `photo-stairs`, `photo-doors`, `photo-towers`, `photo-arrow`.\n\nAll come from the Metanoia Labs website\'s own picture library, converted by `marketing/social/art/prep.py`. Never use them in colour. No identifiable faces.\n'
};
const TYPE = { jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', webp: 'image/webp' }, assetGroups = {};
for (const g of Object.keys(BLOBS)) {
  put(`assets/${g}/README.md`, GROUP_README[g]);
  assetGroups[g] = { name: g, tile: g === 'References' ? 'l' : 'm', order: Object.keys(BLOBS[g]), files: Object.fromEntries(Object.entries(BLOBS[g]).map(([f, [id, size]]) => [f, { name: f, blob: id, size, type: TYPE[f.split('.').pop()] }])) };
}
/* the cover: a strip of the identity colours with the dot field and the glyph's ridge line, then the name */
put('components/Cover/preview.html', `<!-- @dsCard height=288 -->
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Metanoia Labs Social Design System</title>
<style>
${FACES}
  html, body { margin:0; height:100%; }
  body { background:var(--paper,${C.paper}); color:var(--navy,${C.navy}); overflow:hidden; }
  .cover { position:relative; width:960px; height:288px; overflow:hidden; }
  .band { position:absolute; left:0; top:0; }
  .b-navy { fill:var(--navy,${C.navy}); } .b-gold { fill:var(--gold,${C.gold}); } .b-sheet { fill:var(--paper-deep,#EBE2D2); } .b-deep { fill:var(--gold-deep,${C.goldDeep}); }
  .dot-navy { fill:var(--navy,${C.navy}); } .ridge { fill:none; stroke:var(--gold-lit,${C.lit}); stroke-width:5; stroke-linecap:round; stroke-linejoin:round; } .peak { fill:var(--gold-lit,${C.lit}); }
  .words { position:absolute; left:26px; right:26px; bottom:26px; }
  .name { margin:0; font-family:"Playfair Display",Georgia,serif; font-weight:500; font-size:56px; line-height:.98; letter-spacing:-.035em; color:var(--navy,${C.navy}); }
  .tag { margin:12px 0 0 2px; font-family:Inter,system-ui,sans-serif; font-size:14px; line-height:20px; color:var(--text-lede,#4C5667); }
</style>
</head>
<body>
<div class="cover">
<svg class="band" viewBox="0 0 960 112" width="960" height="112" aria-hidden="true">
<!--
  blocks      navy 432 x 112 bleeding off the left and top (the night ground, largest) · gold 288 x 112 (the one accent) · paper-deep 180 x 112 (the light relief) · gold-deep 60 x 112 bleeding off the right edge: a third of 960 x 288
  arrangement one strip of unequal bands across the top, flush and square-cut: the Collage family is torn or square, never rounded (radius-none)
  pattern     the glyph's ridge line (two peaks and a summit dot, the mark people know the brand by) in gold-lit over the navy block, and the dot field over paper-deep, from "Dots: a small field of 2.4px dots at space-dot-pitch"
  scales      band height 112; dot pitch space-dot-pitch (22px), dot radius 2.4px; corners radius-none
-->
<rect class="b-navy" x="0" y="0" width="432" height="112"/>
<rect class="b-gold" x="432" y="0" width="288" height="112"/>
<rect class="b-sheet" x="720" y="0" width="180" height="112"/>
<rect class="b-deep" x="900" y="0" width="60" height="112"/>
<path class="ridge" d="M250 86 L292 34 L320 62 L350 24 L392 86"/><circle class="peak" cx="350" cy="24" r="6"/>
${[34, 56, 78].map(y => [748, 770, 792, 814, 836, 858].map(x => `<circle class="dot-navy" cx="${x}" cy="${y}" r="2.4"/>`).join('')).join('\n')}
</svg>
<div class="words">
<h1 class="name">Metanoia Labs<br>Social Design System</h1>
<p class="tag">Digital branding and social media standard for LinkedIn and Instagram.</p>
</div>
</div>
</body>
</html>
`);
put('design-system.json', JSON.stringify({ v: 3, layout: 'files', createdOnFiles: { v: 1, at: new Date().toISOString().replace(/\.\d+Z$/, 'Z') }, title: 'Metanoia Labs Social Design System', namespace: 'MetanoiaLabs', libraries: [], sections: {}, groups: Object.keys(BLOBS), assetGroups, blobs: {}, docs: { sections: [] },
  lastChange: { by: 'Claude', at: new Date().toISOString().replace(/\.\d+Z$/, 'Z'), via: 'Claude Code', note: 'First version: two layout families, tokens, fifteen components, the brand book in seven sections, and the approved references.' } }, null, 1));

const files = []; (function walk(d) { fs.readdirSync(d).forEach(f => { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : files.push(path.relative(path.join(OUT, '..'), p)); }); })(OUT);
fs.writeFileSync(path.join(OUT, '..', 'files.json'), JSON.stringify(Object.fromEntries(files.filter(f => f !== 'project/design-system.json').map(f => [f, f]))));
console.log(files.length, 'files,', (files.reduce((s, f) => s + fs.statSync(path.join(OUT, '..', f)).size, 0) / 1024).toFixed(0), 'KB;', 'largest preview', Math.max(...files.filter(f => /preview\.html$/.test(f)).map(f => fs.statSync(path.join(OUT, '..', f)).size / 1024)).toFixed(0), 'KB');
