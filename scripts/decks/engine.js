/* Read-first decks → composed slide specs (shared engine).

   Writes a `compose` block into every Read-first deck of a product registry:
   module photo, lesson, storyline (cover), and per slide an action title with
   one emphasised phrase, a body framework (list · pillars · grid · flow ·
   compare · columns · bars · statement), items with a distinct icon, a photo
   and a one-line description, the subtitle, the key-takeaway band, sources,
   and the closing synthesis.

   Config (see scripts/rope-decks/compose.js, scripts/route-decks/compose.js)
     key        registry key in window.MT_LMS, e.g. 'the-rope'
     registry   path of the registry file
     dir        folder with story/*.json, enrich/*.txt|json, decks/*.txt
     pool       path of images.json (the photograph catalogue: what each photograph shows)
     bg         per module: a photograph of the module's subject, or a list of slide icons for a drawn cover
     look       pack · rope · route (default: from key), the paper and ink of the drawings
     product    { en, id } name for the footer
     extend     true: add a worked example, the mistakes and fixes, and the drills from the lesson's own fields

   Authored inputs
     story/*.json    action titles per slide: { "1.1": { s: [ { t:{en,id}, lay?, lbl?, items?, src?, take?, cap? } ] } }
     enrich/*.txt    depth per slide (compact form, keys below); enrich/*.json the same as objects
     decks/*.txt     the same compact form, for decks authored whole (title, items, columns, band)

   Compact form, one block per slide:
     @1.3#0
     t: en || id               action title
     em: en || id              phrase of the title to set in gold
     sub: en || id             subtitle under the title
     take: en || id            subtitle override (Rope: the "so what" line)
     band: en || id            key-takeaway band at the foot of the body
     note: en || id            short italic line over the slide photo
     lay: grid                 layout
     n0: en || id              item 0 (replaces derived items)
     l0: en || id              label over item 0's sentence
     d0: en || id              one-line description under item 0's title
     cA: en || id  cAd: …      column A header and description (lay: columns)
     a0: en || id              column A item 0;  b0: column B item 0
     i: bulb,doc,-             icon per item ('-' keeps the automatic choice)
     ic: building,mountain     column header icons;  ia: / ib: column item icons
     img: pe/x.jpg             slide photo (none: no photo);  imgs: a.jpg,-,b.jpg photo per item (none: icon cards; x: that card without a photo)
     src: en || id             source line
   Text stays the registry's own words in both languages; the generator only
   arranges them. Idempotent: an earlier compose block is stripped first. */
'use strict';
const fs = require('fs'), path = require('path');

module.exports = function run(cfg) {
  const ROOT = path.join(__dirname, '..', '..');
  const P = path.resolve(ROOT, cfg.registry);
  let src = fs.readFileSync(P, 'utf8');

  /* strip any compose block written by an earlier run */
  (function strip() {
    const key = '"readFirst": {\n      "compose": ';
    let i;
    while ((i = src.indexOf(key)) >= 0) {
      let j = i + key.length, depth = 0, inStr = false, esc = false;
      for (; j < src.length; j++) {
        const ch = src[j];
        if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
        if (ch === '"') inStr = true; else if (ch === '{') depth++; else if (ch === '}') { depth--; if (depth === 0) { j++; break; } }
      }
      if (src[j] === ',') j++;
      src = src.slice(0, i) + '"readFirst": {' + src.slice(j);
    }
  })();
  global.window = {}; global.localStorage = { getItem() { return null; }, setItem() {} }; global.document = {};
  delete require.cache[P];
  require(P);
  const C = window.MT_LMS[cfg.key];

  const loadDir = (d) => { const o = {}; const D = path.join(cfg.dir, d); if (fs.existsSync(D)) fs.readdirSync(D).filter(f => /\.json$/.test(f)).sort().forEach(f => Object.assign(o, JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')))); return o; };
  const STORY = loadDir('story');
  const pair2 = (v) => { const [en, id] = v.split('||').map(x => x.trim()); return { en, id: id || en }; };
  const LISTS = { i: 1, ic: 1, ia: 1, ib: 1, imgs: 1, is: 1, v: 1 }, PAIRS = { t: 1, em: 1, take: 1, sub: 1, band: 1, note: 1, src: 1, cA: 1, cAd: 1, cB: 1, cBd: 1, st: 1 }, ARRS = { d: 1, l: 1, n: 1, a: 1, b: 1, s: 1, sd: 1 };
  const loadTxt = (d) => {
    const o = {}; const D = path.join(cfg.dir, d); if (!fs.existsSync(D)) return o;
    fs.readdirSync(D).filter(f => /\.txt$/.test(f)).sort().forEach(f => {
      let cur = null;
      fs.readFileSync(path.join(D, f), 'utf8').split(/\r?\n/).forEach((line, ln) => {
        const t = line.trim(); if (!t || t[0] === '#') return;
        if (t[0] === '@') { cur = o[t.slice(1).trim()] = o[t.slice(1).trim()] || {}; return; }
        const m = /^([a-zA-Z]+?)(\d*)\s*:\s*(.*)$/.exec(t); if (!m || !cur) throw new Error(f + ':' + (ln + 1) + ' bad line: ' + t);
        const [, key, n, val] = m;
        if (ARRS[key] && n !== '') { (cur[key] = cur[key] || [])[+n] = pair2(val); }
        else if (PAIRS[key]) cur[key] = pair2(val);
        else if (LISTS[key]) cur[key] = val.trim() === 'none' ? 'none' : val.split(',').map(x => x.trim()).map(x => x === '-' ? null : x);
        else if (key === 'img' || key === 'lay') cur[key] = val.trim();
        else throw new Error(f + ':' + (ln + 1) + ' unknown key ' + key + n);
      });
    });
    return o;
  };
  const ENRICH = Object.assign(loadDir('enrich'), loadTxt('enrich'), loadTxt('decks'));
  const CAT = JSON.parse(fs.readFileSync(path.resolve(ROOT, cfg.pool), 'utf8')), POOL = CAT.pool, MOODSET = new Set(CAT.mood || []);
  POOL.forEach(x => { if (!fs.existsSync(path.join(ROOT, 'prototype', 'assets', x.f))) throw new Error('missing image ' + x.f); });
  const BG = cfg.bg, LOOK = cfg.look || cfg.key.replace(/^the-/, ''), SPOTS = require('../spots/build.js');
  Object.keys(BG).forEach(k => { if (typeof BG[k] === 'string') { if (!fs.existsSync(path.join(ROOT, 'prototype', 'assets', BG[k]))) throw new Error('missing bg ' + BG[k]); if (MOODSET.has(BG[k])) throw new Error('module ' + k + ': ' + BG[k] + ' is brand imagery, not a picture of the module'); } });

  /* icons: first matching rule wins; a slide never shows the same icon twice */
  const ICON_RULES = [
    [/\b(never|don[’']t|do not|not to do|avoid|illegal|inappropriate|myth|lie|lying|bluff|fake|invent|ultimatum)/i, 'x'],
    [/\b(red flag|warning|danger|risk|fear|afraid|disqualif|threat)/i, 'warn'],
    [/\b(integrity|protect|safe|honest|truth|trust|gratifikasi|law|legal)/i, 'shield'],
    [/\b(salary|pay|gaji|money|gross|net|bonus|rupiah|rp\b|allowance|take-home|thr|tunjangan|compensation|deduction|pph)/i, 'coin'],
    [/\b(contract|pkwt|bond|ikatan|clause|sign|terms|offer letter|written)/i, 'clipboard'],
    [/\b(question|ask|why us|why you|tell me|\?)/i, 'question'],
    [/\b(stress|pressure|nerve|anxiety|calm|breath|composure|pause|silence)/i, 'brain'],
    [/\b(technical|tool|system|stack|method|process improvement|spreadsheet|sql|code|engineering)/i, 'gear'],
    [/\b(research|read the|decode|scan|search|site|website|news|report|linkedin|source|annual)/i, 'search'],
    [/\b(motivat|drive|why here|goal|ambition|trajectory|direction|arc)/i, 'compass'],
    [/\b(self-assess|strength|weakness|self|own(ing|ed)?\b|ownership|reflect)/i, 'person'],
    [/\b(case|analy|structure|framework|hypothes|tree|profit|revenue|market|estimat|number|percent|break-even|margin)/i, 'calc'],
    [/\b(evidence|proof|story|stories|example|star\b|log|record|document|cv|letter|transcript|exhibit|notes?|card|kit)/i, 'doc'],
    [/\b(minute|second|day\b|days|week|hour|month|deadline|timeline|calendar|probation|90|timer|early|late)/i, 'clock'],
    [/\b(panel|group|team|peer|partner|interviewer|manager|hr\b|mentor|people|senior|chair|assessor|colleague|user|observer|psychologist|staff)/i, 'users'],
    [/\b(score|scored|anchor|rating|scoresheet|debrief|scorecard|measure|signal|trend|weight|proportion|tally|baseline|dimension)/i, 'chart'],
    [/\b(decide|decision|choose|target|priority|prioritis|matrix|predict|map\b|precision|walk-away|criteria)/i, 'target'],
    [/\b(voice|speak|say|opening|answer|talk|phrase|present|pitch|open|articulate|register|words a minute|filler)/i, 'mic'],
    [/\b(practice|practise|rehearse|repeat|loop|iterate|again|spaced|redo|retry|simulat)/i, 'refresh'],
    [/\b(notice|observe|watch|eyes|look|eye contact|camera|video|lens|visible)/i, 'eye'],
    [/\b(write|note|plan|draft|prepare|template|one page|page|summary|summar)/i, 'pen'],
    [/\b(step|stage|sequence|order|track|ladder|first|then|next|climb|level|realism)/i, 'steps'],
    [/\b(value|good|best|win|potential|belief|culture|norm|distinctive|differentiator)/i, 'star'],
    [/\b(learn|lesson|study|thesis|degree|gpa|major|graduat|university|campus)/i, 'cap'],
    [/\b(close|finish|end\b|after|follow-up|thank|accept|decline)/i, 'flag'],
    [/\b(balance|trade-off|versus|vs\.?|compare|both|either)/i, 'scale'],
    [/\b(chat|conversation|probe|follow|whatsapp|email|message|feedback)/i, 'chat'],
    [/\b(date|schedule|quarter|friday|monday|start date|arrive)/i, 'calendar'],
    [/\b(placement|location|city|island|regional|office|branch|site\b)/i, 'pin'],
    [/\b(relationship|network|connect|sponsor|handshake|agreement|negotiat)/i, 'handshake'],
    [/\b(build|grow|progress|improve|develop|advance|deliver|result|output|achieve)/i, 'rocket'],
    [/\b(list|type|types|famil|seven|five|four|three|six|ten|component|part|item|format)/i, 'list'],
    [/\b(brief|role|task|assign|job|work|lane|responsib)/i, 'briefcase'],
    [/\b(bank|enterprise|company|organisation|startup|sme|firm|business|corporate|bumn)/i, 'building'],
    [/\b(global|international|abroad|world|multinational)/i, 'globe'],
    [/\b(check|verify|confirm|consisten|tick|match)/i, 'check']
  ];
  const FALLBACK = ['bulb', 'doc', 'target', 'chart', 'users', 'star', 'layers', 'bolt', 'grid', 'puzzle', 'key', 'link'];
  function iconsFor(texts, overrides, used) {
    used = used || new Set(); const out = [];
    texts.forEach((t, i) => {
      if (overrides && overrides[i]) { out.push(overrides[i]); used.add(overrides[i]); return; }
      let pick = null;
      for (const [re, ic] of ICON_RULES) { if (re.test(t) && !used.has(ic)) { pick = ic; break; } }
      if (!pick) pick = FALLBACK.find(ic => !used.has(ic)) || 'bulb';
      used.add(pick); out.push(pick);
    });
    return out;
  }

  /* pictures. A photograph illustrates a card or a slide only when that card's or slide's own words
     name what the photograph shows (scripts/decks/images.json: label 3 points, text 2, at least 3);
     each scene appears once per deck. Everything else is drawn: the card's own concept on a cut-out
     (spot), or the slide's concepts joined by the product's route (scene), by scripts/spots/build.js. */
  const tok = s => ' ' + String(s || '').toLowerCase().replace(/[^a-z0-9+\-:/ ]/g, ' ').replace(/\s+/g, ' ') + ' ';
  const GROUPS = {}; POOL.forEach(p => { (GROUPS[p.group] = GROUPS[p.group] || []).push(p.f); });
  function scorePhoto(p, head, text) { let s = 0; p.t.forEach(t => { const k = ' ' + t + ' '; if (head.indexOf(k) >= 0) s += 3; else if (text.indexOf(k) >= 0) s += 2; }); return s; }
  function pickPhoto(head, text, ctx, min) {
    const h = tok(head), t = tok(text); let best = null, bs = 0;
    POOL.forEach(p => { if (ctx.groups.has(p.group)) return; const s = scorePhoto(p, h, t); if (s > bs) { bs = s; best = p; } });
    if (!best || bs < (min || 3)) return null;
    ctx.groups.add(best.group); const fs2 = GROUPS[best.group];
    return '../../assets/' + fs2[ctx.mod % fs2.length];
  }
  /* an authored photograph stays only if it is a scene photograph and the slide is about what it shows */
  function keepAuthored(f, head, text, ctx) {
    const p = POOL.find(x => x.f === f); if (!p || ctx.groups.has(p.group) || scorePhoto(p, tok(head), tok(text)) < 3) return null;
    ctx.groups.add(p.group); return '../../assets/' + f;
  }

  const SRC_RE = /^(Adapted from|A synthesis of|The current Rope|Diadaptasi dari|Sintesis dari|Gagasan)/;
  function isSource(p) { return SRC_RE.test(p.en) && p.en.length < 170; }
  function enumOf(t) {
    const m = /^(.*?[.!])(\s+[A-Z“"].*)?$/.exec(t.trim());
    const first = (m ? m[1] : t).trim().replace(/[.!]$/, ''), rest = m && m[2] ? m[2].trim() : '';
    if (/ · /.test(first)) {
      const parts = first.split(/ · /).map(s => s.trim()).filter(Boolean);
      if (parts.length >= 3 && parts.length <= 10 && parts.every(s => s.length >= 1 && s.length <= (parts.length <= 4 ? 130 : 90))) return { kind: 'enum', parts, rest };
    }
    if (/→/.test(first) && !/[;]/.test(first)) {
      const parts = first.split(/\s*→\s*/).map(s => s.trim()).filter(Boolean);
      if (parts.length >= 3 && parts.length <= 7 && parts.every(s => s.length >= 2 && s.length <= 70)) return { kind: 'flow', parts, rest };
    }
    return null;
  }
  function enumPair(p) {
    const en = enumOf(p.en), id = enumOf(p.id || p.en);
    if (en && id && en.kind === id.kind && en.parts.length === id.parts.length) return { kind: en.kind, items: en.parts.map((e, i) => ({ en: e, id: id.parts[i] })), cap: en.rest ? { en: en.rest, id: id.rest || en.rest } : null };
    return null;
  }
  function barsOf(p) {
    const parts = p.en.replace(/[.!]$/, '').split(/ · /);
    if (parts.length < 3 || !parts.every(s => /^[A-Za-z+ ]{1,14}\s\d{1,3}$/.test(s.trim()))) return null;
    const idp = (p.id || p.en).replace(/[.!]$/, '').split(/ · /);
    return parts.map((s, i) => { const m = /^(.*)\s(\d+)$/.exec(s.trim()); return { en: m[1], id: (idp[i] || s).replace(/\s\d+$/, ''), v: +m[2], u: '%' }; });
  }
  function parts(t) {
    const q = t.split(/(?<=\?)\s+/).map(s => s.trim()).filter(Boolean);
    if (q.length >= 2 && q.length <= 4 && q.every(s => s.length >= 12 && s.length <= 160)) return q;
    const sc = t.split(/;\s+/).map(s => s.trim()).filter(Boolean);
    if (sc.length >= 2 && sc.length <= 4 && sc.every(s => s.length >= 10 && s.length <= 190)) return sc;
    const se = t.split(/(?<=[.!])\s+(?=[A-Z“"‘])/).map(s => s.trim()).filter(Boolean);
    if (se.length >= 2 && se.length <= 4 && se.every(s => s.length >= 20 && s.length <= 190) && t.length > 120) return se;
    return [t];
  }
  function splitPair(p) {
    const en = parts(p.en), id = parts(p.id || p.en);
    if (en.length > 1 && id.length === en.length) return en.map((e, i) => ({ en: e, id: id[i] }));
    return [{ en: p.en, id: p.id || p.en }];
  }
  const pair = p => ({ en: p.en, id: p.id || p.en });
  const dense = a => (a || []).filter(Boolean);
  /* a title's emphasised phrase when none is authored: the clause after the first break, if it is a phrase and not a sentence */
  function autoEm(t) {
    const m = /^(.{12,}?)[,;:]\s+(.{8,}?)$/.exec(t.en);
    if (!m) return null;
    const en = m[2], id = (/^(.{12,}?)[,;:]\s+(.{8,}?)$/.exec(t.id || '') || [])[2];
    const w = en.split(/\s+/).length;
    if (w < 3 || w > 9 || /[.?!]/.test(en.slice(0, -1))) return null;
    return { en, id: id && id.split(/\s+/).length <= 12 ? id : undefined };
  }

  let decks = 0, slides = 0, layouts = {}, titled = 0, described = 0, labelled = 0, emd = 0, banded = 0, authored = 0;
  function spec(sl, st, en, ctx) {
    st = st || {}; en = en || {};
    let pts = (sl.points || []).slice();
    let srcP = null;
    const si = pts.findIndex(isSource); if (si >= 0) { srcP = pair(pts[si]); pts.splice(si, 1); }
    const CIT = /\s\(([A-Z][\w’']+(?:[;,]\s*[A-Z][\w’']+){0,3})\)/;
    pts = pts.map(p => { const m = CIT.exec(p.en); if (!m) return p; if (!srcP) srcP = { en: m[1], id: m[1] }; return { en: p.en.replace(CIT, ''), id: (p.id || p.en).replace(CIT, '') }; });
    let out = { kind: 'body' };
    if (st.t) { out.t = st.t; titled++; }
    if (en.t) { if (!out.t) titled++; out.t = en.t; }
    if (srcP) out.src = { en: srcP.en.replace(/[.]$/, ''), id: srcP.id.replace(/[.]$/, '') };
    if (st.src) out.src = st.src;
    if (en.src) out.src = en.src;
    let items = [], take = null, lead = null, cap = null, layout = null;
    const head = sl.h ? sl.h.en : '';
    const hs = sl.h && /→/.test(sl.h.en) ? { en: sl.h.en.split(/\s*→\s*/), id: (sl.h.id || sl.h.en).split(/\s*→\s*/) } : null;
    const bars = pts[0] ? barsOf(pts[0]) : null;
    if (bars) { layout = 'bars'; items = bars; take = pts[1] ? pair(pts[1]) : null; }
    else if (hs && hs.en.length >= 2 && hs.en.length <= 5 && hs.id.length === hs.en.length && pts.length) {
      const pe = pts[0].en.replace(/[.!]$/, '').split(/ · /), pi = (pts[0].id || pts[0].en).replace(/[.!]$/, '').split(/ · /);
      if (pe.length === hs.en.length && pi.length === pe.length) { layout = 'flow'; items = pe.map((e, i) => ({ l: { en: hs.en[i].trim(), id: hs.id[i].trim() }, en: e.trim(), id: pi[i].trim() })); take = pts[1] ? pair(pts[1]) : null; }
    }
    if (!layout) {
      let d = pts.length ? enumPair(pts[0]) : null;
      if (!d && pts.length === 2) { d = enumPair(pts[1]); if (d) lead = pair(pts[0]); }
      if (d) {
        items = d.items; cap = d.cap; take = lead ? null : pts[1] ? pair(pts[1]) : null;
        const longest = Math.max.apply(null, items.map(x => Math.max(x.en.length, x.id.length)));
        layout = d.kind === 'flow' ? 'flow' : longest <= 30 ? 'grid' : items.length <= 4 ? 'pillars' : 'grid';
      } else if (pts.length === 2) {
        const a = splitPair(pts[0]);
        if (a.length >= 2) { items = a; take = pair(pts[1]); layout = 'list'; }
        else { const b = splitPair(pts[1]); if (b.length >= 2 && b.length <= 4) { items = b; lead = a[0]; layout = 'list'; } else { items = [a[0]]; take = pair(pts[1]); layout = 'statement'; } }
      } else if (pts.length === 1) { items = splitPair(pts[0]); layout = items.length >= 2 ? 'list' : 'statement'; }
      else { pts.forEach(p => { items = items.concat(splitPair(p)); }); layout = 'list'; }
    }
    items = items.slice(0, 10);
    if (st.lay) layout = st.lay;
    if (st.items) items = st.items;
    if (st.lbl) items = items.map((x, i) => st.lbl[i] ? Object.assign({}, x, { l: st.lbl[i] }) : x);
    if (st.take) take = st.take;
    if (en.take) take = en.take;
    if (st.cap) cap = st.cap;
    /* a deck authored whole: its own items, and no derived lead or caption */
    if (en.n) { items = dense(en.n).map(x => ({ en: x.en, id: x.id })); lead = null; cap = null; take = null; authored++; }
    if (en.lay) layout = en.lay;
    if (layout === 'compare' && items.length !== 2) layout = 'list';
    /* authored depth: labels (short headline over a sentence) and descriptions (one line under a short title) */
    if (en.l) items = items.map((x, i) => en.l[i] && !x.l ? Object.assign({}, x, { l: en.l[i] }) : x);
    if (en.d) items = items.map((x, i) => en.d[i] ? Object.assign({}, x, { d: en.d[i] }) : x);
    /* authored bar values (lay: bars): v: 30,25,20 as percentages */
    if (en.v) items = items.map((x, i) => en.v[i] ? Object.assign({}, x, { v: +en.v[i], u: '%' }) : x);
    items.forEach(x => { if (x.l) labelled++; if (x.d) described++; });
    /* strip trailing full stops from short card titles */
    items = items.map(x => (!x.l && x.en.length <= 40) ? Object.assign({}, x, { en: x.en.replace(/[.]$/, ''), id: (x.id || x.en).replace(/[.]$/, '') }) : x);
    const used = new Set();
    const icons = iconsFor(items.map(x => (x.l ? x.l.en + ' ' : '') + x.en + ' ' + (x.d ? x.d.en : '')), en.i, used);
    items = items.map((x, i) => Object.assign({ icon: icons[i] }, x));
    /* two columns with headers (lay: columns) */
    if (layout === 'columns') {
      const cols = [['cA', 'cAd', 'a', 'ia'], ['cB', 'cBd', 'b', 'ib']].map(([h, hd, it, ii]) => ({ l: en[h] || { en: '', id: '' }, d: en[hd] || null, items: dense(en[it]).map(x => ({ en: x.en, id: x.id })) }));
      const hi = iconsFor(cols.map(c => c.l.en + ' ' + (c.d ? c.d.en : '')), en.ic, new Set());
      cols.forEach((c, j) => { c.icon = hi[j]; const ci = iconsFor(c.items.map(x => x.en), j ? en.ib : en.ia, new Set(hi)); c.items = c.items.map((x, i) => Object.assign({ icon: ci[i] }, x)); });
      out.cols = cols; items = [];
      /* authored columns carry their own content: no derived lead, caption or take */
      if (en.a) { lead = null; cap = null; take = null; authored++; }
    }
    /* photos */
    const title = (out.t || sl.h || { en: '' }).en;
    if (layout === 'grid' || layout === 'pillars' || layout === 'compare') {
      /* imgs: none → icon cards without pictures; an 'x' entry leaves that one card without a picture */
      const drawn = new Set();
      items = items.map((x, i) => {
        if (en.imgs === 'none' || (en.imgs && en.imgs[i] === 'x')) return Object.assign({}, x);
        const hd = x.l ? x.l.en : x.en, tx = x.en + ' ' + (x.d ? x.d.en : '');
        const ph = (en.imgs && en.imgs[i] && keepAuthored(en.imgs[i], hd, tx, ctx)) || pickPhoto(hd, tx, ctx);
        return Object.assign({}, x, { img: ph || SPOTS.spot(LOOK, x.icon, drawn) });
      });
    } else if (en.img !== 'none' && ['list', 'statement', 'columns', 'bars', 'journey'].indexOf(layout) >= 0) {
      const words = items.map(x => x.en + ' ' + (x.d ? x.d.en : '')).concat((out.cols || []).map(c => c.l.en + ' ' + c.items.map(y => y.en).join(' '))).join(' ');
      const icons = items.map(x => x.icon).concat((out.cols || []).map(c => c.icon)).filter(Boolean);
      out.img = (en.img && keepAuthored(en.img, title, words, ctx)) || pickPhoto(title, '', ctx, 3) || SPOTS.scene(LOOK, icons.length ? icons : ['bulb']);   /* a slide photograph must be named in the title */
    }
    layouts[layout] = (layouts[layout] || 0) + 1;
    out.layout = layout; out.items = items;
    if (take) out.take = take; if (lead) out.lead = lead; if (cap) out.cap = cap;
    if (en.sub) out.sub = en.sub;
    /* an icon strip at the foot: a header and up to ten short items with one-line descriptions (st, s0.., sd0.., is) */
    if (en.s) { const si = dense(en.s).map((x, i) => ({ en: x.en, id: x.id, d: en.sd && en.sd[i] ? en.sd[i] : undefined })); const sic = iconsFor(si.map(x => x.en + ' ' + (x.d ? x.d.en : '')), en.is, new Set(icons)); out.strip = { h: en.st || null, items: si.map((x, i) => Object.assign({ icon: sic[i] }, x)) }; }
    if (en.band) { out.band = en.band; banded++; }
    if (en.note) out.note = en.note;
    if (layout === 'statement') out.medal = icons[0];
    let em = en.em || (out.t ? autoEm(out.t) : null);
    /* an authored phrase matches the title case-insensitively; keep the title's own casing */
    if (em && em.en) { const tt = out.t || sl.h; const fit = (ph, t) => { if (!ph || !t) return ph; const i = t.toLowerCase().indexOf(ph.toLowerCase()); return i >= 0 ? t.slice(i, i + ph.length) : ph; }; em = { en: fit(em.en, tt && tt.en), id: fit(em.id, tt && tt.id) }; }
    if (em && em.en && (out.t || sl.h) && (out.t || sl.h).en.indexOf(em.en) >= 0) { out.em = { en: em.en, id: em.id && (out.t || sl.h).id && (out.t || sl.h).id.indexOf(em.id) >= 0 ? em.id : undefined }; if (!out.em.id) delete out.em.id; emd++; }
    return out;
  }

  /* extend: true: after the authored slides, the deck goes on with the lesson's own practice material, so a
     Read-first deck runs idea → worked example → mistakes and fixes → drills. Each added slide carries its
     own title (h) and is drawn from fields the lesson already has; nothing is written here but the frame. */
  const NUM = { en: ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'], id: ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan'] };
  const plain = s => String(s || '').replace(/<span class="ev[^"]*">.*?<\/span>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/\s+([;,.])/g, '$1').replace(/\s{2,}/g, ' ').trim();
  const pp = p => ({ en: plain(p.en), id: plain(p.id || p.en) });
  const lead2 = (t, max) => { const ss = t.split(/(?<=[.!?])\s+/).filter(x => !/^(Fictional|Fiktif|Fiksi)\b/.test(x)); let out = ''; for (const x of ss) { if (out && (out + ' ' + x).length > max) break; out = out ? out + ' ' + x : x; } return out; };
  let added = { example: 0, fixes: 0, practice: 0 };
  function extras(l) {
    const out = [];
    const cmp = (l.compare || []).filter(c => c.weak && c.strong);
    if (cmp.length) {
      const size = c => Math.max(plain(c.strong.en).length, plain(c.strong.id || '').length, plain(c.weak.en).length, plain(c.weak.id || '').length);
      const c = cmp.find(x => size(x) <= 700) || cmp.slice().sort((x, y) => size(x) - size(y))[0];
      if (size(c) <= 980) {
        const t = c.tag ? pp(c.tag) : { en: 'The same answer, weak and strong', id: 'Jawaban yang sama, versi lemah dan kuat' };
        const sp = { kind: 'body', auto: 'example', h: { en: 'Worked example', id: 'Contoh nyata' }, t, layout: 'example',
          items: [Object.assign({ l: { en: 'Weak', id: 'Lemah' } }, pp(c.weak)), Object.assign({ l: { en: 'Strong', id: 'Kuat' } }, pp(c.strong))] };
        /* the phrase set in gold is the "after" half of the tag: after the arrow in English; the Indonesian tags say it in
           words ("Dari X ke Y", "X, menjadi Y"), so the phrase is read from those forms too */
        const ae = /→\s*(.+)$/.exec(t.en), ai = /→\s*(.+)$/.exec(t.id) || /,\s*menjadi\s+(.+)$/.exec(t.id) || /^Dari\s.+\ske\s+(.+)$/.exec(t.id);
        if (ae) { sp.em = { en: ae[1] }; if (ai) sp.em.id = ai[1]; }
        if (c.q) sp.sub = pp(c.q);
        /* the band says why the strong version works. The Indonesian text says the same in more, shorter sentences,
           so it is cut by meaning, not by the same count: when the English band holds the whole reason, the
           Indonesian holds the whole reason too; otherwise it gets room in proportion to the English it stands for */
        if (c.why) { const w = pp(c.why), en = lead2(w.en, 260), whole = en.length >= w.en.length - 2;
          sp.band = { en, id: whole && w.id.length <= 380 ? w.id : lead2(w.id, Math.max(280, Math.round(en.length * 1.35))) }; }
        out.push(sp); added.example++;
      }
    }
    const mis = ((l.mistakes && (l.mistakes.items || l.mistakes)) || []).filter(x => x && x.h && x.fix);
    if (mis.length >= 2 && mis.length <= 7) {
      const n = mis.length;
      out.push({ kind: 'body', auto: 'fixes', h: { en: 'Common mistakes', id: 'Kesalahan umum' },
        t: { en: NUM.en[n] + ' common mistakes, and the fix for each', id: NUM.id[n] + ' kesalahan umum, dan cara memperbaikinya' },
        em: { en: 'the fix for each', id: 'cara memperbaikinya' }, layout: 'fixes',
        heads: [{ en: 'The mistake', id: 'Kesalahannya' }, { en: 'The fix', id: 'Perbaikannya' }],
        items: mis.map(x => Object.assign({ l: pp(x.h) }, pp(x.fix))) });
      added.fixes++;
    }
    const DR = /^(?:Drill|Latihan)\s+\d+\s*[·:]\s*/;
    const st = l.steps || [];
    if (st.length >= 2 && st.length <= 7 && st.every(x => x.h && DR.test(x.h.en))) {
      const n = st.length, heads = st.map(x => { const h = pp(x.h); return { en: h.en.replace(DR, ''), id: h.id.replace(DR, '') }; });
      /* under each drill's name, the first sentence of its instruction, when it is short in both languages */
      const first = t => { const f = plain(t).split(/(?<=[.!?:])\s+/)[0] || ''; return f.replace(/:$/, '.'); };
      /* the Indonesian instruction is often two short sentences where the English is one: take sentences until
         the Indonesian says about as much as the English line does */
      const firstLike = (t, en) => { const ss = plain(t).split(/(?<=[.!?:])\s+/); let out = ss[0] || ''; for (let k = 1; k < ss.length && out.length < en.length * 0.72 && (out + ' ' + ss[k]).length <= 200; k++) out += ' ' + ss[k]; return out.replace(/:$/, '.'); };
      st.forEach((x, i) => { if (!x.body) return; const en = first(x.body.en), id = x.body.id ? firstLike(x.body.id, en) : en; if (en.length >= 24 && en.length <= 170 && id.length <= 200) heads[i].d = { en, id }; });
      const icons = iconsFor(heads.map(x => x.en), null, new Set());
      const deb = st.every(x => x.debrief);
      out.push({ kind: 'body', auto: 'practice', h: { en: 'Practice', id: 'Latihan' },
        t: { en: NUM.en[n] + ' drills turn this lesson into practice', id: NUM.id[n] + ' latihan untuk mempraktikkan pelajaran ini' },
        em: { en: NUM.en[n] + ' drills', id: NUM.id[n] + ' latihan' },
        sub: deb ? { en: 'They come after the reading below. Each drill ends with a debrief, so you can check your own work.', id: 'Latihannya ada setelah bacaan di bawah. Tiap latihan ditutup dengan pembahasan, jadi kamu bisa memeriksa hasil kerjamu sendiri.' }
                 : { en: 'They come after the reading below. Do them before you move to the next lesson.', id: 'Latihannya ada setelah bacaan di bawah. Kerjakan sebelum pindah ke pelajaran berikutnya.' },
        layout: n <= 5 ? 'flow' : 'grid', items: heads.map((x, i) => Object.assign({ icon: icons[i] }, x)) });
      added.practice++;
    }
    return out;
  }
  function storyLine(ex) {
    const en = [], id = [];
    ex.forEach(x => { if (x.auto === 'example') { en.push('a worked example'); id.push('contoh nyata'); } if (x.auto === 'fixes') { en.push('the common mistakes'); id.push('kesalahan umum'); } if (x.auto === 'practice') { en.push('the drills'); id.push('latihannya'); } });
    const join = (a, and) => a.length < 2 ? a[0] : a.length === 2 ? a.join(' ' + and + ' ') : a.slice(0, -1).join(', ') + ', ' + and + ' ' + a[a.length - 1];
    return { en: 'Then: ' + join(en, 'and'), id: 'Lalu: ' + join(id, 'dan') };
  }

  C.modules.forEach((m, mi) => {
    m.lessons.forEach((l) => {
      const rf = l.readFirst; if (!rf || !rf.slides) return;
      const st = STORY[l.n] || { s: [] };
      const ctx = { groups: new Set(), mod: mi + 1 };
      const specs = rf.slides.map((sl, k) => { slides++; return spec(sl, st.s[k], ENRICH[l.n + '#' + k], ctx); });
      const extra = cfg.extend ? extras(l) : [];
      const story = rf.slides.map((sl, k) => specs[k].t || sl.h).concat(extra.length ? [storyLine(extra)] : []);
      const takes = rf.slides.map((sl, k) => ({ h: sl.h, p: specs[k].band || specs[k].take || specs[k].t || pair(sl.points[0]) }));
      const compose = {
        bg: typeof BG[mi + 1] === 'string' ? '../../assets/' + BG[mi + 1] : SPOTS.banner(LOOK, BG[mi + 1]),
        module: { en: 'Module ' + (mi + 1) + ' · ' + m.title.en, id: 'Modul ' + (mi + 1) + ' · ' + (m.title.id || m.title.en) },
        lesson: { n: l.n, title: { en: l.title.en, id: l.title.id || l.title.en } },
        story, takes, slides: specs.concat(extra)
      };
      if (cfg.product) compose.product = cfg.product;
      /* the kicker counts the slides, so it follows the longer deck */
      if (extra.length && rf.kicker && /\d+ slides?$/.test(rf.kicker.en)) {
        const n = rf.slides.length + extra.length;
        compose.kicker = { en: rf.kicker.en.replace(/\d+( slides?)$/, n + '$1'), id: (rf.kicker.id || '').replace(/\d+( slide)$/, n + '$1') || rf.kicker.en };
      }
      const anchorTitle = JSON.stringify(rf.title.en);
      const i0 = src.indexOf('"readFirst": {', src.indexOf('"n": ' + JSON.stringify(l.n)) >= 0 ? src.indexOf('"n": ' + JSON.stringify(l.n)) : 0);
      if (i0 < 0) throw new Error('no readFirst for ' + l.n);
      const seg = src.slice(i0, i0 + 6000);
      if (seg.indexOf(anchorTitle) < 0) throw new Error('anchor mismatch at ' + l.n);
      if (/^"readFirst": \{\s*"compose"/.test(seg)) throw new Error('already composed ' + l.n);
      const ins = '"readFirst": {\n      "compose": ' + JSON.stringify(compose, null, 1).replace(/\n/g, '\n      ') + ',';
      src = src.slice(0, i0) + ins + src.slice(i0 + '"readFirst": {'.length);
      decks++;
    });
  });
  fs.writeFileSync(P, src);
  if (cfg.extend) console.log(cfg.key, 'added slides', JSON.stringify(added));
  console.log(cfg.key, 'decks', decks, 'slides', slides, 'titled', titled, 'authored', authored, 'emphasised', emd, 'described', described, 'labelled', labelled, 'banded', banded, 'layouts', JSON.stringify(layouts));
};
