/**
 * THE COMPASS — EVIDENCE AND SCORING
 * ----------------------------------
 * Six Compass Points, each built from what the member has shown, not only from lessons finished:
 *
 *   point                 evidence (results)                          practice (recent activity)               learning (lessons)
 *   Career Intelligence   Map audit, a set destination               journal, goal milestones                  The Map
 *   Profile Strength      ATS Check results, CV/letter/LinkedIn      ATS checks, tailored applications          The Pack (not M7)
 *   Assessment Readiness  Test Lab accuracy (timed sets count 2x)    Test Lab sets, error log cleared           Pack M7, Map M3
 *   Interview Readiness   Rope simulation scores                     simulations, debriefs, real interviews     The Rope
 *   Network Capital       conversations held, referrals              outreach logged, people reached            Pack M2, Route M6, Map M5
 *   Career Mindset        setback debriefs, Route diagnostic/plan    habit consistency, steady activity         The Route
 *
 * Rules the member can read on every card:
 *   - every number comes from a tool the member used; nothing is self-scored or fixed;
 *   - results are recent: evidence counts for 120–180 days, practice for 30 days, so a score moves both ways;
 *   - a point with nothing measured yet shows "not measured yet" and the step that measures it, never a zero;
 *   - Career Readiness is the average of the measured points, shown once three are measured (a baseline first).
 * Sources (all synced with the account by js/mt-progress.js): tl_* (Test Lab), mt_pack_ats, mt_pack_studio,
 * mt_pack_apps, mt_rope_sim_history, mt_map_audit, mt_route_plan, mt-lms-mods:<slug>, compass_* (this product).
 * Reads go through the page's getLS, so the demo reads its own sample data and never the member's.
 */
(function () {
  'use strict';
  var DAY = 86400000;
  var A = null;   /* page api: L, lang, getLS, setLS, isDemoMode, getApplications, modDone, modulesDone */

  function P(en, id) { return { en: en, id: id }; }
  function T(p) { return A ? A.L(p.en, p.id) : p.en; }
  function J(k, d) { try { var v = JSON.parse(A.getLS(k, 'null')); return v == null ? d : v; } catch (e) { return d; } }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function cap(n, m) { return Math.max(0, Math.min(m, n)); }
  function ago(t) { var x = typeof t === 'number' ? t : Date.parse(t); return isNaN(x) ? Infinity : (Date.now() - x) / DAY; }
  function filled(o, keys) { var n = 0; keys.forEach(function (k) { var v = o && o[k]; if (Array.isArray(v) ? v.some(function (x) { return x && String(typeof x === 'object' ? JSON.stringify(x) : x).replace(/[{}"\[\]:,]/g, '').trim(); }) : v && String(v).trim()) n++; }); return n; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ─── readers: one per tool, each returns plain numbers ─── */
  function testLab() {
    var at = arr(J('tl_attempts', [])).filter(function (a) { return a && !a.walkthrough && a.total > 0 && ago(a.ts) <= 120; });
    var recent = at.slice(-10), wsum = 0, asum = 0, answered = 0;
    recent.forEach(function (a) {
      var w = (a.timed || a.mode === 'mock' || a.mode === 'cat' || a.mode === 'timed') ? 2 : 1;
      wsum += w; asum += w * Math.max(0, Math.min(1, a.score / a.total));
      answered += (a.items && a.items.length) || a.total;
    });
    var last = at[at.length - 1] || null;
    var log = arr(J('tl_errorlog', []));
    return {
      n: at.length, acc: wsum ? asum / wsum : null, answered: answered,
      month: at.filter(function (a) { return ago(a.ts) <= 30; }).length,
      cleared: log.filter(function (e) { return e && e.cleared; }).length,
      krae: arr(J('tl_kraepelin', [])).filter(function (r) { return r && ago(r.ts || r.at || r.date || 0) <= 60; }).length,
      last: last ? { label: last.label || '', pct: Math.round(last.score / last.total * 100), ts: last.ts } : null
    };
  }
  function atsPct(h) {
    var req = h.req || [0, 0, 0], kw = h.kw || [0, 0], bl = h.bullets || [0, 0];
    var r = req[2] ? (req[0] + 0.5 * (req[1] || 0)) / req[2] : null, k = kw[1] ? kw[0] / kw[1] : null, b = bl[1] ? bl[0] / bl[1] : null;
    var parts = [[r, .45], [k, .30], [b, .25]].filter(function (p) { return p[0] != null; });
    var w = parts.reduce(function (s, p) { return s + p[1]; }, 0);
    return w ? Math.round(parts.reduce(function (s, p) { return s + p[0] * p[1]; }, 0) / w * 100) : null;
  }
  function ats() {
    var h = arr(J('mt_pack_ats', [])).filter(function (x) { return x && ago(x.at) <= 180; }).map(function (x) { return { x: x, pct: atsPct(x) }; }).filter(function (o) { return o.pct != null; });
    var best = h.map(function (o) { return o.pct; }).sort(function (a, b) { return b - a; });
    var last = h[h.length - 1];
    return { n: h.length, top: best.length ? (best[0] + (best[1] != null ? best[1] : best[0])) / 2 : null, recent: h.filter(function (o) { return ago(o.x.at) <= 60; }).length,
      last: last ? { pct: last.pct, role: last.x.role || '', company: last.x.company || '', at: last.x.at } : null };
  }
  function studio() {
    var s = J('mt_pack_studio', {}) || {};
    return { cv: filled(s.cv, ['name', 'summ', 'skills', 'exp', 'edu', 'org']) >= 2, letter: filled(s.letter, ['role', 'hook', 'ev1', 'ev2', 'close', 'comp']) >= 2,
      linkedin: filled(s.linkedin, ['head', 'about', 'bullets', 'role']) >= 2, fgd: arr(s.fgd && s.fgd.attempts).length };
  }
  function packApps() { return arr(J('mt_pack_apps', [])); }
  function rope() {
    var h = arr(J('mt_rope_sim_history', [])).filter(function (s) { return s && ago(s.at) <= 120; });
    var scored = h.filter(function (s) { return typeof s.overall === 'number' || typeof s.content === 'number'; });
    var r5 = scored.slice(-5);
    var ov = function (s) { return typeof s.overall === 'number' ? s.overall : Math.round(((s.content || 0) + (s.structure || 0) + (s.comm || 0)) / 3); };
    var mean = r5.length ? r5.reduce(function (t, s) { return t + ov(s); }, 0) / r5.length : null;
    var dims = { content: 0, structure: 0, comm: 0 };
    r5.forEach(function (s) { Object.keys(dims).forEach(function (k) { dims[k] += (s[k] || 0) / r5.length; }); });
    var last = scored[scored.length - 1];
    return { n: scored.length, mean: mean, answers: r5.reduce(function (t, s) { return t + (s.n || 1); }, 0), month: h.filter(function (s) { return ago(s.at) <= 30; }).length,
      dims: dims, last: last ? { score: ov(last), at: last.at } : null };
  }
  function people() {
    var log = arr(J('compass_network', []));
    var y = log.filter(function (e) { return ago(e.date) <= 180; });
    var names = {}; y.forEach(function (e) { if (e.who) names[String(e.who).toLowerCase().trim()] = 1; });
    return { all: log, talks: y.filter(function (e) { return e.outcome === 'talk' || e.outcome === 'referral'; }).length,
      refs: y.filter(function (e) { return e.outcome === 'referral'; }).length, month: log.filter(function (e) { return ago(e.date) <= 30; }).length, people: Object.keys(names).length };
  }
  function audit() {
    var a = J('mt_map_audit', null) || {};
    var energy = Object.keys(a.energy || {}).filter(function (k) { return a.energy[k]; }).length;
    return { values: arr(a.values).length, energy: energy, strengths: arr(a.strengths).filter(function (s) { return s && s.name; }).length,
      mission: !!(a.mission && (a.mission.text || a.mission.outcome)) };
  }
  function routePlan() {
    var r = J('mt_route_plan', null) || {};
    var diag = r.diag || {}, answered = Object.keys(diag.scores || {}).filter(function (k) { return diag.scores[k]; }).length;
    var pl = r.plan || {}, wk = 0;
    Object.keys(pl.wk || {}).forEach(function (w) { wk += arr(pl.wk[w]).length; });
    return { diag: answered, goal: !!(pl.objective || pl.goal), krs: arr(pl.krs).filter(function (k) { return k && (k.what || k.t || k.metric || k.target); }).length, wins: arr(r.wins).length, actions: wk };
  }
  function habits() {
    var hs = arr(J('compass_habits', [])), due = 0, done = 0;
    for (var i = 1; i <= 28; i++) {
      var d = new Date(Date.now() - i * DAY), ds = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2), wd = d.getDay();   /* the member's own calendar day, as the ticks are keyed */
      hs.forEach(function (h) { if (!h || (h.created && h.created > ds)) return; if (arr(h.days).length && h.days.indexOf(wd) < 0) return; due++; if (h.log && h.log[ds]) done++; });
    }
    return { n: hs.length, rate: due ? done / due : null };
  }

  /* ─── the six points ─── */
  var NAMES = {
    careerIntelligence: P('Career Intelligence', 'Kecerdasan Karier'),
    profileStrength: P('Profile Strength', 'Kekuatan Profil'),
    assessmentReadiness: P('Assessment Readiness', 'Kesiapan Tes'),
    interviewReadiness: P('Interview Readiness', 'Kesiapan Wawancara'),
    networkCapital: P('Network Capital', 'Modal Jaringan'),
    careerMindset: P('Career Mindset', 'Pola Pikir Karier')
  };
  var ORDER = ['careerIntelligence', 'profileStrength', 'assessmentReadiness', 'interviewReadiness', 'networkCapital', 'careerMindset'];
  var PART = { evidence: P('Results', 'Hasil'), practice: P('Practice', 'Latihan'), learning: P('Lessons', 'Pelajaran') };

  function point(key, parts, lines, next, firstStep) {
    var score = Math.round(parts.evidence[0] + parts.practice[0] + parts.learning[0]);
    var measured = parts.evidence[0] > 0 || parts.practice[0] > 0 || parts.learning[0] > 0;
    return { key: key, name: NAMES[key], score: Math.min(100, score), measured: measured,
      parts: ['evidence', 'practice', 'learning'].map(function (k) { return { k: k, label: PART[k], v: Math.round(parts[k][0]), max: parts[k][1] }; }),
      lines: lines.filter(Boolean), next: next, first: firstStep };
  }

  function compute(api) {
    A = api;
    var apps = A.getApplications();
    var md = function (prod, i) { return A.modDone(prod, i) ? 1 : 0; };
    var count = function (prod, list) { return list.reduce(function (t, i) { return t + md(prod, i); }, 0); };
    var tl = testLab(), at = ats(), st = studio(), rp = rope(), pp = people(), au = audit(), ro = routePlan(), hb = habits(), pk = packApps();
    var nav = J('compass_nav_profile', null), goals = arr(J('compass_goals', [])), journal = arr(J('compass_journal', []));
    var map = A.modulesDone('aladin_progress', 6), pack = A.modulesDone('maverick_progress', 9), ropeM = A.modulesDone('nexus_progress', 11), route = A.modulesDone('horizon_progress', 9);
    var dest = !!((nav && (nav.target || nav.objective)) || ro.goal || goals.length);
    var debriefs = apps.reduce(function (n, a) { return n + arr(a.interviewDebriefs).length; }, 0);
    var rejDeb = apps.filter(function (a) { return a.rejectionDebrief; }).length;
    var recentApps = apps.filter(function (a) { return a.stage >= 2 && ago(a.applicationDate) <= 30; }).length;
    var realIv = apps.filter(function (a) { return a.stage >= 7 && a.stage <= 13 && a.status !== 'withdrawn'; }).length;
    var refApps = pk.filter(function (x) { return x.source === 'referral'; }).length;
    var tailored = pk.filter(function (x) { return x.fit; }).length + apps.filter(function (a) { return a.cvVersion; }).length;
    var msDone = goals.reduce(function (t, g) { return t + arr(g.milestones).filter(function (m) { return m.done; }).length; }, 0);
    var tool = function (href) { return { href: href }; };
    var pts = {};

    /* Career Intelligence */
    var ciE = cap(au.values * 4, 12) + cap(au.energy * 2.5, 10) + cap(au.strengths * 4, 12) + (au.mission ? 11 : 0) + (dest ? 10 : 0);
    pts.careerIntelligence = point('careerIntelligence',
      { evidence: [ciE, 55], practice: [cap(journal.filter(function (j) { return ago(j.date) <= 60; }).length * 4, 12) + cap(msDone * 2, 8), 20], learning: [map / 6 * 25, 25] },
      [au.values || au.strengths || au.energy ? P('Map audit: ' + au.values + ' values, ' + au.strengths + ' strengths, ' + au.energy + ' activities rated' + (au.mission ? ', mission written' : ''), 'Audit The Map: ' + au.values + ' nilai, ' + au.strengths + ' kekuatan, ' + au.energy + ' aktivitas dinilai' + (au.mission ? ', misi ditulis' : '')) : null,
       dest ? P('Destination set', 'Tujuan sudah ditetapkan') : null,
       P('The Map: ' + map + '/6 modules', 'The Map: ' + map + '/6 modul')],
      !au.values && !au.strengths ? { t: P('Run the Map self-audit (15 min)', 'Kerjakan audit diri The Map (15 menit)'), href: '/products/the-map/?tool=audit' }
        : !dest ? { t: P('Set your destination (5 min)', 'Tetapkan tujuanmu (5 menit)'), tab: 'navigator' }
        : map < 6 ? { t: P('Finish The Map Module ' + (map + 1), 'Selesaikan The Map Modul ' + (map + 1)), href: '/products/the-map/?context=compass' }
        : { t: P('Write this week’s journal entry', 'Tulis jurnal minggu ini'), tab: 'discovery' },
      P('Set your destination or run the Map self-audit', 'Tetapkan tujuan atau kerjakan audit diri The Map'));

    /* Profile Strength */
    var docs = (st.cv ? 5 : 0) + (st.letter ? 3 : 0) + (st.linkedin ? 2 : 0);
    pts.profileStrength = point('profileStrength',
      { evidence: [(at.top != null ? at.top / 100 * 45 : 0) + docs, 55], practice: [cap(at.recent * 4, 12) + cap(tailored * 2, 8), 20], learning: [count('maverick', [1, 2, 3, 4, 5, 6, 8, 9]) / 8 * 25, 25] },
      [at.n ? P('ATS Check: best match ' + Math.round(at.top) + '% across ' + at.n + ' check' + (at.n > 1 ? 's' : ''), 'Cek ATS: kecocokan terbaik ' + Math.round(at.top) + '% dari ' + at.n + ' pengecekan') : null,
       docs ? P('Studio drafts: ' + [st.cv ? 'CV' : '', st.letter ? 'cover letter' : '', st.linkedin ? 'LinkedIn' : ''].filter(Boolean).join(', '), 'Draf di Studio: ' + [st.cv ? 'CV' : '', st.letter ? 'surat lamaran' : '', st.linkedin ? 'LinkedIn' : ''].filter(Boolean).join(', ')) : null,
       P('The Pack: ' + pack + '/9 modules', 'The Pack: ' + pack + '/9 modul')],
      !at.n ? { t: P('Check your CV against one real job ad (5 min)', 'Cek CV-mu terhadap satu lowongan sungguhan (5 menit)'), href: '/products/the-pack/?tool=gym&mode=ats' }
        : at.top < 70 ? { t: P('Close the gaps from your last ATS check, then re-check', 'Tutup celah dari cek ATS terakhirmu, lalu cek ulang'), href: '/products/the-pack/?tool=gym&mode=ats' }
        : !st.cv ? { t: P('Build your CV in the Application Studio', 'Susun CV-mu di Studio Lamaran'), href: '/products/the-pack/?tool=studio' }
        : { t: P('Run an ATS check for your next target role', 'Jalankan cek ATS untuk lowongan incaranmu berikutnya'), href: '/products/the-pack/?tool=gym&mode=ats' },
      P('Run one ATS check on your CV', 'Jalankan satu cek ATS untuk CV-mu'));

    /* Assessment Readiness */
    var conf = cap(tl.answered / 30, 1);
    pts.assessmentReadiness = point('assessmentReadiness',
      { evidence: [tl.acc != null ? tl.acc * 60 * conf : 0, 60], practice: [cap(tl.month * 3, 12) + cap(tl.cleared, 4) + (tl.krae ? 4 : 0), 20], learning: [md('maverick', 7) * 12 + md('aladin', 3) * 8, 20] },
      [tl.n ? P('Test Lab: ' + Math.round(tl.acc * 100) + '% accuracy over the last ' + Math.min(10, tl.n) + ' set' + (tl.n > 1 ? 's' : '') + ' (timed sets count double)' + (conf < 1 ? '; more answers make this firmer' : ''), 'Test Lab: akurasi ' + Math.round(tl.acc * 100) + '% dari ' + Math.min(10, tl.n) + ' set terakhir (set berbatas waktu dihitung dua kali)' + (conf < 1 ? '; makin banyak jawaban, makin mantap angkanya' : '')) : null,
       tl.cleared ? P(tl.cleared + ' missed questions cleared from the error log', tl.cleared + ' soal yang salah sudah tuntas di catatan kesalahan') : null,
       P('Lessons: Pack M7 ' + (md('maverick', 7) ? 'done' : 'not yet') + ', Map M3 ' + (md('aladin', 3) ? 'done' : 'not yet'), 'Pelajaran: Pack M7 ' + (md('maverick', 7) ? 'selesai' : 'belum') + ', Map M3 ' + (md('aladin', 3) ? 'selesai' : 'belum'))],
      !tl.n ? { t: P('Take the Test Lab diagnostic (about 25 min)', 'Kerjakan diagnostik Test Lab (sekitar 25 menit)'), href: '/products/the-pack/?tool=testlab&mode=diagnostic:mixed40' }
        : tl.acc < .6 ? { t: P('Drill your weakest test type in the Test Lab', 'Latih jenis tes terlemahmu di Test Lab'), href: '/products/the-pack/?tool=testlab&mode=home' }
        : { t: P('Run one timed set this week', 'Kerjakan satu set berbatas waktu minggu ini'), href: '/products/the-pack/?tool=testlab&mode=home' },
      P('Take the Test Lab diagnostic', 'Kerjakan diagnostik Test Lab'));

    /* Interview Readiness */
    var rconf = cap(rp.answers / 6, 1);
    var weakest = rp.n ? Object.keys(rp.dims).sort(function (a, b) { return rp.dims[a] - rp.dims[b]; })[0] : null;
    var DIMN = { content: P('content', 'isi jawaban'), structure: P('structure', 'struktur'), comm: P('delivery', 'cara menyampaikan') };
    pts.interviewReadiness = point('interviewReadiness',
      { evidence: [rp.mean != null ? rp.mean / 100 * 55 * rconf : 0, 55], practice: [cap(rp.month * 3, 9) + cap(debriefs * 2, 6) + cap(realIv * 2.5, 5), 20], learning: [ropeM / 11 * 25, 25] },
      [rp.n ? P('Rope simulations: average ' + Math.round(rp.mean) + '/100 over the last ' + Math.min(5, rp.n) + ' session' + (rp.n > 1 ? 's' : ''), 'Simulasi The Rope: rata-rata ' + Math.round(rp.mean) + '/100 dari ' + Math.min(5, rp.n) + ' sesi terakhir') : null,
       debriefs || realIv ? P(realIv + ' real interview stage' + (realIv === 1 ? '' : 's') + ' reached, ' + debriefs + ' debrief' + (debriefs === 1 ? '' : 's'), realIv + ' tahap wawancara sungguhan, ' + debriefs + ' debrief') : null,
       P('The Rope: ' + ropeM + '/11 modules', 'The Rope: ' + ropeM + '/11 modul')],
      !rp.n ? { t: P('Run one 10-minute mock interview in The Rope', 'Lakukan satu simulasi wawancara 10 menit di The Rope'), href: '/products/the-rope/?context=compass' }
        : { t: P('Practise ' + DIMN[weakest].en + ', your lowest area, in one more simulation', 'Latih ' + DIMN[weakest].id + ', area terlemahmu, di satu simulasi lagi'), href: '/products/the-rope/?context=compass' },
      P('Run one mock interview in The Rope', 'Lakukan satu simulasi wawancara di The Rope'));

    /* Network Capital */
    var refs = pp.refs + refApps;
    pts.networkCapital = point('networkCapital',
      { evidence: [cap(pp.talks * 6, 30) + cap(refs * 10, 20), 50], practice: [cap(pp.month * 3, 15) + cap(pp.people * 2, 10), 25], learning: [md('maverick', 2) * 10 + md('horizon', 6) * 10 + md('aladin', 5) * 5, 25] },
      [pp.all.length ? P(pp.talks + ' conversation' + (pp.talks === 1 ? '' : 's') + ' with ' + pp.people + ' ' + (pp.people === 1 ? 'person' : 'people') + ' in six months', pp.talks + ' percakapan dengan ' + pp.people + ' orang dalam enam bulan') : null,
       refs ? P(refs + ' referral' + (refs === 1 ? '' : 's') + (refApps ? ' (incl. tracker applications sourced by referral)' : ''), refs + ' rujukan' + (refApps ? ' (termasuk lamaran di pelacak yang bersumber dari rujukan)' : '')) : null,
       P('Lessons: Pack M2, Route M6, Map M5', 'Pelajaran: Pack M2, Route M6, Map M5')],
      { t: P('Log a conversation with a mentor, alumnus or recruiter', 'Catat satu percakapan dengan mentor, alumni, atau perekrut'), action: 'network' },
      P('Log one conversation', 'Catat satu percakapan'));

    /* Career Mindset */
    var cmE = cap(rejDeb * 5, 15) + (ro.diag >= 6 ? 10 : ro.diag * 1.5) + (ro.goal ? 5 : 0) + (ro.krs ? 5 : 0) + cap(ro.wins * 2, 10);
    pts.careerMindset = point('careerMindset',
      { evidence: [cmE, 45], practice: [(hb.rate != null ? hb.rate * 20 : 0) + cap(recentApps * 3 + ro.actions * 2, 15), 35], learning: [route / 9 * 20, 20] },
      [hb.rate != null ? P('Habits kept: ' + Math.round(hb.rate * 100) + '% of planned days in four weeks', 'Kebiasaan terjaga: ' + Math.round(hb.rate * 100) + '% dari hari yang direncanakan dalam empat minggu') : null,
       rejDeb ? P(rejDeb + ' setback debrief' + (rejDeb === 1 ? '' : 's') + ' written', rejDeb + ' debrief kegagalan ditulis') : null,
       ro.diag || ro.goal || ro.wins ? P('The Route: diagnostic ' + ro.diag + ' answers, ' + ro.wins + ' wins logged' + (ro.goal ? ', 90-day plan set' : ''), 'The Route: diagnostik ' + ro.diag + ' jawaban, ' + ro.wins + ' capaian tercatat' + (ro.goal ? ', rencana 90 hari ada' : '')) : null,
       P('The Route: ' + route + '/9 modules', 'The Route: ' + route + '/9 modul')],
      !hb.n ? { t: P('Set one weekly habit you can keep', 'Pasang satu kebiasaan mingguan yang sanggup kamu jaga'), tab: 'habits' }
        : apps.some(function (a) { return a.status === 'rejected' && !a.rejectionDebrief; }) ? { t: P('Write a short debrief for a closed application', 'Tulis debrief singkat untuk lamaran yang ditutup'), tab: 'course-plotter' }
        : ro.diag < 6 ? { t: P('Take The Route readiness diagnostic', 'Kerjakan diagnostik kesiapan The Route'), href: '/products/the-route/?tool=plan' }
        : { t: P('Log this week’s win', 'Catat capaian minggu ini'), href: '/products/the-route/?tool=plan' },
      P('Set one weekly habit', 'Pasang satu kebiasaan mingguan'));

    var list = ORDER.map(function (k) { return pts[k]; });
    var measured = list.filter(function (p) { return p.measured; });
    var overall = measured.length ? Math.round(measured.reduce(function (t, p) { return t + p.score; }, 0) / measured.length) : 0;
    var out = { points: list, measuredCount: measured.length, baseline: measured.length < 3, overall: overall,
      aladinDone: map, mavDone: pack, nexusDone: ropeM, horizonDone: route, debriefsAll: debriefs, rejectionDebriefs: rejDeb, recentCount: recentApps,
      tools: { testLab: tl, ats: at, studio: st, rope: rp, people: pp, packApps: pk.length } };
    list.forEach(function (p) { out[p.key] = p.score; });
    return out;
  }

  /* ─── the conversation log (Network Capital's own input) ─── */
  var TYPES = [['mentor', P('Mentor', 'Mentor')], ['alumni', P('Alumnus / senior', 'Alumni / kakak tingkat')], ['recruiter', P('Recruiter / HR', 'Perekrut / HR')], ['peer', P('Peer', 'Rekan')], ['manager', P('Manager / sponsor', 'Atasan / sponsor')], ['other', P('Other', 'Lainnya')]];
  var OUTCOMES = [['sent', P('Message sent, no reply yet', 'Pesan terkirim, belum dibalas')], ['talk', P('We talked', 'Sudah ngobrol')], ['referral', P('Referral or introduction offered', 'Ditawari rujukan atau perkenalan')]];
  function openNetwork(onSave) {
    var v = document.getElementById('cevNetModal');
    if (v) v.remove();
    var today = new Date().toISOString().slice(0, 10);
    v = document.createElement('div'); v.className = 'veil show'; v.id = 'cevNetModal'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-labelledby', 'cevNetTitle');
    var log = arr(J('compass_network', [])).slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    var opt = function (list) { return list.map(function (o) { return '<option value="' + o[0] + '">' + esc(T(o[1])) + '</option>'; }).join(''); };
    v.innerHTML = '<div class="modal-card" style="max-width:540px"><div class="modal-head"><h3 id="cevNetTitle">' + esc(T(P('Log a conversation', 'Catat percakapan'))) + '</h3><button class="modal-x" type="button" data-x aria-label="' + esc(T(P('Close', 'Tutup'))) + '">✕</button></div>' +
      '<form id="cevNetForm" novalidate><p class="cev-note">' + esc(T(P('Network Capital counts the people you actually reach: a message sent, a conversation held, a referral offered. Names stay in your account.', 'Modal Jaringan menghitung orang yang benar-benar kamu hubungi: pesan terkirim, percakapan yang terjadi, rujukan yang ditawarkan. Nama-nama ini hanya tersimpan di akunmu.'))) + '</p>' +
      '<div class="f-grid"><div class="f-field"><label for="cevWho">' + esc(T(P('Who', 'Siapa'))) + '</label><input id="cevWho" maxlength="80" required placeholder="' + esc(T(P('e.g. Kak Sarah, HRBP at Unilever', 'mis. Kak Sarah, HRBP di Unilever'))) + '"></div>' +
      '<div class="f-field"><label for="cevType">' + esc(T(P('Relationship', 'Hubungan'))) + '</label><select id="cevType">' + opt(TYPES) + '</select></div>' +
      '<div class="f-field"><label for="cevDate">' + esc(T(P('Date', 'Tanggal'))) + '</label><input id="cevDate" type="date" value="' + today + '" max="' + today + '"></div>' +
      '<div class="f-field"><label for="cevOut">' + esc(T(P('What happened', 'Hasilnya'))) + '</label><select id="cevOut">' + opt(OUTCOMES) + '</select></div>' +
      '<div class="f-field full"><label for="cevNote">' + esc(T(P('Follow-up (optional)', 'Tindak lanjut (opsional)'))) + '</label><input id="cevNote" maxlength="140" placeholder="' + esc(T(P('e.g. Send my CV by Friday', 'mis. Kirim CV-ku paling lambat Jumat'))) + '"></div></div>' +
      '<div class="modal-foot"><button type="button" class="btn-plain" data-x>' + esc(T(P('Cancel', 'Batal'))) + '</button><button type="submit" class="btn-gold">' + esc(T(P('Save', 'Simpan'))) + '</button></div></form>' +
      (log.length ? '<div class="cev-log"><h4>' + esc(T(P('Recent', 'Terbaru'))) + '</h4>' + log.slice(0, 6).map(function (e) {
        var o = OUTCOMES.filter(function (x) { return x[0] === e.outcome; })[0];
        return '<div class="cev-row"><span>' + esc(e.date) + '</span><b>' + esc(e.who) + '</b><em>' + esc(o ? T(o[1]) : '') + '</em><button type="button" class="cev-del" data-del="' + esc(e.id) + '" aria-label="' + esc(T(P('Remove', 'Hapus'))) + '">✕</button></div>';
      }).join('') + '</div>' : '') + '</div>';
    document.body.appendChild(v);
    var close = function () { v.remove(); };
    v.querySelectorAll('[data-x]').forEach(function (b) { b.addEventListener('click', close); });
    v.addEventListener('click', function (e) { if (e.target === v) close(); });
    v.querySelectorAll('[data-del]').forEach(function (b) { b.addEventListener('click', function () {
      A.setLS('compass_network', JSON.stringify(arr(J('compass_network', [])).filter(function (e) { return e.id !== b.dataset.del; }))); close(); if (onSave) onSave(); openNetwork(onSave);
    }); });
    v.querySelector('form').addEventListener('submit', function (e) {
      e.preventDefault();
      var who = v.querySelector('#cevWho').value.trim();
      if (!who) { v.querySelector('#cevWho').focus(); return; }
      var d = v.querySelector('#cevDate').value || today;
      var l2 = arr(J('compass_network', []));
      l2.push({ id: Date.now().toString(36), who: who.slice(0, 80), type: v.querySelector('#cevType').value, date: d > today ? today : d, outcome: v.querySelector('#cevOut').value, note: v.querySelector('#cevNote').value.trim().slice(0, 140) });
      A.setLS('compass_network', JSON.stringify(l2.slice(-200)));
      close(); if (onSave) onSave();
    });
    setTimeout(function () { var w = v.querySelector('#cevWho'); if (w) w.focus(); }, 30);
  }

  /* ─── the evidence panel: what each tool has shown, and where to add more ─── */
  function fmtDate(t) { try { return new Date(t).toLocaleDateString(A.lang() === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short' }); } catch (e) { return ''; } }
  function panel(sc) {
    var t = sc.tools, cards = [
      { ic: 'M4 5h16v14H4zM8 9h8M8 13h5', name: P('Test Lab', 'Test Lab'), prod: 'The Pack', href: '/products/the-pack/?tool=testlab&mode=home',
        v: t.testLab.n ? Math.round(t.testLab.acc * 100) + '%' : '–',
        s: t.testLab.n ? P(t.testLab.n + ' set' + (t.testLab.n === 1 ? '' : 's') + ' in 120 days' + (t.testLab.last ? ' · last ' + t.testLab.last.pct + '% on ' + fmtDate(t.testLab.last.ts) : ''), t.testLab.n + ' set dalam 120 hari' + (t.testLab.last ? ' · terakhir ' + t.testLab.last.pct + '% pada ' + fmtDate(t.testLab.last.ts) : '')) : P('No sets yet. The diagnostic sets your baseline.', 'Belum ada set. Diagnostik menjadi titik awalmu.'),
        feeds: P('Assessment Readiness', 'Kesiapan Tes') },
      { ic: 'M6 3h9l3 3v15H6zM9 12l2 2 4-4', name: P('ATS Check', 'Cek ATS'), prod: 'The Pack', href: '/products/the-pack/?tool=gym&mode=ats',
        v: t.ats.n ? Math.round(t.ats.top) + '%' : '–',
        s: t.ats.last ? P('Last: ' + t.ats.last.pct + '% match' + (t.ats.last.role ? ' for ' + t.ats.last.role : '') + ' · ' + fmtDate(t.ats.last.at), 'Terakhir: kecocokan ' + t.ats.last.pct + '%' + (t.ats.last.role ? ' untuk ' + t.ats.last.role : '') + ' · ' + fmtDate(t.ats.last.at)) : P('No checks yet. Paste your CV and one real job ad.', 'Belum ada pengecekan. Tempel CV-mu dan satu lowongan sungguhan.'),
        feeds: P('Profile Strength', 'Kekuatan Profil') },
      { ic: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h4', name: P('Application Studio', 'Studio Lamaran'), prod: 'The Pack', href: '/products/the-pack/?tool=studio',
        v: [t.studio.cv, t.studio.letter, t.studio.linkedin].filter(Boolean).length + '/3',
        s: P([t.studio.cv ? 'CV' : '', t.studio.letter ? 'cover letter' : '', t.studio.linkedin ? 'LinkedIn' : ''].filter(Boolean).join(' · ') || 'CV, cover letter and LinkedIn drafts', [t.studio.cv ? 'CV' : '', t.studio.letter ? 'surat lamaran' : '', t.studio.linkedin ? 'LinkedIn' : ''].filter(Boolean).join(' · ') || 'Draf CV, surat lamaran, dan LinkedIn'),
        feeds: P('Profile Strength', 'Kekuatan Profil') },
      { ic: 'M4 6h16M4 12h16M4 18h10', name: P('Application Tracker', 'Pelacak Lamaran'), prod: 'The Pack', href: '/products/the-pack/?tool=gym&mode=tracker',
        v: String(t.packApps),
        s: t.packApps ? P('Shown in your Course Plotter; stage changes made here are saved back to the tracker', 'Tampil di Perencana Rute; perubahan tahap di sini tersimpan kembali ke pelacak') : P('Applications you track in The Pack appear in your Course Plotter.', 'Lamaran yang kamu lacak di The Pack muncul di Perencana Rute.'),
        feeds: P('Career Mindset · Interview and Network', 'Pola Pikir Karier · Wawancara dan Jaringan') },
      { ic: 'M12 3a4 4 0 0 1 4 4v4a4 4 0 0 1-8 0V7a4 4 0 0 1 4-4zM5 11a7 7 0 0 0 14 0M12 18v3', name: P('Interview simulator', 'Simulator wawancara'), prod: 'The Rope', href: '/products/the-rope/?context=compass',
        v: t.rope.n ? Math.round(t.rope.mean) + '' : '–',
        s: t.rope.last ? P(t.rope.n + ' session' + (t.rope.n === 1 ? '' : 's') + ' · last ' + t.rope.last.score + '/100 on ' + fmtDate(t.rope.last.at), t.rope.n + ' sesi · terakhir ' + t.rope.last.score + '/100 pada ' + fmtDate(t.rope.last.at)) : P('No sessions yet. Ten minutes gives you a first reading.', 'Belum ada sesi. Sepuluh menit cukup untuk bacaan pertama.'),
        feeds: P('Interview Readiness', 'Kesiapan Wawancara') },
      { ic: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6M3 20a5 5 0 0 1 10 0M14 15a5 5 0 0 1 7 5', name: P('People you reached', 'Orang yang kamu hubungi'), prod: 'The Compass', action: 'network',
        v: String(t.people.all.length),
        s: t.people.all.length ? P(t.people.talks + ' conversation' + (t.people.talks === 1 ? '' : 's') + ' · ' + t.people.refs + ' referral' + (t.people.refs === 1 ? '' : 's') + ' in six months', t.people.talks + ' percakapan · ' + t.people.refs + ' rujukan dalam enam bulan') : P('Log the mentors, alumni and recruiters you contact.', 'Catat mentor, alumni, dan perekrut yang kamu hubungi.'),
        feeds: P('Network Capital', 'Modal Jaringan') }
    ];
    return '<div class="cev-grid">' + cards.map(function (c, i) {
      return '<a class="glass-card cev-card" ' + (c.href ? 'href="' + c.href + '"' : 'href="#" data-act="' + c.action + '"') + ' data-i="' + i + '">' +
        '<span class="cev-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="' + c.ic + '"/></svg></span>' +
        '<span class="cev-main"><span class="cev-name">' + esc(T(c.name)) + ' <i>' + esc(c.prod) + '</i></span><span class="cev-sub">' + esc(T(c.s)) + '</span><span class="cev-feeds">' + esc(T(P('Feeds ', 'Mengisi '))) + esc(T(c.feeds)) + '</span></span>' +
        '<span class="cev-v">' + esc(c.v) + '</span></a>';
    }).join('') + '</div>';
  }

  /* ─── styles for the new parts (the page's tokens, both themes) ─── */
  (function css() {
    if (document.getElementById('cevCss')) return;
    var s = document.createElement('style'); s.id = 'cevCss';
    s.textContent = [
      '.dim-grid.six{grid-template-columns:repeat(3,minmax(0,1fr))}',
      '@media(max-width:1180px){.dim-grid.six{grid-template-columns:repeat(2,minmax(0,1fr))}}',
      '@media(max-width:640px){.dim-grid.six{grid-template-columns:1fr}}',
      '.dim-grid.six .dim-card{flex-direction:column;align-items:stretch;gap:10px;padding:16px 18px}',
      '.cev-top{display:flex;align-items:center;gap:14px}',
      '.cev-none{width:60px;height:60px;border-radius:50%;border:2px dashed var(--gold-border-hover);display:grid;place-items:center;color:var(--text-muted);font-size:12px;font-weight:700;flex:none}',
      '.cev-bars{display:grid;gap:5px}',
      '.cev-bar{display:grid;grid-template-columns:62px 1fr 44px;gap:8px;align-items:center;font-size:11.5px;color:var(--text-muted)}',
      '.cev-bar .tr{height:6px;border-radius:4px;background:var(--gold-border);overflow:hidden}',
      '.cev-bar .tr i{display:block;height:100%;background:var(--gold);border-radius:4px}',
      '.cev-bar b{text-align:right;color:var(--text-sub);font-weight:700;white-space:nowrap}',
      '.cev-lines{margin:0;padding-left:16px;font-size:12px;color:var(--text-sub);line-height:1.45}',
      '.cev-next{align-self:flex-start;background:none;border:1px solid var(--gold-border-hover);color:var(--gold);border-radius:999px;padding:6px 12px;font:inherit;font-size:12px;font-weight:700;cursor:pointer;text-align:left}',
      '.cev-next:hover{background:var(--gold-glow)}',
      '.cev-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:22px}',
      '@media(max-width:1180px){.cev-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}',
      '@media(max-width:640px){.cev-grid{grid-template-columns:1fr}}',
      '.cev-card{display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:12px;align-items:start;padding:14px 16px;text-decoration:none;color:inherit;transition:border-color .2s}',
      '.cev-card:hover{border-color:var(--gold-border-hover)}',
      '.cev-ic{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;background:var(--gold-glow);color:var(--gold)}',
      '.cev-ic svg{width:20px;height:20px}',
      '.cev-main{display:grid;gap:3px;min-width:0}',
      '.cev-name{font-weight:700;font-size:13.5px;color:var(--text)}.cev-name i{font-style:normal;font-weight:600;font-size:11px;color:var(--text-muted);margin-left:4px}',
      '.cev-sub{font-size:12px;color:var(--text-sub);line-height:1.4}',
      '.cev-feeds{font-size:11px;color:var(--gold)}',
      '.cev-v{font-weight:800;font-size:20px;color:var(--gold);font-variant-numeric:tabular-nums;white-space:nowrap}',
      '.cev-intro{font-size:13px;color:var(--text-sub);margin:-6px 0 12px;max-width:80ch}',
      '.cev-note{font-size:12.5px;color:var(--text-sub);margin:0 0 14px;line-height:1.5}',
      '.cev-log{margin-top:16px;border-top:1px solid var(--gold-border);padding-top:12px}.cev-log h4{margin:0 0 8px;font-size:12px;color:var(--text-muted)}',
      '.cev-row{display:grid;grid-template-columns:88px minmax(0,1fr) auto 28px;gap:8px;align-items:center;font-size:12.5px;padding:5px 0;color:var(--text-sub)}.cev-row em{font-style:normal;color:var(--text-muted);font-size:11.5px}',
      '.cev-del{background:none;border:0;color:var(--text-muted);cursor:pointer;font-size:12px}',
      '.cs-level.cs-base{max-width:340px}.cs-base .lv-next{line-height:1.45}'
    ].join('\n');
    document.head.appendChild(s);
  })();

  window.MT_COMPASS_EVIDENCE = { compute: compute, panel: panel, openNetwork: openNetwork, ORDER: ORDER, NAMES: NAMES, atsPct: atsPct };
})();
