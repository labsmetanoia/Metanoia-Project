/**
 * THE MAP · THE TRAIL (daily practice)
 * ------------------------------------
 * Turns what a lesson teaches into something done every day. A member picks up to three practices from the
 * library (data/map/trail.js), ties each to a cue, ticks it daily (the small version counts), reviews the
 * week, and watches each practice move through its stages. The Personal Audit is the Trail's starting
 * point: its habit ratings choose the first practice and are rated again every four weeks.
 *
 * Rules taken from the lessons themselves:
 *   - three practices at most (Lesson 2.4: two or three important blocks);
 *   - every practice has a small version, and a small day counts (5.1: the protocol shrinks, never to zero);
 *   - every practice hangs on a cue (2.2: a habit sticks when its cue gets a better routine);
 *   - a weekly review (1.2: progress you do not measure weekly will quietly stop).
 *
 * Storage (all on the device, mirrored to the account by js/mt-progress.js):
 *   compass_habits   the practices and their ticks, in the format The Compass habit tracker already uses,
 *                    so a practice shows in The Compass and in its morning reminder. Trail entries carry
 *                    src:'map', key:'map:<practice>', and the extras lesson, cue, tiny, act, mins.
 *                    A tick is log[YYYY-MM-DD] = 2 (done) or 1 (small version); `true` from The Compass is 2.
 *   mt_map_trail     { started, notes{day}, reviews[], done[] (established or set down), lastRate }
 *   mt_map_audit     the baseline (owned by map-audit.js); read here, never written.
 *
 * Loaded on demand by js/map-trail-boot.js. Skin: js/tool-shell.js + css/tool-shell.css + trail.css.
 * Nothing here predicts an outcome: the figures are counts of the member's own ticks.
 */
(function () {
  'use strict';
  var SH = window.MT_SHELL, DATA = window.MT_TRAIL_DATA;
  if (!SH || !DATA || window.MT_MAP_TRAIL_TOOL) return;
  var LS = 'mt_map_trail', HB = 'compass_habits', AUD = 'mt_map_audit', LMS = 'mt-lms:the-map', MAX = 3;
  var el = SH.el, esc = SH.esc;
  var BY = {}; DATA.practices.forEach(function (p) { BY[p.key] = p; });

  /* ─── small helpers ─── */
  function lang() { return SH.lang(); }
  function T(en, id) { return lang() === 'id' ? id : en; }
  function P(en, id) { return { en: en, id: id }; }
  function tx(v) { return v == null ? '' : (typeof v === 'object' ? (v[lang()] || v.en || '') : String(v)); }
  function rd(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } }
  function wr(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dk(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function pd(k) { var p = String(k).split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
  function shift(k, n) { var d = pd(k); d.setDate(d.getDate() + n); return dk(d); }
  function today() { return dk(new Date()); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function monday(k) { var d = pd(k); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dk(d); }
  var DOW = { en: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'], id: ['Mg', 'Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb'] };
  var DOWL = { en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], id: ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] };
  var MON = { en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], id: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'] };
  function dayLong(k) { var d = pd(k); return DOWL[lang()][d.getDay()] + ', ' + d.getDate() + ' ' + MON[lang()][d.getMonth()] + ' ' + d.getFullYear(); }
  function dayShort(k) { var d = pd(k); return d.getDate() + ' ' + MON[lang()][d.getMonth()]; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function daysText(days) {
    var d = (days || []).slice().sort();
    if (d.length === 7) return T('every day', 'setiap hari');
    if (d.join() === '1,2,3,4,5') return T('weekdays', 'hari kerja');
    if (d.length === 1) return T('every ', 'setiap ') + DOWL[lang()][d[0]];
    return d.map(function (i) { return DOW[lang()][i]; }).join(' · ');
  }

  /* ─── stores ─── */
  function allHabits() { var v = rd(HB, []); return Array.isArray(v) ? v : []; }
  function mine() { return allHabits().filter(function (h) { return h && h.src === 'map'; }); }
  function announce() { try { document.dispatchEvent(new CustomEvent('mt:trail-change')); } catch (e) {} }
  function patch(id, fn) { var hs = allHabits(); hs.forEach(function (h) { if (h && h.id === id) fn(h); }); wr(HB, hs); announce(); }
  function trail() {
    var s = rd(LS, {}); if (!s || typeof s !== 'object' || Array.isArray(s)) s = {};
    s.reviews = Array.isArray(s.reviews) ? s.reviews : []; s.done = Array.isArray(s.done) ? s.done : []; s.notes = s.notes && typeof s.notes === 'object' ? s.notes : {};
    return s;
  }
  function saveTrail(s) {
    var cut = shift(today(), -100);
    Object.keys(s.notes).forEach(function (k) { if (k < cut) delete s.notes[k]; });
    s.done = s.done.slice(0, 30);
    s.done.forEach(function (d) { if (d.log) Object.keys(d.log).forEach(function (k) { if (k < cut) delete d.log[k]; }); });
    s.reviews = s.reviews.slice(0, 26);
    s.updatedAt = Date.now(); wr(LS, s); announce();
  }
  function audit() { var a = rd(AUD, {}); return a && typeof a === 'object' ? a : {}; }
  function baseline() { return (window.MT_MAP_AUDIT && window.MT_MAP_AUDIT.habits) || []; }   /* [key, en, id, lesson, icon] */
  function lessonsDone() {
    var p = rd(LMS, {}); if (!p || typeof p !== 'object') return {};
    if (p._order) return p;
    /* a record without the "_order" mark still has the old module numbers (js/lms-player.js, applyOrder) */
    var q = {}, mv = { '6': '8', '7': '6', '8': '7' };
    Object.keys(p).forEach(function (k) { var m = /^([678])\.(\d+)$/.exec(k); q[m ? mv[m[1]] + '.' + m[2] : k] = p[k]; });
    return q;
  }

  /* ─── a practice on the trail: fields fall back to the library, so the text follows the page language ─── */
  function lib(h) { return BY[String(h.key || '').replace(/^map:/, '')] || null; }
  function hName(h) { return tx(h.name) || (lib(h) ? tx(lib(h).name) : ''); }
  function hAct(h) { return h.act ? tx(h.act) : (lib(h) ? tx(lib(h).act) : hName(h)); }
  function hTiny(h) { return h.tiny ? tx(h.tiny) : (lib(h) ? tx(lib(h).tiny) : ''); }
  function hCue(h) { return h.cue ? tx(h.cue) : (lib(h) ? tx(lib(h).cue) : ''); }
  function hIcon(h) { return h.icon || (lib(h) ? lib(h).icon : 'target'); }
  /* the lesson a practice belongs to: the library's number wins over the copy saved when the practice was adopted,
     so a lesson that was renumbered keeps its link */
  function hLesson(h) { return lib(h) ? lib(h).lesson : (h.lesson || ''); }

  /* ─── the numbers: all of them are counts of the member's own ticks ─── */
  function due(h, k) { return (!h.created || h.created <= k) && (h.days || []).indexOf(pd(k).getDay()) > -1; }
  function val(h, k) { var v = h.log && h.log[k]; return v === 1 ? 1 : v ? 2 : 0; }
  function reps(h) { var n = 0, l = h.log || {}; for (var k in l) if (l[k]) n++; return n; }
  function run(h) {
    var n = 0, k = today();
    for (var i = 0; i < 400; i++, k = shift(k, -1)) {
      if (h.created && k < h.created) break;
      if (!due(h, k)) continue;
      if (val(h, k)) n++; else if (i === 0) continue; else break;
    }
    return n;
  }
  function kept(h, from, to) {   /* inclusive day range → { due, kept, small } ; today only counts once it is ticked */
    var o = { due: 0, kept: 0, small: 0 }, t = today();
    for (var k = from; k <= to; k = shift(k, 1)) {
      if (!due(h, k)) continue;
      var v = val(h, k);
      if (k === t && !v) continue;
      o.due++; if (v) o.kept++; if (v === 1) o.small++;
    }
    return o;
  }
  function rate(h, n) { var o = kept(h, shift(today(), -(n - 1)), today()); return o.due ? o.kept / o.due : null; }
  /* stages by repetitions; the thresholds follow how often the practice is scheduled */
  var STEPS = [[7, 21, 45, 66], [4, 10, 20, 30], [2, 4, 8, 12]];
  var STAGES = [P('Trailhead', 'Titik berangkat'), P('First steps', 'Langkah pertama'), P('Finding the path', 'Menemukan jalur'),
    P('Steady pace', 'Langkah mantap'), P('Well-worn trail', 'Jalur yang terbentuk'), P('Second nature', 'Sudah jadi bagian dirimu')];
  function cadence(h) { var n = (h.days || []).length; return n >= 4 ? 0 : n >= 2 ? 1 : 2; }
  function stage(h) {
    var r = reps(h), t = STEPS[cadence(h)], i = !r ? 0 : r < t[0] ? 1 : r < t[1] ? 2 : r < t[2] ? 3 : r < t[3] ? 4 : 5;
    var lo = i <= 1 ? 0 : t[i - 2], hi = i === 0 ? 1 : i === 5 ? t[3] : t[i - 1];
    return { i: i, reps: r, goal: t[3], next: i === 5 ? null : hi, left: i === 5 ? 0 : hi - r, pct: i === 5 ? 100 : Math.round((r - lo) / (hi - lo) * 100),
      all: Math.min(100, Math.round(r / t[3] * 100)), name: STAGES[i], nextName: i === 5 ? null : STAGES[i + 1] };
  }
  function slipped(h) {   /* the last scheduled day before today was missed */
    var k = shift(today(), -1);
    for (var i = 0; i < 14; i++, k = shift(k, -1)) { if (h.created && k < h.created) return false; if (due(h, k)) return !val(h, k); }
    return false;
  }

  /* ─── changes ─── */
  function setTick(id, k, v) { patch(id, function (h) { h.log = h.log || {}; if (v) h.log[k] = v; else delete h.log[k]; }); }
  function adopt(cfg) {
    var hs = allHabits();
    var h = { id: uid(), key: 'map:' + cfg.key, src: 'map', lesson: cfg.lesson || '', name: cfg.name, icon: cfg.icon || 'target',
      days: cfg.days.slice().sort(), remind: cfg.remind || '', created: today(), log: {}, mins: cfg.mins || 0 };
    if (cfg.act) h.act = cfg.act; if (cfg.tiny) h.tiny = cfg.tiny; if (cfg.cue) h.cue = cfg.cue;
    hs.push(h); wr(HB, hs);
    var s = trail(); if (!s.started) s.started = today(); saveTrail(s);
    return h;
  }
  function setDown(id, how) {   /* how: 'established' | 'paused' */
    var hs = allHabits(), h = null;
    hs = hs.filter(function (x) { if (x && x.id === id) { h = x; return false; } return true; });
    if (!h) return;
    wr(HB, hs);
    var s = trail();
    s.done.unshift({ key: h.key, name: h.name, icon: hIcon(h), lesson: hLesson(h), from: h.created, to: today(), reps: reps(h), how: how, days: h.days, remind: h.remind, act: h.act, tiny: h.tiny, cue: h.cue, mins: h.mins, log: h.log || {} });
    saveTrail(s);
  }
  function pickUp(i) {   /* bring a practice that was set down back on to the trail, with its ticks */
    var s = trail(), d = s.done[i]; if (!d || mine().length >= MAX) return false;
    var hs = allHabits();
    hs.push({ id: uid(), key: d.key, src: 'map', lesson: d.lesson || '', name: d.name, icon: d.icon || 'target', days: d.days || [1, 2, 3, 4, 5], remind: d.remind || '',
      created: d.from || today(), log: d.log || {}, mins: d.mins || 0, act: d.act, tiny: d.tiny, cue: d.cue });
    wr(HB, hs); s.done.splice(i, 1); saveTrail(s); return true;
  }

  /* ─── what to start with: the weakest baseline rating, then lessons already finished, then three keystones ─── */
  function recommend(n) {
    var have = {}, out = [], a = audit(), hb = a.habits || {}, doneL = lessonsDone();
    mine().forEach(function (h) { have[h.key] = 1; });
    trail().done.forEach(function (d) { if (d.how === 'established') have[d.key] = 1; });
    function add(p, why) { if (!p || have['map:' + p.key] || out.some(function (o) { return o.p === p; })) return; out.push({ p: p, why: why }); }
    var rated = Object.keys(hb).filter(function (k) { return hb[k]; }).sort(function (x, y) { return hb[x] - hb[y]; });
    rated.slice(0, 2).forEach(function (k) {
      if (hb[k] > 3) return;
      DATA.practices.filter(function (p) { return p.base === k; }).slice(0, 1).forEach(function (p) { add(p, P('Trains your lowest baseline rating', 'Melatih nilai terendah di titik awalmu')); });
    });
    DATA.practices.slice().reverse().forEach(function (p) { if (doneL[p.lesson]) add(p, P('From Lesson ' + p.lesson + ', which you have finished', 'Dari Pelajaran ' + p.lesson + ' yang sudah kamu selesaikan')); });
    ['sleep-window', 'study-block', 'point-first', 'capture-zero'].forEach(function (k) { add(BY[k], P('A good first practice', 'Cocok sebagai latihan pertama')); });
    return out.slice(0, n || 3);
  }

  /* ─── shell ─── */
  var shell = null, tab = 'today', modFilter = 0, openKey = null, design = null, launchedFrom = null, flash = null;
  var TABS = [['today', 'Today', 'Hari ini'], ['practices', 'Practices', 'Latihan'], ['review', 'Review', 'Tinjauan'], ['progress', 'Progress', 'Kemajuan'], ['baseline', 'Baseline', 'Titik awal']];
  var SIGN = [P('Small steps', 'Langkah kecil'), P('walked daily', 'ditempuh setiap hari')];

  function build() {
    if (shell) return;
    shell = SH.mount({ id: 'mapTrail', product: 'The Map', tool: { en: 'The Trail', id: 'The Trail' }, scene: '../../assets/bg/portal.jpg', scenePos: '60% 35%', onClose: close });
    shell.root.classList.add('tr');
  }
  function paintTabs() {
    /* five views of one trail, not five steps: no numbers and no ticks on the tabs */
    shell.setTabs(TABS.map(function (t) { return { key: t[0], label: { en: t[1], id: t[2] }, on: tab === t[0] }; }), function (k) { tab = k; design = null; render(); });
  }
  function render() {
    paintTabs();
    var y = shell.body.scrollTop, keep = render.keep; render.keep = false;
    shell.clear();
    shell.body.appendChild(tab === 'practices' ? rPractices() : tab === 'review' ? rReview() : tab === 'progress' ? rProgress() : tab === 'baseline' ? rBaseline() : rToday());
    if (keep) shell.body.scrollTop = y;
  }
  function again() { render.keep = true; render(); }   /* repaint in place, keeping the scroll position */
  function go(t) { tab = t; design = null; render(); }

  /* ─── shared pieces ─── */
  function lessonPill(n) { return n ? '<span class="ts-pill mute">' + esc(T('Lesson ', 'Pelajaran ') + n) + '</span>' : ''; }
  function weekStrip(h, editable) {
    var w = el('div', 'tr-week'), t = today();
    for (var i = 6; i >= 0; i--) (function (k) {
      var isDue = due(h, k), v = val(h, k), d = pd(k);
      var c = el(editable && isDue ? 'button' : 'span', 'tr-day' + (!isDue ? ' off' : v === 2 ? ' full' : v === 1 ? ' small' : k === t ? ' now' : ' miss'));
      c.appendChild(el('i', null, DOW[lang()][d.getDay()])); c.appendChild(el('b', null, v === 2 ? '✓' : v === 1 ? '·' : ''));
      c.title = dayShort(k) + ': ' + (!isDue ? T('not scheduled', 'tidak dijadwalkan') : v === 2 ? T('done', 'selesai') : v === 1 ? T('small version', 'versi kecil') : k === t ? T('today', 'hari ini') : T('missed', 'terlewat'));
      if (editable && isDue) { c.type = 'button'; c.setAttribute('aria-label', c.title); c.addEventListener('click', function () { setTick(h.id, k, v === 0 ? 2 : v === 2 ? 1 : 0); again(); }); }
      w.appendChild(c);
    })(shift(t, -i));
    return w;
  }
  function stageBar(h) {
    var st = stage(h), w = el('div', 'tr-stage');
    var top = el('div', 'tr-stage-t');
    top.appendChild(el('b', null, esc(tx(st.name))));
    top.appendChild(el('span', null, st.i === 5 ? esc(plural(st.reps, T('time', 'kali'), T('times', 'kali'))) : esc(st.reps + ' / ' + st.next + ' ' + T('to', 'menuju') + ' ' + tx(st.nextName))));
    w.appendChild(top); w.appendChild(SH.bar(st.pct));
    return w;
  }
  function openLesson(n) {
    launchedFrom = null; close();
    var P2 = window.MT_LMS_PLAYER;
    if (P2 && n) { P2.open(n); if (document.querySelector('.lmsp.open')) return; }
    var t = document.querySelector('.nav-item[data-tab="modules"]'); if (t) t.click();
    var mod = document.querySelector('.module-accordion[data-module="' + String(n || '1').split('.')[0] + '"]');
    if (mod) { if (mod.getAttribute('aria-expanded') !== 'true') { var hd = mod.querySelector('.module-header'); if (hd) hd.click(); } setTimeout(function () { mod.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80); }
  }
  function nextLesson() {   /* the first lesson with practices that is not finished yet */
    var d = lessonsDone(), seen = {};
    for (var i = 0; i < DATA.practices.length; i++) { var n = DATA.practices[i].lesson; if (seen[n]) continue; seen[n] = 1; if (!d[n]) return n; }
    return null;
  }

  /* ═══ TODAY ═══ */
  function whyLine() {
    var a = audit(), m = a.mission || {};
    if (m.text) return { icon: 'compass', html: '<b>' + esc(T('Why you walk it', 'Alasanmu menempuhnya')) + '</b><br>' + esc(m.text) };
    return { icon: 'compass', html: esc(T('Write your mission sentence in the Baseline tab and it will stay here, in front of you, every day.', 'Tulis kalimat misimu di tab Titik awal, dan kalimat itu akan selalu tampil di sini setiap hari.')) };
  }
  function rToday() {
    var hs = mine(), t = today(), why = whyLine();
    var hero = SH.hero({
      kicker: { en: 'The Trail · Today', id: 'The Trail · Hari ini' },
      title: { en: ['Know the map.', 'Walk the trail.'], id: ['Kenali petanya.', 'Tempuh jalurnya.'] },
      sub: dayLong(t),
      chip: why.html, chipIcon: why.icon,
      side: [{ icon: 'mountain', title: { en: 'Three rules of the trail', id: 'Tiga aturan di jalur ini' }, list: [
        { en: 'Carry three practices at most.', id: 'Bawa paling banyak tiga latihan.' },
        { en: 'The small version counts.', id: 'Versi kecil tetap dihitung.' },
        { en: 'Never miss twice in a row.', id: 'Jangan terlewat dua kali berturut-turut.' }] }],
      quote: { en: 'The protocol shrinks, but never to zero. Zero is the only failure. (Lesson 5.1)', id: 'Protokolnya boleh diperkecil, tetapi jangan pernah sampai nol. Satu-satunya kegagalan adalah nol. (Pelajaran 5.1)' },
      sign: SIGN
    });
    var main = el('div', 'ts-main');
    if (flash) { main.appendChild(el('div', 'tr-flash', esc(flash))); flash = null; }
    if (!hs.length) { rStart(main); return SH.stage(hero, main); }

    var dueNow = hs.filter(function (h) { return due(h, t); }), rest = hs.filter(function (h) { return !due(h, t); });
    var done = dueNow.filter(function (h) { return val(h, t); }).length;
    main.appendChild(SH.hd({ en: 'Today', id: 'Hari ini' }, dueNow.length ? T('Your practices for today', 'Latihanmu hari ini') : T('Nothing scheduled today', 'Tidak ada jadwal hari ini'),
      dueNow.length ? done + ' / ' + dueNow.length + ' ' + T('kept', 'dijalankan') : ''));
    dueNow.forEach(function (h) { main.appendChild(todayCard(h, t)); });
    if (!dueNow.length) main.appendChild(SH.note(esc(T('A rest day is part of the plan. Your next practice is listed below.', 'Hari istirahat adalah bagian dari rencana. Latihanmu berikutnya ada di bawah.')), 'smile'));

    if (dueNow.length && done === dueNow.length) {
      var nl = nextLesson();
      main.appendChild(SH.cta({ icon: 'trophy', title: { en: 'Today is kept', id: 'Hari ini sudah dijalankan' },
        text: esc(nl ? T('That is the whole job for today. If you have twenty minutes left, Lesson ' + nl + ' is waiting.', 'Itu sudah cukup untuk hari ini. Kalau masih ada dua puluh menit, Pelajaran ' + nl + ' menunggumu.') : T('That is the whole job for today. Come back tomorrow.', 'Itu sudah cukup untuk hari ini. Sampai besok.')),
        actions: nl ? [SH.btn(T('Open Lesson ', 'Buka Pelajaran ') + nl, { ghost: true, icon: 'arrow', onClick: function () { openLesson(nl); } })] : [] }));
    }

    /* one line a day: what made it easier or harder */
    var s = trail(), nc = SH.card({ kick: { en: 'One line for today', id: 'Satu baris untuk hari ini' }, title: { en: 'What made it easier or harder?', id: 'Apa yang membuatnya lebih mudah atau lebih sulit?' } });
    var ta = SH.input('textarea', { value: s.notes[t] || '', placeholder: { en: 'e.g. Did it straight after lunch; the cue works. Skipped the evening one because I left my notebook at campus.', id: 'mis. Langsung kukerjakan setelah makan siang; pemicunya cocok. Yang malam terlewat karena buku catatanku tertinggal di kampus.' } });
    ta.maxLength = 400; ta.style.minHeight = '74px';
    ta.addEventListener('change', function () { var s2 = trail(); var v = ta.value.trim(); if (v) s2.notes[t] = v; else delete s2.notes[t]; saveTrail(s2); });
    nc.appendChild(ta);
    nc.appendChild(SH.note(esc(T('These lines come back in your weekly review, where they are most useful.', 'Catatan ini muncul lagi di tinjauan mingguanmu, tempat catatan itu paling berguna.')), 'pen'));
    main.appendChild(nc);

    if (rest.length) {
      main.appendChild(SH.hd({ en: 'Not today', id: 'Bukan hari ini' }, { en: 'On your trail, scheduled for other days', id: 'Ada di jalurmu, dijadwalkan di hari lain' }));
      var rc = SH.card();
      rest.forEach(function (h) { rc.appendChild(SH.rowi({ icon: hIcon(h), title: hName(h), sub: daysText(h.days) + ' · ' + tx(stage(h).name) })); });
      main.appendChild(rc);
    }
    if (reviewDue()) main.appendChild(SH.cta({ icon: 'calendar', title: { en: 'Your weekly review is ready', id: 'Tinjauan mingguanmu sudah siap' },
      text: { en: 'Five minutes: look at the week, then keep, shrink, grow or swap each practice.', id: 'Lima menit: lihat minggu ini, lalu putuskan untuk tiap latihan: lanjutkan, perkecil, tingkatkan, atau ganti.' },
      actions: [SH.btn({ en: 'Review the week', id: 'Tinjau minggu ini' }, { icon: 'arrow', onClick: function () { go('review'); } })] }));
    if (hs.length < MAX && hs.some(function (h) { return stage(h).i >= 2; })) main.appendChild(SH.cta({ icon: 'plus', title: { en: 'Room for one more', id: 'Masih ada tempat untuk satu lagi' },
      text: { en: 'One of your practices has found its path. You can carry another, or keep the load light.', id: 'Salah satu latihanmu sudah menemukan jalurnya. Kamu bisa menambah satu lagi, atau tetap membawa beban yang ringan.' },
      actions: [SH.btn({ en: 'See practices', id: 'Lihat latihan' }, { ghost: true, icon: 'arrow', onClick: function () { go('practices'); } })] }));
    return SH.stage(hero, main);
  }
  function todayCard(h, t) {
    var v = val(h, t), c = el('div', 'tr-card' + (v ? ' kept' : '')), st = stage(h);
    var head = el('div', 'tr-card-h');
    var ic = el('div', 'ts-ico sm' + (v ? ' fill' : ' gold')); ic.innerHTML = SH.ico(v ? 'check' : hIcon(h)); head.appendChild(ic);
    var tt = el('div', 'tr-card-t');
    tt.appendChild(el('h4', null, esc(hName(h))));
    tt.appendChild(el('div', 'tr-meta', lessonPill(hLesson(h)) + '<span class="ts-pill mute">' + esc(T('run ', 'beruntun ') + run(h)) + '</span>' + (h.mins ? '<span class="ts-pill mute">' + esc(h.mins + ' ' + T('min', 'mnt')) + '</span>' : '')));
    head.appendChild(tt);
    c.appendChild(head);
    var plan = el('div', 'tr-plan');
    if (hCue(h)) plan.appendChild(el('p', null, '<i>' + esc(T('Cue', 'Pemicu')) + '</i><span>' + esc(hCue(h)) + '</span>'));
    plan.appendChild(el('p', null, '<i>' + esc(T('Practice', 'Latihan')) + '</i><span>' + esc(hAct(h)) + '</span>'));
    if (hTiny(h)) plan.appendChild(el('p', 'tiny', '<i>' + esc(T('Small version', 'Versi kecil')) + '</i><span>' + esc(hTiny(h)) + '</span>'));
    c.appendChild(plan);
    if (!v && slipped(h)) c.appendChild(el('div', 'tr-nudge', SH.ico('zap') + '<span>' + esc(T('The last one slipped. Today is the day that matters: the small version is enough.', 'Yang terakhir terlewat. Hari ini yang paling menentukan: versi kecil pun sudah cukup.')) + '</span>'));
    var act = el('div', 'tr-act');
    if (!v) {
      act.appendChild(SH.btn({ en: 'Done', id: 'Selesai' }, { iconL: 'check', onClick: function () { tick(h, t, 2); } }));
      if (hTiny(h)) act.appendChild(SH.btn({ en: 'Did the small version', id: 'Versi kecil saja' }, { ghost: true, onClick: function () { tick(h, t, 1); } }));
    } else {
      act.appendChild(el('span', 'tr-kept', SH.ico('checkCircle') + '<b>' + esc(v === 2 ? T('Done today', 'Selesai hari ini') : T('Small version done today', 'Versi kecil selesai hari ini')) + '</b>'));
      act.appendChild(SH.btn({ en: 'Undo', id: 'Batalkan' }, { quiet: true, onClick: function () { setTick(h.id, t, 0); again(); } }));
    }
    c.appendChild(act);
    var foot = el('div', 'tr-foot');
    foot.appendChild(weekStrip(h, true)); foot.appendChild(stageBar(h));
    c.appendChild(foot);
    if (st.i === 5) c.appendChild(SH.note(esc(T('This one has reached Second nature. In the Practices tab you can mark it as established and free the place for a new practice.', 'Latihan ini sudah menjadi bagian dirimu. Di tab Latihan kamu bisa menandainya sebagai kebiasaan tetap dan memberi tempat untuk latihan baru.')), 'trophy'));
    return c;
  }
  function tick(h, t, v) {
    var before = stage(h).i;
    setTick(h.id, t, v);
    var now = mine().filter(function (x) { return x.id === h.id; })[0];
    if (now && stage(now).i > before) flash = T('“' + hName(now) + '” has reached a new stage: ' + tx(stage(now).name) + '.', '“' + hName(now) + '” naik ke tahap baru: ' + tx(stage(now).name) + '.');
    again();
  }
  function rStart(main) {
    var c = SH.card({ kick: { en: 'Start here', id: 'Mulai dari sini' }, title: { en: 'From what you know to what you do', id: 'Dari yang kamu tahu menjadi yang kamu lakukan' },
      text: esc(T('A lesson changes what you know for an afternoon. A practice you repeat changes what you do. The Trail takes one idea from a lesson and makes it small enough to do every day.', 'Sebuah pelajaran mengubah pengetahuanmu selama satu sore. Latihan yang kamu ulang mengubah tindakanmu. The Trail mengambil satu gagasan dari sebuah pelajaran dan membuatnya cukup kecil untuk dijalankan setiap hari.')) });
    [[T('Choose one practice.', 'Pilih satu latihan.'), T('Each comes from a lesson of The Map. One is enough to begin.', 'Setiap latihan berasal dari satu pelajaran The Map. Satu saja sudah cukup untuk mulai.')],
     [T('Hang it on a cue.', 'Kaitkan dengan satu pemicu.'), T('Something you already do every day: after dinner, before you open your messages.', 'Hal yang sudah kamu lakukan setiap hari: setelah makan malam, sebelum membuka pesan.')],
     [T('Tick it, every day it is scheduled.', 'Centang setiap hari sesuai jadwalnya.'), T('On a hard day, do the small version. It counts.', 'Di hari yang berat, jalankan versi kecilnya. Itu tetap dihitung.')]
    ].forEach(function (x, i) { var li = el('div', 'ts-li'); li.appendChild(el('span', 'ts-num gold', String(i + 1))); li.appendChild(el('div', null, '<b>' + esc(x[0]) + '</b> ' + esc(x[1]))); c.appendChild(li); });
    main.appendChild(c);
    main.appendChild(SH.hd({ en: 'Suggested for you', id: 'Disarankan untukmu' }, { en: 'Three good places to start', id: 'Tiga titik yang baik untuk mulai' }));
    var g = el('div', 'ts-tiles tr-tiles');
    recommend(3).forEach(function (r) { g.appendChild(SH.tile({ icon: r.p.icon, title: r.p.name, hint: tx(r.why), onPick: function () { openKey = r.p.key; design = { key: r.p.key }; tab = 'practices'; render(); } })); });
    main.appendChild(g);
    var acts = [SH.btn({ en: 'See all practices', id: 'Lihat semua latihan' }, { icon: 'arrow', onClick: function () { go('practices'); } })];
    if (!baselineDone()) acts.unshift(SH.btn({ en: 'Take my baseline first', id: 'Ukur titik awalku dulu' }, { ghost: true, onClick: function () { go('baseline'); } }));
    main.appendChild(SH.cta({ icon: 'map', title: T(DATA.practices.length + ' practices, drawn from the lessons', DATA.practices.length + ' latihan, diambil dari pelajaran-pelajarannya'),
      text: { en: 'Your baseline (the Personal Audit) tells the Trail which practice would help you most.', id: 'Titik awalmu (Audit Pribadi) memberi tahu The Trail latihan mana yang paling membantumu.' }, actions: acts }));
  }

  /* ═══ PRACTICES ═══ */
  function rPractices() {
    var hs = mine(), full = hs.length >= MAX;
    var hero = SH.hero({
      kicker: { en: 'The Trail · Practices', id: 'The Trail · Latihan' },
      title: { en: ['Pack light:', 'three at most.'], id: ['Bawa secukupnya:', 'paling banyak tiga.'] },
      sub: { en: 'Each practice is one idea from a lesson, made small enough to repeat. Start with one. Add the next when the first has found its path.', id: 'Setiap latihan adalah satu gagasan dari sebuah pelajaran yang dibuat cukup kecil untuk diulang. Mulai dari satu. Tambah berikutnya setelah yang pertama menemukan jalurnya.' },
      chip: { en: 'One practice you actually do is worth more than ten you only read about.', id: 'Satu latihan yang benar-benar kamu jalankan lebih berharga daripada sepuluh yang hanya kamu baca.' }, chipIcon: 'bulb',
      side: [{ icon: 'target', title: { en: 'How to choose', id: 'Cara memilih' }, list: [
        { en: 'Take it from a lesson you have finished.', id: 'Ambil dari pelajaran yang sudah kamu selesaikan.' },
        { en: 'Pick the one you would do on your worst day.', id: 'Pilih yang tetap akan kamu jalankan di hari terburukmu.' },
        { en: 'Decide the cue before you decide the time.', id: 'Tentukan pemicunya dulu, baru jamnya.' }] }],
      quote: { en: 'A modest, defended time budget beats an ambitious, imaginary one. (Lesson 1.2)', id: 'Jatah waktu yang sederhana tetapi dijaga lebih baik daripada jatah waktu ambisius yang hanya ada di angan-angan. (Pelajaran 1.2)' },
      sign: SIGN
    });
    var main = el('div', 'ts-main');
    if (flash) { main.appendChild(el('div', 'tr-flash', esc(flash))); flash = null; }

    /* on the trail */
    main.appendChild(SH.hd({ en: 'On your trail', id: 'Di jalurmu' }, { en: 'The practices you carry now', id: 'Latihan yang sedang kamu bawa' }, hs.length + ' / ' + MAX));
    if (!hs.length) main.appendChild(SH.note(esc(T('Nothing yet. Choose a practice below and design it in a minute.', 'Belum ada. Pilih satu latihan di bawah dan atur dalam semenit.')), 'seed'));
    hs.forEach(function (h) { main.appendChild(design && design.id === h.id ? designer(h, null) : mineCard(h)); });

    /* library */
    var cnt = DATA.practices.length;
    main.appendChild(SH.hd({ en: 'The library', id: 'Daftar latihan' }, { en: 'From the lessons of The Map', id: 'Dari pelajaran-pelajaran The Map' }, cnt + ' ' + T('practices', 'latihan')));
    var seg = [[0, { en: 'Suggested', id: 'Disarankan' }]];
    Object.keys(DATA.modules).forEach(function (m) { seg.push([+m, { en: 'M' + m, id: 'M' + m }]); });
    var sw = el('div', 'tr-filter'); sw.appendChild(SH.seg({ options: seg, value: modFilter, onPick: function (k) { modFilter = k; openKey = null; design = null; again(); } }));
    if (modFilter) sw.appendChild(el('span', 'tr-filter-l', esc(T('Module ', 'Modul ') + modFilter + ' · ' + tx(DATA.modules[modFilter]))));
    main.appendChild(sw);
    var list = modFilter ? DATA.practices.filter(function (p) { return p.mod === modFilter; }).map(function (p) { return { p: p }; }) : recommend(6);
    if (openKey && BY[openKey] && !list.some(function (r) { return r.p.key === openKey; })) list.unshift({ p: BY[openKey] });
    if (!list.length) main.appendChild(SH.note(esc(T('Every practice of this group is already on your trail.', 'Semua latihan di kelompok ini sudah ada di jalurmu.'))));
    var doneL = lessonsDone(), have = {}; hs.forEach(function (h) { have[h.key] = h; });
    list.forEach(function (r) {
      var p = r.p, on = have['map:' + p.key];
      if (design && design.key === p.key && !on) { main.appendChild(designer(null, p)); return; }
      main.appendChild(libCard(p, r.why, on, full, !!doneL[p.lesson]));
    });

    /* your own */
    main.appendChild(SH.hd({ en: 'Your own', id: 'Buatanmu sendiri' }, { en: 'A practice the library does not have', id: 'Latihan yang tidak ada di daftar' }));
    if (design && design.custom) main.appendChild(designer(null, null));
    else main.appendChild(SH.cta({ icon: 'pen', title: { en: 'Write your own practice', id: 'Tulis latihanmu sendiri' },
      text: { en: 'Same rules: one action, one cue, one small version.', id: 'Aturannya sama: satu tindakan, satu pemicu, satu versi kecil.' },
      actions: [SH.btn({ en: 'Write one', id: 'Tulis' }, { ghost: true, icon: 'plus', disabled: full, onClick: function () { design = { custom: true }; again(); } })] }));

    /* set down */
    var s = trail();
    if (s.done.length) {
      main.appendChild(SH.hd({ en: 'Set down', id: 'Sudah diletakkan' }, { en: 'Established, or paused for now', id: 'Sudah jadi kebiasaan, atau dijeda dulu' }));
      var dc = SH.card();
      s.done.forEach(function (d, i) {
        var acts = [];
        if (d.how !== 'established') acts.push(SH.btn({ en: 'Pick up again', id: 'Bawa lagi' }, { ghost: true, sm: true, disabled: full, onClick: function () { if (pickUp(i)) { flash = T('Back on your trail, with its history.', 'Kembali ke jalurmu, lengkap dengan riwayatnya.'); again(); } } }));
        dc.appendChild(SH.rowi({ icon: d.how === 'established' ? 'trophy' : (d.icon || 'target'), title: tx(d.name),
          sub: (d.how === 'established' ? T('Established', 'Sudah jadi kebiasaan') : T('Paused', 'Dijeda')) + ' · ' + plural(d.reps || 0, T('time', 'kali'), T('times', 'kali')) + ' · ' + dayShort(d.from || d.to) + ' – ' + dayShort(d.to), actions: acts }));
      });
      main.appendChild(dc);
    }
    return SH.stage(hero, main);
  }
  function mineCard(h) {
    var c = el('div', 'tr-card'), st = stage(h), r28 = rate(h, 28);
    var head = el('div', 'tr-card-h');
    var ic = el('div', 'ts-ico sm gold'); ic.innerHTML = SH.ico(hIcon(h)); head.appendChild(ic);
    var tt = el('div', 'tr-card-t'); tt.appendChild(el('h4', null, esc(hName(h))));
    tt.appendChild(el('div', 'tr-meta', lessonPill(hLesson(h)) + '<span class="ts-pill mute">' + esc(daysText(h.days)) + '</span>' + (h.remind ? '<span class="ts-pill mute">' + esc(h.remind) + '</span>' : '') +
      (r28 != null ? '<span class="ts-pill' + (r28 >= 0.8 ? ' ok' : '') + '">' + Math.round(r28 * 100) + '% ' + esc(T('in 4 weeks', 'dalam 4 minggu')) + '</span>' : '')));
    head.appendChild(tt); c.appendChild(head);
    var plan = el('div', 'tr-plan');
    if (hCue(h)) plan.appendChild(el('p', null, '<i>' + esc(T('Cue', 'Pemicu')) + '</i><span>' + esc(hCue(h)) + '</span>'));
    plan.appendChild(el('p', null, '<i>' + esc(T('Practice', 'Latihan')) + '</i><span>' + esc(hAct(h)) + '</span>'));
    if (hTiny(h)) plan.appendChild(el('p', 'tiny', '<i>' + esc(T('Small version', 'Versi kecil')) + '</i><span>' + esc(hTiny(h)) + '</span>'));
    c.appendChild(plan);
    var foot = el('div', 'tr-foot'); foot.appendChild(weekStrip(h, true)); foot.appendChild(stageBar(h)); c.appendChild(foot);
    var act = el('div', 'tr-act');
    act.appendChild(SH.btn({ en: 'Change', id: 'Ubah' }, { ghost: true, sm: true, iconL: 'edit', onClick: function () { design = { id: h.id }; again(); } }));
    act.appendChild(SH.btn({ en: 'Add to calendar', id: 'Tambah ke kalender' }, { ghost: true, sm: true, iconL: 'calendar', onClick: function () { calendarFile(h); } }));
    if (hLesson(h)) act.appendChild(SH.btn(T('Lesson ', 'Pelajaran ') + hLesson(h), { ghost: true, sm: true, iconL: 'book', onClick: function () { openLesson(hLesson(h)); } }));
    if (st.i === 5) act.appendChild(SH.btn({ en: 'Mark as established', id: 'Tandai sudah jadi kebiasaan' }, { sm: true, iconL: 'trophy', onClick: function () { setDown(h.id, 'established'); flash = T('Established. You keep doing it; it no longer needs a tick. There is room for a new practice.', 'Sudah jadi kebiasaan. Kamu tetap menjalankannya, hanya tidak perlu dicentang lagi. Ada tempat untuk latihan baru.'); again(); } }));
    act.appendChild(SH.btn({ en: 'Pause', id: 'Jeda' }, { quiet: true, sm: true, onClick: function () { setDown(h.id, 'paused'); flash = T('Paused. Its history is kept under “Set down”.', 'Dijeda. Riwayatnya tersimpan di “Sudah diletakkan”.'); again(); } }));
    c.appendChild(act);
    return c;
  }
  function libCard(p, why, on, full, studied) {
    var open = openKey === p.key, c = el('div', 'tr-lib' + (open ? ' open' : '') + (on ? ' on' : ''));
    var head = el('button', 'tr-lib-h'); head.type = 'button'; head.setAttribute('aria-expanded', open ? 'true' : 'false');
    var ic = el('span', 'ts-ico sm' + (on ? ' fill' : '')); ic.innerHTML = SH.ico(on ? 'check' : p.icon); head.appendChild(ic);
    var tt = el('span', 'tr-lib-t');
    tt.appendChild(el('b', null, esc(tx(p.name))));
    tt.appendChild(el('span', null, esc(T('Lesson ', 'Pelajaran ') + p.lesson + ' · ' + p.mins + ' ' + T('min', 'mnt') + ' · ' + daysText(p.days) + (why ? ' · ' + tx(why) : ''))));
    head.appendChild(tt);
    head.appendChild(SH.svg(open ? 'x' : 'chevR', 'tr-chev'));
    head.addEventListener('click', function () { openKey = open ? null : p.key; design = null; again(); });
    c.appendChild(head);
    if (!open) return c;
    var body = el('div', 'tr-lib-b');
    body.appendChild(el('blockquote', 'tr-idea', esc(tx(p.idea))));
    var plan = el('div', 'tr-plan');
    plan.appendChild(el('p', null, '<i>' + esc(T('Practice', 'Latihan')) + '</i><span>' + esc(tx(p.act)) + '</span>'));
    plan.appendChild(el('p', 'tiny', '<i>' + esc(T('Small version', 'Versi kecil')) + '</i><span>' + esc(tx(p.tiny)) + '</span>'));
    plan.appendChild(el('p', null, '<i>' + esc(T('Cue', 'Pemicu')) + '</i><span>' + esc(tx(p.cue)) + '</span>'));
    plan.appendChild(el('p', null, '<i>' + esc(T('It is working when', 'Tandanya berhasil')) + '</i><span>' + esc(tx(p.sign)) + '</span>'));
    body.appendChild(plan);
    var act = el('div', 'tr-act');
    if (on) act.appendChild(el('span', 'tr-kept', SH.ico('checkCircle') + '<b>' + esc(T('On your trail', 'Ada di jalurmu')) + '</b>'));
    else act.appendChild(SH.btn({ en: 'Add to my trail', id: 'Tambah ke jalurku' }, { icon: 'plus', disabled: full, onClick: function () { design = { key: p.key }; again(); } }));
    act.appendChild(SH.btn(T(studied ? 'Review Lesson ' : 'Open Lesson ', studied ? 'Ulang Pelajaran ' : 'Buka Pelajaran ') + p.lesson, { ghost: true, sm: true, iconL: 'book', onClick: function () { openLesson(p.lesson); } }));
    body.appendChild(act);
    if (!on && full) body.appendChild(SH.note(esc(T('You are carrying three. Establish or pause one before you add another.', 'Kamu sudah membawa tiga. Jadikan satu kebiasaan tetap atau jeda dulu sebelum menambah yang lain.')), 'info'));
    else if (!on && !studied) body.appendChild(SH.note(esc(T('You have not finished Lesson ' + p.lesson + ' yet. You can start the practice now; the lesson explains why it works.', 'Kamu belum menyelesaikan Pelajaran ' + p.lesson + '. Latihannya boleh dimulai sekarang; pelajarannya menjelaskan kenapa cara ini berhasil.')), 'info'));
    c.appendChild(body);
    return c;
  }

  /* the designer: cue, small version, days, reminder. h = an existing practice, p = a library practice, both null = your own */
  function designer(h, p) {
    var src = h || {}, isNew = !h, custom = isNew && !p;
    var c = el('div', 'tr-card tr-design');
    c.appendChild(el('div', 'ts-kick', esc(isNew ? T('Design it', 'Atur latihannya') : T('Change it', 'Ubah latihannya'))));
    c.appendChild(el('h4', 'tr-design-h', esc(custom ? T('Your own practice', 'Latihan buatanmu sendiri') : (h ? hName(h) : tx(p.name)))));
    var nameI = null, actI;
    if (custom) { nameI = SH.input('text', { placeholder: { en: 'e.g. Read one industry article', id: 'mis. Baca satu artikel industri' } }); nameI.maxLength = 60; c.appendChild(SH.field({ label: { en: 'Name', id: 'Nama' }, input: nameI, icon: 'sparkles' })); }
    actI = SH.input('textarea', { value: h ? hAct(h) : p ? tx(p.act) : '', placeholder: { en: 'One action, described so a stranger could do it.', id: 'Satu tindakan, dijelaskan sampai orang lain pun bisa menjalankannya.' } });
    actI.maxLength = 280; actI.style.minHeight = '70px';
    c.appendChild(SH.field({ label: { en: 'The practice', id: 'Latihannya' }, input: actI }));
    var cueI = SH.input('text', { value: h ? hCue(h) : p ? tx(p.cue) : '', placeholder: { en: 'After I …', id: 'Setelah aku …' } }); cueI.maxLength = 120;
    c.appendChild(SH.field({ label: { en: 'Cue: what happens just before', id: 'Pemicu: apa yang terjadi tepat sebelumnya' }, hint: { en: 'Something you already do every day, in your own words.', id: 'Hal yang sudah kamu lakukan setiap hari, dengan kata-katamu sendiri.' }, input: cueI, icon: 'zap' }));
    var chips = el('div', 'tr-chips');
    [P('After I wake up', 'Setelah bangun tidur'), P('After breakfast', 'Setelah sarapan'), P('When I open my laptop', 'Saat membuka laptop'), P('After lunch', 'Setelah makan siang'), P('After dinner', 'Setelah makan malam'), P('Before I go to bed', 'Sebelum tidur')].forEach(function (a) {
      var b = el('button', 'tr-chip', esc(tx(a))); b.type = 'button'; b.addEventListener('click', function () { cueI.value = tx(a); cueI.focus(); }); chips.appendChild(b);
    });
    c.appendChild(chips);
    var tinyI = SH.input('text', { value: h ? hTiny(h) : p ? tx(p.tiny) : '', placeholder: { en: 'The two-minute version for your worst day', id: 'Versi dua menit untuk hari terburukmu' } }); tinyI.maxLength = 160;
    c.appendChild(SH.field({ label: { en: 'Small version', id: 'Versi kecil' }, hint: { en: 'What you will do when the full practice is not going to happen.', id: 'Yang akan kamu lakukan ketika latihan lengkapnya tidak mungkin dijalankan.' }, input: tinyI, icon: 'seed' }));
    var days = (h ? h.days : p ? p.days : [1, 2, 3, 4, 5]).slice();
    c.appendChild(el('div', 'ts-lbl', esc(T('Days', 'Hari'))));
    var dw = el('div', 'tr-days');
    for (var i = 1; i <= 7; i++) (function (d) {
      var b = el('button', 'tr-dow' + (days.indexOf(d) > -1 ? ' on' : ''), DOW[lang()][d]); b.type = 'button'; b.setAttribute('aria-pressed', days.indexOf(d) > -1 ? 'true' : 'false');
      b.addEventListener('click', function () { var k = days.indexOf(d); if (k > -1) days.splice(k, 1); else days.push(d); b.classList.toggle('on'); b.setAttribute('aria-pressed', days.indexOf(d) > -1 ? 'true' : 'false'); });
      dw.appendChild(b);
    })(i % 7);
    c.appendChild(dw);
    var timeI = SH.input('text', { value: h ? (h.remind || '') : p ? p.time : '' }); timeI.type = 'time';
    var tf = SH.field({ label: { en: 'Reminder time (optional)', id: 'Jam pengingat (opsional)' }, hint: { en: 'Used by the calendar file and by the morning reminder of The Compass.', id: 'Dipakai oleh berkas kalender dan pengingat pagi di The Compass.' }, input: timeI, icon: 'clock' });
    tf.classList.add('tr-time'); c.appendChild(tf);
    var err = el('p', 'tr-err'); c.appendChild(err);
    var act = el('div', 'tr-act');
    act.appendChild(SH.btn(isNew ? { en: 'Put it on my trail', id: 'Masukkan ke jalurku' } : { en: 'Save changes', id: 'Simpan perubahan' }, { icon: 'check', onClick: function () {
      var a = actI.value.trim(), nm = nameI ? nameI.value.trim() : '';
      if (custom && !nm) { err.textContent = T('Give your practice a name.', 'Beri nama latihanmu.'); nameI.focus(); return; }
      if (!a) { err.textContent = T('Describe the practice in one sentence.', 'Jelaskan latihannya dalam satu kalimat.'); actI.focus(); return; }
      if (!days.length) { err.textContent = T('Choose at least one day.', 'Pilih minimal satu hari.'); return; }
      /* text left as the library wrote it stays linked to the library, so it follows the page language */
      var same = function (v, ref) { return ref && (v === ref.en || v === ref.id); };
      var cue = cueI.value.trim(), tiny = tinyI.value.trim(), ref = p || (h ? lib(h) : null);
      if (isNew) {
        if (mine().length >= MAX) { err.textContent = T('You are carrying three already.', 'Kamu sudah membawa tiga latihan.'); return; }
        adopt({ key: p ? p.key : 'own:' + uid(), lesson: p ? p.lesson : '', name: p ? p.name : nm, icon: p ? p.icon : 'target', days: days, remind: timeI.value || '', mins: p ? p.mins : 0,
          act: ref && same(a, ref.act) ? null : a, tiny: ref && same(tiny, ref.tiny) ? null : tiny, cue: ref && same(cue, ref.cue) ? null : cue });
        flash = T('On your trail. It starts today.', 'Sudah masuk ke jalurmu. Mulai hari ini.');
        design = null; openKey = null; tab = 'today'; render();
      } else {
        patch(h.id, function (x) {
          x.days = days.slice().sort(); x.remind = timeI.value || '';
          if (ref && same(a, ref.act)) delete x.act; else x.act = a;
          if (ref && same(tiny, ref.tiny)) delete x.tiny; else x.tiny = tiny;
          if (ref && same(cue, ref.cue)) delete x.cue; else x.cue = cue;
        });
        flash = T('Saved.', 'Tersimpan.'); design = null; again();
      }
    } }));
    act.appendChild(SH.btn({ en: 'Cancel', id: 'Batal' }, { quiet: true, onClick: function () { design = null; again(); } }));
    c.appendChild(act);
    return c;
  }

  /* a calendar file for one practice: a repeating entry at the reminder time, with the cue and the small version */
  function calendarFile(h) {
    var BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], t = (h.remind || '08:00').split(':'), d = new Date();
    for (var i = 0; i < 7 && (h.days || []).indexOf(d.getDay()) < 0; i++) d.setDate(d.getDate() + 1);
    var stamp = function (x, hh, mm) { return x.getFullYear() + pad(x.getMonth() + 1) + pad(x.getDate()) + 'T' + pad(hh) + pad(mm) + '00'; };
    var es = function (s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); };
    var mins = Math.max(5, Math.min(120, h.mins || 10)), end = new Date(d.getFullYear(), d.getMonth(), d.getDate(), +t[0], +t[1] + mins), u = new Date();
    var desc = [hCue(h) ? T('Cue: ', 'Pemicu: ') + hCue(h) : '', T('Practice: ', 'Latihan: ') + hAct(h), hTiny(h) ? T('Small version: ', 'Versi kecil: ') + hTiny(h) : '', 'https://metanoialabs.net/products/the-map/?tool=trail'].filter(Boolean).join('\n');
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Metanoia Labs//The Trail//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
      'UID:trail-' + h.id + '@metanoialabs.net',
      'DTSTAMP:' + u.getUTCFullYear() + pad(u.getUTCMonth() + 1) + pad(u.getUTCDate()) + 'T' + pad(u.getUTCHours()) + pad(u.getUTCMinutes()) + pad(u.getUTCSeconds()) + 'Z',
      'DTSTART:' + stamp(d, +t[0], +t[1]), 'DTEND:' + stamp(end, end.getHours(), end.getMinutes()),
      'RRULE:FREQ=WEEKLY;BYDAY=' + (h.days || []).slice().sort().map(function (x) { return BYDAY[x]; }).join(','),
      'SUMMARY:' + es('The Trail: ' + hName(h)), 'DESCRIPTION:' + es(desc),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + es(hName(h)), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
    try {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar' }));
      a.download = 'the-trail-' + String(h.key || 'practice').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() + '.ics';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      flash = T('Calendar file saved. Open it to add the repeating entry to your calendar.', 'Berkas kalender tersimpan. Buka berkasnya untuk menambahkan jadwal berulang ke kalendermu.');
    } catch (e) { flash = T('Your browser could not save the calendar file.', 'Browser-mu tidak bisa menyimpan berkas kalender.'); }
    again();
  }

  /* ═══ REVIEW ═══ */
  function reviewDue() {   /* a review is due once a practice is a week old and this week has none */
    var hs = mine(); if (!hs.length) return false;
    var oldest = hs.map(function (h) { return h.created || today(); }).sort()[0];
    if (shift(oldest, 6) > today()) return false;
    var s = trail(), last = s.reviews[0];
    return !last || monday(last.day) < monday(today());
  }
  var DEC = [['keep', P('Keep', 'Lanjutkan')], ['shrink', P('Shrink', 'Perkecil')], ['grow', P('Grow', 'Tingkatkan')], ['swap', P('Swap', 'Ganti')]];
  function advise(o) {
    if (!o.due) return ['keep', P('Nothing was scheduled in these seven days.', 'Tidak ada jadwal dalam tujuh hari ini.')];
    var r = o.kept / o.due;
    if (r >= 0.8 && o.small <= o.kept / 2) return ['keep', P('Steady. Keep it as it is; add to it only when it feels boring.', 'Stabil. Lanjutkan apa adanya; tambah hanya kalau sudah terasa terlalu mudah.')];
    if (r >= 0.8) return ['shrink', P('You kept it, mostly in the small version. Make the small version the practice for now.', 'Kamu menjalankannya, sebagian besar dalam versi kecil. Jadikan versi kecil itu latihannya untuk sementara.')];
    if (r >= 0.5) return ['keep', P('More kept than missed. Look at the days it slipped: is it the cue or the time?', 'Lebih banyak yang dijalankan daripada yang terlewat. Lihat hari-hari yang terlewat: masalahnya di pemicu atau di jamnya?')];
    return ['shrink', P('It slipped more often than not. Change the cue or the size, not the goal.', 'Lebih sering terlewat. Ubah pemicu atau ukurannya, bukan tujuannya.')];
  }
  var draft = null;
  function rReview() {
    var hs = mine(), t = today(), from = shift(t, -6), s = trail();
    var hero = SH.hero({
      kicker: { en: 'The Trail · Weekly review', id: 'The Trail · Tinjauan mingguan' },
      title: { en: ['Look back,', 'then adjust.'], id: ['Lihat ke belakang,', 'lalu sesuaikan.'] },
      sub: { en: 'Five minutes, once a week. A practice that keeps slipping is telling you something about its cue or its size.', id: 'Lima menit, seminggu sekali. Latihan yang terus terlewat sedang memberitahumu sesuatu tentang pemicu atau ukurannya.' },
      chip: { en: 'Keep it, shrink it, grow it, or swap it. Never just drop it without deciding.', id: 'Lanjutkan, perkecil, tingkatkan, atau ganti. Jangan ditinggalkan begitu saja tanpa keputusan.' }, chipIcon: 'refresh',
      quote: { en: 'Progress you do not measure weekly will quietly stop. (Lesson 1.2)', id: 'Kemajuan yang tidak kamu ukur setiap minggu akan berhenti diam-diam. (Pelajaran 1.2)' },
      sign: SIGN
    });
    var main = el('div', 'ts-main');
    if (flash) { main.appendChild(el('div', 'tr-flash', esc(flash))); flash = null; }
    if (!hs.length) {
      main.appendChild(SH.cta({ icon: 'seed', title: { en: 'Nothing to review yet', id: 'Belum ada yang bisa ditinjau' }, text: { en: 'Put one practice on your trail. Your first review opens after seven days.', id: 'Masukkan satu latihan ke jalurmu. Tinjauan pertamamu terbuka setelah tujuh hari.' },
        actions: [SH.btn({ en: 'Choose a practice', id: 'Pilih latihan' }, { icon: 'arrow', onClick: function () { go('practices'); } })] }));
      history(main, s); return SH.stage(hero, main);
    }
    if (!draft) draft = { dec: {}, good: '', hard: '', adjust: '' };
    main.appendChild(SH.hd({ en: 'The last seven days', id: 'Tujuh hari terakhir' }, dayShort(from) + ' – ' + dayShort(t)));
    var rows = [];
    hs.forEach(function (h) {
      var o = kept(h, from, t), adv = advise(o), c = el('div', 'tr-card');
      rows.push({ id: h.id, key: h.key, name: h.name, due: o.due, kept: o.kept, small: o.small });
      var head = el('div', 'tr-card-h');
      var ic = el('div', 'ts-ico sm gold'); ic.innerHTML = SH.ico(hIcon(h)); head.appendChild(ic);
      var tt = el('div', 'tr-card-t'); tt.appendChild(el('h4', null, esc(hName(h))));
      tt.appendChild(el('div', 'tr-meta', '<span class="ts-pill' + (o.due && o.kept / o.due >= 0.8 ? ' ok' : '') + '">' + o.kept + ' / ' + o.due + ' ' + esc(T('kept', 'dijalankan')) + '</span>' +
        (o.small ? '<span class="ts-pill mute">' + o.small + ' ' + esc(T('small', 'versi kecil')) + '</span>' : '') + '<span class="ts-pill mute">' + esc(T('run ', 'beruntun ') + run(h)) + '</span>'));
      head.appendChild(tt); c.appendChild(head);
      var foot = el('div', 'tr-foot'); foot.appendChild(weekStrip(h, true)); foot.appendChild(stageBar(h)); c.appendChild(foot);
      c.appendChild(SH.note(esc(tx(adv[1])), 'bulb'));
      var pick = draft.dec[h.id] || adv[0]; draft.dec[h.id] = pick;
      var dr = el('div', 'tr-dec'); dr.appendChild(el('span', 'ts-lbl', esc(T('Next week', 'Minggu depan'))));
      dr.appendChild(SH.seg({ options: DEC, value: pick, onPick: function (k) { keepDraft(); draft.dec[h.id] = k; again(); } }));
      c.appendChild(dr);
      main.appendChild(c);
    });
    /* the week's one-liners */
    var notes = []; for (var k = from; k <= t; k = shift(k, 1)) if (s.notes[k]) notes.push([k, s.notes[k]]);
    if (notes.length) {
      var nc = SH.card({ kick: { en: 'Your lines this week', id: 'Catatanmu minggu ini' }, title: { en: 'What you noticed', id: 'Yang kamu perhatikan' } });
      notes.forEach(function (n) { var li = el('div', 'ts-li'); li.appendChild(SH.svg('pen')); li.appendChild(el('div', null, '<b>' + esc(dayShort(n[0])) + '</b> ' + esc(n[1]))); nc.appendChild(li); });
      main.appendChild(nc);
    }
    var rc = SH.card({ kick: { en: 'Three questions', id: 'Tiga pertanyaan' }, title: { en: 'In your own words', id: 'Dengan kata-katamu sendiri' } });
    var fields = {};
    [['good', P('What made it work on the days it worked?', 'Apa yang membuatnya berjalan di hari-hari yang berhasil?'), P('e.g. Doing it right after dinner, before the phone.', 'mis. Langsung dikerjakan setelah makan malam, sebelum memegang ponsel.')],
     ['hard', P('What got in the way?', 'Apa yang menghalangi?'), P('e.g. Late classes on Tuesday and Thursday.', 'mis. Kelas sore pada hari Selasa dan Kamis.')],
     ['adjust', P('One adjustment for next week', 'Satu penyesuaian untuk minggu depan'), P('e.g. Move the cue to “after I get home” on those two days.', 'mis. Pindahkan pemicunya menjadi “setelah sampai di rumah” di dua hari itu.')]
    ].forEach(function (f) {
      var ta = SH.input('textarea', { value: draft[f[0]] || '', placeholder: f[2] }); ta.maxLength = 500; ta.style.minHeight = '64px'; fields[f[0]] = ta;
      rc.appendChild(SH.field({ label: f[1], input: ta }));
    });
    function keepDraft() { ['good', 'hard', 'adjust'].forEach(function (f) { draft[f] = fields[f].value; }); }
    main.appendChild(rc);
    main.appendChild(SH.cta({ icon: 'checkCircle', title: { en: 'Close the week', id: 'Tutup minggu ini' },
      text: { en: 'Your decisions are saved with the review. A practice you swap is paused with its history; one you shrink or grow opens for editing.', id: 'Keputusanmu tersimpan bersama tinjauan ini. Latihan yang kamu ganti akan dijeda beserta riwayatnya; yang kamu perkecil atau tingkatkan akan dibuka untuk diubah.' },
      actions: [SH.btn({ en: 'Save my review', id: 'Simpan tinjauanku' }, { icon: 'check', onClick: function () {
        keepDraft();
        var s2 = trail(), tot = rows.reduce(function (a, r) { return { due: a.due + r.due, kept: a.kept + r.kept }; }, { due: 0, kept: 0 });
        var rev = { id: uid(), day: t, rows: rows.map(function (r) { return { name: r.name, key: r.key, due: r.due, kept: r.kept, small: r.small, dec: draft.dec[r.id] || 'keep' }; }),
          rate: tot.due ? Math.round(tot.kept / tot.due * 100) : null, good: draft.good.trim(), hard: draft.hard.trim(), adjust: draft.adjust.trim() };
        if (s2.reviews[0] && s2.reviews[0].day === t) s2.reviews[0] = rev; else s2.reviews.unshift(rev);
        saveTrail(s2);
        var edit = null;
        rows.forEach(function (r) { var d = draft.dec[r.id]; if (d === 'swap') setDown(r.id, 'paused'); else if ((d === 'shrink' || d === 'grow') && !edit) edit = r.id; });
        /* a weekly-review practice on the trail is kept by doing this review */
        mine().forEach(function (h) { if (h.key === 'map:weekly-preview' && due(h, t) && !val(h, t)) setTick(h.id, t, 2); });
        draft = null;
        if (edit) { flash = T('Review saved. Now adjust the practice below: its size, its cue or its days.', 'Tinjauan tersimpan. Sekarang sesuaikan latihan di bawah ini: ukurannya, pemicunya, atau harinya.'); design = { id: edit }; tab = 'practices'; render(); }
        else { flash = T('Review saved. See you next week.', 'Tinjauan tersimpan. Sampai minggu depan.'); tab = 'progress'; render(); }
      } })] }));
    history(main, s);
    return SH.stage(hero, main);
  }
  function history(main, s) {
    if (!s.reviews.length) return;
    main.appendChild(SH.hd({ en: 'Past reviews', id: 'Tinjauan sebelumnya' }, { en: 'What you decided, week by week', id: 'Keputusanmu, minggu demi minggu' }, String(s.reviews.length)));
    var c = SH.card();
    s.reviews.slice(0, 8).forEach(function (r) {
      var lines = [];
      if (r.adjust) lines.push('<b>' + esc(T('Adjustment', 'Penyesuaian')) + ':</b> ' + esc(r.adjust));
      if (r.good) lines.push('<b>' + esc(T('Worked', 'Yang berhasil')) + ':</b> ' + esc(r.good));
      if (r.hard) lines.push('<b>' + esc(T('In the way', 'Penghalang')) + ':</b> ' + esc(r.hard));
      (r.rows || []).forEach(function (x) { var d = DEC.filter(function (q) { return q[0] === x.dec; })[0]; lines.push(esc(tx(x.name)) + ': ' + x.kept + ' / ' + x.due + (d ? ' · ' + esc(tx(d[1])) : '')); });
      c.appendChild(SH.rowi({ icon: 'calendar', title: dayShort(shift(r.day, -6)) + ' – ' + dayShort(r.day) + (r.rate != null ? ' · ' + r.rate + '%' : ''), sub: lines.join('<br>'), subHtml: true }));
    });
    main.appendChild(c);
  }

  /* ═══ PROGRESS ═══ */
  function everything() { return mine().concat(trail().done.map(function (d) { return { created: d.from, days: d.days || [], log: d.log || {}, to: d.to, name: d.name, key: d.key, how: d.how }; })); }
  function rProgress() {
    var hs = mine(), s = trail(), all = everything(), t = today();
    var hero = SH.hero({
      kicker: { en: 'The Trail · Progress', id: 'The Trail · Kemajuan' },
      title: { en: ['The distance', 'you have walked.'], id: ['Jarak yang sudah', 'kamu tempuh.'] },
      sub: { en: 'Every figure here is a count of your own ticks. Nothing is estimated and nothing is scored against other people.', id: 'Semua angka di sini adalah hitungan centangmu sendiri. Tidak ada yang diperkirakan, dan tidak ada yang dibandingkan dengan orang lain.' },
      chip: { en: 'In one study, a new daily action took a median of 66 days to feel automatic, and anywhere from 18 to 254 (Lally et al., 2010). The stages are markers, not promises.', id: 'Dalam satu penelitian, tindakan harian yang baru butuh median 66 hari sampai terasa otomatis, dengan rentang 18 sampai 254 hari (Lally dkk., 2010). Tahap-tahap di sini adalah penanda, bukan janji.' }, chipIcon: 'info',
      quote: { en: 'Capacity grows in the rest after effort, not in the effort alone. (Lesson 5.1)', id: 'Kapasitas bertumbuh saat istirahat setelah berusaha, bukan hanya saat berusaha. (Pelajaran 5.1)' },
      sign: SIGN
    });
    var main = el('div', 'ts-main');
    if (flash) { main.appendChild(el('div', 'tr-flash', esc(flash))); flash = null; }
    if (!all.length) {
      main.appendChild(SH.cta({ icon: 'seed', title: { en: 'Your trail starts with one tick', id: 'Jalurmu dimulai dari satu centang' }, text: { en: 'Choose a practice and tick it once. This page fills in from there.', id: 'Pilih satu latihan dan centang sekali. Halaman ini akan terisi dari situ.' },
        actions: [SH.btn({ en: 'Choose a practice', id: 'Pilih latihan' }, { icon: 'arrow', onClick: function () { go('practices'); } })] }));
      return SH.stage(hero, main);
    }
    /* totals */
    var total = 0, dayset = {}, best = 0;
    all.forEach(function (h) { for (var k in h.log) if (h.log[k]) { total++; dayset[k] = 1; } });
    hs.forEach(function (h) { best = Math.max(best, run(h)); });
    var d28 = { due: 0, kept: 0 }; hs.forEach(function (h) { var o = kept(h, shift(t, -27), t); d28.due += o.due; d28.kept += o.kept; });
    var est = s.done.filter(function (d) { return d.how === 'established'; }).length;
    main.appendChild(SH.stats([[total, { en: 'times practised', id: 'kali berlatih' }], [Object.keys(dayset).length, { en: 'days on the trail', id: 'hari di jalur' }],
      [d28.due ? Math.round(d28.kept / d28.due * 100) + '%' : '–', { en: 'kept, last 4 weeks', id: 'dijalankan, 4 minggu terakhir' }], [best, { en: 'longest current run', id: 'beruntun terpanjang saat ini' }], [est, { en: 'established', id: 'sudah jadi kebiasaan' }]]));

    /* twelve weeks, one square a day */
    var hc = SH.card({ kick: { en: 'Twelve weeks', id: 'Dua belas minggu' }, title: { en: 'One square for every day', id: 'Satu kotak untuk setiap hari' } });
    var grid = el('div', 'tr-heat'), start = shift(monday(t), -77);
    var lab = el('div', 'tr-heat-l'); [1, 2, 3, 4, 5, 6, 0].forEach(function (d, i) { lab.appendChild(el('span', null, i % 2 === 0 ? DOW[lang()][d] : '')); }); grid.appendChild(lab);
    for (var w = 0; w < 12; w++) {
      var col = el('div', 'tr-heat-c');
      for (var d = 0; d < 7; d++) {
        var k = shift(start, w * 7 + d), dueN = 0, keptN = 0;
        all.forEach(function (h) { if (h.to && k > h.to) return; if (!due(h, k)) return; dueN++; if (val(h, k)) keptN++; });
        var lvl = k > t ? 'f' : !dueN ? '0' : !keptN ? 'm' : keptN < dueN ? '1' : '2';
        var cell = el('i', 'h' + lvl + (k === t ? ' now' : ''));
        cell.title = dayShort(k) + (k > t ? '' : ': ' + (!dueN ? T('nothing scheduled', 'tidak ada jadwal') : keptN + ' / ' + dueN + ' ' + T('kept', 'dijalankan')));
        col.appendChild(cell);
      }
      grid.appendChild(col);
    }
    hc.appendChild(grid);
    var lg = el('div', 'tr-heat-k'); lg.innerHTML = '<span><i class="h2"></i>' + esc(T('all kept', 'semua dijalankan')) + '</span><span><i class="h1"></i>' + esc(T('some kept', 'sebagian dijalankan')) + '</span><span><i class="hm"></i>' + esc(T('missed', 'terlewat')) + '</span><span><i class="h0"></i>' + esc(T('nothing scheduled', 'tidak ada jadwal')) + '</span>';
    hc.appendChild(lg);
    main.appendChild(hc);

    /* each practice and its stage */
    if (hs.length) {
      var pc = SH.card({ kick: { en: 'Stage by stage', id: 'Tahap demi tahap' }, title: { en: 'Where each practice stands', id: 'Posisi tiap latihan' } });
      hs.forEach(function (h) {
        var st = stage(h), r = rate(h, 28), row = el('div', 'tr-prow');
        row.appendChild(el('div', 'tr-prow-t', '<b>' + esc(hName(h)) + '</b><span>' + esc(tx(st.name)) + ' · ' + esc(plural(st.reps, T('time', 'kali'), T('times', 'kali'))) + (r != null ? ' · ' + Math.round(r * 100) + '%' : '') + '</span>'));
        var track = el('div', 'tr-track'); var fill = el('i'); fill.style.width = st.all + '%'; track.appendChild(fill);
        STEPS[cadence(h)].forEach(function (n, i) { var m = el('span', 'tr-mark' + (st.reps >= n ? ' on' : '')); m.style.left = (n / st.goal * 100) + '%'; m.title = tx(STAGES[i + 2]) + ': ' + n; track.appendChild(m); });
        row.appendChild(track);
        pc.appendChild(row);
      });
      pc.appendChild(SH.note(esc(T('The marks are the stages: Finding the path, Steady pace, Well-worn trail, Second nature. A practice scheduled a few days a week reaches them in fewer repetitions.', 'Tanda-tanda itu adalah tahapnya: Menemukan jalur, Langkah mantap, Jalur yang terbentuk, Sudah jadi bagian dirimu. Latihan yang dijadwalkan beberapa hari seminggu mencapainya dengan pengulangan yang lebih sedikit.')), 'flag'));
      main.appendChild(pc);
    }

    /* baseline: first rating against the latest */
    main.appendChild(baselineCard(true));

    /* a summary to share with a mentor */
    main.appendChild(SH.cta({ icon: 'doc', title: { en: 'Share it with your mentor', id: 'Bagikan kepada mentormu' },
      text: { en: 'A plain-text summary of your practices, your consistency and your last review, copied to the clipboard. Nothing is sent anywhere.', id: 'Ringkasan berupa teks tentang latihanmu, konsistensimu, dan tinjauan terakhirmu, disalin ke papan klip. Tidak ada yang dikirim ke mana pun.' },
      actions: [SH.btn({ en: 'Copy my summary', id: 'Salin ringkasanku' }, { ghost: true, iconL: 'doc', onClick: function () { copySummary(); } })] }));
    return SH.stage(hero, main);
  }
  function summaryText() {
    var hs = mine(), s = trail(), L = [];
    L.push('The Map · The Trail · ' + dayLong(today()));
    if (audit().mission && audit().mission.text) L.push(T('Mission: ', 'Misi: ') + audit().mission.text);
    L.push('');
    hs.forEach(function (h) {
      var st = stage(h), r = rate(h, 28);
      L.push('• ' + hName(h) + (hLesson(h) ? ' (' + T('Lesson ', 'Pelajaran ') + hLesson(h) + ')' : ''));
      L.push('  ' + T('Cue: ', 'Pemicu: ') + hCue(h));
      L.push('  ' + tx(st.name) + ', ' + plural(st.reps, T('time', 'kali'), T('times', 'kali')) + (r != null ? ', ' + Math.round(r * 100) + '% ' + T('in the last 4 weeks', 'dalam 4 minggu terakhir') : '') + ', ' + T('run ', 'beruntun ') + run(h));
    });
    s.done.filter(function (d) { return d.how === 'established'; }).forEach(function (d) { L.push('✓ ' + tx(d.name) + ': ' + T('established', 'sudah jadi kebiasaan') + ' (' + (d.reps || 0) + ')'); });
    var r0 = s.reviews[0];
    if (r0) { L.push(''); L.push(T('Last review, ', 'Tinjauan terakhir, ') + dayShort(r0.day) + (r0.rate != null ? ': ' + r0.rate + '%' : '')); if (r0.good) L.push(T('Worked: ', 'Yang berhasil: ') + r0.good); if (r0.hard) L.push(T('In the way: ', 'Penghalang: ') + r0.hard); if (r0.adjust) L.push(T('Adjustment: ', 'Penyesuaian: ') + r0.adjust); }
    return L.join('\n');
  }
  function copySummary() {
    var txt = summaryText(), ok = function () { flash = T('Summary copied.', 'Ringkasan disalin.'); again(); };
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(ok, fallback); return; } } catch (e) {}
    fallback();
    function fallback() { var ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;left:-9999px'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); ok(); }
  }

  /* ═══ BASELINE (the Personal Audit) ═══ */
  function baselineDone() { var hb = audit().habits || {}; return baseline().length > 0 && baseline().every(function (b) { return hb[b[0]]; }); }
  function firstRating() { var a = audit(), h = (a.hist || [])[0]; return h && h.habits ? h : null; }
  function baselineCard(compact) {
    var a = audit(), hb = a.habits || {}, first = firstRating(), list = baseline();
    var c = SH.card({ kick: { en: 'Baseline', id: 'Titik awal' }, title: first && first.at && dk(new Date(first.at)) !== today() ? { en: 'Then and now', id: 'Dulu dan sekarang' } : { en: 'How true each habit is for you', id: 'Seberapa sesuai tiap kebiasaan dengan dirimu' } });
    var any = list.some(function (b) { return hb[b[0]]; });
    if (!any) {
      c.appendChild(SH.note(esc(T('Not rated yet. Ten statements, two minutes: the lowest rating tells the Trail where to start.', 'Belum dinilai. Sepuluh pernyataan, dua menit: nilai terendah memberi tahu The Trail dari mana harus mulai.')), 'target'));
    } else {
      list.forEach(function (b) {
        var now = hb[b[0]], was = first && first.habits[b[0]], row = el('div', 'tr-base');
        var txt = T(b[1], b[2]);
        row.appendChild(el('div', 'tr-base-t', '<b>' + esc(T('Lesson ', 'Pelajaran ') + b[3]) + '</b><span>' + esc(txt) + '</span>'));
        var dots = el('div', 'tr-dots');
        for (var i = 1; i <= 5; i++) dots.appendChild(el('i', (now && i <= now ? 'on' : '') + (was && i === was && was !== now ? ' was' : '')));
        row.appendChild(dots);
        var delta = now && was ? now - was : 0;
        row.appendChild(el('span', 'tr-delta' + (delta > 0 ? ' up' : delta < 0 ? ' dn' : ''), now ? (delta > 0 ? '+' + delta : delta < 0 ? String(delta) : now + ' / 5') : '–'));
        c.appendChild(row);
      });
      if (first && (a.hist || []).length > 1) c.appendChild(SH.note(esc(T('The outlined dot is your first rating, on ' + dayShort(dk(new Date(first.at))) + '. These are your own ratings, not a test score.', 'Titik bergaris adalah nilai pertamamu, pada ' + dayShort(dk(new Date(first.at))) + '. Ini penilaianmu sendiri, bukan skor tes.')), 'info'));
    }
    var age = a.ratedAt ? Math.floor((Date.now() - a.ratedAt) / 86400000) : null;
    var act = el('div', 'tr-act');
    act.appendChild(SH.btn(any ? { en: 'Rate again', id: 'Nilai ulang' } : { en: 'Rate my habits', id: 'Nilai kebiasaanku' }, { ghost: any, sm: true, iconL: 'refresh', onClick: function () { openAudit('habits'); } }));
    if (compact && any) act.appendChild(el('span', 'tr-age', esc(age == null ? '' : age >= 28 ? T('Last rated ' + age + ' days ago: time to rate again.', 'Terakhir dinilai ' + age + ' hari lalu: saatnya menilai ulang.') : T('Rate again every four weeks to see what has moved.', 'Nilai ulang setiap empat minggu untuk melihat apa yang berubah.'))));
    c.appendChild(act);
    return c;
  }
  function openAudit(mode) {
    if (!window.MT_MAP_AUDIT) return;
    var from = launchedFrom; launchedFrom = null; close();
    window.MT_MAP_AUDIT.open(mode, { onClose: function () { open('baseline', { lesson: from }); } });
    return;
    window.MT_MAP_AUDIT.open(mode, { onClose: function () { open('baseline'); } });
  }
  function rBaseline() {
    var a = audit(), m = a.mission || {};
    var hero = SH.hero({
      kicker: { en: 'The Trail · Baseline', id: 'The Trail · Titik awal' },
      title: { en: ['Know where', 'you start from.'], id: ['Ketahui dari mana', 'kamu berangkat.'] },
      sub: { en: 'The Personal Audit is the starting point of your trail: what you value, where you are heading, and how your habits stand today.', id: 'Audit Pribadi adalah titik berangkat jalurmu: apa yang kamu pegang, ke mana kamu menuju, dan bagaimana kebiasaanmu saat ini.' },
      chip: { en: 'Self-rated. Kept on this device and, when you are signed in, with your account. It is a working map in your own words, not a psychometric test.', id: 'Kamu menilainya sendiri. Hasilnya tersimpan di perangkat ini dan, saat kamu masuk, di akunmu. Ini peta kerja dengan kata-katamu sendiri, bukan tes psikologi.' }, chipIcon: 'lock',
      quote: { en: 'The audit only works at the honesty setting: kind to the person, ruthless about the data. (Lesson 1.3)', id: 'Audit ini hanya berguna kalau diisi dengan jujur: lembut kepada orangnya, tegas terhadap datanya. (Pelajaran 1.3)' },
      sign: SIGN
    });
    var main = el('div', 'ts-main');
    /* direction */
    var dc = SH.card({ kick: { en: 'Direction', id: 'Arah' }, title: { en: 'Why you walk this trail', id: 'Alasanmu menempuh jalur ini' } });
    [['text', 'compass', T('Mission', 'Misi')], ['outcome', 'flag', T('3-year outcome', 'Hasil 3 tahun')]].forEach(function (f) {
      var li = el('div', 'ts-li'); li.appendChild(SH.svg(f[1]));
      li.appendChild(el('div', null, '<b>' + esc(f[2]) + ':</b> ' + (m[f[0]] ? esc(m[f[0]]) : '<i>' + esc(T('not written yet', 'belum ditulis')) + '</i>')));
      dc.appendChild(li);
    });
    var vals = (a.values || []).length;
    if (vals) dc.appendChild(SH.note(esc(T(vals + ' values chosen, in your order. Your mission sentence shows on the Today tab every day.', vals + ' nilai sudah dipilih, sesuai urutanmu. Kalimat misimu tampil di tab Hari ini setiap hari.')), 'heart'));
    var da = el('div', 'tr-act');
    da.appendChild(SH.btn(m.text ? { en: 'Revise my direction', id: 'Revisi arahku' } : { en: 'Write my mission', id: 'Tulis misiku' }, { ghost: !!m.text, sm: true, iconL: 'pen', onClick: function () { openAudit('mission'); } }));
    dc.appendChild(da); main.appendChild(dc);
    main.appendChild(baselineCard(false));
    /* what the lowest rating points to */
    var rec = recommend(3).filter(function (r) { return r.p.base; });
    if (baselineDone() && rec.length) {
      main.appendChild(SH.hd({ en: 'From baseline to practice', id: 'Dari titik awal ke latihan' }, { en: 'What your ratings point to', id: 'Yang ditunjukkan oleh penilaianmu' }));
      var g = el('div', 'ts-tiles tr-tiles');
      rec.forEach(function (r) { g.appendChild(SH.tile({ icon: r.p.icon, title: r.p.name, hint: T('Lesson ', 'Pelajaran ') + r.p.lesson + ' · ' + tx(r.why), onPick: function () { openKey = r.p.key; design = mine().length < MAX ? { key: r.p.key } : null; tab = 'practices'; render(); } })); });
      main.appendChild(g);
    }
    main.appendChild(SH.cta({ icon: 'heart', title: { en: 'The full Personal Audit', id: 'Audit Pribadi selengkapnya' },
      text: { en: 'Values in order, an energy map, strengths with evidence, the habit ratings and your mission, with a report in your own words.', id: 'Urutan nilai, peta energi, kekuatan beserta buktinya, penilaian kebiasaan, dan misimu, dengan laporan dalam kata-katamu sendiri.' },
      actions: [SH.btn({ en: 'Open the audit', id: 'Buka audit' }, { ghost: true, icon: 'arrow', onClick: function () { openAudit('home'); } }), SH.btn({ en: 'View my report', id: 'Lihat laporanku' }, { quiet: true, onClick: function () { openAudit('report'); } })] }));
    return SH.stage(hero, main);
  }

  /* ─── open / close ─── */
  function open(mode, opts) {
    build();
    opts = opts || {};
    launchedFrom = opts.lesson || null;
    design = null; flash = null;
    if (opts.practice && BY[opts.practice]) {
      tab = 'practices'; openKey = opts.practice; modFilter = BY[opts.practice].mod;
      var on = mine().some(function (h) { return h.key === 'map:' + opts.practice; });
      if (on) tab = 'today'; else if (mine().length < MAX) design = { key: opts.practice };
    } else tab = TABS.some(function (t) { return t[0] === mode; }) ? mode : 'today';
    shell.open(); render();
  }
  function close() {
    if (shell) shell.close();
    announce();
    /* opened from inside a lesson: closing brings the member back to it */
    var back = launchedFrom; launchedFrom = null;
    if (back && window.MT_LMS_PLAYER) window.MT_LMS_PLAYER.open(back);
  }

  /* language switch while the tool is open */
  document.querySelectorAll('.ctl button, button[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () { setTimeout(function () { if (shell && shell.isOpen()) again(); }, 60); });
  });
  /* progress arriving from another device */
  window.addEventListener('mt:progress', function (e) { if (shell && shell.isOpen() && e.detail && e.detail.type === 'applied' && !document.querySelector('.tr input:focus, .tr textarea:focus')) again(); });

  window.MT_MAP_TRAIL_TOOL = { open: open, close: close, isOpen: function () { return !!(shell && shell.isOpen()); }, summary: summaryText };
})();
