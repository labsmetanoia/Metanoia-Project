/**
 * THE PACK — APPLICATION TRACKER v2 (station 3 of the Screening Gym)
 * -------------------------------------------------------------------
 * The member's whole search in one place, from a role worth applying to through to the offer:
 *   board    — a column per stage, a card per application, moved forward with one click;
 *   list     — every application in a sortable, searchable table;
 *   insights — the funnel and its conversion rates, where the pipeline leaks, results by source
 *              and by tier, days to the first reply, and the activity of the last eight weeks;
 *   today    — follow-ups due (once, 7 to 10 days after silence), next steps and deadlines.
 * Each application keeps the role, link, source, tier, dates, contact, salary, the job description,
 * the next step, notes and a dated history of every stage change; the ATS check can send its
 * reading here. Export to CSV.
 * Storage: localStorage 'mt_pack_apps' (synced with the member's account by js/mt-progress.js);
 * entries from the first tracker are converted once, nothing is lost.
 */
(function () {
  'use strict';
  var SH = window.MT_SHELL;
  if (!SH) return;
  var el = SH.el, esc = SH.esc;
  function lang() { try { return localStorage.getItem('mtLang') === 'id' ? 'id' : 'en'; } catch (e) { return 'en'; } }
  function T(en, id) { return lang() === 'id' ? id : en; }
  function P(en, id) { return { en: en, id: id }; }
  function L(p) { return p ? (p[lang()] || p.en) : ''; }
  var LS = 'mt_pack_apps', DAY = 86400000;
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function today() { return new Date().toISOString().slice(0, 10); }
  function dIso(t) { return t ? new Date(t).toISOString().slice(0, 10) : ''; }
  function fmt(t) { if (!t) return ''; try { return new Date(t).toLocaleDateString(lang() === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short' }); } catch (e) { return dIso(t); } }

  var STAGES = [
    ['saved', P('To apply', 'Akan dilamar'), 'star'], ['applied', P('Applied', 'Dilamar'), 'send'], ['screening', P('Screening', 'Penyaringan'), 'search'],
    ['test', P('Test', 'Tes'), 'checkSq'], ['interview', P('Interview', 'Wawancara'), 'interview'], ['final', P('Final round', 'Tahap akhir'), 'users'],
    ['offer', P('Offer', 'Tawaran'), 'handshake'], ['accepted', P('Accepted', 'Diterima'), 'trophy'], ['rejected', P('Not progressed', 'Tidak lanjut'), 'x'], ['withdrawn', P('Withdrawn', 'Mundur'), 'arrowL']
  ];
  var FLOW = ['saved', 'applied', 'screening', 'test', 'interview', 'final', 'offer', 'accepted'];
  var CLOSED = { accepted: 1, rejected: 1, withdrawn: 1 };
  var SOURCES = [['portal', P('Job portal', 'Portal lowongan')], ['linkedin', P('LinkedIn', 'LinkedIn')], ['company', P('Company website', 'Situs perusahaan')], ['referral', P('Referral', 'Rujukan')], ['campus', P('Campus or job fair', 'Kampus atau bursa kerja')], ['recruiter', P('Recruiter reached out', 'Dihubungi perekrut')], ['other', P('Other', 'Lainnya')]];
  var TIERS = [['reach', P('Reach', 'Jangkauan')], ['match', P('Match', 'Sepadan')], ['foundation', P('Foundation', 'Fondasi')]];
  var OLD = { screen: 'screening', offer: 'offer', test: 'test', interview: 'interview', applied: 'applied', rejected: 'rejected' };
  function stageOf(k) { return STAGES.filter(function (s) { return s[0] === k; })[0] || STAGES[1]; }
  function rank(k) { var i = FLOW.indexOf(k); return i < 0 ? -1 : i; }

  function load() {
    var a; try { a = JSON.parse(localStorage.getItem(LS) || '[]') || []; } catch (e) { a = []; }
    var changed = false;
    a.forEach(function (x) {
      if (x.v2) return;
      changed = true;
      var parts = String(x.name || '').split(/\s*[,·:|]\s*/);
      x.company = x.company || parts[0] || x.name || ''; x.role = x.role || parts.slice(1).join(', ');
      x.stage = OLD[x.stage] || x.stage || 'applied'; x.applied = x.applied || x.date || Date.now();
      x.hist = x.hist || [{ s: x.stage, at: x.date || Date.now() }]; x.id = String(x.id); x.v2 = 1; delete x.name;
    });
    if (changed) save(a);
    return a;
  }
  function save(a) { try { localStorage.setItem(LS, JSON.stringify(a.slice(-300))); } catch (e) {} }
  function upd(id, fn) { var a = load(); a.forEach(function (x) { if (x.id === id) fn(x); }); save(a); }
  function setStage(id, s) { upd(id, function (x) { if (x.stage === s) return; x.stage = s; x.hist = (x.hist || []).concat([{ s: s, at: Date.now() }]).slice(-30); x.touched = Date.now(); if (s === 'applied' && !x.applied) x.applied = Date.now(); }); }
  function lastMove(x) { var h = x.hist || []; return h.length ? h[h.length - 1].at : (x.applied || 0); }
  /* due: a follow-up 7+ days after the last move while waiting, a next step or a deadline within 3 days */
  function dues(a) {
    var now = Date.now(), out = [];
    a.forEach(function (x) {
      if (CLOSED[x.stage]) return;
      if (x.next && x.next.date) { var d = new Date(x.next.date + 'T09:00:00').getTime(); if (d - now < 3 * DAY) out.push({ x: x, kind: d < now - DAY ? 'late' : 'next', at: d, what: x.next.what || T('Next step', 'Langkah berikutnya') }); }
      if (x.stage === 'saved' && x.deadline) { var dl = new Date(x.deadline + 'T23:00:00').getTime(); if (dl - now < 4 * DAY) out.push({ x: x, kind: dl < now ? 'late' : 'deadline', at: dl, what: T('Application deadline', 'Batas akhir lamaran') }); }
      if ((x.stage === 'applied' || x.stage === 'screening') && !x.followed && now - lastMove(x) > 7 * DAY && !(x.next && x.next.date)) out.push({ x: x, kind: 'follow', at: lastMove(x) + 7 * DAY, what: T('Follow up once, politely', 'Tindak lanjuti sekali, dengan sopan') });
    });
    return out.sort(function (p, q) { return p.at - q.at; });
  }

  var view = 'board', q = '', sortBy = 'applied', editing = null, prefill = null, host = null, rerender = null;

  function card(x) {
    var st = stageOf(x.stage), c = el('div', 'trk-card' + (CLOSED[x.stage] ? ' closed' : '') + (x.prio ? ' prio' : ''));
    c.appendChild(el('b', null, esc(x.company || T('Company', 'Perusahaan'))));
    c.appendChild(el('span', null, esc(x.role || '')));
    var meta = [];
    if (x.applied && x.stage !== 'saved') meta.push(T('applied ', 'dilamar ') + fmt(x.applied));
    if (x.stage === 'saved' && x.deadline) meta.push(T('deadline ', 'tenggat ') + fmt(x.deadline));
    if (x.tier) meta.push(L((TIERS.filter(function (t) { return t[0] === x.tier; })[0] || TIERS[1])[1]));
    if (x.fit) meta.push(T('fit ', 'cocok ') + x.fit);
    c.appendChild(el('small', null, esc(meta.join(' · '))));
    if (x.next && x.next.date && !CLOSED[x.stage]) c.appendChild(el('em', 'trk-next', esc(fmt(x.next.date) + ': ' + (x.next.what || ''))));
    var act = el('div', 'trk-act');
    var i = rank(x.stage);
    if (i >= 0 && i < FLOW.length - 1) { var fwd = el('button', 'trk-mv', esc(T('→ ', '→ ') + L(stageOf(FLOW[i + 1])[1]))); fwd.type = 'button'; fwd.addEventListener('click', function (e) { e.stopPropagation(); setStage(x.id, FLOW[i + 1]); rerender(); }); act.appendChild(fwd); }
    if (!CLOSED[x.stage]) { var no = el('button', 'trk-mv ghost', esc(T('Closed', 'Ditutup'))); no.type = 'button'; no.title = T('Mark as not progressed', 'Tandai tidak lanjut'); no.addEventListener('click', function (e) { e.stopPropagation(); setStage(x.id, 'rejected'); rerender(); }); act.appendChild(no); }
    c.appendChild(act);
    c.tabIndex = 0; c.setAttribute('role', 'button'); c.setAttribute('aria-label', (x.company || '') + ' ' + (x.role || '') + ', ' + L(st[1]));
    c.addEventListener('click', function () { editing = x.id; rerender(); });
    c.addEventListener('keydown', function (e) { if (e.key === 'Enter') { editing = x.id; rerender(); } });
    /* drag to another column */
    c.draggable = true; c.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/plain', x.id); c.classList.add('drag'); }); c.addEventListener('dragend', function () { c.classList.remove('drag'); });
    return c;
  }

  function board(a) {
    var b = el('div', 'trk-board');
    var cols = FLOW.concat(['rejected']);
    cols.forEach(function (k) {
      var st = stageOf(k), items = a.filter(function (x) { return x.stage === k || (k === 'rejected' && x.stage === 'withdrawn'); });
      var col = el('div', 'trk-col s-' + k);
      var h = el('div', 'trk-col-h'); h.innerHTML = SH.ico(st[2]) + '<span>' + esc(L(st[1])) + '</span><em>' + items.length + '</em>'; col.appendChild(h);
      var body = el('div', 'trk-col-b');
      items.sort(function (p, q2) { return (q2.prio ? 1 : 0) - (p.prio ? 1 : 0) || lastMove(q2) - lastMove(p); }).forEach(function (x) { body.appendChild(card(x)); });
      if (!items.length) body.appendChild(el('p', 'trk-empty', esc(k === 'saved' ? T('Roles you plan to apply to', 'Peran yang akan kamu lamar') : '·')));
      col.addEventListener('dragover', function (e) { e.preventDefault(); col.classList.add('over'); });
      col.addEventListener('dragleave', function () { col.classList.remove('over'); });
      col.addEventListener('drop', function (e) { e.preventDefault(); col.classList.remove('over'); var id = e.dataTransfer.getData('text/plain'); if (id) { setStage(id, k); rerender(); } });
      col.appendChild(body); b.appendChild(col);
    });
    return b;
  }

  function table(a) {
    var w = el('div', 'trk-tw');
    var t = el('table', 'trk-table');
    var cols = [['company', P('Company', 'Perusahaan')], ['role', P('Role', 'Posisi')], ['stage', P('Stage', 'Tahap')], ['applied', P('Applied', 'Dilamar')], ['source', P('Source', 'Sumber')], ['next', P('Next step', 'Langkah berikut')]];
    var thead = el('thead'), tr = el('tr');
    cols.forEach(function (c) { var th = el('th'); var b = el('button', sortBy === c[0] ? 'on' : '', esc(L(c[1])) + (sortBy === c[0] ? ' ↓' : '')); b.type = 'button'; b.addEventListener('click', function () { sortBy = c[0]; rerender(); }); th.appendChild(b); tr.appendChild(th); });
    thead.appendChild(tr); t.appendChild(thead);
    var tb = el('tbody');
    var sorted = a.slice().sort(function (p, q2) {
      if (sortBy === 'stage') return rank(q2.stage) - rank(p.stage);
      if (sortBy === 'applied') return (q2.applied || 0) - (p.applied || 0);
      if (sortBy === 'next') return ((p.next && p.next.date) || '9') < ((q2.next && q2.next.date) || '9') ? -1 : 1;
      return String(p[sortBy] || '').localeCompare(String(q2[sortBy] || ''));
    });
    sorted.forEach(function (x) {
      var r = el('tr'); r.tabIndex = 0;
      var src = SOURCES.filter(function (s) { return s[0] === x.source; })[0];
      [x.company, x.role, L(stageOf(x.stage)[1]), x.applied && x.stage !== 'saved' ? fmt(x.applied) : '', src ? L(src[1]) : '', x.next && x.next.date ? fmt(x.next.date) + ' · ' + (x.next.what || '') : ''].forEach(function (v, i) { var td = el('td', i === 2 ? 'st s-' + x.stage : null, esc(v || '')); r.appendChild(td); });
      r.addEventListener('click', function () { editing = x.id; rerender(); });
      r.addEventListener('keydown', function (e) { if (e.key === 'Enter') { editing = x.id; rerender(); } });
      tb.appendChild(r);
    });
    t.appendChild(tb); w.appendChild(t);
    return w;
  }

  function insights(a) {
    var wrap = el('div', 'trk-ins');
    var sent = a.filter(function (x) { return x.stage !== 'saved'; });
    var reached = function (k) { return sent.filter(function (x) { return (x.hist || []).some(function (h) { return rank(h.s) >= rank(k); }) || rank(x.stage) >= rank(k); }).length; };
    var steps = ['applied', 'screening', 'test', 'interview', 'offer'], counts = steps.map(reached);
    var fun = el('div', 'ts-funnel');
    steps.forEach(function (k, i) { var st = stageOf(k); fun.appendChild(SH.stageCard({ icon: st[2], title: st[1], n: counts[i], pct: counts[0] ? counts[i] / counts[0] * 100 : 0, caption: i ? (counts[i - 1] ? Math.round(counts[i] / counts[i - 1] * 100) + '% ' + T('from the step before', 'dari tahap sebelumnya') : '–') : T('applications sent', 'lamaran terkirim'), cls: 'c' + Math.min(5, i + 1) })); });
    wrap.appendChild(fun);
    var c = SH.card({ kick: P('Where the pipeline leaks', 'Di mana corong bocor'), title: counts[0] < 8 ? P('Read trends after about ten applications', 'Baca tren setelah sekitar sepuluh lamaran') : P('Your weakest step, and what trains it', 'Tahap terlemahmu, dan apa yang melatihnya') });
    if (counts[0] >= 4) {
      var worst = null, wr = 2;
      for (var i = 1; i < 4; i++) { if (counts[i - 1] >= 3) { var r = counts[i] / counts[i - 1]; if (r < wr) { wr = r; worst = i; } } }
      var FIX = { 1: [P('Applied → screening is the leak: your CV is not getting past the first read.', 'Dari lamaran ke penyaringan adalah titik bocornya: CV-mu belum lolos pembacaan pertama.'), P('Run the ATS check against each posting; rebuild bullets as achievements (Module 3).', 'Jalankan cek ATS untuk tiap lowongan; susun ulang butir sebagai pencapaian (Modul 3).')], 2: [P('Screening → test is the leak: you pass the CV but stall at the screen.', 'Dari penyaringan ke tes adalah titik bocornya: CV lolos tetapi tertahan di penyaringan.'), P('Prepare the HR screen answers and your eligibility facts (The Rope, Module 5).', 'Siapkan jawaban penyaringan HR dan fakta kelayakanmu (The Rope, Modul 5).')], 3: [P('Test → interview is the leak: the online tests are filtering you out.', 'Dari tes ke wawancara adalah titik bocornya: tes daring menyaringmu.'), P('Run the Test Lab diagnostic and drill the reddest sub-type first.', 'Jalankan diagnostik Test Lab dan latih subtipe paling merah lebih dulu.')] };
      if (worst && FIX[worst]) { c.appendChild(el('p', 'ts-p', esc(L(FIX[worst][0])))); c.appendChild(SH.note(esc(L(FIX[worst][1])), 'target')); }
      else c.appendChild(el('p', 'ts-p', esc(T('No step stands out yet. Keep the volume steady and keep logging every move.', 'Belum ada tahap yang menonjol. Jaga jumlah lamaran tetap stabil dan terus catat setiap perubahan.'))));
    } else c.appendChild(el('p', 'ts-p', esc(T('Small numbers wobble: with fewer than four applications, a single reply changes every rate.', 'Angka kecil mudah goyah: dengan kurang dari empat lamaran, satu balasan saja mengubah semua persentase.'))));
    wrap.appendChild(c);
    var two = el('div', 'ts-two');
    function by(key, list, title) {
      var cc = SH.card({ kick: title, title: '' }); cc.querySelector('h3') && cc.querySelector('h3').remove();
      list.forEach(function (o) { var g = sent.filter(function (x) { return x[key] === o[0]; }); if (!g.length) return; var adv = g.filter(function (x) { return rank(x.stage) >= rank('interview') || (x.hist || []).some(function (h) { return rank(h.s) >= rank('interview'); }); }).length; cc.appendChild(SH.dim(o[1], g.length + T(' sent · ', ' terkirim · ') + adv + T(' reached interview', ' sampai wawancara'), 1)); });
      if (cc.children.length === 1) cc.appendChild(el('p', 'rp-muted', esc(T('Add a source and tier to your applications to see this.', 'Tambahkan sumber dan tingkat pada lamaranmu untuk melihat ini.'))));
      return cc;
    }
    two.appendChild(by('source', SOURCES, P('By source', 'Menurut sumber'))); two.appendChild(by('tier', TIERS, P('By tier', 'Menurut tingkat')));
    wrap.appendChild(two);
    var resp = sent.map(function (x) { var h = (x.hist || []).filter(function (e) { return rank(e.s) >= rank('screening') || e.s === 'rejected'; })[0]; return h && x.applied ? (h.at - x.applied) / DAY : null; }).filter(function (v) { return v != null && v >= 0; });
    var weeks = []; for (var w = 7; w >= 0; w--) { var from = Date.now() - (w + 1) * 7 * DAY, to = Date.now() - w * 7 * DAY; weeks.push(sent.filter(function (x) { return x.applied >= from && x.applied < to; }).length); }
    var act = SH.card({ kick: P('Rhythm', 'Ritme'), title: P('Applications per week, last eight weeks', 'Lamaran per minggu, delapan minggu terakhir') });
    var mx = Math.max.apply(null, weeks.concat([1])), bars = el('div', 'trk-weeks');
    weeks.forEach(function (n, i) { var b = el('div', 'trk-wb'); b.innerHTML = '<i style="height:' + Math.round(n / mx * 100) + '%"></i><span>' + n + '</span>'; b.title = n + T(' sent', ' terkirim'); bars.appendChild(b); });
    act.appendChild(bars);
    act.appendChild(SH.stats([[sent.length, P('sent in total', 'total terkirim')], [resp.length ? Math.round(resp.reduce(function (s, v) { return s + v; }, 0) / resp.length) + T(' days', ' hari') : '–', P('to a first reply', 'hingga balasan pertama')], [a.filter(function (x) { return !CLOSED[x.stage] && x.stage !== 'saved'; }).length, P('still open', 'masih berjalan')]]));
    wrap.appendChild(act);
    return wrap;
  }

  function editor(x, isNew) {
    var d = el('div', 'ts-card trk-ed');
    d.appendChild(el('div', 'ts-kick', esc(isNew ? T('New application', 'Lamaran baru') : T('Application', 'Lamaran'))));
    d.appendChild(el('h3', null, esc(isNew ? T('Add it the day you find or send it', 'Tambahkan di hari kamu menemukan atau mengirimnya') : (x.company + (x.role ? ' · ' + x.role : '')))));
    var f = {}, grid = el('div', 'trk-grid');
    function fld(key, label, type, ph, opts, wide) {
      var i = SH.input(type, { value: key.indexOf('.') > 0 ? ((x[key.split('.')[0]] || {})[key.split('.')[1]] || '') : (x[key] != null ? x[key] : ''), placeholder: ph, options: opts });
      if (type === 'date' && /applied/.test(key) && x.applied) i.value = dIso(x.applied);
      i.id = 'trk-' + key.replace('.', '-'); f[key] = i;
      var w = el('div', wide ? 'wide' : null); var lb = el('label', 'rp-lbl', esc(L(label))); lb.htmlFor = i.id; w.appendChild(lb); w.appendChild(i); grid.appendChild(w);
      return i;
    }
    fld('company', P('Company', 'Perusahaan'), 'text', P('e.g. PT Arunika', 'mis. PT Arunika'));
    fld('role', P('Role', 'Posisi'), 'text', P('e.g. Management Trainee, Finance', 'mis. Management Trainee, Keuangan'));
    fld('stage', P('Stage', 'Tahap'), 'select', null, STAGES.map(function (s) { return [s[0], s[1]]; }));
    fld('tier', P('Tier', 'Tingkat'), 'select', null, TIERS);
    fld('source', P('Source', 'Sumber'), 'select', null, [['', P('Choose…', 'Pilih…')]].concat(SOURCES));
    fld('location', P('Location', 'Lokasi'), 'text', P('e.g. Jakarta, hybrid', 'mis. Jakarta, hibrida'));
    fld('applied', P('Applied on', 'Tanggal melamar'), 'date');
    fld('deadline', P('Application deadline', 'Batas akhir lamaran'), 'date');
    fld('link', P('Link to the posting', 'Tautan lowongan'), 'url', P('https://…', 'https://…'));
    fld('salary', P('Salary range', 'Kisaran gaji'), 'text', P('e.g. Rp 7 to 9 juta gross', 'mis. Rp 7 sampai 9 juta bruto'));
    fld('contact', P('Contact person', 'Narahubung'), 'text', P('e.g. Mbak Sari, HR', 'mis. Mbak Sari, HR'));
    fld('email', P('Contact email', 'Email narahubung'), 'email', P('name@company.com', 'nama@perusahaan.com'));
    fld('next.what', P('Next step', 'Langkah berikutnya'), 'text', P('e.g. Online test, or follow-up email', 'mis. Tes daring, atau email tindak lanjut'));
    fld('next.date', P('Next step date', 'Tanggal langkah berikutnya'), 'date');
    var notes = fld('notes', P('Notes (interviewers, questions asked, what to prepare)', 'Catatan (pewawancara, pertanyaan yang diajukan, yang perlu disiapkan)'), 'textarea', P('A few lines', 'Beberapa baris'), null, true); notes.style.minHeight = '80px';
    var jd = fld('jd', P('Job description (kept for the interview)', 'Deskripsi pekerjaan (disimpan untuk wawancara)'), 'textarea', P('Paste the posting: it often disappears before the interview', 'Tempel lowongannya: sering hilang sebelum wawancara'), null, true); jd.style.minHeight = '80px';
    d.appendChild(grid);
    var pr = el('label', 'rp-a trk-prio'); var cb = el('input'); cb.type = 'checkbox'; cb.checked = !!x.prio; pr.appendChild(cb); pr.appendChild(el('span', null, esc(T('Priority: show it first on the board', 'Prioritas: tampilkan paling atas di papan')))); d.appendChild(pr);
    if (!isNew && (x.hist || []).length) {
      var h = el('div', 'trk-hist'); h.appendChild(el('h5', null, esc(T('History', 'Riwayat'))));
      x.hist.slice().reverse().forEach(function (e) { h.appendChild(el('div', null, '<i class="s-' + e.s + '"></i>' + esc(fmt(e.at)) + ' · ' + esc(L(stageOf(e.s)[1])))); });
      d.appendChild(h);
    }
    var err = el('p', 'rp-err'), row = el('div', 'ts-row');
    row.appendChild(SH.btn(isNew ? P('Add application', 'Tambah lamaran') : P('Save', 'Simpan'), { icon: 'check', onClick: function () {
      if (!f.company.value.trim()) { err.textContent = T('Name the company first.', 'Isi nama perusahaan dulu.'); f.company.focus(); return; }
      var a = load(), rec = isNew ? { id: uid(), v2: 1, hist: [] } : a.filter(function (y) { return y.id === x.id; })[0];
      var oldStage = rec.stage;
      ['company', 'role', 'stage', 'tier', 'source', 'location', 'deadline', 'link', 'salary', 'contact', 'email', 'notes', 'jd'].forEach(function (k) { rec[k] = f[k].value.trim ? f[k].value.trim().slice(0, k === 'jd' ? 4000 : k === 'notes' ? 2000 : 200) : f[k].value; });
      rec.applied = f.applied.value ? new Date(f.applied.value + 'T09:00:00').getTime() : (rec.stage !== 'saved' ? (rec.applied || Date.now()) : null);
      rec.next = f['next.what'].value.trim() || f['next.date'].value ? { what: f['next.what'].value.trim().slice(0, 120), date: f['next.date'].value } : null;
      rec.prio = cb.checked; rec.touched = Date.now();
      if (oldStage !== rec.stage) rec.hist = (rec.hist || []).concat([{ s: rec.stage, at: Date.now() }]);
      if (x.fit) rec.fit = x.fit;
      if (isNew) a.push(rec);
      save(a); editing = null; prefill = null; rerender();
    } }));
    row.appendChild(SH.btn(P('Cancel', 'Batal'), { ghost: true, onClick: function () { editing = null; prefill = null; rerender(); } }));
    if (!isNew) {
      if (x.link) row.appendChild(SH.btn(P('Open the posting', 'Buka lowongan'), { ghost: true, icon: 'link', onClick: function () { try { var u = new URL(x.link); if (/^https?:$/.test(u.protocol)) window.open(u.href, '_blank', 'noopener'); } catch (e) {} } }));
      if ((x.stage === 'applied' || x.stage === 'screening') && !x.followed) row.appendChild(SH.btn(P('I followed up', 'Sudah kutindaklanjuti'), { ghost: true, icon: 'send', onClick: function () { upd(x.id, function (y) { y.followed = Date.now(); y.hist = (y.hist || []).concat([{ s: y.stage, at: Date.now(), note: 'follow-up' }]); }); editing = null; rerender(); } }));
      row.appendChild(SH.btn(P('Delete', 'Hapus'), { ghost: true, icon: 'x', onClick: function () { if (!confirm(T('Delete this application?', 'Hapus lamaran ini?'))) return; save(load().filter(function (y) { return y.id !== x.id; })); editing = null; rerender(); } }));
    }
    d.appendChild(row); d.appendChild(err);
    /* what to prepare at this stage */
    var PREP = { saved: P('Before you apply: run the ATS check against this posting.', 'Sebelum melamar: jalankan cek ATS untuk lowongan ini.'), applied: P('Waiting: follow up once, 7 to 10 days after silence, politely (Module 9).', 'Menunggu: tindak lanjuti sekali, 7 sampai 10 hari setelah tidak ada kabar, dengan sopan (Modul 9).'), screening: P('Screening: prepare your eligibility facts and the ten HR questions (The Rope, Module 5).', 'Penyaringan: siapkan fakta kelayakan dan sepuluh pertanyaan HR (The Rope, Modul 5).'), test: P('Test: run the Test Lab diagnostic for this track and drill the reddest sub-type.', 'Tes: jalankan diagnostik Test Lab untuk jalur ini dan latih subtipe paling merah.'), interview: P('Interview: practise this exact format in The Rope’s Interview Specialist.', 'Wawancara: latih format yang sama persis di Interview Specialist milik The Rope.'), final: P('Final round: prepare a story for each company value and your questions for the panel (The Rope, Module 8).', 'Tahap akhir: siapkan cerita untuk tiap nilai perusahaan dan pertanyaanmu untuk panel (The Rope, Modul 8).'), offer: P('Offer: read the whole offer in writing before you answer (The Rope, Module 10).', 'Tawaran: baca seluruh tawaran secara tertulis sebelum menjawab (The Rope, Modul 10).') };
    if (!isNew && PREP[x.stage]) d.appendChild(SH.note(esc(L(PREP[x.stage])), 'target'));
    return d;
  }

  function csv(a) {
    var cols = ['company', 'role', 'stage', 'tier', 'source', 'location', 'applied', 'deadline', 'salary', 'contact', 'email', 'link', 'next', 'notes'];
    var q2 = function (v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return cols.join(',') + '\n' + a.map(function (x) { return cols.map(function (c) { return q2(c === 'applied' ? dIso(x.applied) : c === 'next' ? (x.next ? (x.next.date || '') + ' ' + (x.next.what || '') : '') : c === 'stage' ? L(stageOf(x.stage)[1]) : x[c]); }).join(','); }).join('\n');
  }

  function viewFn(shell, onTab) {
    rerender = onTab;
    var a = load();
    var hero = SH.hero({
      kicker: P('Station 3 · Application tracker', 'Pos 3 · Pelacak lamaran'),
      title: { en: ['Every application,', 'one clear pipeline'], id: ['Setiap lamaran,', 'satu alur yang jelas'] },
      sub: P('Track each application from the role you want to the offer: stage, dates, contacts, the posting, the next step and every move in between. The insights show where your pipeline leaks and what to train next.', 'Lacak tiap lamaran dari peran yang kamu incar sampai tawaran: tahap, tanggal, narahubung, lowongan, langkah berikutnya, dan setiap perubahan di antaranya. Wawasannya menunjukkan di mana alurmu bocor dan apa yang perlu dilatih berikutnya.'),
      chip: P('Follow-up rule: once, 7 to 10 days after silence, politely.', 'Aturan tindak lanjut: sekali, 7 sampai 10 hari setelah tidak ada kabar, dengan sopan.'), chipIcon: 'clock',
      side: [{ icon: 'bulb', title: P('Habits that pay', 'Kebiasaan yang membuahkan hasil'), list: [P('Log it the day you send it', 'Catat di hari kamu mengirimnya'), P('Save the posting: it disappears', 'Simpan lowongannya: bisa hilang'), P('Always set a next step', 'Selalu tetapkan langkah berikutnya'), P('Review the funnel every Friday', 'Tinjau corongnya setiap Jumat')] }],
      quote: P('Track today. A stronger you tomorrow.', 'Lacak hari ini. Dirimu yang lebih kuat esok.')
    });
    var main = el('div', 'ts-main');
    var sent = a.filter(function (x) { return x.stage !== 'saved'; });
    main.appendChild(SH.stats([[a.length, P('in the tracker', 'di pelacak')], [sent.filter(function (x) { return !CLOSED[x.stage]; }).length, P('in progress', 'sedang berjalan')], [a.filter(function (x) { return rank(x.stage) >= rank('interview') || (x.hist || []).some(function (h) { return rank(h.s) >= rank('interview'); }); }).length, P('reached interview', 'sampai wawancara')], [a.filter(function (x) { return x.stage === 'offer' || x.stage === 'accepted'; }).length, P('offers', 'tawaran')]]));

    /* today */
    var du = dues(a);
    if (du.length) {
      var tc = SH.card({ kick: P('Today', 'Hari ini'), title: T(du.length + ' thing(s) need you', du.length + ' hal butuh perhatianmu') });
      var rows = el('div', 'ts-rows');
      du.slice(0, 8).forEach(function (d) { var r = SH.rowi({ icon: d.kind === 'follow' ? 'send' : d.kind === 'deadline' ? 'clock' : 'calendar', title: d.x.company + (d.x.role ? ' · ' + d.x.role : ''), sub: d.what + ' · ' + (d.kind === 'late' ? T('overdue since ', 'terlambat sejak ') : '') + fmt(d.at), actions: [SH.btn(P('Open', 'Buka'), { sm: true, ghost: true, onClick: function () { editing = d.x.id; rerender(); } })] }); if (d.kind === 'late') r.classList.add('late'); rows.appendChild(r); });
      tc.appendChild(rows); main.appendChild(tc);
    }

    if (editing || prefill) {
      var x = editing ? a.filter(function (y) { return y.id === editing; })[0] : null;
      var ed = editor(x || Object.assign({ stage: 'saved', tier: 'match' }, prefill || {}), !x);
      main.appendChild(ed);
      setTimeout(function () { if (ed.isConnected) ed.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
    }

    /* toolbar */
    var bar = el('div', 'trk-bar');
    var seg = el('div', 'rp-chips');
    [['board', P('Board', 'Papan'), 'layers'], ['list', P('List', 'Daftar'), 'list'], ['insights', P('Insights', 'Wawasan'), 'chart']].forEach(function (v) { var b = el('button', 'rp-chip' + (view === v[0] ? ' on' : ''), SH.ico(v[2]) + '<span>' + esc(L(v[1])) + '</span>'); b.type = 'button'; b.addEventListener('click', function () { view = v[0]; rerender(); }); seg.appendChild(b); });
    bar.appendChild(seg);
    var sr = SH.input('search', { value: q, placeholder: P('Search company or role', 'Cari perusahaan atau posisi') }); sr.setAttribute('aria-label', T('Search', 'Cari'));
    var tm = null; sr.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { q = sr.value; var pos = sr.selectionStart; rerender(); var n = shell.body.querySelector('.trk-bar input[type=search]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } }, 250); });
    bar.appendChild(sr);
    bar.appendChild(SH.btn(P('Add application', 'Tambah lamaran'), { sm: true, iconL: 'plus', onClick: function () { editing = null; prefill = {}; rerender(); setTimeout(function () { var n = shell.body.querySelector('#trk-company'); if (n) { n.scrollIntoView({ block: 'center' }); n.focus(); } }, 60); } }));
    main.appendChild(bar);

    var shown = a.filter(function (x) { return !q || (x.company + ' ' + (x.role || '')).toLowerCase().indexOf(q.toLowerCase()) >= 0; });
    if (!a.length && !prefill) {
      var e = SH.card({ kick: P('Start here', 'Mulai di sini'), title: P('Add the roles you are aiming for, then every application you send', 'Tambahkan peran yang kamu incar, lalu setiap lamaran yang kamu kirim') });
      e.appendChild(el('p', 'ts-p', esc(T('Five to ten roles in “To apply” is a good start. Move each card forward as you hear back; the insights appear as the numbers grow.', 'Lima sampai sepuluh peran di “Akan dilamar” adalah awal yang baik. Geser tiap kartu maju saat ada kabar; wawasannya muncul seiring bertambahnya angka.'))));
      main.appendChild(e);
    }
    if (view === 'board') main.appendChild(board(shown));
    else if (view === 'list') main.appendChild(shown.length ? table(shown) : el('p', 'rp-muted', esc(T('Nothing here yet.', 'Belum ada apa-apa.'))));
    else main.appendChild(insights(a));

    if (a.length) {
      var ex = el('div', 'ts-row rp-tools');
      ex.appendChild(SH.btn(P('Export CSV', 'Ekspor CSV'), { ghost: true, sm: true, icon: 'upload', onClick: function () { var l = document.createElement('a'); l.href = URL.createObjectURL(new Blob(['﻿' + csv(load())], { type: 'text/csv;charset=utf-8' })); l.download = 'applications.csv'; document.body.appendChild(l); l.click(); setTimeout(function () { URL.revokeObjectURL(l.href); l.remove(); }, 400); } }));
      main.appendChild(ex);
    }
    return SH.stage(hero, main);
  }

  window.MT_PACK_TRACKER = {
    view: viewFn,
    prefill: function (o) { prefill = { company: o.company || '', role: o.role || '', jd: o.jd || '', fit: o.fit || '', stage: 'saved', tier: 'match' }; editing = null; },
    load: load
  };
})();
