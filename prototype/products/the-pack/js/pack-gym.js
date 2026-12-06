/**
 * THE PACK — THE SCREENING GYM
 * ----------------------------
 * Three stations in one workspace, matching the funnel stages the
 * course trains:
 *   lab     — the Test Lab: an original tiered bank (TPA, BUMN TKD and
 *             AKHLAK, SKD CPNS) with drills, timed sets, section and
 *             full-length practice forms, Kraepelin, AKHLAK mirror and a
 *             study plan. Engine: js/pack-testlab-core.js + js/pack-testlab.js.
 *             Practice items are Metanoia's own; nothing is an official
 *             examination question.
 *   ats     — CV vs job-description analysis, computed on-device: requirement by
 *             requirement, keywords, content, structure and ATS readability, with
 *             line-level recommendations marked on the CV (js/pack-ats.js), plus an
 *             optional AI review on the free-tier coach.
 *   tracker — the application lifecycle: board, list, insights, follow-ups,
 *             history and CSV export (js/pack-tracker.js).
 *
 * Honesty contract: no hidden scoring models, no fabricated percentages.
 * Lab scores calibrate against this bank only; the ATS check is a
 * transparent lint, not a prediction of any employer's system.
 * Storage: localStorage 'tl_*' (Lab), 'mt_pack_ats' (ATS history), 'mt_pack_apps' (tracker).
 * Skin: js/tool-shell.js + css/tool-shell.css (shared with the other instruments).
 */
(function () {
  'use strict';
  var SH = window.MT_SHELL;
  var LAB = window.MT_TESTLAB_UI || null;
  if (!SH) return;

  var LSA = 'mt_pack_gym';
  function lang() { try { return localStorage.getItem('mtLang') === 'id' ? 'id' : 'en'; } catch (e) { return 'en'; } }
  function T(en, id) { return lang() === 'id' ? id : en; }
  function B(pair) { return pair ? (pair[lang()] || pair.en) : ''; }
  function load(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var el = SH.el, esc = SH.esc;

  var TABS = [
    ['drill', { en: 'Test Lab', id: 'Test Lab' }],
    ['ats', { en: 'ATS Check', id: 'Cek ATS' }],
    ['tracker', { en: 'Tracker', id: 'Pelacak' }]
  ];
  var SIGN = [{ en: 'Same effort.', id: 'Usaha yang sama.' }, { en: 'A brighter tomorrow.', id: 'Esok yang lebih cerah.' }];

  function bankStats() {
    if (LAB) return LAB.stats();
    var g = load(LSA) || { attempts: [] };
    return { questions: 0, sets: 0, attempts: (g.attempts || []).length };
  }

  var shell = null, tab = 'drill';
  var run = null; /* legacy flag; the Lab owns its own run state */

  function build() {
    if (shell) return;
    shell = SH.mount({
      id: 'packGym', product: 'The Pack', tool: 'Screening Gym',
      scene: '../../assets/bg/pack.jpg', scenePos: 'center 40%',
      onClose: close
    });
  }
  function paintTabs() {
    shell.setTabs(TABS.map(function (t) { return { key: t[0], label: t[1], on: tab === t[0], disabled: !!(labBusy() && tab !== t[0]) }; }),
      function (k) { if (labBusy()) return; tab = k; render(); });
  }

  /* ─── TEST LAB (station 1) ───
     The item bank, modes, timers, reports and trackers live in js/pack-testlab-core.js
     and js/pack-testlab.js; this shell only hosts the view and keeps the tabs locked
     while a timed run is in progress. */
  function labHome() {
    if (!LAB) {
      var c = SH.card({ kick: { en: 'Test Lab', id: 'Test Lab' }, title: { en: 'The Lab is loading', id: 'Lab sedang dimuat' } });
      c.appendChild(SH.note(esc(T('The question bank did not load. Refresh the page to try again.', 'Bank soal belum termuat. Muat ulang halaman untuk mencoba lagi.'))));
      return SH.stage(null, c);
    }
    var v = LAB.view(shell);
    setTimeout(function () { LAB.onOpen(); }, 0);
    return v;
  }
  function labBusy() { return !!(LAB && LAB.busy()); }

  /* ─── ATS CHECK (station 2) and APPLICATION TRACKER (station 3) ───
     The analysis, its report and the marked-up CV live in js/pack-ats.js; the pipeline,
     its board, list, insights and follow-ups in js/pack-tracker.js. */
  function missing(name) {
    var c = SH.card({ kick: name, title: { en: 'This station is loading', id: 'Pos ini sedang dimuat' } });
    c.appendChild(SH.note(esc(T('Refresh the page to try again.', 'Muat ulang halaman untuk mencoba lagi.'))));
    return SH.stage(null, c);
  }
  /* both are loaded on first use, so the page itself stays light */
  var MOD = { ats: ['MT_PACK_ATS', 'js/pack-ats.js'], tracker: ['MT_PACK_TRACKER', 'js/pack-tracker.js'] }, loading = {};
  function need(k) {
    if (window[MOD[k][0]]) return Promise.resolve(window[MOD[k][0]]);
    if (!loading[k]) loading[k] = new Promise(function (res) {
      var sc = document.createElement('script'); sc.src = MOD[k][1];
      sc.onload = function () { res(window[MOD[k][0]] || null); }; sc.onerror = function () { loading[k] = null; res(null); };
      document.head.appendChild(sc);
    });
    return loading[k];
  }
  function station(k, label) {
    if (window[MOD[k][0]]) return window[MOD[k][0]].view(shell, render);
    need(k).then(function (m) { if (shell && shell.isOpen() && tab === k) { if (m) render(); else { shell.clear(); shell.body.appendChild(missing(label)); } } });
    var c = SH.card({ kick: label, title: { en: 'Opening…', id: 'Membuka…' } });
    return SH.stage(null, c);
  }
  function atsView() { return station('ats', { en: 'ATS Check', id: 'Cek ATS' }); }
  function trackerView() { return station('tracker', { en: 'Tracker', id: 'Pelacak' }); }

  /* ─── render / open / close ─── */
  function render() {
    paintTabs();
    shell.clear();
    shell.body.appendChild(tab === 'drill' ? labHome() : tab === 'ats' ? atsView() : trackerView());
  }
  function open(mode, opts) {
    build();
    if (mode === 'ats' || mode === 'tracker' || mode === 'drill') tab = mode;
    if (opts && opts.prefill) { need('tracker').then(function (t) { if (t) { t.prefill(opts.prefill); if (tab === 'tracker') render(); } }); }
    shell.open();
    render();
  }
  function close() {
    if (LAB) LAB.onClose();
    run = null;
    if (shell) shell.close();
    syncPromo();
  }
  function syncPromo() {
    var s = bankStats();
    document.querySelectorAll('[data-gym-stat]').forEach(function (n) { var k = n.getAttribute('data-gym-stat'); if (s[k] != null) n.textContent = s[k]; });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pack-gym]');
    if (!b) return;
    e.preventDefault();
    open(b.getAttribute('data-pack-gym'));
  });
  document.addEventListener('mt:launch-tool', function (e) {
    if (e.detail && e.detail.tool === 'gym') {
      var p = document.querySelector('.lmsp.open .lmsp-back');
      if (p) p.click();
      open(e.detail.mode);
    }
  });
  document.querySelectorAll('.ctl button, button[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () {
      setTimeout(function () { syncPromo(); if (shell && shell.isOpen() && !labBusy()) render(); }, 60);
    });
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncPromo);
  else syncPromo();

  window.MT_PACK_GYM = { open: open, close: function () { if (shell && shell.isOpen()) close(); }, stats: bankStats, tabs: function () { if (shell && shell.isOpen()) paintTabs(); } };

  /* deep link from The Compass · Resources: ?tool=gym[&mode=…] opens the instrument on load */
  (function () {
    try {
      var q = new URLSearchParams(location.search);
      if (q.get('tool') !== 'gym') return;
      var go = function () { setTimeout(function () { open(q.get('mode') || undefined); }, 60); };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
    } catch (e) {}
  })();
})();
