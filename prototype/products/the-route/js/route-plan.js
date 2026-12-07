/**
 * THE ROUTE — ROUTE PLANNER v2 (career instruments)
 * --------------------------------------------------
 * Three instruments that turn the course into a working system:
 *   readiness — a nine-dimension diagnostic, one dimension per module: three behavioural statements
 *               each, an evidence line, and the member's 12-month goal. The reading is a profile
 *               (radar), a band per dimension, the three priorities for that goal with the lessons
 *               that train them, and the change since the last reading.
 *   plan      — the 90-day plan: an objective, up to three key results with a baseline and a target,
 *               milestones per phase with an artefact, a witness and a due day, the actions of the
 *               current week, the day-30/60/90 checkpoints and a plan-quality check.
 *   wins      — the win log: dated entries with a category, what you did, the result and its number,
 *               the witness and the skills it shows; filters, a timeline, and harvests into CV bullets,
 *               a review summary and a promotion-case outline.
 * Ask AI: the plan and the log each carry a panel that sends the member's own plan or log to the AI
 * coach (js/mt-coach.js → /api/coach, kinds plan · win · ask) when the coach is open to them.
 *
 * Honesty contract: everything is self-assessed and computed on this device. The diagnostic mirrors
 * the member's own ratings back with module recommendations; it does not predict or promise a
 * promotion. AI answers are labelled as AI and are sent only when the member asks.
 * Storage: localStorage 'mt_route_plan' (synced with the member's account by js/mt-progress.js).
 * Skin: js/tool-shell.js + css/tool-shell.css (the .rp-* components at the end of that file).
 */
(function () {
  'use strict';
  var LS = 'mt_route_plan';
  var SH = window.MT_SHELL;
  if (!SH) return;
  function lang() { try { return localStorage.getItem('mtLang') === 'id' ? 'id' : 'en'; } catch (e) { return 'en'; } }
  function T(en, id) { return lang() === 'id' ? id : en; }
  function P(en, id) { return { en: en, id: id }; }
  function L(p) { return p ? (p[lang()] || p.en) : ''; }
  /* every read gets a well-formed record: a member who has not started yet has an empty plan and an empty log,
     never a missing one (the screens and the save callbacks read s.plan.krs, s.plan.wk, s.wins directly) */
  function store() {
    var s; try { s = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { s = null; }
    if (!s || typeof s !== 'object' || Array.isArray(s)) s = {};
    var pl = s.plan = s.plan && typeof s.plan === 'object' && !Array.isArray(s.plan) ? s.plan : {};
    pl.krs = Array.isArray(pl.krs) ? pl.krs : []; pl.ms = Array.isArray(pl.ms) ? pl.ms : [];
    pl.wk = pl.wk && typeof pl.wk === 'object' ? pl.wk : {}; pl.rev = pl.rev && typeof pl.rev === 'object' ? pl.rev : {};
    s.wins = Array.isArray(s.wins) ? s.wins : [];
    return s;
  }
  function save(s) { try { localStorage.setItem(LS, JSON.stringify(s)); } catch (e) {} }
  var pending = [], inFlush = false;
  function update(fn) { if (!inFlush && pending && pending.length) { inFlush = true; try { flush(); } finally { inFlush = false; } } var s = store(); fn(s); save(s); return s; }
  var el = SH.el, esc = SH.esc;
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function fmtDate(t) { try { return new Date(t).toLocaleDateString(lang() === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return new Date(t).toDateString(); } }
  function openLesson(n) { if (window.MT_LMS_PLAYER && window.MT_LMS_PLAYER.open) { close(); window.MT_LMS_PLAYER.open(n); } }

  /* ─── the diagnostic: one dimension per module ───
     [id, name, module, icon, [three statements], evidence prompt, [low, mid, high] readings, first action, lessons] */
  var DIMS = [
    ['arch', P('Career architecture', 'Arsitektur karier'), 1, 'compass', [
      P('I have a written 3 to 5 year destination, with way-stations and the assets each step needs.', 'Aku punya tujuan 3 sampai 5 tahun yang tertulis, dengan persinggahan dan aset yang dibutuhkan tiap langkah.'),
      P('This quarter has named targets for the skills, results and relationships I am building.', 'Kuartal ini punya target bernama untuk keahlian, hasil, dan relasi yang sedang kubangun.'),
      P('I review the plan on a set date and have written red lines I will not cross.', 'Aku meninjau rencana pada tanggal tetap dan punya garis merah tertulis yang tidak akan kulanggar.')],
      P('Where is it written down?', 'Di mana itu tertulis?'),
      [P('Your career is being decided by whatever comes next. One written destination changes that.', 'Kariermu sedang ditentukan oleh apa pun yang datang berikutnya. Satu tujuan tertulis mengubah itu.'),
       P('You have a direction; it needs dated way-stations and assets you can count.', 'Kamu punya arah; ia butuh persinggahan bertanggal dan aset yang bisa dihitung.'),
       P('You run your career as a design. Keep the review date and test it against the market.', 'Kamu menjalankan karier sebagai rancangan. Pertahankan tanggal tinjauan dan uji ke pasar.')],
      P('Write your destination in three versions and the floor you would accept (Lesson 1.2).', 'Tulis tujuanmu dalam tiga versi dan batas bawah yang masih bisa kamu terima (Pelajaran 1.2).'), ['1.1', '1.2', '1.3']],
    ['perf', P('Performance', 'Kinerja'), 2, 'chart', [
      P('I know what my organisation and my manager actually measure, and my effort follows it.', 'Aku tahu apa yang sungguh diukur organisasi dan atasanku, dan usahaku mengikutinya.'),
      P('I ask for specific developmental feedback at least monthly and act on it.', 'Aku meminta umpan balik pengembangan yang spesifik minimal sebulan sekali dan menindaklanjutinya.'),
      P('My workload is set deliberately: I state my capacity and protect recovery time.', 'Beban kerjaku diatur dengan sengaja: aku menyatakan kapasitas dan menjaga waktu pemulihan.')],
      P('Which criteria, and the last feedback you acted on?', 'Kriteria apa, dan umpan balik terakhir yang kamu tindak lanjuti?'),
      [P('You may be working hard on things nobody scores. Read the review form now, not in month twelve.', 'Bisa jadi kamu bekerja keras pada hal yang tidak dinilai siapa pun. Baca formulir penilaian sekarang, bukan di bulan kedua belas.'),
       P('You know the game; make the feedback loop regular and specific.', 'Kamu paham permainannya; buat lingkar umpan baliknya teratur dan spesifik.'),
       P('Your effort and the scoring line up. Guard the recovery floor so it lasts.', 'Usahamu dan cara penilaiannya sudah selaras. Jaga batas pemulihan agar bertahan.')],
      P('Decode your official system and ask your manager the three scoreboard questions (Lesson 2.1).', 'Bedah sistem resmimu dan ajukan tiga pertanyaan papan skor kepada atasan (Pelajaran 2.1).'), ['2.1', '2.3', '2.4']],
    ['relate', P('Working relationships', 'Relasi kerja'), 3, 'people', [
      P('I run my one-on-ones with an agenda and adapt to how my manager likes to work.', 'Aku menjalankan pertemuan empat mata dengan agenda dan menyesuaikan diri dengan cara kerja atasanku.'),
      P('Peers would call me reliable: precise commitments, early warnings, closed loops.', 'Rekan akan menyebutku andal: janji yang presisi, peringatan dini, dan urusan yang dituntaskan.'),
      P('I know who influences the decisions that affect my work, and I talk to them before meetings.', 'Aku tahu siapa yang memengaruhi keputusan yang berdampak pada pekerjaanku, dan aku berbicara dengan mereka sebelum rapat.')],
      P('Name one relationship that got stronger this quarter.', 'Sebut satu relasi yang makin kuat kuartal ini.'),
      [P('Work travels through people. Start with your manager: map their pressures and priorities.', 'Pekerjaan berjalan lewat orang. Mulailah dari atasanmu: petakan tekanan dan prioritasnya.'),
       P('Your core relationships work; widen them across teams before you need them.', 'Relasi intimu berjalan; perluas ke tim lain sebelum kamu membutuhkannya.'),
       P('People trust your word. Use that trust to bring others along.', 'Orang memercayai ucapanmu. Pakai kepercayaan itu untuk mengajak orang lain maju.')],
      P('Write your manager’s one-page map: pressures, priorities, preferences (Lesson 3.1).', 'Tulis peta satu halaman tentang atasanmu: tekanan, prioritas, preferensi (Pelajaran 3.1).'), ['3.1', '3.2', '3.3']],
    ['vis', P('Visibility', 'Visibilitas'), 4, 'eye', [
      P('My work produces artefacts that reach rooms I am not in.', 'Pekerjaanku menghasilkan artefak yang sampai ke ruangan yang tidak kuhadiri.'),
      P('I know the two or three words my name triggers at work, because I have asked.', 'Aku tahu dua atau tiga kata yang terlintas saat namaku disebut di kantor, karena aku sudah bertanya.'),
      P('I share progress in a short written update on a regular rhythm.', 'Aku membagikan kemajuan lewat kabar tertulis singkat secara rutin.')],
      P('What artefact travelled without you recently?', 'Artefak apa yang baru-baru ini sampai tanpa dirimu?'),
      [P('Good work that nobody sees is not counted. One weekly written line starts the record.', 'Kerja bagus yang tak terlihat tidak terhitung. Satu baris tertulis tiap minggu memulai catatannya.'),
       P('You are seen by the people near you; make the evidence travel further.', 'Orang di dekatmu sudah melihatmu; buat buktinya sampai lebih jauh.'),
       P('Your work speaks in rooms you are not in. Keep it factual and generous with credit.', 'Kerjamu berbicara di ruangan yang tak kamu hadiri. Jaga agar tetap faktual dan murah hati dalam memberi kredit.')],
      P('Start the weekly line to your manager: done, changed, thanks, next (Lesson 4.1).', 'Mulai kabar mingguan untuk atasanmu: selesai, berubah, terima kasih, berikutnya (Pelajaran 4.1).'), ['4.1', '4.4', '2.2']],
    ['promo', P('Promotion readiness', 'Kesiapan promosi'), 5, 'trophy', [
      P('I know the criteria for the next level and where my case is thin.', 'Aku tahu kriteria level berikutnya dan di bagian mana kasusku masih tipis.'),
      P('My win log is current: results with numbers and witnesses, logged weekly.', 'Catatan kemenanganku terkini: hasil berangka dan bersaksi, dicatat setiap minggu.'),
      P('I know when promotion files close and who argues for candidates in the room.', 'Aku tahu kapan berkas promosi ditutup dan siapa yang membela kandidat di ruang keputusan.')],
      P('Which criterion is your thinnest?', 'Kriteria mana yang paling tipis buktinya?'),
      [P('A promotion is decided about you, without you. Learn the rules and start the file.', 'Promosi diputuskan tentang dirimu, tanpa dirimu. Pelajari aturannya dan mulai berkasnya.'),
       P('You know the rules; fill the thin criterion with evidence before the window opens.', 'Kamu tahu aturannya; isi kriteria yang tipis dengan bukti sebelum jendelanya dibuka.'),
       P('Your case is built. Time the conversation and name your gaps before others do.', 'Kasusmu sudah terbangun. Atur waktu pembicaraannya dan sebut celahmu sebelum orang lain menyebutnya.')],
      P('Read the formal rules from HR documents and start your evidence file (Lesson 5.1).', 'Baca aturan resmi dari dokumen HR dan mulai berkas buktimu (Pelajaran 5.1).'), ['5.1', '5.2', '5.3']],
    ['circle', P('Mentors and sponsors', 'Mentor dan sponsor'), 6, 'handshake', [
      P('I have at least one mentor I meet with a purpose and a question each time.', 'Aku punya setidaknya satu mentor yang kutemui dengan tujuan dan satu pertanyaan setiap kali.'),
      P('Someone senior has seen my work closely enough to vouch for me.', 'Ada orang senior yang sudah melihat kerjaku cukup dekat untuk menjaminku.'),
      P('I give back: I help my mentors, peers and juniors without being asked.', 'Aku memberi balik: aku membantu mentor, rekan, dan junior tanpa diminta.')],
      P('Who would speak for you, and what have they seen?', 'Siapa yang akan berbicara untukmu, dan apa yang sudah mereka lihat?'),
      [P('Nobody speaks for you yet. Start with one mentor and one clear question.', 'Belum ada yang berbicara untukmu. Mulailah dengan satu mentor dan satu pertanyaan yang jelas.'),
       P('You have advice; now earn a sponsor by delivering where a senior can see it.', 'Kamu sudah punya penasihat; kini raih sponsor dengan bekerja di tempat yang terlihat oleh orang senior.'),
       P('You have a circle that vouches for you. Keep it two-way.', 'Kamu punya lingkaran yang menjaminmu. Jaga agar tetap dua arah.')],
      P('Ask one person for a 30-minute conversation with one specific question (Lesson 6.2).', 'Minta satu orang untuk percakapan 30 menit dengan satu pertanyaan spesifik (Pelajaran 6.2).'), ['6.1', '6.2', '6.3']],
    ['move', P('Career mobility', 'Mobilitas karier'), 7, 'map', [
      P('I can say what my current role still builds in me, and when that will flatten.', 'Aku bisa menyebut apa yang masih dibangun peranku sekarang, dan kapan itu akan mendatar.'),
      P('I know the internal moves open to me and the people who decide them.', 'Aku tahu perpindahan internal yang terbuka bagiku dan orang-orang yang memutuskannya.'),
      P('I compare options on written criteria, not on a bad week or a friend’s title.', 'Aku membandingkan pilihan dengan kriteria tertulis, bukan karena minggu yang buruk atau jabatan teman.')],
      P('What would make you move, in one sentence?', 'Apa yang akan membuatmu pindah, dalam satu kalimat?'),
      [P('Moves are happening to you, or not at all. Write the reasons that would justify one.', 'Perpindahan terjadi begitu saja padamu, atau tidak sama sekali. Tulis alasan yang layak untuk pindah.'),
       P('You know your curve; map the inside options before looking outside.', 'Kamu tahu kurva peranmu; petakan pilihan di dalam sebelum menengok ke luar.'),
       P('You move for reasons, not moods. Keep the criteria current.', 'Kamu pindah karena alasan, bukan suasana hati. Jaga kriteriamu tetap terkini.')],
      P('Place yourself on your role’s learning curve and write the move criteria (Lesson 7.1).', 'Tempatkan dirimu pada kurva belajar peranmu dan tulis kriteria pindah (Pelajaran 7.1).'), ['7.1', '7.2', '7.3']],
    ['money', P('Financial foundation', 'Fondasi finansial'), 8, 'coins', [
      P('Saving happens automatically on payday, before I spend.', 'Menabung terjadi otomatis saat gajian, sebelum aku membelanjakan.'),
      P('I have an emergency fund that is built or building to a set target.', 'Aku punya dana darurat yang sudah atau sedang dibangun menuju target tertentu.'),
      P('I know my total compensation and how it compares with the market.', 'Aku tahu total kompensasiku dan perbandingannya dengan pasar.')],
      P('How many months of expenses could you cover today?', 'Berapa bulan pengeluaran yang bisa kamu tutup hari ini?'),
      [P('Without a runway, every career choice is made under pressure. Automate one transfer this month.', 'Tanpa dana cadangan, setiap pilihan karier dibuat di bawah tekanan. Otomatiskan satu transfer bulan ini.'),
       P('The habit exists; set the runway target and benchmark your pay.', 'Kebiasaannya sudah ada; tetapkan target dana cadangan dan bandingkan gajimu.'),
       P('Your savings buy you choices. Keep investing in the skills that raise your income.', 'Tabunganmu membeli pilihan. Terus berinvestasi pada keahlian yang menaikkan penghasilanmu.')],
      P('Set a savings default you could keep in your worst month (Lesson 8.2).', 'Tetapkan potongan tabungan yang tetap bisa kamu jaga di bulan terburukmu (Pelajaran 8.2).'), ['8.1', '8.2', '8.4']],
    ['lead', P('Leadership foundations', 'Fondasi kepemimpinan'), 9, 'star', [
      P('In meetings I give the answer first, then the reasons, and I stop.', 'Dalam rapat aku memberi jawaban lebih dulu, lalu alasannya, dan berhenti.'),
      P('I help others grow by asking before telling, and I give credit away.', 'Aku membantu orang lain berkembang dengan bertanya sebelum memberi tahu, dan memberikan kredit kepada orang lain.'),
      P('I take ownership of outcomes beyond my own tasks, and own my mistakes first.', 'Aku ikut bertanggung jawab atas hasil di luar tugasku sendiri, dan mengakui kesalahanku lebih dulu.')],
      P('One moment this quarter when you led without the title.', 'Satu momen kuartal ini saat kamu memimpin tanpa jabatan.'),
      [P('Leadership is practised before it is awarded. Start with how you speak in meetings.', 'Kepemimpinan dilatih sebelum diberikan. Mulailah dari caramu berbicara dalam rapat.'),
       P('You lead your own work well; now multiply through others.', 'Kamu memimpin pekerjaanmu sendiri dengan baik; kini lipat gandakan lewat orang lain.'),
       P('People already follow you. Make the next level’s scope your practice ground.', 'Orang sudah mengikutimu. Jadikan cakupan level berikutnya tempat latihanmu.')],
      P('Practise answer first, three reasons, detail on request, for two weeks (Lesson 9.1).', 'Latih jawaban dulu, tiga alasan, detail bila diminta, selama dua minggu (Pelajaran 9.1).'), ['9.1', '9.2', '9.4']]
  ];
  var GOALS = [
    ['grow', P('Grow and perform in my current role', 'Bertumbuh dan berkinerja di peranku sekarang'), { perf: 1.5, relate: 1.3, vis: 1.1, arch: 1, promo: .8, circle: .9, move: .6, money: .9, lead: 1 }],
    ['promo', P('Earn a promotion within 12 months', 'Meraih promosi dalam 12 bulan'), { promo: 1.6, vis: 1.4, perf: 1.3, circle: 1.3, lead: 1.1, relate: 1, arch: .9, move: .5, money: .7 }],
    ['move', P('Move to a new role or company', 'Pindah ke peran atau perusahaan baru'), { move: 1.6, arch: 1.4, circle: 1.2, vis: 1.2, money: 1.1, perf: .9, promo: .6, relate: .8, lead: .9 }],
    ['lead', P('Prepare to lead people', 'Bersiap memimpin orang'), { lead: 1.6, relate: 1.4, circle: 1.1, vis: 1, perf: 1, promo: 1, arch: .9, move: .6, money: .7 }],
    ['secure', P('Build a secure foundation (money and health)', 'Membangun fondasi yang aman (keuangan dan kesehatan)'), { money: 1.7, perf: 1.2, arch: 1.1, relate: .9, vis: .7, promo: .7, circle: .8, move: .8, lead: .7 }]
  ];
  function goalW(g) { var r = GOALS.filter(function (x) { return x[0] === g; })[0]; return r ? r[2] : null; }
  var BANDS = [[2.5, P('Building the foundations', 'Membangun fondasi'), 'lo'], [3.5, P('Developing', 'Sedang berkembang'), 'mid'], [4.3, P('Ready to accelerate', 'Siap melaju'), 'hi'], [9, P('Ready for the next level', 'Siap untuk level berikutnya'), 'top']];
  function bandOf(v) { for (var i = 0; i < BANDS.length; i++) if (v < BANDS[i][0]) return BANDS[i]; return BANDS[3]; }
  var LEVEL = [P('Rarely', 'Jarang'), P('Sometimes', 'Kadang'), P('Often', 'Sering'), P('Usually', 'Biasanya'), P('Consistently', 'Konsisten')];

  function dimScores(diag) {
    return DIMS.map(function (d) {
      var vals = [0, 1, 2].map(function (qi) { return (diag.scores || {})[d[0] + qi] || 0; });
      var done = vals.every(Boolean);
      var v = done ? vals.reduce(function (a, b) { return a + b; }, 0) / 3 : null;
      return { id: d[0], d: d, v: v, ev: ((diag.ev || {})[d[0]] || '').trim() };
    });
  }

  /* ─── shell ─── */
  var TABS = [['readiness', P('Readiness', 'Kesiapan')], ['plan', P('90-Day Plan', 'Rencana 90 Hari')], ['wins', P('Win Log', 'Catatan Kemenangan')]];
  var shell = null, tab = 'readiness', step = null, winFilter = { cat: 'all', q: '', period: 'all' }, editing = null;
  function build() {
    if (shell) return;
    shell = SH.mount({ id: 'routePlan', product: 'The Route', tool: 'Route Planner', scene: '../../assets/bg/journey-start.jpg', scenePos: '70% 40%', side: 'left', onClose: close });
  }
  function paintTabs() { shell.setTabs(TABS.map(function (t) { return { key: t[0], label: t[1], on: tab === t[0] }; }), function (k) { tab = k; render(); }); }
  function go(t) { tab = t; render(); }

  /* small builders */
  function chipBtn(label, on, onClick, cls) { var b = el('button', 'rp-chip' + (on ? ' on' : '') + (cls ? ' ' + cls : ''), esc(typeof label === 'string' ? label : L(label))); b.type = 'button'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.addEventListener('click', onClick); return b; }
  function textIn(type, value, ph, on) { var i = SH.input(type, { value: value || '', placeholder: ph }); if (on) i.addEventListener('input', function () { on(i.value); }); return i; }
  function lbl(text, forEl) { var l = el('label', 'rp-lbl', esc(L(text))); if (forEl) { forEl.id = forEl.id || 'rp' + uid(); l.htmlFor = forEl.id; } return l; }
  function copyText(text, btn) {
    function done() { if (btn) { var t = btn.querySelector('span'); var o = t.textContent; t.textContent = T('Copied', 'Tersalin'); setTimeout(function () { t.textContent = o; }, 1400); } }
    try { navigator.clipboard.writeText(text).then(done, function () { fallback(); }); } catch (e) { fallback(); }
    function fallback() { var ta = el('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); done(); }
  }
  function download(name, text) { var a = el('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400); }
  /* typing saves after a short pause; anything still pending is written before the view is drawn again */
  var saveTimer = null;
  function flush() { if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; } if (pending.length) { var fs = pending; pending = []; update(function (s) { fs.forEach(function (f) { f(s); }); }); } }
  function autosave(fn, flag) { pending.push(fn); if (saveTimer) clearTimeout(saveTimer); saveTimer = setTimeout(function () { saveTimer = null; flush(); if (flag) { flag.classList.add('on'); setTimeout(function () { flag.classList.remove('on'); }, 1100); } }, 450); }
  function savedFlag() { var f = el('span', 'ts-saved'); f.appendChild(SH.svg('checkCircle')); f.appendChild(el('span', null, esc(T('Saved', 'Tersimpan')))); return f; }

  /* ─── Ask AI (the AI coach) ─── */
  function loadCoach() {
    if (window.MT_COACH && window.MT_COACH.request) return Promise.resolve(window.MT_COACH);
    return new Promise(function (res) { var s = document.createElement('script'); s.src = '../../js/mt-coach.js'; s.onload = function () { res(window.MT_COACH || null); }; s.onerror = function () { res(null); }; document.head.appendChild(s); });
  }
  function signedIn() { try { return !!(window.MT_AUTH && window.MT_AUTH.user && window.MT_AUTH.user()) || !!localStorage.getItem('mt-session-user'); } catch (e) { return false; } }
  /* o: { title, intro, review: { label, kind, text() }, ask: { context() }, renderReview(feedback) } */
  function aiPanel(o) {
    var box = el('div', 'rp-ai');
    var head = el('div', 'rp-ai-h'); head.appendChild(SH.svg('sparkles')); head.appendChild(el('div', null, '<b>' + esc(L(o.title)) + '</b><span class="rp-beta">AI</span><p>' + esc(L(o.intro)) + '</p>')); box.appendChild(head);
    var bodyEl = el('div', 'rp-ai-b'); box.appendChild(bodyEl);
    bodyEl.appendChild(el('p', 'rp-muted', esc(T('Checking whether the AI coach is open to you…', 'Memeriksa apakah pelatih AI terbuka untukmu…'))));
    loadCoach().then(function (C) { return C ? C.statusFor('the-route').then(function (st) { return { C: C, st: st }; }) : { C: null, st: { available: false } }; }).then(function (r) {
      bodyEl.innerHTML = '';
      if (!r.st.available) {
        bodyEl.appendChild(el('p', 'rp-muted', esc(r.st.signed_in === false || !r.C
          ? T('Sign in to ask the AI coach about your own plan and log. Everything else here works without it.', 'Masuk untuk bertanya kepada pelatih AI tentang rencana dan catatanmu sendiri. Semua bagian lain tetap berjalan tanpanya.')
          : T('The AI coach is not open to members yet. Everything else here works without it.', 'Pelatih AI belum dibuka untuk anggota. Semua bagian lain tetap berjalan tanpanya.'))));
        return;
      }
      var left = el('p', 'rp-ai-left'); function paintLeft(n, per) { left.textContent = n == null ? '' : T(n + ' of ' + per + ' AI reviews left today', 'Sisa ' + n + ' dari ' + per + ' ulasan AI hari ini'); }
      paintLeft(r.st.remaining, r.st.per_member);
      var out = el('div', 'rp-ai-out'); var err = el('p', 'rp-err');
      if (o.review) {
        var rb = SH.btn(o.review.label, { icon: 'sparkles', onClick: function () {
          var t = o.review.text(); if (!t || t.length < 15) { err.textContent = L(o.review.empty); return; }
          rb.disabled = true; err.textContent = ''; out.innerHTML = '<p class="rp-muted">' + esc(T('The coach is reading…', 'Pelatih sedang membaca…')) + '</p>';
          r.C.request(o.review.kind, { text: t.slice(0, 5000) }).then(function (res) {
            rb.disabled = false;
            if (!res.ok) { out.innerHTML = ''; err.textContent = res.message; return; }
            paintLeft(res.remaining, res.per); out.innerHTML = ''; out.appendChild(o.renderReview(res.feedback));
            if (res.note) out.appendChild(el('p', 'rp-muted', esc(res.note)));
          });
        } });
        var row = el('div', 'ts-row'); row.appendChild(rb); bodyEl.appendChild(row);
      }
      if (o.ask) {
        var q = textIn('textarea', '', o.ask.ph); q.maxLength = 600; q.classList.add('rp-ask');
        bodyEl.appendChild(lbl(P('Ask a question', 'Ajukan pertanyaan'), q)); bodyEl.appendChild(q);
        var sugg = el('div', 'rp-chips');
        (o.ask.examples || []).forEach(function (ex) { sugg.appendChild(chipBtn(ex, false, function () { q.value = L(ex); q.focus(); }, 'ghost')); });
        bodyEl.appendChild(sugg);
        var ab = SH.btn(P('Ask the coach', 'Tanya pelatih'), { icon: 'send', onClick: function () {
          if (q.value.trim().length < 8) { err.textContent = T('Write a full question first.', 'Tulis dulu pertanyaan yang lengkap.'); q.focus(); return; }
          ab.disabled = true; err.textContent = ''; out.innerHTML = '<p class="rp-muted">' + esc(T('The coach is thinking…', 'Pelatih sedang berpikir…')) + '</p>';
          r.C.request('ask', { question: o.ask.context().slice(0, 5000), text: q.value.trim() }).then(function (res) {
            ab.disabled = false;
            if (!res.ok) { out.innerHTML = ''; err.textContent = res.message; return; }
            paintLeft(res.remaining, res.per); out.innerHTML = '';
            var f = res.feedback, d = el('div', 'rp-ai-ans');
            d.appendChild(el('p', 'rp-asked', '<b>' + esc(T('You asked: ', 'Pertanyaanmu: ')) + '</b>' + esc(q.value.trim())));
            d.appendChild(el('p', null, esc(f.answer || f.text || '')));
            if (f.actions && f.actions.length) { d.appendChild(el('h5', null, esc(T('Next actions', 'Langkah berikutnya')))); var ul = el('ul'); f.actions.forEach(function (a) { ul.appendChild(el('li', null, esc(a))); }); d.appendChild(ul); }
            out.appendChild(d);
            if (res.note) out.appendChild(el('p', 'rp-muted', esc(res.note)));
          });
        } });
        var row2 = el('div', 'ts-row'); row2.appendChild(ab); bodyEl.appendChild(row2);
      }
      bodyEl.appendChild(err); bodyEl.appendChild(out); bodyEl.appendChild(left);
      bodyEl.appendChild(el('p', 'rp-fine', esc(r.C.privacy ? r.C.privacy(r.st, true) : T('Written by an AI model and sometimes wrong: check it against your situation. What you send is used for this one answer and not stored on our servers.', 'Ditulis oleh model AI dan kadang keliru: cocokkan dengan situasimu. Yang kamu kirim dipakai untuk jawaban ini saja dan tidak disimpan di server kami.'))));
    });
    return box;
  }
  function list(title, items) { var d = el('div', 'rp-ai-sec'); d.appendChild(el('h5', null, esc(L(title)))); var ul = el('ul'); items.forEach(function (x) { ul.appendChild(el('li', null, esc(x))); }); d.appendChild(ul); return d; }

  /* ═══ 1 · READINESS DIAGNOSTIC ═══ */
  function readinessView() {
    var s = store(); s.diag = s.diag || { scores: {}, ev: {} };
    var diag = s.diag; diag.scores = diag.scores || {}; diag.ev = diag.ev || {};
    var answered = Object.keys(diag.scores).filter(function (k) { return diag.scores[k]; }).length, total = DIMS.length * 3;
    if (step === null) step = answered === total && diag.goal ? 'result' : (diag.goal ? Math.min(DIMS.length - 1, firstOpen(diag)) : 'goal');

    var hero = SH.hero({
      kicker: P('Instrument 1 · Readiness diagnostic', 'Instrumen 1 · Diagnostik kesiapan'),
      title: { en: ['Nine dimensions,', 'one honest reading'], id: ['Sembilan dimensi,', 'satu pembacaan jujur'] },
      sub: P('Twenty-seven statements about the last quarter, one dimension per module of The Route. About eight minutes. The reading ranks your priorities for the goal you choose.', 'Dua puluh tujuh pernyataan tentang kuartal terakhir, satu dimensi untuk tiap modul The Route. Sekitar delapan menit. Pembacaannya mengurutkan prioritasmu untuk tujuan yang kamu pilih.'),
      chip: P('The evidence rule: if you cannot show it, rate it lower.', 'Aturan bukti: kalau tidak bisa kamu tunjukkan, beri nilai lebih rendah.'),
      side: [{ icon: 'clock', title: P('How it works', 'Cara kerjanya'), list: [P('Choose your goal for the next 12 months', 'Pilih tujuanmu untuk 12 bulan ke depan'), P('Rate three statements per dimension', 'Nilai tiga pernyataan per dimensi'), P('Note one piece of evidence', 'Catat satu bukti'), P('Read your profile and priorities', 'Baca profil dan prioritasmu')] }],
      tagline: [P('Greater awareness', 'Kesadaran yang lebih besar'), P('creates a clearer route.', 'menciptakan rute yang lebih jelas.')],
      quote: P('Clarity today builds momentum tomorrow.', 'Kejernihan hari ini membangun momentum esok.')
    });
    var main = el('div', 'ts-main');

    /* progress rail: goal → nine dimensions → reading */
    var rail = el('div', 'rp-rail');
    var railItems = [['goal', P('Goal', 'Tujuan'), 'target']].concat(DIMS.map(function (d, i) { return [i, d[1], d[3]]; })).concat([['result', P('Reading', 'Pembacaan'), 'chart']]);
    railItems.forEach(function (r) {
      var done = r[0] === 'goal' ? !!diag.goal : r[0] === 'result' ? answered === total : [0, 1, 2].every(function (qi) { return diag.scores[DIMS[r[0]][0] + qi]; });
      var b = el('button', 'rp-railb' + (step === r[0] ? ' on' : '') + (done ? ' done' : '')); b.type = 'button';
      b.title = L(r[1]); b.setAttribute('aria-label', L(r[1]));
      b.appendChild(SH.svg(done && step !== r[0] ? 'check' : r[2]));
      if (r[0] === 'result' && answered < total) b.disabled = true;
      b.addEventListener('click', function () { step = r[0]; render(); });
      rail.appendChild(b);
    });
    var prog = el('div', 'rp-prog'); prog.appendChild(rail);
    prog.appendChild(el('p', 'rp-prog-t', esc(T(answered + ' of ' + total + ' statements rated', answered + ' dari ' + total + ' pernyataan sudah dinilai'))));
    var bar = SH.bar(answered / total * 100); prog.appendChild(bar);
    main.appendChild(prog);

    if (step === 'goal') main.appendChild(goalStep(diag));
    else if (step === 'result') main.appendChild(resultStep(s));
    else main.appendChild(dimStep(step, diag, function () { /* live counter, no re-render */
      var s2 = store(); var n = Object.keys((s2.diag || {}).scores || {}).filter(function (k) { return s2.diag.scores[k]; }).length;
      prog.querySelector('.rp-prog-t').textContent = T(n + ' of ' + total + ' statements rated', n + ' dari ' + total + ' pernyataan sudah dinilai');
      bar.querySelector('i').style.width = (n / total * 100) + '%';
      var rb = rail.children[step + 1]; if ([0, 1, 2].every(function (qi) { return s2.diag.scores[DIMS[step][0] + qi]; })) rb.classList.add('done');
      rail.lastChild.disabled = n < total;
    }));
    return SH.stage(hero, main);
  }
  function firstOpen(diag) { for (var i = 0; i < DIMS.length; i++) if (![0, 1, 2].every(function (qi) { return diag.scores[DIMS[i][0] + qi]; })) return i; return 0; }

  function goalStep(diag) {
    var c = SH.card({ kick: P('Step 1', 'Langkah 1'), title: P('What do you want the next 12 months to achieve?', 'Apa yang ingin kamu capai dalam 12 bulan ke depan?'), text: T('Your goal sets the weight of each dimension, so the reading puts first what matters most for it.', 'Tujuanmu menentukan bobot tiap dimensi, sehingga pembacaannya mendahulukan yang paling penting untuk tujuan itu.') });
    var g = el('div', 'rp-goals');
    GOALS.forEach(function (gl, i) {
      var b = el('button', 'rp-goal' + (diag.goal === gl[0] ? ' on' : '')); b.type = 'button';
      b.appendChild(SH.svg(['chart', 'trophy', 'map', 'people', 'shield'][i]));
      b.appendChild(el('span', null, esc(L(gl[1]))));
      b.addEventListener('click', function () { update(function (s) { s.diag = s.diag || { scores: {}, ev: {} }; s.diag.goal = gl[0]; }); step = firstOpen(store().diag); render(); });
      g.appendChild(b);
    });
    c.appendChild(g);
    var row = el('div', 'rp-inline');
    var months = textIn('number', diag.months || '', P('e.g. 14', 'mis. 14'), function (v) { update(function (s) { s.diag = s.diag || { scores: {} }; s.diag.months = v; }); });
    months.min = 0; months.max = 600; months.style.maxWidth = '120px';
    row.appendChild(lbl(P('Months in your current role (optional)', 'Berapa bulan di peranmu sekarang (opsional)'), months)); row.appendChild(months);
    c.appendChild(row);
    return c;
  }

  function dimStep(i, diag, onChange) {
    var d = DIMS[i];
    var c = el('div', 'ts-card rp-dim');
    var top = el('div', 'rp-dim-h');
    var ic = el('div', 'ts-ico'); ic.innerHTML = SH.ico(d[3]); top.appendChild(ic);
    top.appendChild(el('div', null, '<div class="ts-kick">' + esc(T('Dimension ' + (i + 1) + ' of 9 · Module ' + d[2], 'Dimensi ' + (i + 1) + ' dari 9 · Modul ' + d[2])) + '</div><h3>' + esc(L(d[1])) + '</h3>'));
    c.appendChild(top);
    c.appendChild(el('p', 'ts-p', esc(T('In the last quarter, how often was each statement true for you?', 'Dalam kuartal terakhir, seberapa sering tiap pernyataan benar bagimu?'))));
    d[4].forEach(function (q, qi) {
      var key = d[0] + qi, row = el('div', 'rp-q');
      row.appendChild(el('p', null, esc(L(q))));
      var sc = el('div', 'rp-scale'); sc.setAttribute('role', 'radiogroup'); sc.setAttribute('aria-label', L(q));
      LEVEL.forEach(function (lv, k) {
        var b = el('button', 'rp-sc' + (diag.scores[key] === k + 1 ? ' on' : '')); b.type = 'button';
        b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', diag.scores[key] === k + 1 ? 'true' : 'false');
        b.innerHTML = '<b>' + (k + 1) + '</b><span>' + esc(L(lv)) + '</span>';
        b.addEventListener('click', function () {
          update(function (s) { s.diag = s.diag || { scores: {} }; s.diag.scores = s.diag.scores || {}; s.diag.scores[key] = k + 1; });
          [].forEach.call(sc.children, function (x, j) { x.classList.toggle('on', j === k); x.setAttribute('aria-checked', j === k ? 'true' : 'false'); });
          row.classList.add('done'); onChange();
        });
        sc.appendChild(b);
      });
      if (diag.scores[key]) row.classList.add('done');
      row.appendChild(sc); c.appendChild(row);
    });
    var ev = textIn('text', diag.ev[d[0]] || '', d[5], function (v) { autosave(function (s) { s.diag = s.diag || { scores: {} }; s.diag.ev = s.diag.ev || {}; s.diag.ev[d[0]] = v.slice(0, 200); }); });
    ev.maxLength = 200;
    var evw = el('div', 'rp-ev'); evw.appendChild(lbl(P('Evidence (optional): ', 'Bukti (opsional): '), ev)); evw.firstChild.textContent += L(d[5]); evw.appendChild(ev); c.appendChild(evw);
    var nav = el('div', 'rp-nav');
    nav.appendChild(SH.btn(P('Back', 'Kembali'), { ghost: true, iconL: 'arrowL', onClick: function () { step = i === 0 ? 'goal' : i - 1; render(); } }));
    nav.appendChild(SH.btn(i === DIMS.length - 1 ? P('See my reading', 'Lihat pembacaanku') : P('Next dimension', 'Dimensi berikutnya'), { icon: 'arrow', onClick: function () {
      var s = store(); var missing = [0, 1, 2].filter(function (qi) { return !(s.diag.scores || {})[d[0] + qi]; });
      if (missing.length) { var q = c.querySelectorAll('.rp-q')[missing[0]]; q.classList.add('need'); q.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(function () { q.classList.remove('need'); }, 1400); return; }
      if (i === DIMS.length - 1) { var n = Object.keys(s.diag.scores).filter(function (k) { return s.diag.scores[k]; }).length; step = n === DIMS.length * 3 ? 'result' : firstOpen(s.diag); } else step = i + 1;
      render();
    } }));
    c.appendChild(nav);
    return c;
  }

  function radar(cur, prev) {
    var N = DIMS.length, R = 120, cx = 160, cy = 150;
    function pt(i, v) { var a = -Math.PI / 2 + i * 2 * Math.PI / N, r = R * v / 5; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
    var g = '';
    [1, 2, 3, 4, 5].forEach(function (lv) { g += '<polygon class="rg" points="' + DIMS.map(function (_, i) { return pt(i, lv).join(','); }).join(' ') + '"/>'; });
    DIMS.forEach(function (d, i) { var p = pt(i, 5); g += '<line class="ra" x1="' + cx + '" y1="' + cy + '" x2="' + p[0] + '" y2="' + p[1] + '"/>'; var q = pt(i, 6.05); g += '<text x="' + q[0] + '" y="' + q[1] + '" text-anchor="' + (q[0] < cx - 8 ? 'end' : q[0] > cx + 8 ? 'start' : 'middle') + '" dominant-baseline="middle">' + esc(L(d[1]).split(' ')[0]) + '</text>'; });
    if (prev) g += '<polygon class="rp-prev" points="' + prev.map(function (v, i) { return pt(i, v || 0).join(','); }).join(' ') + '"/>';
    g += '<polygon class="rp-cur" points="' + cur.map(function (v, i) { return pt(i, v || 0).join(','); }).join(' ') + '"/>';
    cur.forEach(function (v, i) { var p = pt(i, v || 0); g += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.5"/>'; });
    var w = el('div', 'rp-radar'); w.innerHTML = '<svg viewBox="-30 0 380 300" role="img" aria-label="' + esc(T('Readiness profile across nine dimensions', 'Profil kesiapan di sembilan dimensi')) + '">' + g + '</svg>';
    return w;
  }

  function resultStep(s) {
    var diag = s.diag, sc = dimScores(diag), W = goalW(diag.goal) || {};
    var avg = sc.reduce(function (a, x) { return a + x.v; }, 0) / sc.length, bd = bandOf(avg);
    var hist = diag.history || [], prev = hist.length ? hist[hist.length - 1] : null;
    var prevVals = prev && prev.dims ? DIMS.map(function (d) { var r = prev.dims.filter(function (x) { return x.id === d[0]; })[0]; return r ? r.v : null; }) : null;
    var wrap = el('div', 'rp-res');

    var top = SH.card({ kick: P('Your reading', 'Pembacaanmu'), title: L(bd[1]) + ' · ' + avg.toFixed(1) + ' / 5' });
    top.appendChild(el('p', 'ts-p', esc(T('Goal: ', 'Tujuan: ') + L((GOALS.filter(function (g) { return g[0] === diag.goal; })[0] || GOALS[0])[1]) + '. ' + T('Self-assessed on this device: a map for the next 90 days, not a verdict and not a promotion prediction.', 'Dinilai sendiri di perangkat ini: peta untuk 90 hari ke depan, bukan vonis dan bukan ramalan promosi.'))));
    var grid = el('div', 'rp-res-grid');
    grid.appendChild(radar(sc.map(function (x) { return x.v; }), prevVals && prevVals.every(function (v) { return v != null; }) ? prevVals : null));
    var bars = el('div', 'rp-bars');
    sc.forEach(function (x, i) {
      var b = bandOf(x.v), r = el('div', 'rp-bar ' + b[2]);
      var delta = prevVals && prevVals[i] != null ? x.v - prevVals[i] : null;
      r.innerHTML = '<div class="rp-bar-h"><span>' + esc(L(x.d[1])) + '</span><b>' + x.v.toFixed(1) + (delta != null && Math.abs(delta) >= .05 ? ' <em class="' + (delta > 0 ? 'up' : 'down') + '">' + (delta > 0 ? '+' : '') + delta.toFixed(1) + '</em>' : '') + '</b></div>';
      r.appendChild(SH.bar(x.v / 5 * 100));
      if (!x.ev && x.v >= 4) r.appendChild(el('small', 'rp-warnl', esc(T('High rating, no evidence noted', 'Nilai tinggi, belum ada bukti dicatat'))));
      bars.appendChild(r);
    });
    grid.appendChild(bars);
    top.appendChild(grid);
    if (prevVals) top.appendChild(el('p', 'rp-legend', '<i class="c"></i>' + esc(T('This reading', 'Pembacaan ini')) + ' <i class="p"></i>' + esc(T('Previous reading, ', 'Pembacaan sebelumnya, ') + fmtDate(prev.date))));
    wrap.appendChild(top);

    /* priorities: the biggest gap weighted for the goal */
    var ranked = sc.map(function (x) { return { x: x, p: (5 - x.v) * (W[x.id] || 1) }; }).sort(function (a, b) { return b.p - a.p; });
    var pc = SH.card({ kick: P('Your three priorities', 'Tiga prioritasmu'), title: P('Where the next 90 days pay most for your goal', 'Di mana 90 hari ke depan paling berguna untuk tujuanmu') });
    ranked.slice(0, 3).forEach(function (r, k) {
      var d = r.x.d, b = bandOf(r.x.v), it = el('div', 'rp-pri');
      it.appendChild(el('div', 'rp-pri-n', String(k + 1)));
      var tx = el('div');
      tx.appendChild(el('h4', null, esc(L(d[1])) + ' <small>' + r.x.v.toFixed(1) + ' / 5 · ' + esc(L(b[1])) + '</small>'));
      tx.appendChild(el('p', null, esc(L(d[6][b[2] === 'lo' ? 0 : b[2] === 'mid' ? 1 : 2]))));
      tx.appendChild(el('p', 'rp-act', '<b>' + esc(T('First action: ', 'Langkah pertama: ')) + '</b>' + esc(L(d[7]))));
      var lr = el('div', 'rp-chips');
      d[8].forEach(function (n) { lr.appendChild(chipBtn(T('Lesson ', 'Pelajaran ') + n, false, function () { openLesson(n); }, 'ghost')); });
      lr.appendChild(chipBtn(P('Make it my 90-day objective', 'Jadikan tujuan 90 hariku'), false, function () {
        update(function (s2) { s2.plan = s2.plan || {}; if (s2.plan.objective && !confirm(T('Replace the objective of your current plan?', 'Ganti tujuan rencanamu yang sekarang?'))) return; s2.plan.objective = L(d[7]).replace(/\s*\((Lesson|Pelajaran) [\d.]+\)\.?$/, '').replace(/\.$/, '') + T(', and show the result to my manager by day 90', ', dan tunjukkan hasilnya kepada atasan paling lambat hari ke-90'); s2.plan.dim = d[0]; s2.plan.started = s2.plan.started || Date.now(); });
        go('plan');
      }, 'gold'));
      tx.appendChild(lr);
      it.appendChild(tx);
      pc.appendChild(it);
    });
    wrap.appendChild(pc);

    var strong = sc.slice().sort(function (a, b) { return b.v - a.v; }).slice(0, 2);
    var sc2 = SH.card({ kick: P('Strengths to use', 'Kekuatan untuk dipakai'), title: P('Lead with these while you build the rest', 'Andalkan ini sambil membangun yang lain') });
    strong.forEach(function (x) { sc2.appendChild(SH.check(true, '<b>' + esc(L(x.d[1])) + '</b> · ' + x.v.toFixed(1) + ' / 5. ' + esc(L(x.d[6][bandOf(x.v)[2] === 'lo' ? 0 : bandOf(x.v)[2] === 'mid' ? 1 : 2])))); });
    wrap.appendChild(sc2);

    /* history */
    var hc = SH.card({ kick: P('Readings over time', 'Pembacaan dari waktu ke waktu'), title: hist.length ? T(hist.length + ' saved reading(s)', hist.length + ' pembacaan tersimpan') : P('Save this reading to track change', 'Simpan pembacaan ini untuk melacak perubahan') });
    if (hist.length) {
      var rows = el('div', 'ts-rows');
      hist.slice(-6).reverse().forEach(function (rec) { var a = rec.dims.reduce(function (t, d) { return t + d.v; }, 0) / rec.dims.length; rows.appendChild(SH.rowi({ icon: 'calendar', title: fmtDate(rec.date), sub: (rec.goal ? L((GOALS.filter(function (g) { return g[0] === rec.goal; })[0] || GOALS[0])[1]) + ' · ' : '') + T('average ', 'rata-rata ') + a.toFixed(1) + ' / 5', actions: [SH.pill(a.toFixed(1))] })); });
      hc.appendChild(rows);
    }
    hc.appendChild(SH.note(esc(T('Re-run every quarter. The change between readings is what your plans actually built.', 'Jalankan ulang setiap kuartal. Perubahan antar-pembacaan adalah yang sungguh dibangun rencanamu.')), 'refresh'));
    var act = el('div', 'ts-row');
    act.appendChild(SH.btn(P('Save this reading', 'Simpan pembacaan ini'), { icon: 'check', onClick: function () {
      update(function (s2) { s2.diag.history = s2.diag.history || []; s2.diag.history.push({ date: Date.now(), goal: s2.diag.goal, dims: dimScores(s2.diag).map(function (x) { return { id: x.id, v: Math.round(x.v * 100) / 100 }; }) }); if (s2.diag.history.length > 24) s2.diag.history = s2.diag.history.slice(-24); });
      render();
    } }));
    act.appendChild(SH.btn(P('Retake the diagnostic', 'Ulangi diagnostik'), { ghost: true, icon: 'refresh', onClick: function () { update(function (s2) { s2.diag.scores = {}; }); step = 'goal'; render(); } }));
    act.appendChild(SH.btn(P('Print or save as PDF', 'Cetak atau simpan PDF'), { ghost: true, icon: 'doc', onClick: function () { window.print(); } }));
    hc.appendChild(act);
    wrap.appendChild(hc);
    return wrap;
  }

  /* ═══ 2 · THE 90-DAY PLAN ═══ */
  var PH = [P('Days 1 to 30 · Foundations', 'Hari 1 sampai 30 · Fondasi'), P('Days 31 to 60 · Momentum', 'Hari 31 sampai 60 · Momentum'), P('Days 61 to 90 · Consolidation', 'Hari 61 sampai 90 · Konsolidasi')];
  function planDay(pl) { return pl.started ? Math.max(0, Math.floor((Date.now() - pl.started) / 86400000)) : null; }
  function planLint(pl) {
    var o = (pl.objective || '').trim(), out = [];
    var krs = (pl.krs || []).filter(function (k) { return (k.metric || '').trim(); });
    var ms = pl.ms || [];
    out.push([o.length >= 25, P('The objective is written as one full sentence.', 'Tujuannya ditulis sebagai satu kalimat utuh.'), P('Write the objective as one sentence: what will be true on day 90?', 'Tulis tujuannya sebagai satu kalimat: apa yang akan benar pada hari ke-90?')]);
    out.push([/\d/.test(o) || krs.some(function (k) { return /\d/.test((k.target || '') + (k.metric || '')); }), P('There is a number to measure it.', 'Ada angka untuk mengukurnya.'), P('Add a number: a key result with a baseline and a target.', 'Tambahkan angka: hasil utama dengan titik awal dan target.')]);
    out.push([krs.length >= 1 && krs.length <= 3, P('One to three key results: focused.', 'Satu sampai tiga hasil utama: fokus.'), krs.length > 3 ? P('More than three key results: drop the weakest.', 'Lebih dari tiga hasil utama: buang yang paling lemah.') : P('Add at least one key result.', 'Tambahkan minimal satu hasil utama.')]);
    out.push([[0, 1, 2].every(function (p) { return ms.some(function (m) { return m.ph === p; }); }), P('Every phase has a milestone.', 'Setiap fase punya tonggak.'), P('Give every phase at least one milestone.', 'Beri setiap fase minimal satu tonggak.')]);
    out.push([ms.length > 0 && ms.every(function (m) { return (m.art || '').trim() && (m.wit || '').trim(); }), P('Every milestone has an artefact and a witness.', 'Setiap tonggak punya artefak dan saksi.'), P('Name the artefact and the witness of each milestone (Lesson 1.3).', 'Sebutkan artefak dan saksi tiap tonggak (Pelajaran 1.3).')]);
    out.push([!!(pl.who || '').trim(), P('Your manager or sponsor knows the plan.', 'Atasan atau sponsormu tahu rencana ini.'), P('Name who you will share the plan with.', 'Sebutkan dengan siapa kamu akan membagikan rencana ini.')]);
    return out;
  }
  function planText(pl) {
    var o = [];
    o.push((T('Objective: ', 'Tujuan: ')) + (pl.objective || ''));
    if (pl.why) o.push(T('Why it matters: ', 'Mengapa penting: ') + pl.why);
    (pl.krs || []).forEach(function (k, i) { if (k.metric) o.push(T('Key result ', 'Hasil utama ') + (i + 1) + ': ' + k.metric + (k.base ? T(' · from ', ' · dari ') + k.base : '') + (k.target ? T(' · to ', ' · menjadi ') + k.target : '')); });
    if (pl.who) o.push(T('Shared with: ', 'Dibagikan kepada: ') + pl.who);
    PH.forEach(function (p, i) { (pl.ms || []).filter(function (m) { return m.ph === i; }).forEach(function (m) { o.push(L(p) + ': ' + m.what + (m.art ? T(' · artefact: ', ' · artefak: ') + m.art : '') + (m.wit ? T(' · witness: ', ' · saksi: ') + m.wit : '') + (m.due ? T(' · by day ', ' · hari ke-') + m.due : '') + (m.done ? T(' · done', ' · selesai') : '')); }); });
    var d = planDay(pl); if (d != null) o.push(T('Today is day ', 'Hari ini hari ke-') + d + T(' of 90.', ' dari 90.'));
    return o.join('\n');
  }

  function planView() {
    var s = store(); var pl = s.plan = s.plan || {};
    pl.krs = pl.krs || []; pl.ms = pl.ms || []; pl.wk = pl.wk || {}; pl.rev = pl.rev || {};
    var day = planDay(pl), ph = day == null ? -1 : day < 30 ? 0 : day < 60 ? 1 : day < 90 ? 2 : 3, week = day == null ? 1 : Math.min(13, Math.floor(day / 7) + 1);
    var hero = SH.hero({
      kicker: P('Instrument 2 · The 90-day plan', 'Instrumen 2 · Rencana 90 hari'),
      title: { en: ['One objective,', 'ninety deliberate days'], id: ['Satu tujuan,', 'sembilan puluh hari yang disengaja'] },
      sub: P('An objective, up to three key results, milestones with an artefact and a witness, this week’s actions, and a checkpoint every thirty days. Everything saves as you type.', 'Satu tujuan, maksimal tiga hasil utama, tonggak dengan artefak dan saksi, langkah minggu ini, dan titik periksa tiap tiga puluh hari. Semua tersimpan saat kamu mengetik.'),
      chip: day == null ? P('The clock starts the moment you write the objective.', 'Jam mulai berjalan saat kamu menulis tujuannya.') : (ph > 2 ? T('Day ' + day + ': time for the final review.', 'Hari ke-' + day + ': waktunya tinjauan akhir.') : T('Day ' + day + ' of 90 · week ' + week + ' of 13', 'Hari ke-' + day + ' dari 90 · minggu ' + week + ' dari 13')), chipIcon: 'calendar',
      side: [{ icon: 'bulb', title: P('What makes a plan work', 'Yang membuat rencana berjalan'), list: [P('One objective you can verify', 'Satu tujuan yang bisa diverifikasi'), P('A number with a baseline', 'Angka dengan titik awal'), P('Artefacts and witnesses', 'Artefak dan saksi'), P('A weekly rhythm and three checkpoints', 'Ritme mingguan dan tiga titik periksa')] }],
      quote: P('A plan is a promise with a calendar.', 'Rencana adalah janji yang punya kalender.')
    });
    var main = el('div', 'ts-main');
    var flag = savedFlag();

    /* timeline */
    var tl = el('div', 'rp-tl');
    for (var w = 1; w <= 13; w++) { var wk = pl.wk[w] || [], dn = wk.filter(function (a) { return a.done; }).length; var c = el('div', 'rp-wk' + (w === week && day != null ? ' now' : '') + (w < week && day != null ? ' past' : '') + (w === 5 || w === 9 || w === 13 ? ' cp' : '')); c.title = T('Week ', 'Minggu ') + w + (wk.length ? ' · ' + dn + '/' + wk.length : ''); c.innerHTML = '<span>' + w + '</span>' + (wk.length ? '<i style="--p:' + Math.round(dn / wk.length * 100) + '%"></i>' : ''); tl.appendChild(c); }
    var tlc = el('div', 'rp-tlc'); tlc.appendChild(el('div', 'rp-tl-l', PH.map(function (p) { return '<span>' + esc(L(p).split('·')[1] || L(p)) + '</span>'; }).join(''))); tlc.appendChild(tl);
    main.appendChild(tlc);

    /* objective */
    var oc = SH.card({ kick: P('The objective', 'Tujuannya'), title: P('What will be true on day 90?', 'Apa yang akan benar pada hari ke-90?') });
    var obj = textIn('textarea', pl.objective, P('e.g. Own the monthly sales report end to end, presented to the department head, with the checklist adopted by the team.', 'mis. Memegang laporan penjualan bulanan dari awal sampai akhir, dipresentasikan ke kepala departemen, dengan daftar periksa dipakai tim.'), function (v) { autosave(function (s2) { s2.plan = s2.plan || {}; s2.plan.objective = v; if (!s2.plan.started && v.trim()) s2.plan.started = Date.now(); }, flag); });
    oc.appendChild(lbl(P('Objective', 'Tujuan'), obj)); oc.appendChild(obj);
    var why = textIn('text', pl.why, P('e.g. It is the main criterion for the next level, and my weakest dimension.', 'mis. Ini kriteria utama untuk level berikutnya, dan dimensiku yang paling lemah.'), function (v) { autosave(function (s2) { s2.plan.why = v; }, flag); });
    oc.appendChild(lbl(P('Why it matters to you', 'Mengapa ini penting bagimu'), why)); oc.appendChild(why);
    var who = textIn('text', pl.who, P('e.g. Pak Bambang (manager), in our next one-on-one', 'mis. Pak Bambang (atasan), di pertemuan empat mata berikutnya'), function (v) { autosave(function (s2) { s2.plan.who = v; }, flag); });
    oc.appendChild(lbl(P('Who will know about this plan', 'Siapa yang akan tahu rencana ini'), who)); oc.appendChild(who);
    var r0 = el('div', 'ts-row'); r0.appendChild(flag);
    var sd = store().diag; if (sd && sd.history && sd.history.length && !pl.objective) r0.appendChild(SH.btn(P('Use my diagnostic priority', 'Pakai prioritas diagnostikku'), { ghost: true, icon: 'target', onClick: function () { step = 'result'; go('readiness'); } }));
    oc.appendChild(r0);
    main.appendChild(oc);

    /* key results */
    var kc = SH.card({ kick: P('Key results', 'Hasil utama'), title: P('How you will know it worked', 'Bagaimana kamu tahu rencananya berhasil') });
    var ktab = el('div', 'rp-krs');
    function paintKrs() {
      ktab.innerHTML = '';
      var krs = store().plan.krs || [];
      krs.forEach(function (k, i) {
        var r = el('div', 'rp-kr');
        r.appendChild(el('b', 'rp-kr-n', 'KR' + (i + 1)));
        [['metric', P('Measure', 'Ukuran'), P('e.g. report errors per month', 'mis. kesalahan laporan per bulan')], ['base', P('Now', 'Sekarang'), P('e.g. 6', 'mis. 6')], ['target', P('Day 90', 'Hari 90'), P('e.g. 1 or fewer', 'mis. 1 atau kurang')]].forEach(function (f) {
          var inp = textIn('text', k[f[0]], f[2], function (v) { autosave(function (s2) { s2.plan.krs[i][f[0]] = v; }, flag); }); inp.setAttribute('aria-label', L(f[1]) + ' KR' + (i + 1));
          var w = el('div', 'rp-kr-f'); w.appendChild(el('span', null, esc(L(f[1])))); w.appendChild(inp); r.appendChild(w);
        });
        r.appendChild(SH.xbtn(function () { update(function (s2) { s2.plan.krs.splice(i, 1); }); paintKrs(); }, T('Remove', 'Hapus')));
        ktab.appendChild(r);
      });
      if (krs.length < 3) ktab.appendChild(SH.btn(P('Add a key result', 'Tambah hasil utama'), { ghost: true, sm: true, iconL: 'plus', onClick: function () { update(function (s2) { s2.plan.krs = s2.plan.krs || []; s2.plan.krs.push({ metric: '', base: '', target: '' }); if (!s2.plan.started) s2.plan.started = Date.now(); }); paintKrs(); var f = ktab.querySelectorAll('input'); if (f.length) f[f.length - 3].focus(); } }));
    }
    paintKrs(); kc.appendChild(ktab); main.appendChild(kc);

    /* milestones by phase */
    var mc = SH.card({ kick: P('Milestones', 'Tonggak'), title: P('Three phases, each with something you can show', 'Tiga fase, masing-masing dengan sesuatu yang bisa ditunjukkan') });
    var cols = el('div', 'rp-phases');
    PH.forEach(function (p, i) {
      var col = el('div', 'rp-phase' + (ph === i ? ' now' : '') + (ph > i ? ' past' : ''));
      col.appendChild(el('h4', null, esc(L(p)) + (ph === i ? ' <span class="ts-pill">' + esc(T('Now', 'Sekarang')) + '</span>' : '')));
      var lst = el('div', 'rp-ms');
      (pl.ms || []).filter(function (m) { return m.ph === i; }).forEach(function (m) {
        var r = el('div', 'rp-m' + (m.done ? ' done' : ''));
        var cb = el('button', 'rp-tick', m.done ? SH.ico('check') : ''); cb.type = 'button'; cb.setAttribute('aria-label', T('Mark done', 'Tandai selesai')); cb.setAttribute('aria-pressed', m.done ? 'true' : 'false');
        cb.addEventListener('click', function () { update(function (s2) { var x = s2.plan.ms.filter(function (z) { return z.id === m.id; })[0]; x.done = !x.done; x.doneAt = x.done ? Date.now() : null; }); render(); });
        r.appendChild(cb);
        r.appendChild(el('div', null, '<b>' + esc(m.what) + '</b><small>' + [m.art ? T('Artefact: ', 'Artefak: ') + esc(m.art) : '<em class="miss">' + esc(T('no artefact', 'belum ada artefak')) + '</em>', m.wit ? T('Witness: ', 'Saksi: ') + esc(m.wit) : '<em class="miss">' + esc(T('no witness', 'belum ada saksi')) + '</em>', m.due ? T('Day ', 'Hari ') + esc(String(m.due)) : ''].filter(Boolean).join(' · ') + '</small>'));
        r.appendChild(SH.xbtn(function () { update(function (s2) { s2.plan.ms = s2.plan.ms.filter(function (z) { return z.id !== m.id; }); }); render(); }, T('Remove', 'Hapus')));
        lst.appendChild(r);
      });
      col.appendChild(lst);
      var add = el('details', 'rp-add'); add.appendChild(el('summary', null, '+ ' + esc(T('Add a milestone', 'Tambah tonggak'))));
      var fW = textIn('text', '', P('What will be done', 'Apa yang akan selesai')), fA = textIn('text', '', P('Artefact: what you can show', 'Artefak: apa yang bisa ditunjukkan')), fWi = textIn('text', '', P('Witness: who will see it', 'Saksi: siapa yang akan melihatnya')), fD = textIn('number', String((i + 1) * 30), P('Day', 'Hari'));
      fD.min = 1; fD.max = 90;
      [[fW, P('Milestone', 'Tonggak')], [fA, P('Artefact', 'Artefak')], [fWi, P('Witness', 'Saksi')], [fD, P('Due day (1 to 90)', 'Hari tenggat (1 sampai 90)')]].forEach(function (x) { add.appendChild(lbl(x[1], x[0])); add.appendChild(x[0]); });
      add.appendChild(SH.btn(P('Add', 'Tambah'), { sm: true, icon: 'plus', onClick: function () {
        if (!fW.value.trim()) { fW.focus(); return; }
        update(function (s2) { s2.plan.ms = s2.plan.ms || []; s2.plan.ms.push({ id: uid(), ph: i, what: fW.value.trim().slice(0, 160), art: fA.value.trim().slice(0, 120), wit: fWi.value.trim().slice(0, 80), due: Math.max(1, Math.min(90, parseInt(fD.value, 10) || (i + 1) * 30)), done: false }); if (!s2.plan.started) s2.plan.started = Date.now(); });
        render();
      } }));
      col.appendChild(add);
      cols.appendChild(col);
    });
    mc.appendChild(cols); main.appendChild(mc);

    /* this week */
    var wc = SH.card({ kick: T('Week ' + week + ' of 13', 'Minggu ' + week + ' dari 13'), title: P('This week’s actions', 'Langkah minggu ini') });
    var acts = el('div', 'rp-acts');
    function paintWeek() {
      acts.innerHTML = '';
      var wkl = (store().plan.wk || {})[week] || [];
      wkl.forEach(function (a, i) {
        var r = el('label', 'rp-a' + (a.done ? ' done' : ''));
        var cb = el('input'); cb.type = 'checkbox'; cb.checked = !!a.done;
        cb.addEventListener('change', function () { update(function (s2) { s2.plan.wk[week][i].done = cb.checked; }); r.classList.toggle('done', cb.checked); });
        r.appendChild(cb); r.appendChild(el('span', null, esc(a.t)));
        var x = SH.xbtn(function (e) { e.preventDefault(); update(function (s2) { s2.plan.wk[week].splice(i, 1); }); paintWeek(); }, T('Remove', 'Hapus')); r.appendChild(x);
        acts.appendChild(r);
      });
      if (!wkl.length) acts.appendChild(el('p', 'rp-muted', esc(T('No actions for this week yet. Three small ones beat ten vague ones.', 'Belum ada langkah untuk minggu ini. Tiga langkah kecil lebih baik daripada sepuluh yang samar.'))));
    }
    paintWeek(); wc.appendChild(acts);
    var ar = el('div', 'rp-inline'); var na = textIn('text', '', P('e.g. Book 30 minutes with Pak Bambang to agree the report format', 'mis. Jadwalkan 30 menit dengan Pak Bambang untuk menyepakati format laporan'));
    function addAct() { if (!na.value.trim()) { na.focus(); return; } update(function (s2) { s2.plan.wk = s2.plan.wk || {}; (s2.plan.wk[week] = s2.plan.wk[week] || []).push({ t: na.value.trim().slice(0, 160), done: false }); if (!s2.plan.started) s2.plan.started = Date.now(); }); na.value = ''; paintWeek(); }
    na.addEventListener('keydown', function (e) { if (e.key === 'Enter') addAct(); });
    na.setAttribute('aria-label', T('New action', 'Langkah baru')); ar.appendChild(na); ar.appendChild(SH.btn(P('Add', 'Tambah'), { sm: true, icon: 'plus', onClick: addAct }));
    var prevW = (pl.wk[week - 1] || []).filter(function (a) { return !a.done; });
    if (prevW.length) ar.appendChild(SH.btn(T('Carry over ' + prevW.length + ' from last week', 'Bawa ' + prevW.length + ' dari minggu lalu'), { ghost: true, sm: true, icon: 'arrow', onClick: function () { update(function (s2) { s2.plan.wk[week] = (s2.plan.wk[week] || []).concat(prevW.map(function (a) { return { t: a.t, done: false }; })); s2.plan.wk[week - 1] = (s2.plan.wk[week - 1] || []).filter(function (a) { return a.done; }); }); render(); } }));
    wc.appendChild(ar); main.appendChild(wc);

    /* checkpoints */
    var cc = SH.card({ kick: P('Checkpoints', 'Titik periksa'), title: P('Day 30, 60 and 90: look back, then adjust', 'Hari 30, 60, dan 90: menengok ke belakang, lalu menyesuaikan') });
    [30, 60, 90].forEach(function (cp) {
      var open = day != null && day >= cp - 3, rv = pl.rev[cp] || {};
      var d = el('details', 'rp-cp' + (rv.done ? ' done' : '') + (open ? '' : ' locked')); if (open && !rv.done && day < cp + 10) d.open = true;
      d.appendChild(el('summary', null, '<b>' + esc(T('Day ' + cp + ' checkpoint', 'Titik periksa hari ke-' + cp)) + '</b>' + (rv.done ? ' <span class="ts-pill ok">' + esc(T('Done', 'Selesai')) + '</span>' : open ? '' : ' <small>' + esc(T('Opens on day ' + (cp - 3), 'Dibuka hari ke-' + (cp - 3))) + '</small>')));
      if (open) {
        var pr = el('div', 'rp-chips');
        [P('Behind', 'Tertinggal'), P('On track', 'Sesuai jalur'), P('Ahead', 'Lebih cepat')].forEach(function (lb, k) { pr.appendChild(chipBtn(lb, rv.prog === k, function () { update(function (s2) { s2.plan.rev = s2.plan.rev || {}; s2.plan.rev[cp] = s2.plan.rev[cp] || {}; s2.plan.rev[cp].prog = k; }); [].forEach.call(pr.children, function (b, j) { b.classList.toggle('on', j === k); }); })); });
        d.appendChild(lbl(P('Progress against the key results', 'Kemajuan terhadap hasil utama'))); d.appendChild(pr);
        [['worked', P('What worked', 'Yang berhasil')], ['change', P('What you will change for the next thirty days', 'Yang akan kamu ubah untuk tiga puluh hari berikutnya')]].forEach(function (f) { var ta = textIn('textarea', rv[f[0]], P('A few lines', 'Beberapa baris'), function (v) { autosave(function (s2) { s2.plan.rev = s2.plan.rev || {}; s2.plan.rev[cp] = s2.plan.rev[cp] || {}; s2.plan.rev[cp][f[0]] = v; }, flag); }); ta.style.minHeight = '70px'; d.appendChild(lbl(f[1], ta)); d.appendChild(ta); });
        var dr = el('div', 'ts-row'); dr.appendChild(SH.btn(rv.done ? P('Reopen', 'Buka lagi') : P('Mark checkpoint done', 'Tandai titik periksa selesai'), { sm: true, ghost: !!rv.done, icon: 'check', onClick: function () { update(function (s2) { s2.plan.rev[cp] = s2.plan.rev[cp] || {}; s2.plan.rev[cp].done = !rv.done; s2.plan.rev[cp].at = Date.now(); }); render(); } }));
        d.appendChild(dr);
      }
      cc.appendChild(d);
    });
    main.appendChild(cc);

    /* quality check */
    var qc = SH.card({ kick: P('Plan check', 'Pemeriksaan rencana'), title: P('Six tests a strong plan passes', 'Enam uji yang dilewati rencana yang kuat') });
    var lint = planLint(store().plan), passed = lint.filter(function (x) { return x[0]; }).length;
    qc.appendChild(el('p', 'ts-p', esc(T(passed + ' of 6 passed.', passed + ' dari 6 lolos.'))));
    lint.forEach(function (x) { qc.appendChild(SH.check(x[0], esc(L(x[0] ? x[1] : x[2])))); });
    main.appendChild(qc);

    /* Ask AI */
    main.appendChild(aiPanel({
      title: P('Ask AI about your plan', 'Tanya AI tentang rencanamu'),
      intro: P('A career-development coach reads your plan as written and suggests how to sharpen it, or answers your question about it.', 'Pelatih pengembangan karier membaca rencanamu apa adanya dan menyarankan cara mempertajamnya, atau menjawab pertanyaanmu tentangnya.'),
      review: { label: P('Review my plan', 'Ulas rencanaku'), kind: 'plan', text: function () { return planText(store().plan); }, empty: P('Write the objective first.', 'Tulis dulu tujuannya.') },
      renderReview: function (f) {
        var d = el('div', 'rp-ai-ans');
        if (f.text) { d.appendChild(el('p', null, esc(f.text))); return d; }
        if (f.verdict) d.appendChild(el('p', 'rp-verdict', esc(f.verdict)));
        if (f.strengths && f.strengths.length) d.appendChild(list(P('What is strong', 'Yang sudah kuat'), f.strengths));
        if (f.gaps && f.gaps.length) d.appendChild(list(P('What to fix', 'Yang perlu diperbaiki'), f.gaps));
        if (f.sharper_goal) {
          var g = el('div', 'rp-ai-sec'); g.appendChild(el('h5', null, esc(T('A sharper objective', 'Tujuan yang lebih tajam')))); g.appendChild(el('p', 'rp-rw', esc(f.sharper_goal)));
          g.appendChild(SH.btn(P('Use this objective', 'Pakai tujuan ini'), { sm: true, ghost: true, icon: 'check', onClick: function () { update(function (s2) { s2.plan.objective = f.sharper_goal; }); render(); } }));
          d.appendChild(g);
        }
        if (f.milestones && f.milestones.length) {
          var m = el('div', 'rp-ai-sec'); m.appendChild(el('h5', null, esc(T('Suggested milestones', 'Usulan tonggak'))));
          f.milestones.forEach(function (x) { var r = el('div', 'rp-sugg'); r.appendChild(el('span', null, '<b>' + esc(x.by) + '</b> ' + esc(x.what))); r.appendChild(SH.btn(P('Add', 'Tambah'), { sm: true, ghost: true, iconL: 'plus', onClick: function () { var dd = parseInt(String(x.by).replace(/\D/g, ''), 10) || 30; update(function (s2) { s2.plan.ms = s2.plan.ms || []; s2.plan.ms.push({ id: uid(), ph: dd <= 30 ? 0 : dd <= 60 ? 1 : 2, what: x.what.slice(0, 160), art: '', wit: '', due: dd, done: false }); }); render(); } })); m.appendChild(r); });
          d.appendChild(m);
        }
        if (f.first_week && f.first_week.length) {
          var w = el('div', 'rp-ai-sec'); w.appendChild(el('h5', null, esc(T('For the next seven days', 'Untuk tujuh hari ke depan'))));
          f.first_week.forEach(function (x) { var r = el('div', 'rp-sugg'); r.appendChild(el('span', null, esc(x))); r.appendChild(SH.btn(P('Add to this week', 'Tambah ke minggu ini'), { sm: true, ghost: true, iconL: 'plus', onClick: function () { update(function (s2) { s2.plan.wk = s2.plan.wk || {}; (s2.plan.wk[week] = s2.plan.wk[week] || []).push({ t: x.slice(0, 160), done: false }); }); paintWeek(); } })); w.appendChild(r); });
          d.appendChild(w);
        }
        return d;
      },
      ask: { context: function () { return planText(store().plan); }, ph: P('e.g. My manager changes priorities every week. How do I protect this plan?', 'mis. Atasanku mengubah prioritas tiap minggu. Bagaimana aku menjaga rencana ini?'),
        examples: [P('Is my objective too big for 90 days?', 'Apakah tujuanku terlalu besar untuk 90 hari?'), P('How do I present this plan to my manager?', 'Bagaimana cara menyampaikan rencana ini kepada atasan?'), P('What should I do if I fall behind?', 'Apa yang harus kulakukan kalau tertinggal?')] }
    }));

    /* close, archive, export */
    var arch = s.planArchive || [];
    var tools = el('div', 'ts-row rp-tools');
    tools.appendChild(SH.btn(P('Copy the plan', 'Salin rencananya'), { ghost: true, sm: true, icon: 'doc', onClick: function (e) { copyText(planText(store().plan), e.currentTarget); } }));
    tools.appendChild(SH.btn(P('Print or save as PDF', 'Cetak atau simpan PDF'), { ghost: true, sm: true, icon: 'doc', onClick: function () { window.print(); } }));
    main.appendChild(tools);
    var footActs = [];
    if (pl.started) tools.appendChild(SH.btn(P('Close & start a new plan', 'Tutup & mulai rencana baru'), { ghost: true, icon: 'refresh', onClick: function () {
      if (!confirm(T('Archive this plan and start a new one?', 'Arsipkan rencana ini dan mulai yang baru?'))) return;
      update(function (s2) { s2.planArchive = (s2.planArchive || []).concat([{ plan: s2.plan, closed: Date.now() }]).slice(-8); s2.plan = {}; }); render();
    }, sm: true }));
    footActs.push(SH.btn(P('Log a win', 'Catat kemenangan'), { icon: 'arrow', onClick: function () { go('wins'); } }));
    main.appendChild(SH.cta({ icon: 'calendar', title: day == null ? P('Write the objective to start the clock', 'Tulis tujuannya untuk memulai jam') : T('Day ' + day + ' of 90', 'Hari ke-' + day + ' dari 90'),
      text: arch.length ? T(arch.length + ' finished plan(s) archived. Every milestone you close is a win for the log.', arch.length + ' rencana selesai terarsip. Setiap tonggak yang selesai adalah kemenangan untuk catatanmu.') : P('Every milestone you close belongs in the win log, with its number and its witness.', 'Setiap tonggak yang selesai masuk ke catatan kemenangan, dengan angka dan saksinya.'), actions: footActs }));
    return SH.stage(hero, main);
  }

  /* ═══ 3 · THE WIN LOG ═══ */
  var CATS = [['delivery', P('Delivery', 'Hasil kerja'), 'check'], ['improve', P('Improvement', 'Perbaikan'), 'refresh'], ['customer', P('Customer or stakeholder', 'Pelanggan atau pemangku kepentingan'), 'handshake'], ['lead', P('Leadership', 'Kepemimpinan'), 'star'], ['learn', P('Learning', 'Belajar'), 'book'], ['recog', P('Recognition', 'Pengakuan'), 'trophy']];
  var SKILLS = [P('Analysis', 'Analisis'), P('Communication', 'Komunikasi'), P('Ownership', 'Tanggung jawab'), P('Collaboration', 'Kolaborasi'), P('Problem solving', 'Pemecahan masalah'), P('Initiative', 'Inisiatif'), P('Technical', 'Teknis'), P('Developing others', 'Mengembangkan orang lain')];
  function catOf(id) { return CATS.filter(function (c) { return c[0] === id; })[0] || CATS[0]; }
  function winQuality(w) { return { num: /\d/.test((w.result || '') + (w.title || '')), wit: !!(w.wit || '').trim(), res: !!(w.result || '').trim() }; }
  function bulletOf(w) {
    var a = (w.title || '').trim().replace(/[.]$/, ''), r = (w.result || '').trim().replace(/[.]$/, '');
    if (w.cv) return w.cv;
    return a.charAt(0).toUpperCase() + a.slice(1) + (r ? (lang() === 'id' ? ', ' : ', ') + r.charAt(0).toLowerCase() + r.slice(1) : '') + '.';
  }
  function migrateWins(s) { (s.wins || []).forEach(function (w) { if (w.text !== undefined && w.title === undefined) { w.title = w.text; w.result = ''; w.wit = w.meta || ''; w.cat = 'delivery'; w.tags = []; delete w.text; delete w.meta; } if (typeof w.id === 'number') w.id = String(w.id); }); }
  function logText(wins, max) { return wins.slice(-(max || 40)).map(function (w) { return '- ' + fmtDate(w.date) + ' · ' + L(catOf(w.cat)[1]) + ': ' + w.title + (w.result ? ' · ' + T('result: ', 'hasil: ') + w.result : '') + (w.wit ? ' · ' + T('witness: ', 'saksi: ') + w.wit : ''); }).join('\n'); }

  function winsView() {
    var s = store(); s.wins = s.wins || []; migrateWins(s);
    var wins = s.wins, now = Date.now();
    var month = wins.filter(function (w) { return now - w.date < 30 * 86400000; }).length;
    var pctNum = wins.length ? Math.round(wins.filter(function (w) { return winQuality(w).num; }).length / wins.length * 100) : 0;
    var pctWit = wins.length ? Math.round(wins.filter(function (w) { return winQuality(w).wit; }).length / wins.length * 100) : 0;
    /* weeks in a row with at least one entry, counted back from this week (or last week, if this one is still empty) */
    var weekOf = function (t) { return Math.floor((t - 345600000) / 604800000); }, weeks = {};
    wins.forEach(function (w) { weeks[weekOf(w.date)] = 1; });
    var wk = weekOf(now); if (!weeks[wk]) wk -= 1;
    var streak = 0; while (weeks[wk - streak]) streak++;

    var hero = SH.hero({
      kicker: P('Instrument 3 · The win log', 'Instrumen 3 · Catatan kemenangan'),
      title: { en: ['Evidence, captured', 'while it is fresh'], id: ['Bukti, ditangkap', 'selagi segar'] },
      sub: P('The Friday habit: one entry for what this week added that you keep. What you did, the result and its number, who can verify it. Twice a year it becomes your CV bullets, your review and your promotion case.', 'Kebiasaan hari Jumat: satu entri untuk hal yang ditambahkan minggu ini dan tetap menjadi milikmu. Apa yang kamu lakukan, hasil dan angkanya, siapa yang bisa memverifikasi. Dua kali setahun, catatan ini menjadi butir CV, bahan penilaian kinerja, dan kasus promosimu.'),
      chip: P('An entry without a number is a claim. Add the number while you remember it.', 'Entri tanpa angka hanyalah klaim. Tambahkan angkanya selagi kamu ingat.'), chipIcon: 'trophy',
      side: [{ icon: 'star', title: P('A strong entry has', 'Entri yang kuat punya'), list: [P('What you did, in your words', 'Apa yang kamu lakukan, dengan kata-katamu'), P('A result with a number', 'Hasil dengan angka'), P('A witness who saw it', 'Saksi yang melihatnya'), P('The skill it proves', 'Keahlian yang dibuktikannya')] }],
      quote: P('What gets logged gets argued for.', 'Yang tercatat, bisa diperjuangkan.')
    });
    var main = el('div', 'ts-main');
    main.appendChild(SH.stats([[wins.length, P('entries', 'entri')], [month, P('in the last 30 days', 'dalam 30 hari terakhir')], [pctNum + '%', P('carry a number', 'membawa angka')], [pctWit + '%', P('name a witness', 'menyebut saksi')], [streak, P('week streak', 'minggu beruntun')]]));

    /* entry form */
    var ed = editing ? wins.filter(function (w) { return w.id === editing; })[0] : null;
    var fc = SH.card({ kick: ed ? P('Edit entry', 'Ubah entri') : P('New entry', 'Entri baru'), title: ed ? ed.title : P('What did this week add that you keep?', 'Apa yang ditambahkan minggu ini yang tetap menjadi milikmu?') });
    var cat = ed ? ed.cat : 'delivery', tags = ed ? (ed.tags || []).slice() : [];
    var cr = el('div', 'rp-chips'); CATS.forEach(function (c) { cr.appendChild(chipBtn(c[1], cat === c[0], function () { cat = c[0]; [].forEach.call(cr.children, function (b, j) { b.classList.toggle('on', CATS[j][0] === cat); }); })); });
    fc.appendChild(lbl(P('Category', 'Kategori'))); fc.appendChild(cr);
    var fT = textIn('text', ed && ed.title, P('What you did, verb first: e.g. Rebuilt the weekly stock report', 'Apa yang kamu lakukan, diawali kata kerja: mis. Menyusun ulang laporan stok mingguan'));
    var fR = textIn('text', ed && ed.result, P('The result and its number: e.g. cut preparation from 3 hours to 40 minutes', 'Hasil dan angkanya: mis. memangkas waktu persiapan dari 3 jam menjadi 40 menit'));
    var fW = textIn('text', ed && ed.wit, P('Who can verify it: e.g. Bu Rina, area manager', 'Siapa yang bisa memverifikasi: mis. Bu Rina, manajer area'));
    var fD = textIn('date', new Date(ed ? ed.date : now).toISOString().slice(0, 10)); fD.max = new Date().toISOString().slice(0, 10);
    var two = el('div', 'ts-two wide');
    [[fT, P('What you did', 'Apa yang kamu lakukan')], [fR, P('Result and number', 'Hasil dan angka')], [fW, P('Witness', 'Saksi')], [fD, P('Date', 'Tanggal')]].forEach(function (x) { var w = el('div'); w.appendChild(lbl(x[1], x[0])); w.appendChild(x[0]); two.appendChild(w); });
    fc.appendChild(two);
    var more = el('details', 'rp-more'); if (ed && (ed.sit || ed.act)) more.open = true;
    more.appendChild(el('summary', null, esc(T('More detail for interviews (situation and action)', 'Detail tambahan untuk wawancara (situasi dan tindakan)'))));
    var fS = textIn('textarea', ed && ed.sit, P('Situation: the context and the problem', 'Situasi: konteks dan masalahnya')); fS.style.minHeight = '60px';
    var fA = textIn('textarea', ed && ed.act, P('Action: the steps you took yourself', 'Tindakan: langkah yang kamu ambil sendiri')); fA.style.minHeight = '60px';
    more.appendChild(lbl(P('Situation', 'Situasi'), fS)); more.appendChild(fS); more.appendChild(lbl(P('Action', 'Tindakan'), fA)); more.appendChild(fA);
    fc.appendChild(more);
    var tr = el('div', 'rp-chips'); SKILLS.forEach(function (sk) { var key = sk.en; tr.appendChild(chipBtn(sk, tags.indexOf(key) >= 0, function (e) { var i = tags.indexOf(key); if (i >= 0) tags.splice(i, 1); else tags.push(key); e.currentTarget.classList.toggle('on', tags.indexOf(key) >= 0); }, 'sm')); });
    fc.appendChild(lbl(P('Skills it shows', 'Keahlian yang ditunjukkan'))); fc.appendChild(tr);
    var aiOut = el('div', 'rp-ai-inline'), err = el('p', 'rp-err');
    var row = el('div', 'ts-row');
    function saveEntry() {
      if (!fT.value.trim()) { fT.focus(); err.textContent = T('Write what you did first.', 'Tulis dulu apa yang kamu lakukan.'); return; }
      var d = fD.value ? new Date(fD.value + 'T12:00:00').getTime() : Date.now();
      update(function (s2) {
        s2.wins = s2.wins || []; migrateWins(s2);
        var rec = { id: ed ? ed.id : uid(), date: d, cat: cat, title: fT.value.trim().slice(0, 200), result: fR.value.trim().slice(0, 200), wit: fW.value.trim().slice(0, 100), sit: fS.value.trim().slice(0, 400), act: fA.value.trim().slice(0, 500), tags: tags.slice(0, 6), cv: (fc.dataset.cv || (ed && ed.cv) || '').slice(0, 260) || undefined };
        if (ed) s2.wins = s2.wins.map(function (w) { return w.id === ed.id ? rec : w; }); else s2.wins.push(rec);
        s2.wins.sort(function (a, b) { return a.date - b.date; }); if (s2.wins.length > 400) s2.wins = s2.wins.slice(-400);
      });
      editing = null; render();
    }
    row.appendChild(SH.btn(ed ? P('Save changes', 'Simpan perubahan') : P('Log it', 'Catat'), { icon: 'check', onClick: saveEntry }));
    if (ed) row.appendChild(SH.btn(P('Cancel', 'Batal'), { ghost: true, onClick: function () { editing = null; render(); } }));
    var shapeBtn = SH.btn(P('Shape it with AI', 'Rapikan dengan AI'), { ghost: true, icon: 'sparkles', onClick: function () {
      var raw = [fT.value, fR.value, fS.value, fA.value, fW.value ? T('Witness: ', 'Saksi: ') + fW.value : ''].filter(function (x) { return x && x.trim(); }).join('. ');
      if (raw.length < 15) { err.textContent = T('Write a little more first.', 'Tulis sedikit lebih banyak dulu.'); return; }
      err.textContent = ''; aiOut.innerHTML = '<p class="rp-muted">' + esc(T('The coach is reading…', 'Pelatih sedang membaca…')) + '</p>';
      loadCoach().then(function (C) {
        if (!C) { aiOut.innerHTML = ''; err.textContent = T('The AI coach could not be loaded.', 'Pelatih AI tidak dapat dimuat.'); return; }
        C.request('win', { text: raw.slice(0, 1200) }).then(function (res) {
          aiOut.innerHTML = '';
          if (!res.ok) { err.textContent = res.message; return; }
          var f = res.feedback, d = el('div', 'rp-ai-ans');
          if (f.text) { d.appendChild(el('p', null, esc(f.text))); aiOut.appendChild(d); return; }
          var st = f.star || {};
          [['situation', P('Situation', 'Situasi'), fS], ['action', P('Action', 'Tindakan'), fA], ['result', P('Result', 'Hasil'), fR]].forEach(function (x) { if (st[x[0]]) { var r = el('div', 'rp-sugg'); r.appendChild(el('span', null, '<b>' + esc(L(x[1])) + '</b> ' + esc(st[x[0]]))); r.appendChild(SH.btn(P('Use', 'Pakai'), { sm: true, ghost: true, onClick: function () { x[2].value = st[x[0]]; if (x[0] !== 'result') more.open = true; } })); d.appendChild(r); } });
          if (f.cv_bullet) { var r2 = el('div', 'rp-sugg'); r2.appendChild(el('span', null, '<b>' + esc(T('CV bullet', 'Butir CV')) + '</b> ' + esc(f.cv_bullet))); r2.appendChild(SH.btn(P('Keep', 'Simpan'), { sm: true, ghost: true, onClick: function (e) { fc.dataset.cv = f.cv_bullet; e.currentTarget.querySelector('span').textContent = T('Kept', 'Disimpan'); } })); d.appendChild(r2); }
          if (f.impact) d.appendChild(el('p', null, '<b>' + esc(T('Why it mattered: ', 'Mengapa penting: ')) + '</b>' + esc(f.impact)));
          if (f.missing && f.missing.length) d.appendChild(list(P('To make it stronger, answer', 'Agar lebih kuat, jawab'), f.missing));
          d.appendChild(el('p', 'rp-fine', esc(T('Written by an AI model: keep only what is true.', 'Ditulis oleh model AI: simpan hanya yang benar.'))));
          aiOut.appendChild(d);
        });
      });
    } });
    shapeBtn.hidden = true; row.appendChild(shapeBtn);
    loadCoach().then(function (C) { if (C) C.statusFor('the-route').then(function (st) { shapeBtn.hidden = !st.available; }); });
    fc.appendChild(row); fc.appendChild(err); fc.appendChild(aiOut);
    main.appendChild(fc);

    if (wins.length) {
      /* filters */
      var lc = SH.card({ kick: P('Your log', 'Catatanmu'), title: T(wins.length + ' entries', wins.length + ' entri') });
      var fl = el('div', 'rp-filters');
      var q = textIn('search', winFilter.q, P('Search your log', 'Cari di catatanmu'), function (v) { winFilter.q = v; paintList(); }); q.setAttribute('aria-label', T('Search', 'Cari'));
      fl.appendChild(q);
      var fc2 = el('div', 'rp-chips'); [['all', P('All', 'Semua')]].concat(CATS).forEach(function (c) { fc2.appendChild(chipBtn(c[1], winFilter.cat === c[0], function () { winFilter.cat = c[0]; [].forEach.call(fc2.children, function (b) { b.classList.remove('on'); }); this.classList.add('on'); paintList(); }, 'sm')); });
      fl.appendChild(fc2);
      var per = el('div', 'rp-chips'); [['all', P('All time', 'Sepanjang waktu')], ['90', P('90 days', '90 hari')], ['365', P('12 months', '12 bulan')]].forEach(function (c) { per.appendChild(chipBtn(c[1], winFilter.period === c[0], function () { winFilter.period = c[0]; [].forEach.call(per.children, function (b) { b.classList.remove('on'); }); this.classList.add('on'); paintList(); }, 'sm')); });
      fl.appendChild(per);
      lc.appendChild(fl);
      var listEl = el('div', 'rp-wins'); lc.appendChild(listEl);
      function shown() { var qq = winFilter.q.toLowerCase(); return store().wins.filter(function (w) { return (winFilter.cat === 'all' || w.cat === winFilter.cat) && (winFilter.period === 'all' || now - w.date < (+winFilter.period) * 86400000) && (!qq || (w.title + ' ' + (w.result || '') + ' ' + (w.wit || '') + ' ' + (w.tags || []).join(' ')).toLowerCase().indexOf(qq) >= 0); }); }
      function paintList() {
        listEl.innerHTML = '';
        var arr = shown().slice().reverse(), lastM = '';
        if (!arr.length) listEl.appendChild(el('p', 'rp-muted', esc(T('Nothing matches.', 'Tidak ada yang cocok.'))));
        arr.forEach(function (w) {
          var mk = new Date(w.date).toLocaleDateString(lang() === 'id' ? 'id-ID' : 'en-GB', { month: 'long', year: 'numeric' });
          if (mk !== lastM) { listEl.appendChild(el('h5', 'rp-month', esc(mk))); lastM = mk; }
          var qy = winQuality(w), c = catOf(w.cat), card = el('div', 'rp-win');
          var ic = el('div', 'rp-win-i'); ic.innerHTML = SH.ico(c[2]); card.appendChild(ic);
          var tx = el('div', 'rp-win-t');
          tx.appendChild(el('b', null, esc(w.title)));
          if (w.result) tx.appendChild(el('p', null, esc(w.result)));
          tx.appendChild(el('small', null, esc(fmtDate(w.date)) + ' · ' + esc(L(c[1])) + (w.wit ? ' · ' + esc(T('witness: ', 'saksi: ') + w.wit) : '') + ((w.tags || []).length ? ' · ' + esc(w.tags.map(function (t) { var k = SKILLS.filter(function (x) { return x.en === t; })[0]; return k ? L(k) : t; }).join(', ')) : '')));
          var badges = el('div', 'rp-badges');
          badges.appendChild(el('span', 'rp-b' + (qy.num ? ' ok' : ''), esc(T('number', 'angka'))));
          badges.appendChild(el('span', 'rp-b' + (qy.wit ? ' ok' : ''), esc(T('witness', 'saksi'))));
          badges.appendChild(el('span', 'rp-b' + (qy.res ? ' ok' : ''), esc(T('result', 'hasil'))));
          tx.appendChild(badges);
          card.appendChild(tx);
          var ac = el('div', 'rp-win-a');
          var e1 = el('button', 'rp-ib', SH.ico('edit')); e1.type = 'button'; e1.setAttribute('aria-label', T('Edit', 'Ubah')); e1.addEventListener('click', function () { editing = w.id; render(); }); ac.appendChild(e1);
          var e2 = el('button', 'rp-ib', SH.ico('doc')); e2.type = 'button'; e2.setAttribute('aria-label', T('Copy as a CV bullet', 'Salin sebagai butir CV')); e2.title = T('Copy as a CV bullet', 'Salin sebagai butir CV'); e2.addEventListener('click', function () { copyText(bulletOf(w)); e2.classList.add('ok'); setTimeout(function () { e2.classList.remove('ok'); }, 1200); }); ac.appendChild(e2);
          ac.appendChild(SH.xbtn(function () { if (!confirm(T('Delete this entry?', 'Hapus entri ini?'))) return; update(function (s2) { s2.wins = (s2.wins || []).filter(function (x) { return String(x.id) !== String(w.id); }); }); render(); }, T('Delete', 'Hapus')));
          card.appendChild(ac);
          listEl.appendChild(card);
        });
      }
      paintList();
      main.appendChild(lc);

      /* harvest */
      var hv = SH.card({ kick: P('Harvest', 'Panen'), title: P('Turn the log into the documents that need it', 'Ubah catatan menjadi dokumen yang membutuhkannya') });
      var tabs = el('div', 'rp-chips'), out = el('textarea', 'ts-input rp-harvest'); out.readOnly = true; out.setAttribute('aria-label', T('Harvest text', 'Teks panen'));
      var KIND = 'cv';
      function harvest() {
        var src = shown(), txt = '';
        if (KIND === 'cv') txt = src.filter(function (w) { return winQuality(w).res; }).slice(-12).reverse().map(function (w) { return '• ' + bulletOf(w); }).join('\n') || T('No entry with a result yet.', 'Belum ada entri dengan hasil.');
        else if (KIND === 'review') {
          txt = T('Contributions', 'Kontribusi') + ' (' + (src.length ? fmtDate(src[0].date) + ' – ' + fmtDate(src[src.length - 1].date) : '') + ')\n\n';
          CATS.forEach(function (c) { var g = src.filter(function (w) { return w.cat === c[0]; }); if (g.length) txt += L(c[1]) + '\n' + g.map(function (w) { return '• ' + w.title + (w.result ? ': ' + w.result : '') + (w.wit ? ' (' + w.wit + ')' : ''); }).join('\n') + '\n\n'; });
        } else {
          var top = src.filter(function (w) { var q = winQuality(w); return q.num && q.wit; });
          txt = T('Promotion case outline', 'Kerangka kasus promosi') + '\n\n' + T('1. Results at the current level (numbers and witnesses)', '1. Hasil di level sekarang (angka dan saksi)') + '\n' + (top.slice(-5).reverse().map(function (w) { return '• ' + bulletOf(w) + ' ' + T('Witness: ', 'Saksi: ') + w.wit; }).join('\n') || '•') +
            '\n\n' + T('2. Evidence of the next level (scope beyond the role)', '2. Bukti level berikutnya (cakupan di luar peran)') + '\n' + (src.filter(function (w) { return w.cat === 'lead' || w.cat === 'improve'; }).slice(-4).reverse().map(function (w) { return '• ' + bulletOf(w); }).join('\n') || '•') +
            '\n\n' + T('3. Recognition and who would vouch', '3. Pengakuan dan siapa yang akan menjamin') + '\n' + (src.filter(function (w) { return w.cat === 'recog' || w.cat === 'customer'; }).slice(-3).reverse().map(function (w) { return '• ' + w.title + (w.wit ? ' (' + w.wit + ')' : ''); }).join('\n') || '•') +
            '\n\n' + T('4. Gaps I am closing, and how', '4. Celah yang sedang kututup, dan caranya') + '\n•';
        }
        out.value = txt;
      }
      [['cv', P('CV bullets', 'Butir CV')], ['review', P('Review summary', 'Ringkasan penilaian')], ['promo', P('Promotion case', 'Kasus promosi')]].forEach(function (k) { tabs.appendChild(chipBtn(k[1], KIND === k[0], function () { KIND = k[0]; [].forEach.call(tabs.children, function (b) { b.classList.remove('on'); }); this.classList.add('on'); harvest(); })); });
      hv.appendChild(tabs); hv.appendChild(out);
      hv.appendChild(SH.note(esc(T('Uses the entries shown by your filters. Edit the text after you copy it: you know what the reader needs.', 'Memakai entri yang tampil sesuai filtermu. Ubah teksnya setelah disalin: kamu yang tahu apa yang dibutuhkan pembacanya.')), 'info'));
      var hr = el('div', 'ts-row');
      hr.appendChild(SH.btn(P('Copy', 'Salin'), { icon: 'doc', onClick: function (e) { copyText(out.value, e.currentTarget); } }));
      hr.appendChild(SH.btn(P('Download .txt', 'Unduh .txt'), { ghost: true, icon: 'upload', onClick: function () { download('win-log-' + KIND + '.txt', out.value); } }));
      hv.appendChild(hr);
      harvest();
      main.appendChild(hv);

      main.appendChild(aiPanel({
        title: P('Ask AI about your log', 'Tanya AI tentang catatanmu'),
        intro: P('A coach reads your most recent entries and answers your question: which wins to lead with, what is missing, how to phrase them.', 'Pelatih membaca entri terbarumu dan menjawab pertanyaanmu: kemenangan mana yang perlu ditonjolkan, apa yang kurang, bagaimana merumuskannya.'),
        ask: { context: function () { return T('The member’s win log (most recent last):\n', 'Catatan kemenangan anggota (yang terbaru di akhir):\n') + logText(store().wins, 40); },
          ph: P('e.g. Which three entries should I lead with in my mid-year review?', 'mis. Tiga entri mana yang sebaiknya kutonjolkan dalam penilaian tengah tahun?'),
          examples: [P('Which wins best show I am ready for the next level?', 'Kemenangan mana yang paling menunjukkan aku siap ke level berikutnya?'), P('What kind of evidence is my log missing?', 'Bukti jenis apa yang belum ada di catatanku?'), P('Turn my top three wins into interview stories.', 'Ubah tiga kemenangan teratasku menjadi cerita wawancara.')] }
      }));
    }
    main.appendChild(SH.cta({ icon: 'doc', title: P('Harvest, then argue', 'Panen, lalu perjuangkan'), text: P('Fieldwork’s promotion case builder turns this log into a one-page case. Re-run the readiness diagnostic every quarter to see what changed.', 'Penyusun kasus promosi di Fieldwork mengubah catatan ini menjadi kasus satu halaman. Jalankan ulang diagnostik kesiapan setiap kuartal untuk melihat apa yang berubah.'),
      actions: [SH.btn(P('Back to readiness', 'Kembali ke kesiapan'), { ghost: true, iconL: 'arrowL', onClick: function () { go('readiness'); } })] }));
    return SH.stage(hero, main);
  }

  function render() {
    flush();
    paintTabs();
    shell.clear();
    shell.body.appendChild(tab === 'readiness' ? readinessView() : tab === 'plan' ? planView() : winsView());
  }
  function open(mode) {
    build();
    if (mode === 'readiness' || mode === 'plan' || mode === 'wins') { tab = mode; if (mode === 'readiness') step = null; }
    shell.open();
    render();
  }
  function close() { if (shell) shell.close(); syncPromo(); }
  function syncPromo() {
    var s = store(), n = (s.wins || []).length, b = document.querySelector('[data-route-plan="wins"]');
    if (b && n) b.setAttribute('data-count', n);
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-route-plan]');
    if (!b) return;
    e.preventDefault(); open(b.getAttribute('data-route-plan'));
  });
  document.addEventListener('mt:launch-tool', function (e) {
    var d = e.detail || {};
    if (d.tool === 'route-plan' || d.tool === 'readiness' || d.tool === 'plan' || d.tool === 'wins') open(d.mode || d.tool);
  });
  /* the language switch: redraw an open instrument in the new language */
  document.querySelectorAll('.ctl button, button[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () { setTimeout(function () { if (shell && shell.isOpen()) render(); }, 30); });
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncPromo); else syncPromo();

  /* deep link: ?tool=route-plan&mode=plan */
  (function () {
    try {
      var q = new URLSearchParams(location.search);
      if (q.get('tool') !== 'route-plan') return;
      var go2 = function () { setTimeout(function () { open(q.get('mode') || undefined); }, 60); };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go2); else go2();
    } catch (e) {}
  })();
  window.MT_ROUTE_PLAN = { open: open, close: close };
})();
