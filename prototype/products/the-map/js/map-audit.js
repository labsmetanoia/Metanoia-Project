/**
 * THE MAP — PERSONAL AUDIT (on-device diagnostic)
 * -----------------------------------------------
 * Module 1's application layer: a guided self-audit across values,
 * energy, strengths-with-evidence, habit baseline and mission — producing
 * a development report with module recommendations and a bridge into
 * The Range's questionnaire and CV analysis.
 *
 * Honesty contract: everything here is self-reported and computed
 * on-device. No psychometric claims are made — the report mirrors the
 * user's own answers back as a working map, and says so.
 * The audit is the baseline of The Trail (js/map-trail.js): its habit
 * ratings choose a member's first daily practice, and each day's ratings
 * are kept (s.hist) so a later rating can be read against the first.
 * Storage: localStorage 'mt_map_audit' (mirrored to the account of a
 * signed-in member by js/mt-progress.js).
 * Skin: js/tool-shell.js + css/tool-shell.css (shared with the other instruments).
 */
(function () {
  'use strict';
  var LS = 'mt_map_audit';
  var SH = window.MT_SHELL;
  if (!SH) return;

  function lang() { try { return localStorage.getItem('mtLang') === 'id' ? 'id' : 'en'; } catch (e) { return 'en'; } }
  function T(en, id) { return lang() === 'id' ? id : en; }
  function store() { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } }
  function save(s) { try { s.updatedAt = Date.now(); localStorage.setItem(LS, JSON.stringify(s)); } catch (e) {} }
  var el = SH.el, esc = SH.esc;

  /* ─── content ─── */
  var VALUES = [
    ['growth', 'Growth & learning', 'Pertumbuhan & belajar', 'seed', 'Keep evolving', 'Terus bertumbuh'],
    ['security', 'Stability & security', 'Stabilitas & keamanan', 'shield', 'Build a solid foundation', 'Membangun fondasi yang kokoh'],
    ['autonomy', 'Autonomy', 'Otonomi', 'mountain', 'Freedom to decide', 'Bebas memutuskan'],
    ['impact', 'Impact on others', 'Dampak bagi orang lain', 'heart', 'Create positive change', 'Menciptakan perubahan positif'],
    ['craft', 'Mastery of a craft', 'Penguasaan keahlian', 'diamond', 'Be truly excellent', 'Benar-benar unggul'],
    ['recognition', 'Recognition', 'Pengakuan', 'star', 'Be valued for meaningful work', 'Dihargai atas karya yang bermakna'],
    ['balance', 'Work–life balance', 'Keseimbangan kerja dan hidup', 'balance', 'Live a fulfilling life', 'Menjalani hidup yang utuh'],
    ['earning', 'Earning power', 'Penghasilan', 'coins', 'Create financial freedom', 'Meraih kebebasan finansial'],
    ['team', 'Team & belonging', 'Tim & kebersamaan', 'users', 'Be part of something bigger', 'Menjadi bagian dari sesuatu yang lebih besar'],
    ['variety', 'Variety & novelty', 'Variasi & kebaruan', 'sparkles', 'Keep it interesting', 'Supaya hidup tidak membosankan'],
    ['leading', 'Leading people', 'Memimpin orang', 'people', 'Empower and develop', 'Memberdayakan dan mengembangkan orang lain'],
    ['adventure', 'Adventure & risk', 'Petualangan & risiko', 'compass', 'Embrace the unknown', 'Berani menghadapi hal yang belum pasti'],
    ['creating', 'Creating new things', 'Menciptakan hal baru', 'bulb', 'Turn ideas into reality', 'Mewujudkan gagasan'],
    ['service', 'Service & care', 'Pelayanan & kepedulian', 'handshake', 'Make life better for others', 'Membuat hidup orang lain lebih baik'],
    ['problems', 'Hard problems', 'Masalah sulit', 'puzzle', 'Tackle complex challenges', 'Menaklukkan tantangan yang rumit'],
    ['integrity', 'Integrity & fairness', 'Integritas & keadilan', 'shieldTick', 'Do what is right', 'Melakukan hal yang benar']
  ];
  var ACTIVITIES = [
    ['present', 'Presenting to a group', 'Presentasi di depan banyak orang', 'mic'],
    ['analyse', 'Analysing data or numbers', 'Menganalisis data atau angka', 'chart'],
    ['write', 'Writing long-form documents', 'Menulis dokumen panjang', 'pen'],
    ['organise', 'Organising people and schedules', 'Mengatur orang dan jadwal', 'calendar'],
    ['build', 'Building something with my hands or code', 'Membuat sesuatu dengan tangan atau kode', 'cog'],
    ['sell', 'Persuading or selling', 'Membujuk atau menjual', 'handshake'],
    ['teach', 'Teaching or explaining', 'Mengajar atau menjelaskan', 'graduate'],
    ['research', 'Deep research on one topic', 'Riset mendalam tentang satu topik', 'search'],
    ['network', 'Meeting new people', 'Bertemu orang baru', 'users'],
    ['detail', 'Careful detail work', 'Pekerjaan detail yang butuh ketelitian', 'eye'],
    ['improvise', 'Improvising under pressure', 'Berimprovisasi di bawah tekanan', 'zap']
  ];
  /* in lesson order; the keys are stable (a member's ratings and The Trail's practices refer to them) */
  var HABITS = [
    ['recovery', 'After a setback I run a deliberate recovery routine instead of avoiding or spiralling.',
      'Setelah mengalami kegagalan, aku sengaja menjalankan rutinitas pemulihan, bukan menghindar atau makin terpuruk.', '1.1', 'refresh'],
    ['learning', 'I study on a time budget I defend, and I check my progress against a number every week.',
      'Aku belajar dengan jatah waktu yang kujaga, dan setiap minggu mengecek kemajuanku dengan angka.', '1.2', 'book'],
    ['proactive', 'I respond to problems with "what can I do?" rather than "who is to blame?".',
      'Aku menanggapi masalah dengan bertanya "apa yang bisa kulakukan?", bukan "siapa yang salah?".', '2.2', 'zap'],
    ['mission', 'I have a written direction (mission and 3-year outcome) that guides my choices.',
      'Aku punya arah yang tertulis (misi dan target 3 tahun) yang memandu pilihan-pilihanku.', '2.3', 'compass'],
    ['priority', 'I schedule important-but-not-urgent work before my week fills up.',
      'Aku menjadwalkan pekerjaan yang penting tapi tidak mendesak sebelum mingguku keburu penuh.', '2.4', 'calendar'],
    ['structure', 'Before I start solving a problem, I write it down as one clear question.',
      'Sebelum mulai memecahkan masalah, aku menuliskannya sebagai satu pertanyaan yang jelas.', '3.1', 'puzzle'],
    ['pointfirst', 'In messages and answers that matter, I put the point first and check that it landed.',
      'Dalam pesan dan jawaban yang penting, aku menyampaikan intinya lebih dulu dan mengecek apakah sudah dipahami.', '4.1', 'send'],
    ['energy', 'I defend a sleep window and move most days, even in busy weeks.',
      'Aku menjaga jam tidurku dan bergerak hampir setiap hari, bahkan di minggu yang sibuk.', '5.1', 'battery'],
    ['listen', 'I give people my full attention, and I restate their view before I give my own.',
      'Aku memberi perhatian penuh kepada lawan bicara, dan mengulang pendapatnya sebelum menyampaikan pendapatku.', '5.4', 'handshake'],
    ['capture', 'Every task and promise I make lands in one trusted system, not my memory.',
      'Setiap tugas dan janji yang kubuat masuk ke satu sistem yang kupercaya, bukan hanya kuingat-ingat.', '5.7', 'list']
  ];
  var MODULE_RECO = {
    recovery: ['1', 'Self-Awareness and Personal Audit', 'Kesadaran Diri dan Audit Pribadi'],
    proactive: ['2', 'Self-Leadership Foundations', 'Fondasi Kepemimpinan Diri'],
    mission: ['2', 'Self-Leadership Foundations', 'Fondasi Kepemimpinan Diri'],
    priority: ['2', 'Self-Leadership Foundations', 'Fondasi Kepemimpinan Diri'],
    capture: ['5', 'Relationships, Well-Being, and Digital Capability', 'Relasi, Kesejahteraan, dan Kecakapan Digital'],
    energy: ['5', 'Relationships, Well-Being, and Digital Capability', 'Relasi, Kesejahteraan, dan Kecakapan Digital'],
    learning: ['1', 'Self-Awareness and Personal Audit', 'Kesadaran Diri dan Audit Pribadi'],
    structure: ['3', 'Structured Problem Solving', 'Pemecahan Masalah Terstruktur'],
    pointfirst: ['4', 'Communication for Impact', 'Komunikasi yang Berdampak'],
    listen: ['5', 'Relationships, Well-Being, and Digital Capability', 'Relasi, Kesejahteraan, dan Kecakapan Digital']
  };
  var NUM = { en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], id: ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas', 'dua belas'] };
  function numWord(n) { return (NUM[lang()] || NUM.en)[n] || String(n); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  /* each day's ratings are kept, so a later rating can be read against the first one */
  function dayOf(ms) { var d = new Date(ms); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function stampRating(s) {
    var now = Date.now(), snap = {}, hist = Array.isArray(s.hist) ? s.hist : [];
    Object.keys(s.habits || {}).forEach(function (k) { snap[k] = s.habits[k]; });
    var last = hist[hist.length - 1];
    if (last && dayOf(last.at) === dayOf(now)) last.habits = snap; else hist.push({ at: now, habits: snap });
    if (hist.length > 13) hist = [hist[0]].concat(hist.slice(-12));
    s.hist = hist; s.ratedAt = now;
  }
  /* ratings made before the history existed become its first entry */
  (function seedHist() {
    var s = store();
    if (s.hist || !Object.keys(s.habits || {}).length) return;
    var snap = {}; Object.keys(s.habits).forEach(function (k) { snap[k] = s.habits[k]; });
    s.hist = [{ at: s.updatedAt || Date.now(), habits: snap }]; s.ratedAt = s.updatedAt || Date.now();
    try { localStorage.setItem(LS, JSON.stringify(s)); } catch (e) {}
  })();
  var STEPS = [
    ['values', 'Values', 'Nilai'],
    ['energy', 'Energy', 'Energi'],
    ['strengths', 'Strengths', 'Kekuatan'],
    ['habits', 'Habits', 'Kebiasaan'],
    ['mission', 'Mission', 'Misi'],
    ['report', 'Report', 'Laporan']
  ];
  var SIGN = [{ en: 'A clearer you', id: 'Lebih mengenal diri' }, { en: 'A brighter tomorrow', id: 'Esok yang lebih cerah' }];

  var shell = null, stepIdx = 0, onCloseOnce = null;

  function build() {
    if (shell) return;
    shell = SH.mount({
      id: 'mapAudit', product: 'The Map', tool: { en: 'Personal Audit', id: 'Audit Pribadi' },
      scene: '../../assets/bg/portal.jpg', scenePos: '60% 35%',
      onClose: close
    });
  }

  function stepDone(key, s) {
    if (key === 'values') return (s.values || []).length >= 3;
    if (key === 'energy') return Object.keys(s.energy || {}).length >= 6;
    if (key === 'strengths') return (s.strengths || []).some(function (x) { return x.name; });
    if (key === 'habits') return Object.keys(s.habits || {}).length === HABITS.length;
    if (key === 'mission') return !!(s.mission && s.mission.text);
    return false;
  }
  function paintTabs() {
    var s = store();
    shell.setTabs(STEPS.map(function (sp, i) {
      return { key: i, num: i + 1, label: { en: sp[1], id: sp[2] }, on: i === stepIdx, done: stepDone(sp[0], s) };
    }), function (k) { stepIdx = k; render(); });
  }

  /* bottom hand-off strip: back + continue, with a sense of where you are */
  function navStrip(main, opts) {
    opts = opts || {};
    var acts = [];
    if (stepIdx > 0) acts.push(SH.btn({ en: 'Back', id: 'Kembali' }, { ghost: true, iconL: 'arrowL', onClick: function () { stepIdx--; render(); } }));
    if (onCloseOnce) acts.push(SH.btn({ en: 'Back to The Trail', id: 'Kembali ke The Trail' }, { ghost: true, onClick: close }));
    acts.push(SH.btn(opts.next || { en: 'Continue', id: 'Lanjut' }, { icon: 'arrow', onClick: function () { stepIdx++; render(); } }));
    var nextStep = STEPS[stepIdx + 1];
    main.appendChild(SH.cta({
      icon: opts.icon || 'sparkles',
      title: opts.title || T('Step ' + (stepIdx + 1) + ' of 5', 'Langkah ' + (stepIdx + 1) + ' dari 5'),
      text: opts.text || (nextStep ? T('Next: ' + nextStep[1] + '. Your answers are saved as you go.', 'Berikutnya: ' + nextStep[2] + '. Jawabanmu langsung tersimpan selagi kamu mengisi.') : ''),
      actions: acts
    }));
  }

  /* ─── step renderers ─── */
  function rValues() {
    var s = store();
    s.values = s.values || [];
    var hero = SH.hero({
      kicker: { en: 'Step 1 · Values', id: 'Langkah 1 · Nilai' },
      title: { en: ['What do you refuse', 'to trade away?'], id: ['Apa yang tidak mau', 'kamu korbankan?'] },
      sub: { en: 'Pick the 3–5 values that must be present in your working life for it to feel right. Your picks are ordered: the first is the strongest.', id: 'Pilih 3–5 nilai yang harus ada dalam kehidupan kerjamu supaya semuanya terasa pas. Pilihanmu berurutan: yang pertama adalah yang paling kuat.' },
      chip: { en: 'Tip: values are tested by trade-offs, not by liking the words. For each pick, recall one real decision where you paid a price for it.', id: 'Tips: sebuah nilai terbukti lewat pengorbanan, bukan karena kata-katanya terdengar bagus. Untuk setiap pilihan, ingat satu keputusan nyata ketika kamu rela berkorban demi nilai itu.' },
      chipIcon: 'bulb',
      tagline: [{ en: 'Your values', id: 'Nilai-nilaimu' }, { en: 'shape your journey.', id: 'membentuk perjalananmu.' }],
      quote: { en: 'Know what matters most, so you can build a life that matters.', id: 'Ketahui apa yang paling penting bagimu, supaya kamu bisa membangun hidup yang berarti.' },
      sign: SIGN
    });
    var main = el('div', 'ts-main');
    main.appendChild(SH.hd({ en: 'Sixteen values', id: 'Enam belas nilai' }, { en: 'Tap to pick, tap again to release', id: 'Ketuk untuk memilih, ketuk lagi untuk membatalkan' }, s.values.length + ' / 5 ' + T('picked', 'terpilih')));
    var grid = el('div', 'ts-tiles');
    VALUES.forEach(function (v) {
      var idx = s.values.indexOf(v[0]);
      grid.appendChild(SH.tile({ icon: v[3], title: T(v[1], v[2]), hint: T(v[4], v[5]), on: idx > -1, ord: idx > -1 ? idx + 1 : null,
        disabled: idx === -1 && s.values.length >= 5,
        onPick: function () {
          var s2 = store(); s2.values = s2.values || [];
          var i = s2.values.indexOf(v[0]);
          if (i > -1) s2.values.splice(i, 1);
          else if (s2.values.length < 5) s2.values.push(v[0]);
          save(s2); render();
        } }));
    });
    main.appendChild(grid);
    navStrip(main, { icon: 'heart', title: s.values.length < 3 ? T('Pick at least three to continue', 'Pilih minimal tiga untuk melanjutkan') : T(s.values.length + ' values, in your order', s.values.length + ' nilai, sesuai urutanmu') });
    return SH.stage(hero, main);
  }

  function rEnergy() {
    var s = store();
    s.energy = s.energy || {};
    var done = Object.keys(s.energy).length;
    var hero = SH.hero({
      kicker: { en: 'Step 2 · Energy', id: 'Langkah 2 · Energi' },
      title: { en: ['What fills you,', 'what empties you?'], id: ['Apa yang mengisimu,', 'apa yang mengurasmu?'] },
      sub: { en: 'For each activity, mark whether it usually energises you, drains you, or neither. Answer from remembered experience, not from what sounds impressive.', id: 'Untuk setiap aktivitas, tandai apakah biasanya aktivitas itu memberimu energi, menguras energimu, atau biasa saja. Jawab berdasarkan pengalaman yang kamu ingat, bukan yang terdengar keren.' },
      chip: { en: 'Direction rule from Module 6: prefer paths where the daily work sits in your “energises” column.', id: 'Aturan arah dari Modul 6: utamakan jalur yang pekerjaan hariannya ada di kolom “memberi energi”.' },
      chipIcon: 'battery',
      tagline: [{ en: 'Energy is the honest', id: 'Energi adalah penanda' }, { en: 'reader of fit.', id: 'kecocokan yang paling jujur.' }],
      quote: { en: 'The work that fills you is the work you can sustain.', id: 'Pekerjaan yang mengisi energimu adalah pekerjaan yang bisa kamu jalani lama.' },
      sign: SIGN
    });
    var main = el('div', 'ts-main');
    main.appendChild(SH.hd({ en: 'Eleven activities', id: 'Sebelas aktivitas' }, { en: 'Mark each one from memory', id: 'Tandai masing-masing berdasarkan ingatanmu' }, done + ' / ' + ACTIVITIES.length + ' ' + T('marked', 'ditandai')));
    ACTIVITIES.forEach(function (a, i) {
      var ctl = SH.tri({ value: s.energy[a[0]], options: [
        ['drain', { en: 'Drains', id: 'Menguras' }, 'on-drain', 'battery'],
        ['mid', { en: 'Neutral', id: 'Biasa saja' }, 'on-mid', 'balance'],
        ['gain', { en: 'Energises', id: 'Memberi energi' }, 'on-gain', 'zap']],
        onPick: function (k) { var s2 = store(); s2.energy = s2.energy || {}; s2.energy[a[0]] = k; save(s2); render(); } });
      main.appendChild(SH.item({ num: i + 1, icon: a[3], title: T(a[1], a[2]), on: !!s.energy[a[0]], ctl: ctl }));
    });
    navStrip(main, { icon: 'battery', title: done < 6 ? T('Mark at least six to continue', 'Tandai minimal enam untuk melanjutkan') : T('Energy map in progress', 'Peta energimu mulai terbentuk') });
    return SH.stage(hero, main);
  }

  function rStrengths() {
    var s = store();
    s.strengths = s.strengths || [{}, {}, {}];
    var hero = SH.hero({
      kicker: { en: 'Step 3 · Strengths', id: 'Langkah 3 · Kekuatan' },
      title: { en: ['Claims need', 'evidence'], id: ['Klaim butuh', 'bukti'] },
      sub: { en: 'Name up to three strengths, and for each, the concrete evidence a stranger could verify: a result, an artefact, something someone said.', id: 'Sebutkan sampai tiga kekuatan, lalu untuk masing-masing, tulis bukti konkret yang bisa dicek oleh orang yang belum mengenalmu: sebuah hasil, sebuah karya, atau ucapan seseorang.' },
      chip: { en: 'Lesson 1.3’s rule: no evidence, lower rating.', id: 'Aturan dari Pelajaran 1.3: tanpa bukti, nilainya lebih rendah.' },
      chipIcon: 'shieldTick',
      tagline: [{ en: 'A strength is a claim', id: 'Kekuatan adalah klaim' }, { en: 'with a witness.', id: 'yang ada saksinya.' }],
      quote: { en: 'What you can prove, you can build on.', id: 'Apa yang bisa kamu buktikan, bisa kamu kembangkan.' },
      sign: SIGN
    });
    var main = el('div', 'ts-main');
    var ICONS = ['trophy', 'star', 'diamond'];
    s.strengths.forEach(function (stg, i) {
      var body = el('div'); body.style.cssText = 'display:flex;flex-direction:column;gap:12px;width:100%';
      var inp = SH.input('text', { value: stg.name || '', placeholder: { en: 'e.g. Structuring messy problems', id: 'mis. Menata masalah yang berantakan' } });
      var ta = SH.input('textarea', { value: stg.evidence || '', placeholder: { en: 'e.g. Rebuilt the org’s event budget model; treasurer adopted it for two later events', id: 'mis. Menyusun ulang model anggaran acara organisasi; bendahara memakainya lagi untuk dua acara berikutnya' } });
      ta.style.minHeight = '84px';
      function persist() {
        var s2 = store(); s2.strengths = s2.strengths || [{}, {}, {}];
        s2.strengths[i] = { name: inp.value.trim(), evidence: ta.value.trim(), conf: (s2.strengths[i] || {}).conf };
        save(s2); paintTabs();
      }
      inp.addEventListener('change', persist); ta.addEventListener('change', persist);
      body.appendChild(SH.field({ label: T('Strength ', 'Kekuatan ') + (i + 1), input: inp, icon: ICONS[i] }));
      body.appendChild(SH.field({ label: { en: 'Evidence', id: 'Bukti' }, input: ta }));
      var sc = el('div'); sc.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px 20px;align-items:center;justify-content:space-between';
      sc.appendChild(el('span', 'ts-lbl', esc(T('How strong is the evidence?', 'Seberapa kuat buktinya?'))));
      sc.appendChild(SH.scale({ value: stg.conf, lo: { en: 'A feeling', id: 'Sekadar perasaan' }, hi: { en: 'Verified results', id: 'Hasil yang terbukti' },
        onPick: function (k) { persist(); var s2 = store(); s2.strengths[i].conf = k; save(s2); render(); } }));
      body.appendChild(sc);
      main.appendChild(SH.item({ num: i + 1, icon: ICONS[i], title: stg.name ? stg.name : T('Strength ' + (i + 1), 'Kekuatan ' + (i + 1)), on: !!stg.name, stack: true, ctl: body,
        text: stg.conf ? '<span class="ts-pill">' + esc(T('evidence strength', 'kekuatan bukti')) + ' ' + stg.conf + '/5</span>' : '' }));
    });
    navStrip(main, { icon: 'trophy' });
    return SH.stage(hero, main);
  }

  function rHabits() {
    var s = store();
    s.habits = s.habits || {};
    var done = Object.keys(s.habits).length;
    var hero = SH.hero({
      kicker: { en: 'Step 4 · Habit baseline', id: 'Langkah 4 · Titik awal kebiasaan' },
      title: { en: ['The systems behind', 'the person'], id: ['Sistem di balik', 'orangnya'] },
      sub: { en: 'Rate how true each statement has been over the last month (1 = rarely, 5 = consistently).', id: 'Beri nilai seberapa sesuai setiap pernyataan dengan dirimu selama sebulan terakhir (1 = jarang, 5 = konsisten).' },
      chip: { en: 'This is your baseline, not your verdict. Each habit maps to the lesson that trains it and to a daily practice on The Trail.', id: 'Ini titik awalmu, bukan vonis. Setiap kebiasaan terhubung ke pelajaran yang melatihnya dan ke satu latihan harian di The Trail.' },
      chipIcon: 'refresh',
      tagline: [{ en: 'Habits are the', id: 'Kebiasaan adalah' }, { en: 'architecture of a day.', id: 'kerangka sebuah hari.' }],
      quote: { en: 'You do not rise to the level of your goals. You fall to the level of your systems. (James Clear, Atomic Habits)', id: 'Kamu tidak naik setinggi tujuanmu. Kamu jatuh ke tingkat sistemmu. (James Clear, Atomic Habits)' },
      sign: SIGN
    });
    var main = el('div', 'ts-main');
    main.appendChild(SH.hd(cap(numWord(HABITS.length)) + ' ' + T('habits', 'kebiasaan'), { en: 'Rate the last month', id: 'Nilai sebulan terakhir' }, done + ' / ' + HABITS.length + ' ' + T('rated', 'dinilai')));
    HABITS.forEach(function (h, i) {
      main.appendChild(SH.item({ num: i + 1, icon: h[4], title: T('Lesson ' + h[3], 'Pelajaran ' + h[3]), text: esc(T(h[1], h[2])), on: !!s.habits[h[0]],
        ctl: SH.scale({ value: s.habits[h[0]], lo: { en: 'Rarely', id: 'Jarang' }, hi: { en: 'Consistently', id: 'Konsisten' },
          onPick: function (k) { var s2 = store(); s2.habits = s2.habits || {}; s2.habits[h[0]] = k; stampRating(s2); save(s2); render(); } }) }));
    });
    var hOpts = { icon: 'refresh', title: done < HABITS.length ? T('Rate all ' + numWord(HABITS.length) + ' to continue', 'Beri nilai semua (' + HABITS.length + ') untuk melanjutkan') : T('Baseline set', 'Titik awal sudah terisi') };
    if (done >= HABITS.length) hOpts.text = { en: 'Your lowest rating is where The Trail suggests you start. Rate again in four weeks to see what has moved.', id: 'Nilai terendahmu adalah titik mulai yang disarankan The Trail. Nilai ulang empat minggu lagi untuk melihat apa yang berubah.' };
    navStrip(main, hOpts);
    return SH.stage(hero, main);
  }

  function rMission() {
    var s = store();
    s.mission = s.mission || {};
    var hero = SH.hero({
      kicker: { en: 'Step 5 · Mission', id: 'Langkah 5 · Misi' },
      title: { en: ['The first', 'creation'], id: ['Penciptaan', 'pertama'] },
      sub: { en: 'From Lessons 1.2 and 2.3: one learning intention, one mission sentence, one 3-year outcome.', id: 'Dari Pelajaran 1.2 dan 2.3: satu niat belajar, satu kalimat misi, dan satu target 3 tahun.' },
      chip: { en: 'Pencil, not stone: you will revise these.', id: 'Ditulis dengan pensil, bukan dipahat di batu: kamu akan merevisinya.' },
      chipIcon: 'pen',
      tagline: [{ en: 'Direction first,', id: 'Arah dulu,' }, { en: 'then the steps.', id: 'baru langkahnya.' }],
      quote: { en: 'Begin with the end in mind, then write it down.', id: 'Mulailah dari tujuan akhir, lalu tuliskan.' },
      sign: SIGN
    });
    var main = el('div', 'ts-main');
    [['text', 'compass', { en: 'Mission sentence', id: 'Kalimat misi' }, { en: 'The contribution you want to be trusted with', id: 'Kontribusi yang ingin dipercayakan kepadamu' },
      { en: 'e.g. Help organisations make honest decisions with data', id: 'mis. Membantu organisasi mengambil keputusan yang jujur berdasarkan data' }],
     ['outcome', 'flag', { en: '3-year outcome', id: 'Hasil 3 tahun' }, { en: 'Domain, level, evidence, protected constraint', id: 'Bidang, level, bukti, dan batas yang dijaga' },
      { en: 'e.g. Own end-to-end analyses in a fintech team, portfolio of 5 shipped projects, health intact', id: 'mis. Memegang analisis dari awal sampai akhir di tim fintech, punya portofolio 5 proyek yang sudah dirilis, kesehatan tetap terjaga' }],
     ['intention', 'calendar', { en: 'Learning intention', id: 'Niat belajar' }, { en: 'Behaviour, frequency, deadline, weekly signal', id: 'Perilaku, frekuensi, tenggat, dan cek mingguan' },
      { en: 'e.g. One Map module + one audit update weekly until 1 June, checked every Sunday', id: 'mis. Satu modul The Map + satu pembaruan audit setiap minggu sampai 1 Juni, dicek setiap hari Minggu' }]
    ].forEach(function (f, i) {
      var ta = SH.input('textarea', { value: s.mission[f[0]] || '', placeholder: f[4] });
      ta.style.minHeight = '90px';
      ta.addEventListener('change', function () { var s2 = store(); s2.mission = s2.mission || {}; s2.mission[f[0]] = ta.value.trim(); save(s2); paintTabs(); });
      main.appendChild(SH.item({ num: i + 1, icon: f[1], title: f[2], text: esc(SH.txt(f[3])), on: !!s.mission[f[0]], stack: true, ctl: ta }));
    });
    navStrip(main, { icon: 'doc', next: { en: 'Build my report', id: 'Susun laporanku' }, title: { en: 'Ready for your report', id: 'Siap untuk laporanmu' },
      text: { en: 'The report mirrors your own answers back as a working map. It is computed on this device; when you are signed in it is saved with your account.', id: 'Laporannya merangkum jawabanmu sendiri menjadi peta kerja. Semuanya dihitung di perangkat ini; saat kamu masuk ke akunmu, hasilnya ikut tersimpan di akun.' } });
    return SH.stage(hero, main);
  }

  function rReport() {
    var s = store();
    var hero = SH.hero({
      kicker: { en: 'Your Personal Audit', id: 'Audit Pribadimu' },
      title: { en: ['A working map,', 'in your own words'], id: ['Peta kerja,', 'dalam kata-katamu sendiri'] },
      sub: { en: 'Everything below mirrors your own answers back. It is a map to act on and revise, not a psychometric verdict.', id: 'Semua yang ada di bawah ini berasal dari jawabanmu sendiri. Ini peta untuk ditindaklanjuti dan direvisi, bukan vonis tes psikologi.' },
      chip: { en: 'Computed on this device. Saved with your account when you are signed in.', id: 'Dihitung di perangkat ini. Ikut tersimpan di akunmu saat kamu masuk.' },
      chipIcon: 'lock',
      tagline: [{ en: 'Read it, act on it,', id: 'Baca, jalankan,' }, { en: 'revise it.', id: 'lalu revisi.' }],
      art: { img: '../../assets/bg/map.jpg', pos: '50% 40%', nodes: [
        { x: 20, y: 78, big: true, label: { en: 'Audit today', id: 'Audit hari ini' } },
        { x: 52, y: 54, label: { en: 'Module 1–2', id: 'Modul 1–2' } },
        { x: 76, y: 26, flag: true, caps: true, label: { en: 'Re-audit', id: 'Audit ulang' } }] },
      quote: { en: 'The delta between two audits is your progress.', id: 'Selisih antara dua audit adalah kemajuanmu.' },
      sign: SIGN
    });
    var main = el('div', 'ts-main');

    /* values */
    var vals = (s.values || []).map(function (k) { var v = VALUES.filter(function (x) { return x[0] === k; })[0]; return v ? T(v[1], v[2]) : k; });
    var cv = SH.card({ kick: { en: 'Values: in your order', id: 'Nilai: sesuai urutanmu' }, title: { en: 'What you refuse to trade away', id: 'Yang tidak mau kamu korbankan' } });
    if (vals.length) { var tags = el('div', 'ts-tags'); vals.forEach(function (v, i) { tags.appendChild(el('span', 'ts-tagc', '<i>' + (i + 1) + '</i>' + esc(v))); }); cv.appendChild(tags); }
    else cv.appendChild(SH.note(esc(T('No values picked yet: step 1 is waiting.', 'Belum ada nilai yang dipilih. Langkah 1 menunggumu.'))));
    main.appendChild(cv);

    /* energy */
    var gains = [], drains = [];
    ACTIVITIES.forEach(function (a) { var v = (s.energy || {})[a[0]]; if (v === 'gain') gains.push(T(a[1], a[2])); if (v === 'drain') drains.push(T(a[1], a[2])); });
    var ce = SH.card({ kick: { en: 'Energy map', id: 'Peta energi' }, title: { en: 'What fills you, what empties you', id: 'Yang memberimu energi, yang mengurasnya' } });
    var two = el('div', 'ts-two');
    var g = el('div'); g.appendChild(el('div', 'ts-kick', esc(T('Energises you', 'Memberimu energi'))));
    (gains.length ? gains : [T('nothing marked yet', 'belum ada yang ditandai')]).forEach(function (x) { var li = el('div', 'ts-li gain'); li.appendChild(SH.svg('zap')); li.appendChild(el('span', null, esc(x))); g.appendChild(li); });
    var d = el('div'); d.appendChild(el('div', 'ts-kick', esc(T('Drains you', 'Mengurasmu'))));
    (drains.length ? drains : [T('nothing marked yet', 'belum ada yang ditandai')]).forEach(function (x) { var li = el('div', 'ts-li drain'); li.appendChild(SH.svg('battery')); li.appendChild(el('span', null, esc(x))); d.appendChild(li); });
    two.appendChild(g); two.appendChild(d); ce.appendChild(two);
    ce.appendChild(SH.note(esc(T('Direction rule from Module 6: prefer paths where the daily work sits in your left column. Test this against the industry simulations.', 'Aturan arah dari Modul 6: utamakan jalur yang pekerjaan hariannya ada di kolom kirimu. Uji aturan ini lewat simulasi industri.')), 'compass'));
    main.appendChild(ce);

    /* strengths */
    var cs = SH.card({ kick: { en: 'Strengths and their evidence', id: 'Kekuatan dan buktinya' }, title: { en: 'Claims with witnesses', id: 'Klaim yang ada saksinya' } });
    var any = false;
    (s.strengths || []).forEach(function (x, i) {
      if (!x.name) return; any = true;
      var li = el('div', 'ts-li'); li.appendChild(el('span', 'ts-num', String(i + 1)));
      li.appendChild(el('div', null, '<b>' + esc(x.name) + '</b>' + (x.conf ? ' <span class="ts-pill">' + esc(T('evidence', 'bukti')) + ' ' + x.conf + '/5</span>' : '') +
        '<br>' + (x.evidence ? esc(x.evidence) : '<i>' + esc(T('No evidence yet: that is your next artefact to build.', 'Belum ada bukti: itulah karya berikutnya yang perlu kamu buat.')) + '</i>')));
      cs.appendChild(li);
    });
    if (!any) cs.appendChild(SH.note(esc(T('No strengths recorded yet.', 'Belum ada kekuatan yang dicatat.'))));
    main.appendChild(cs);

    /* habits */
    var ch = SH.card({ kick: { en: 'Habit baseline', id: 'Titik awal kebiasaan' }, title: { en: 'The systems, measured', id: 'Sistemnya, dalam angka' } });
    var weakest = null;
    HABITS.forEach(function (h) {
      var v = (s.habits || {})[h[0]];
      ch.appendChild(SH.dim(T('Lesson ' + h[3], 'Pelajaran ' + h[3]) + ' · ' + T(h[1], h[2]).split(/[—.]/)[0].slice(0, 60) + (T(h[1], h[2]).length > 60 ? '…' : ''), v ? v + ' / 5' : T('unrated', 'belum dinilai'), 5));
      if (v && (!weakest || v < weakest.v)) weakest = { v: v, h: h };
    });
    if (weakest) {
      var reco = MODULE_RECO[weakest.h[0]];
      ch.appendChild(SH.note('<b>' + esc(T('Weakest habit:', 'Kebiasaan terlemah:')) + '</b> ' + esc(T('it maps to Module ' + reco[0] + ' (' + reco[1] + '), and Lesson ' + weakest.h[3] + ' trains it directly.', 'kebiasaan ini terkait dengan Modul ' + reco[0] + ' (' + reco[2] + '), dan Pelajaran ' + weakest.h[3] + ' melatihnya secara langsung.')), 'target'));
    }
    main.appendChild(ch);
    if (weakest && window.MT_MAP_TRAIL) main.appendChild(SH.cta({ icon: 'mountain',
      title: { en: 'Turn the rating into a practice', id: 'Ubah nilai itu menjadi latihan' },
      text: { en: 'A rating does not change by being read. The Trail has a small daily practice for your weakest habit, with a cue and a version for hard days.', id: 'Sebuah nilai tidak berubah hanya karena dibaca. The Trail punya latihan harian kecil untuk kebiasaan terlemahmu, lengkap dengan pemicu dan versi untuk hari yang berat.' },
      actions: [SH.btn({ en: 'Open The Trail', id: 'Buka The Trail' }, { icon: 'arrow', onClick: function () { onCloseOnce = null; close(); window.MT_MAP_TRAIL.open('baseline'); } })] }));

    /* mission */
    var cm = SH.card({ kick: { en: 'Direction', id: 'Arah' }, title: { en: 'Mission, outcome, intention', id: 'Misi, hasil akhir, niat belajar' } });
    var m = s.mission || {};
    [['text', 'compass', T('Mission', 'Misi')], ['outcome', 'flag', T('3-year outcome', 'Hasil 3 tahun')], ['intention', 'calendar', T('Learning intention', 'Niat belajar')]].forEach(function (f) {
      var li = el('div', 'ts-li'); li.appendChild(SH.svg(f[1]));
      li.appendChild(el('div', null, '<b>' + esc(f[2]) + ':</b> ' + (m[f[0]] ? esc(m[f[0]]) : '<i>' + esc(T('not written yet', 'belum ditulis')) + '</i>')));
      cm.appendChild(li);
    });
    main.appendChild(cm);

    /* next moves */
    var cn = SH.card({ kick: { en: 'Next moves', id: 'Langkah berikutnya' }, title: { en: 'Three things to do with this map', id: 'Tiga hal yang bisa kamu lakukan dengan peta ini' }, cls: 'gold' });
    [[T('Test your energy map against reality: run two industry tracks in Module 6.', 'Uji peta energimu di dunia nyata: kerjakan dua jalur industri di Modul 6.')],
     [T('Turn your direction into a learning intention: Lesson 1.2 shows you how to write one you will actually keep.', 'Ubah arahmu menjadi niat belajar: Pelajaran 1.2 menunjukkan cara menulis niat yang benar-benar akan kamu jalani.')],
     [T('Rate your habits again in four weeks; The Trail shows the first rating next to the latest.', 'Nilai ulang kebiasaanmu empat minggu lagi; The Trail menampilkan nilai pertama di samping nilai terbaru.')]
    ].forEach(function (x, i) { var li = el('div', 'ts-li'); li.appendChild(el('span', 'ts-num gold', String(i + 1))); li.appendChild(el('span', null, esc(x[0]))); cn.appendChild(li); });
    main.appendChild(cn);

    main.appendChild(SH.cta({ icon: 'map',
      title: { en: 'Back to the module', id: 'Kembali ke modul' },
      text: { en: 'The audit stays inside Module 1. Return to the lesson you came from, or revise any step; your answers stay saved.', id: 'Audit ini tetap ada di dalam Modul 1. Kembali ke pelajaran asalmu, atau revisi langkah mana pun. Jawabanmu tetap tersimpan.' },
      actions: [
        SH.btn({ en: 'Revise answers', id: 'Revisi jawaban' }, { ghost: true, iconL: 'edit', onClick: function () { stepIdx = 0; render(); } }),
        SH.btn({ en: 'Back to Module', id: 'Kembali ke Modul' }, { iconL: 'arrowL', onClick: function () {
          close();
          if (launchedFrom && window.MT_LMS_PLAYER) { window.MT_LMS_PLAYER.open(launchedFrom); return; }
          var tab = document.querySelector('.nav-item[data-tab="modules"]');
          if (tab) tab.click();
          var mod = document.querySelector('.module-accordion[data-module="1"]');
          if (mod) {
            if (mod.getAttribute('aria-expanded') !== 'true') { var h = mod.querySelector('.module-header'); if (h) h.click(); }
            setTimeout(function () { mod.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
          }
        } })] }));
    return SH.stage(hero, main);
  }

  function render() {
    paintTabs();
    shell.clear();
    var key = STEPS[stepIdx][0];
    shell.body.appendChild(key === 'values' ? rValues() : key === 'energy' ? rEnergy() : key === 'strengths' ? rStrengths() : key === 'habits' ? rHabits() : key === 'mission' ? rMission() : rReport());
  }

  /* mode: 'home' | 'report' | a step name ('values', 'energy', 'strengths', 'habits', 'mission').
     opts.onClose runs once when the audit closes (The Trail uses it to come back). */
  function open(mode, opts) {
    build();
    var s = store(), at = -1;
    STEPS.forEach(function (sp, i) { if (sp[0] === mode) at = i; });
    onCloseOnce = opts && typeof opts.onClose === 'function' ? opts.onClose : null;
    /* returning users with a complete audit land on the report */
    stepIdx = at > -1 ? at : (mode === 'report' || (Object.keys(s.habits || {}).length >= 6 && stepDone('values', s))) ? 5 : 0;
    shell.open();
    render();
  }
  function close() {
    if (shell) shell.close();
    syncPromo();
    var cb = onCloseOnce; onCloseOnce = null;
    if (cb) cb();
  }

  /* home-card status line */
  function syncPromo() {
    var s = store();
    var n = document.querySelector('[data-audit-status]');
    if (!n) return;
    var parts = [];
    if ((s.values || []).length) parts.push(T((s.values.length) + ' values', s.values.length + ' nilai'));
    if (Object.keys(s.habits || {}).length) parts.push(T('habit baseline set', 'titik awal kebiasaan terisi'));
    if (s.mission && s.mission.text) parts.push(T('mission written', 'misi tertulis'));
    n.textContent = parts.length
      ? T('Your baseline so far: ', 'Titik awalmu sejauh ini: ') + parts.join(' · ')
      : T('No baseline yet: the Personal Audit takes about 15 minutes.', 'Belum ada titik awal: Audit Pribadi butuh sekitar 15 menit.');
  }

  /* launchers */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-map-audit]');
    if (!b) return;
    e.preventDefault();
    open(b.getAttribute('data-map-audit'));
  });
  var launchedFrom = null;   /* lesson number the audit was opened from, if any */
  document.addEventListener('mt:launch-tool', function (e) {
    if (e.detail && e.detail.tool === 'audit') {
      launchedFrom = e.detail.lesson || null;
      var p = document.querySelector('.lmsp.open .lmsp-back');
      if (p) p.click();
      open(e.detail.mode);
    }
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-map-audit]')) launchedFrom = null;   /* opened from the home card */
  }, true);
  document.querySelectorAll('.ctl button, button[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () {
      setTimeout(function () {
        syncPromo();
        if (shell && shell.isOpen()) render();
      }, 60);
    });
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncPromo);
  else syncPromo();

  window.MT_MAP_AUDIT = { open: open, sync: syncPromo, habits: HABITS };

  /* deep link from The Compass · Resources: ?tool=audit[&mode=…] opens the instrument on load */
  (function () {
    try {
      var q = new URLSearchParams(location.search);
      if (q.get('tool') !== 'audit') return;
      var go = function () { setTimeout(function () { open(q.get('mode') || undefined); }, 60); };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
    } catch (e) {}
  })();
})();
