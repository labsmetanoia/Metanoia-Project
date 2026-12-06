/**
 * THE ROPE — INTERVIEW SPECIALIST · LIBRARY EXTENSION
 * ---------------------------------------------------
 * Loaded on demand by js/rope-sim.js when the Interview Specialist opens; it adds to
 * window.MT_ROPE_PATHS (data/rope/paths.js) without changing the paths already there:
 *   - more interview paths across industries, functions and seniority, including hiring-manager,
 *     HR competency, technical and functional, case-style, panel and executive rounds;
 *   - three categories (HR & People, Operations & Engineering, Sales & Business Development);
 *   - a seniority level on every path (entry, mid, senior, exec) and two formats
 *     (competency, hiring manager) for the catalogue filters.
 * Same integrity rules as paths.js: every company, client and figure is fictional, the arithmetic
 * of numeric questions is exact and explained, formats are simulated and not affiliated with any
 * employer, regulator or institution, and look-fors are shown to the member, never hidden.
 */
(function () {
  'use strict';
  var SP = window.MT_ROPE_PATHS;
  if (!SP || SP.more) return;
  function P(en, id) { return { en: en, id: id }; }
  function lk(en, id, re) { return { n: P(en, id), re: re }; }
  function D(id, en, idn, de, di) { return { id: id, name: P(en, idn), desc: P(de, di) }; }
  function S(id, en, idn, take, qs) { return { id: id, name: P(en, idn), take: take, qs: qs }; }
  function R(ref, dim) { return { ref: ref, dim: dim }; }
  /* an inline question: id, dim, type, signals, difficulty, question, what it tests, coaching, look-fors, extra fields */
  function Q(id, dim, type, sig, d, q, tests, coach, look, extra) {
    var o = { id: id, dim: dim, type: type, sig: sig, d: d, q: q, tests: tests, coach: coach };
    if (look) o.look = look;
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  var LK = {
    answerFirst: lk('Answer first, then the reasons', 'Jawaban dulu, lalu alasannya', 'recommend|my answer|i would|i suggest|in short|rekomendasi|saran saya|jawaban saya|singkatnya|saya akan'),
    risks: lk('A risk or what could go wrong', 'Risiko atau yang bisa salah', 'risk|downside|could go wrong|watch out|mitigat|risiko|bahaya|antisipasi|mitigasi'),
    nextSteps: lk('Concrete next steps', 'Langkah berikutnya yang konkret', 'next step|pilot|test|first week|first month|timeline|langkah berikut|uji coba|minggu pertama|bulan pertama|jadwal'),
    numbers: lk('Numbers that size the point', 'Angka yang mengukur poinnya', '\\d'),
    metric: lk('A success metric', 'Metrik keberhasilan', 'metric|kpi|measure|conversion|retention|rate|nps|metrik|ukur|konversi|retensi|tingkat'),
    data: lk('Data before opinions', 'Data sebelum opini', 'data|number|report|dashboard|analy|figure|angka|laporan|analisis'),
    stake: lk('The people affected and how you bring them along', 'Pihak yang terdampak dan cara melibatkan mereka', 'stakeholder|manager|team|client|customer|board|align|pemangku|atasan|tim|klien|pelanggan|direksi|selaras'),
    escalate: lk('Escalate to the right person, with evidence', 'Eskalasi ke orang yang tepat, dengan bukti', 'escalat|report to|inform my|supervisor|manager|compliance|eskalasi|lapor|atasan|kepatuhan'),
    calm: lk('Stay calm and acknowledge first', 'Tetap tenang dan akui dulu', 'calm|acknowledg|understand|sorry|apolog|listen|tenang|memahami|mengerti|maaf|dengar')
  };

  /* ── categories ── */
  var NEWCATS = [
    { id: 'people', name: P('HR & People', 'HR & SDM'), icon: 'user' },
    { id: 'ops', name: P('Operations & Engineering', 'Operasional & Teknik'), icon: 'sliders' },
    { id: 'sales', name: P('Sales & Business Development', 'Penjualan & Pengembangan Bisnis'), icon: 'target' }
  ];
  var at = SP.cats.map(function (c) { return c.id; }).indexOf('graduate');
  Array.prototype.splice.apply(SP.cats, [at < 0 ? SP.cats.length : at, 0].concat(NEWCATS));

  /* ── seniority and format, for the catalogue filters ── */
  SP.seniority = [
    { id: 'all', name: P('All levels', 'Semua level') },
    { id: 'entry', name: P('Entry & graduate', 'Pemula & lulusan baru') },
    { id: 'mid', name: P('Experienced', 'Berpengalaman') },
    { id: 'senior', name: P('Senior & manager', 'Senior & manajer') },
    { id: 'exec', name: P('Executive', 'Eksekutif') }
  ];
  SP.formats = [
    { id: 'all', name: P('All formats', 'Semua format') },
    { id: 'competency', name: P('HR & competency', 'HR & kompetensi'), kinds: ['competency', 'behavioural', 'fit', 'screen'] },
    { id: 'manager', name: P('Hiring manager', 'Hiring manager'), kinds: ['manager'] },
    { id: 'technical', name: P('Technical & functional', 'Teknis & fungsional'), kinds: ['technical'] },
    { id: 'case', name: P('Case', 'Kasus'), kinds: ['case'] },
    { id: 'panel', name: P('Panel & executive', 'Panel & eksekutif'), kinds: ['panel'] }
  ];
  var LVL = { 'consulting-fit': 'entry', 'consulting-case': 'entry', 'swe-behavioural': 'mid', 'swe-design': 'mid', 'product-pm': 'mid', 'data-analyst': 'entry', 'finance-ib': 'entry', 'bank-odp': 'entry', 'marketing-brand': 'mid', 'graduate-mt': 'entry', 'hr-screen': 'entry', 'scholarship-panel': 'entry', 'soe-values': 'entry', 'mba-admissions': 'mid', 'senior-final': 'exec' };
  SP.paths.forEach(function (p) { if (!p.lvl) p.lvl = LVL[p.id] || 'mid'; });

  var NEW = [

    /* ════════ CONSULTING & STRATEGY ════════ */
    { id: 'strategy-corporate', cat: 'consulting', kind: 'technical', fmts: ['case'], lvl: 'mid', persona: 'exec',
      personaTitle: P('Head of corporate strategy · in-house case', 'Kepala strategi korporat · kasus internal'),
      title: P('Corporate Strategy · In-house Strategy Interview', 'Strategi Korporat · Wawancara Strategi Internal'),
      short: P('A group-level capital allocation question, a piece of exact arithmetic and a two-minute recommendation to the CEO.', 'Pertanyaan alokasi modal tingkat grup, satu hitungan pasti, dan rekomendasi dua menit untuk CEO.'),
      about: P('In-house strategy teams interview like consultancies, but the client is their own group: portfolio choices, business cases and board-ready recommendations. The group and figures here are fictional.', 'Tim strategi internal mewawancarai seperti firma konsultan, tetapi kliennya adalah grup mereka sendiri: pilihan portofolio, kasus bisnis, dan rekomendasi siap direksi. Grup dan angka di sini fiktif.'),
      img: 'assets/pe/th-judgement.jpg', pos: '50% 45%', aud: ['early', 'mature'],
      dims: [D('framing', 'Framing', 'Pembingkaian', 'A clear structure for an open question.', 'Struktur yang jelas untuk pertanyaan terbuka.'), D('quant', 'Numbers', 'Angka', 'Exact, explained arithmetic.', 'Hitungan pasti yang dijelaskan.'), D('judgement', 'Judgement', 'Penilaian', 'A call, with the trade-offs named.', 'Keputusan, dengan trade-off yang disebut.'), D('presence', 'Executive communication', 'Komunikasi eksekutif', 'Answer first, short, calm.', 'Jawaban dulu, singkat, tenang.')],
      sections: [
        S('open', 'Opening', 'Pembuka', [1, 1, 1], [R('hr04', 'presence')]),
        S('case', 'The question', 'Pertanyaannya', [1, 2, 2], [
          Q('cs_portfolio', 'framing', 'case', ['structure'], 2,
            P('Our group owns a cement business growing 2% a year and a logistics business growing 15% a year but still losing money. The board asks which deserves the next Rp 500 billion. How would you structure the answer?', 'Grup kami memiliki bisnis semen yang tumbuh 2% per tahun dan bisnis logistik yang tumbuh 15% per tahun tetapi masih merugi. Direksi bertanya mana yang layak mendapat Rp 500 miliar berikutnya. Bagaimana kamu menyusun jawabannya?'),
            P('A structure that compares returns, not just growth.', 'Struktur yang membandingkan imbal hasil, bukan sekadar pertumbuhan.'),
            P('Market attractiveness, the path to profit, the group’s right to win, and risk; then say what you would need to see to decide.', 'Daya tarik pasar, jalan menuju laba, keunggulan grup untuk menang, dan risiko; lalu sebutkan apa yang perlu kamu lihat untuk memutuskan.'),
            [lk('Market growth and size', 'Pertumbuhan dan ukuran pasar', 'market|growth|demand|size|pasar|pertumbuhan|permintaan|ukuran'), lk('Path to profitability and return', 'Jalan menuju laba dan imbal hasil', 'profit|margin|return|irr|payback|break.?even|laba|margin|imbal|balik modal'), lk('Capabilities or synergy', 'Kapabilitas atau sinergi', 'capabilit|synerg|advantage|right to win|kapabilitas|sinergi|keunggulan'), LK.risks, LK.answerFirst]),
          Q('cs_ebitda', 'quant', 'case', ['metric'], 2,
            P('The logistics unit has revenue of Rp 800 billion and an EBITDA margin of −5%. If revenue grows 15% a year and the margin improves by 3 percentage points a year, what is EBITDA in year 2, in Rp billion?', 'Unit logistik memiliki pendapatan Rp 800 miliar dan margin EBITDA −5%. Jika pendapatan tumbuh 15% per tahun dan margin membaik 3 poin persentase per tahun, berapa EBITDA pada tahun ke-2, dalam miliar rupiah?'),
            P('Compounding growth and moving a margin, in your head.', 'Menghitung pertumbuhan majemuk dan perubahan margin, di kepala.'),
            P('Revenue in two steps, the margin in two steps, then multiply. Say each step aloud.', 'Pendapatan dalam dua langkah, margin dalam dua langkah, lalu kalikan. Ucapkan tiap langkah.'),
            null, { num: { v: 10.6, tol: 0.5, unit: 'Rp bn' },
              solution: P('Revenue: 800 × 1.15 = 920 in year 1, 920 × 1.15 = 1,058 in year 2. Margin: −5% + 3 + 3 = +1% in year 2. EBITDA = 1,058 × 1% ≈ Rp 10.6 billion, the first profitable year.', 'Pendapatan: 800 × 1,15 = 920 pada tahun 1, 920 × 1,15 = 1.058 pada tahun 2. Margin: −5% + 3 + 3 = +1% pada tahun 2. EBITDA = 1.058 × 1% ≈ Rp 10,6 miliar, tahun pertama yang untung.') }),
          Q('cs_lift', 'judgement', 'case', ['structure'], 3,
            P('The CEO has two minutes in the lift. Give me your recommendation.', 'CEO punya dua menit di lift. Sampaikan rekomendasimu.'),
            P('A board-ready answer: decision, reasons, risk, next step.', 'Jawaban siap direksi: keputusan, alasan, risiko, langkah berikutnya.'),
            P('Open with the decision. Two or three reasons with one number each. One risk and how you would contain it. The next step.', 'Buka dengan keputusan. Dua atau tiga alasan, masing-masing dengan satu angka. Satu risiko dan cara mengendalikannya. Langkah berikutnya.'),
            [LK.answerFirst, LK.numbers, LK.risks, LK.nextSteps])
        ]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('cl05', 'presence')])
      ],
      tips: [P('Strategy panels reward a clear call. “It depends” is the start of a sentence, never the end.', 'Panel strategi menghargai keputusan yang jelas. “Tergantung” adalah awal kalimat, bukan akhirnya.')] },

    /* ════════ SOFTWARE & TECH ════════ */
    { id: 'swe-coding', cat: 'tech', kind: 'technical', lvl: 'entry', persona: 'manager',
      personaTitle: P('Senior engineer · coding round', 'Senior engineer · babak coding'),
      title: P('Software Engineer · Coding Round, Thinking Aloud', 'Software Engineer · Babak Coding, Berpikir Bersuara'),
      short: P('The spoken half of a coding interview: clarifying, choosing an approach, complexity, testing and debugging.', 'Separuh lisan dari wawancara coding: klarifikasi, memilih pendekatan, kompleksitas, pengujian, dan debugging.'),
      about: P('Most coding rounds are scored as much on how you reason aloud as on the code. Practise the talk track here: questions before code, a brute force then a better approach, honest complexity and a test plan.', 'Sebagian besar babak coding dinilai dari cara kamu bernalar secara lisan, sama besarnya dengan kodenya. Latih alur bicaranya di sini: bertanya sebelum menulis kode, solusi sederhana lalu yang lebih baik, kompleksitas yang jujur, dan rencana pengujian.'),
      img: 'assets/pe/th-data.jpg', pos: '50% 50%', aud: ['student', 'graduate', 'early'],
      dims: [D('clarify', 'Clarifying', 'Klarifikasi', 'Questions before code.', 'Bertanya sebelum menulis kode.'), D('approach', 'Approach', 'Pendekatan', 'From brute force to better.', 'Dari solusi sederhana ke yang lebih baik.'), D('testing', 'Testing & debugging', 'Pengujian & debugging', 'Edge cases and evidence.', 'Kasus tepi dan bukti.'), D('comm', 'Thinking aloud', 'Berpikir bersuara', 'The interviewer can follow you.', 'Pewawancara bisa mengikutimu.')],
      sections: [
        S('clarify', 'Clarify', 'Klarifikasi', [1, 1, 1], [
          Q('sc_clarify', 'clarify', 'technical', ['structure'], 1,
            P('Given a list of transactions, return the first customer ID that appears twice. Before you write anything, what do you ask me?', 'Diberikan daftar transaksi, kembalikan ID pelanggan pertama yang muncul dua kali. Sebelum menulis apa pun, apa yang akan kamu tanyakan?'),
            P('Pinning down the problem before solving it.', 'Memastikan masalahnya sebelum menyelesaikannya.'),
            P('Input size, empty input, the type of the ID, what “first” means and what to return when nothing repeats.', 'Ukuran input, input kosong, tipe ID, arti “pertama”, dan apa yang dikembalikan jika tidak ada yang berulang.'),
            [lk('Input size or constraints', 'Ukuran input atau batasan', 'size|how many|large|million|constraint|memory|ukuran|berapa banyak|besar|juta|batasan|memori'), lk('Empty or invalid input', 'Input kosong atau tidak valid', 'empty|null|invalid|no transaction|kosong|tidak valid'), lk('What to return if none repeats', 'Apa yang dikembalikan jika tidak ada yang berulang', 'none|no duplicate|not found|return -1|return null|tidak ada|tidak ditemukan'), lk('Meaning of “first”', 'Arti “pertama”', 'first|order|earliest|second occurrence|pertama|urutan|paling awal')])
        ]),
        S('solve', 'Approach', 'Pendekatan', [1, 2, 2], [
          Q('sc_approach', 'approach', 'technical', ['structure'], 2,
            P('Talk me through your approach and its time and space complexity.', 'Jelaskan pendekatanmu beserta kompleksitas waktu dan ruangnya.'),
            P('Moving from the obvious solution to a better one, honestly costed.', 'Beralih dari solusi yang jelas ke yang lebih baik, dengan biaya yang jujur.'),
            P('Name the brute force (compare every pair, O(n²)), then a single pass with a hash set, O(n) time and O(n) space, and the trade-off.', 'Sebut solusi sederhana (bandingkan setiap pasangan, O(n²)), lalu satu kali lintasan dengan hash set, waktu O(n) dan ruang O(n), beserta trade-off-nya.'),
            [lk('A brute force first', 'Solusi sederhana dulu', 'brute|every pair|nested|n\\^?2|n²|quadratic|semua pasangan|bersarang'), lk('A set or hash map', 'Set atau hash map', 'hash|set|map|dictionary|dict|seen'), lk('Time complexity stated', 'Kompleksitas waktu disebut', 'o\\(n\\)|linear|time complexity|kompleksitas waktu|waktu linear'), lk('Space trade-off', 'Trade-off ruang', 'space|memory|extra|ruang|memori|tambahan')]),
          R('tech_it_decision', 'approach')
        ]),
        S('test', 'Test & debug', 'Uji & debug', [1, 1, 2], [
          Q('sc_test', 'testing', 'technical', ['structure'], 2,
            P('How would you test your function?', 'Bagaimana kamu menguji fungsimu?'),
            P('Thinking in edge cases, not only the happy path.', 'Berpikir dalam kasus tepi, bukan hanya jalur normal.'),
            P('Empty list, no duplicates, a duplicate at the start and at the end, many duplicates, a very large input.', 'Daftar kosong, tanpa duplikat, duplikat di awal dan di akhir, banyak duplikat, input sangat besar.'),
            [lk('Empty input', 'Input kosong', 'empty|kosong'), lk('No duplicates', 'Tanpa duplikat', 'no duplicate|unique|tanpa duplikat|unik'), lk('Position of the duplicate', 'Posisi duplikat', 'start|end|beginning|last|awal|akhir'), lk('Large input or performance', 'Input besar atau performa', 'large|performance|million|stress|besar|performa|juta')]),
          Q('sc_debug', 'testing', 'technical', ['structure'], 3,
            P('Your code passes every test locally but fails in production for about one request in a thousand. How do you find out why?', 'Kodemu lulus semua tes di lokal tetapi gagal di produksi untuk sekitar satu dari seribu permintaan. Bagaimana kamu mencari tahu penyebabnya?'),
            P('Debugging with evidence instead of guesses.', 'Debugging dengan bukti, bukan tebakan.'),
            P('Logs and the failing inputs first, what differs in production (data, load, concurrency, configuration), a hypothesis, a reproduction, then the fix and a test that would have caught it.', 'Log dan input yang gagal dulu, apa yang berbeda di produksi (data, beban, konkurensi, konfigurasi), hipotesis, reproduksi, lalu perbaikan dan tes yang seharusnya menangkapnya.'),
            [lk('Logs and failing inputs', 'Log dan input yang gagal', 'log|trace|monitor|failing input|error rate|jejak|pantau'), lk('What differs in production', 'Apa yang berbeda di produksi', 'production data|load|concurren|race|config|environment|data produksi|beban|konfigurasi|lingkungan'), lk('Reproduce before fixing', 'Reproduksi sebelum memperbaiki', 'reproduc|replicate|reproduksi|mengulang'), lk('A test so it cannot return', 'Tes agar tidak terulang', 'regression|add a test|unit test|tes regresi|tambah tes')])
        ]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('close_any_questions', 'comm')])
      ],
      tips: [P('Say your plan before you code, and narrate when you change it. Silence is the most common reason a correct solution scores low.', 'Ucapkan rencanamu sebelum menulis kode, dan ceritakan saat kamu mengubahnya. Diam adalah alasan paling umum solusi yang benar mendapat skor rendah.')] },

    { id: 'eng-manager', cat: 'tech', kind: 'manager', lvl: 'senior', persona: 'manager',
      personaTitle: P('Director of engineering · hiring manager', 'Direktur engineering · hiring manager'),
      title: P('Engineering Manager · Hiring Manager Round', 'Engineering Manager · Babak Hiring Manager'),
      short: P('People, delivery and technical judgement: underperformance, incidents, technical debt and building a team.', 'Orang, delivery, dan penilaian teknis: kinerja rendah, insiden, utang teknis, dan membangun tim.'),
      about: P('The round with your future manager. Expect detail: what you personally did, the numbers behind your delivery, and how you balance people, product and engineering quality.', 'Babak bersama calon atasanmu. Bersiaplah untuk detail: apa yang kamu lakukan sendiri, angka di balik delivery-mu, dan cara kamu menyeimbangkan orang, produk, dan kualitas engineering.'),
      img: 'assets/pe/ed-lead.jpg', pos: '50% 40%', aud: ['early', 'mature'],
      dims: [D('people', 'People leadership', 'Kepemimpinan orang', 'Hiring, growing and managing performance.', 'Merekrut, mengembangkan, dan mengelola kinerja.'), D('delivery', 'Delivery', 'Delivery', 'Predictable outcomes.', 'Hasil yang dapat diprediksi.'), D('technical', 'Technical judgement', 'Penilaian teknis', 'Trade-offs between speed and quality.', 'Trade-off antara kecepatan dan kualitas.'), D('stakeholders', 'Stakeholders', 'Pemangku kepentingan', 'Working with product and the business.', 'Bekerja dengan tim produk dan bisnis.')],
      sections: [
        S('people', 'People', 'Orang', [1, 2, 3], [R('ld04', 'people'), R('ld02', 'people'), R('ld07', 'people')]),
        S('delivery', 'Delivery & judgement', 'Delivery & penilaian', [1, 2, 2], [
          Q('em_incident', 'delivery', 'situational', ['structure'], 3,
            P('A major outage hit customers last night and a change from your team caused it. Walk me through the next 48 hours.', 'Gangguan besar menimpa pelanggan semalam dan penyebabnya perubahan dari timmu. Jelaskan 48 jam berikutnya.'),
            P('Calm incident leadership and a learning culture.', 'Kepemimpinan insiden yang tenang dan budaya belajar.'),
            P('Restore service and inform customers first, then communicate upward, run a blameless review, find the root cause and commit to preventive actions with owners.', 'Pulihkan layanan dan informasikan pelanggan dulu, lalu komunikasikan ke atas, lakukan tinjauan tanpa saling menyalahkan, temukan akar masalah, dan tetapkan tindakan pencegahan beserta penanggung jawabnya.'),
            [lk('Restore service and customers first', 'Pulihkan layanan dan pelanggan dulu', 'restore|rollback|roll back|customer|mitigat|pulihkan|pelanggan'), lk('Communicate to stakeholders', 'Komunikasi ke pemangku kepentingan', 'communicat|update|status|inform|komunikasi|kabari|informasikan'), lk('Blameless review', 'Tinjauan tanpa menyalahkan', 'blameless|post.?mortem|review|retro|tanpa menyalahkan|tinjauan'), lk('Root cause', 'Akar masalah', 'root cause|why|akar masalah|penyebab'), lk('Preventive actions with owners', 'Tindakan pencegahan dengan penanggung jawab', 'prevent|action item|owner|alert|test|cegah|penanggung jawab')]),
          Q('em_debt', 'technical', 'situational', ['structure'], 3,
            P('Product wants three new features this quarter; your engineers say the codebase needs a rewrite first. How do you decide?', 'Tim produk ingin tiga fitur baru kuartal ini; engineer-mu bilang kodenya perlu ditulis ulang dulu. Bagaimana kamu memutuskan?'),
            P('Turning a technical worry into a business decision.', 'Mengubah kekhawatiran teknis menjadi keputusan bisnis.'),
            P('Quantify the cost of the debt (incidents, lead time), avoid a big-bang rewrite, propose an incremental plan inside the roadmap and agree it with product.', 'Kuantifikasi biaya utangnya (insiden, lead time), hindari penulisan ulang total sekaligus, usulkan rencana bertahap di dalam roadmap, dan sepakati dengan tim produk.'),
            [lk('Quantify the cost of the debt', 'Kuantifikasi biaya utang teknis', 'cost|incident|lead time|slow|velocity|bug|biaya|insiden|lambat'), lk('Incremental, not big-bang', 'Bertahap, bukan sekaligus', 'incremental|step|phase|strangler|refactor|bertahap|sebagian'), lk('A trade-off agreed with product', 'Trade-off yang disepakati dengan produk', 'product|trade.?off|roadmap|agree|negotiat|produk|sepakat'), LK.metric]),
          R('ld06', 'delivery')
        ]),
        S('stake', 'Stakeholders', 'Pemangku kepentingan', [1, 1, 1], [R('bh17', 'stakeholders')]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('cl05', 'stakeholders')])
      ],
      tips: [P('Bring two numbers for each team you led: what you delivered and how the team grew.', 'Bawa dua angka untuk tiap tim yang kamu pimpin: apa yang kamu hasilkan dan bagaimana tim berkembang.')] },

    { id: 'data-scientist', cat: 'product', kind: 'technical', lvl: 'mid', persona: 'manager',
      personaTitle: P('Lead data scientist · technical round', 'Lead data scientist · babak teknis'),
      title: P('Data Scientist · Modelling & Experimentation', 'Data Scientist · Pemodelan & Eksperimen'),
      short: P('Model evaluation, a base-rate trap, an experiment that did not move revenue and explaining a model to a sales director.', 'Evaluasi model, jebakan base rate, eksperimen yang tidak menggerakkan pendapatan, dan menjelaskan model kepada direktur penjualan.'),
      about: P('Data science rounds test whether you can tell a useful model from an impressive number, and whether the business would act on your work.', 'Babak data science menguji apakah kamu bisa membedakan model yang berguna dari angka yang sekadar mengesankan, dan apakah bisnis akan bertindak berdasarkan pekerjaanmu.'),
      img: 'assets/pe/th-mapread.jpg', pos: '50% 50%', aud: ['graduate', 'early'],
      dims: [D('modelling', 'Modelling', 'Pemodelan', 'Right metric for the problem.', 'Metrik yang tepat untuk masalahnya.'), D('experiment', 'Experimentation', 'Eksperimen', 'Clean causal reading.', 'Pembacaan sebab-akibat yang bersih.'), D('business', 'Business sense', 'Pemahaman bisnis', 'Work that changes a decision.', 'Pekerjaan yang mengubah keputusan.'), D('comm', 'Explaining', 'Menjelaskan', 'Plain words for non-specialists.', 'Bahasa sederhana untuk non-spesialis.')],
      sections: [
        S('model', 'Models', 'Model', [1, 2, 2], [
          Q('ds_accuracy', 'modelling', 'technical', ['structure'], 2,
            P('You built a churn model with 95% accuracy. Why might that number mean very little?', 'Kamu membuat model churn dengan akurasi 95%. Mengapa angka itu bisa hampir tidak berarti?'),
            P('Knowing that accuracy hides imbalance.', 'Memahami bahwa akurasi menyembunyikan ketidakseimbangan kelas.'),
            P('Class imbalance and the base rate, precision and recall, a baseline to beat, leakage, and the business cost of each error.', 'Ketidakseimbangan kelas dan base rate, presisi dan recall, baseline yang harus dikalahkan, kebocoran data, dan biaya bisnis tiap jenis kesalahan.'),
            [lk('Class imbalance or base rate', 'Ketidakseimbangan kelas atau base rate', 'imbalanc|base rate|rare|minority|tidak seimbang|jarang|minoritas'), lk('Precision, recall or AUC', 'Presisi, recall, atau AUC', 'precision|recall|f1|auc|roc|presisi'), lk('A baseline to beat', 'Baseline yang harus dikalahkan', 'baseline|naive|dummy|always predict'), lk('Leakage', 'Kebocoran data', 'leak|future data|bocor'), lk('Business cost of errors', 'Biaya bisnis dari kesalahan', 'cost|false positive|false negative|business|biaya|bisnis')]),
          Q('ds_base', 'modelling', 'case', ['metric'], 1,
            P('Only 4% of customers churn. A model that predicts “no churn” for everyone has what accuracy, in percent?', 'Hanya 4% pelanggan yang churn. Model yang memprediksi “tidak churn” untuk semua orang punya akurasi berapa, dalam persen?'),
            P('Seeing the trap in one line.', 'Melihat jebakannya dalam satu kalimat.'),
            P('It is right for everyone who stays.', 'Model itu benar untuk semua yang bertahan.'),
            null, { num: { v: 96, tol: 0, unit: '%' }, solution: P('It is correct for the 96% who do not churn, so accuracy is 96%, higher than the 95% model, while catching no churner at all.', 'Model itu benar untuk 96% yang tidak churn, jadi akurasinya 96%, lebih tinggi dari model 95%, padahal tidak menangkap satu pun pelanggan yang churn.') })
        ]),
        S('exp', 'Experiments', 'Eksperimen', [1, 1, 2], [
          Q('ds_clicks', 'experiment', 'case', ['structure'], 3,
            P('A new recommendation feature lifted clicks by 8% but revenue did not move. What do you investigate?', 'Fitur rekomendasi baru menaikkan klik 8% tetapi pendapatan tidak bergerak. Apa yang kamu selidiki?'),
            P('Separating an engagement win from a business win.', 'Memisahkan kemenangan keterlibatan dari kemenangan bisnis.'),
            P('Significance and duration, novelty, cannibalisation of other placements, order value and conversion as guardrails, and segments.', 'Signifikansi dan durasi, efek kebaruan, kanibalisasi penempatan lain, nilai pesanan dan konversi sebagai guardrail, serta segmen.'),
            [lk('Significance and duration', 'Signifikansi dan durasi', 'significan|sample|duration|confidence|signifikan|sampel|durasi'), lk('Novelty effect', 'Efek kebaruan', 'novelty|new|wear off|kebaruan'), lk('Cannibalisation', 'Kanibalisasi', 'cannibal|shift|other placement|kanibal|pindah'), lk('Revenue guardrails', 'Guardrail pendapatan', 'order value|conversion|revenue|basket|nilai pesanan|konversi|pendapatan'), lk('Segments', 'Segmen', 'segment|new user|mobile|segmen|pengguna baru')]),
          R('bh10', 'business')
        ]),
        S('comm', 'Explaining', 'Menjelaskan', [1, 1, 1], [
          Q('ds_explain', 'comm', 'technical', ['structure'], 2,
            P('Explain to a sales director, without jargon, what your churn model does and how their team should use it.', 'Jelaskan kepada direktur penjualan, tanpa jargon, apa yang dilakukan model churn-mu dan bagaimana timnya sebaiknya memakainya.'),
            P('Translating a model into a decision.', 'Menerjemahkan model menjadi keputusan.'),
            P('What it predicts, in one sentence; what to do with the list each week; how good it is in their terms; and its limits.', 'Apa yang diprediksinya dalam satu kalimat; apa yang dilakukan dengan daftarnya setiap minggu; seberapa baik model itu dalam istilah mereka; dan batasannya.'),
            [lk('Plain-language purpose', 'Tujuan dalam bahasa sederhana', 'predict|which customer|likely to leave|memprediksi|pelanggan mana|kemungkinan berhenti'), lk('The action to take', 'Tindakan yang diambil', 'call|offer|contact|visit|list|hubungi|tawarkan|kunjungi|daftar'), lk('A number they understand', 'Angka yang mereka pahami', '\\d'), lk('Limits and uncertainty', 'Batasan dan ketidakpastian', 'not perfect|miss|limit|uncertain|wrong|tidak sempurna|terlewat|batas|keliru')])
        ]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('close_any_questions', 'comm')])
      ],
      tips: [P('Lead with the decision your analysis changed, then the method.', 'Awali dengan keputusan yang diubah oleh analisismu, baru metodenya.')] },

    { id: 'ux-designer', cat: 'product', kind: 'technical', lvl: 'mid', persona: 'manager',
      personaTitle: P('Design lead · portfolio review', 'Design lead · tinjauan portofolio'),
      title: P('Product Designer · Portfolio Review', 'Product Designer · Tinjauan Portofolio'),
      short: P('Walking through one project, research on no budget, and negotiating scope with engineering.', 'Membedah satu proyek, riset tanpa anggaran, dan menegosiasikan cakupan dengan tim engineering.'),
      about: P('A portfolio review is a structured story about decisions. Interviewers listen for the problem, your role, the evidence behind choices and what changed for users.', 'Tinjauan portofolio adalah kisah terstruktur tentang keputusan. Pewawancara mendengarkan masalahnya, peranmu, bukti di balik pilihan, dan apa yang berubah bagi pengguna.'),
      img: 'assets/pe/ed-writing.jpg', pos: '50% 50%', aud: ['graduate', 'early'],
      dims: [D('process', 'Process', 'Proses', 'Problem to outcome.', 'Dari masalah ke hasil.'), D('research', 'Research', 'Riset', 'Evidence from users.', 'Bukti dari pengguna.'), D('craft', 'Decisions', 'Keputusan', 'Trade-offs you can defend.', 'Trade-off yang bisa kamu pertahankan.'), D('collab', 'Collaboration', 'Kolaborasi', 'Working with product and engineering.', 'Bekerja dengan produk dan engineering.')],
      sections: [
        S('walk', 'Portfolio', 'Portofolio', [1, 1, 1], [
          Q('ux_walk', 'process', 'behavioural', ['star', 'metric'], 2,
            P('Walk me through one project in your portfolio: the problem, your role and how you knew it worked.', 'Jelaskan satu proyek di portofoliomu: masalahnya, peranmu, dan bagaimana kamu tahu itu berhasil.'),
            P('A design story with evidence and ownership.', 'Kisah desain dengan bukti dan kepemilikan.'),
            P('The user problem, what you did yourself, one decision you made and why, and the result in numbers or observed behaviour.', 'Masalah pengguna, apa yang kamu kerjakan sendiri, satu keputusan yang kamu ambil dan alasannya, dan hasilnya dalam angka atau perilaku yang teramati.'),
            [lk('The user problem', 'Masalah pengguna', 'user|problem|pain|need|pengguna|masalah|kebutuhan'), lk('Your role, in first person', 'Peranmu, sebagai orang pertama', '\\bi (designed|led|ran|decided|tested)|saya (merancang|memimpin|menjalankan|memutuskan|menguji)'), lk('A decision and its reason', 'Keputusan dan alasannya', 'decid|chose|because|trade.?off|memutuskan|memilih|karena'), LK.metric])
        ]),
        S('research', 'Research & decisions', 'Riset & keputusan', [1, 2, 2], [
          Q('ux_research', 'research', 'situational', ['structure'], 2,
            P('You have one week and no research budget. How do you learn what users need?', 'Kamu punya satu minggu dan tanpa anggaran riset. Bagaimana kamu mengetahui kebutuhan pengguna?'),
            P('Resourceful, honest research.', 'Riset yang cerdik dan jujur.'),
            P('Existing data and support tickets, five quick interviews, a guerrilla usability test, then a synthesis and the hypotheses to test next.', 'Data yang sudah ada dan tiket keluhan, lima wawancara singkat, uji kegunaan sederhana, lalu sintesis dan hipotesis yang akan diuji berikutnya.'),
            [lk('Existing data or support tickets', 'Data yang ada atau tiket keluhan', 'analytics|data|support|ticket|review|complaint|data|keluhan|ulasan'), lk('A few quick interviews', 'Beberapa wawancara singkat', 'interview|talk to|five users|wawancara|bicara dengan|lima pengguna'), lk('A quick usability test', 'Uji kegunaan cepat', 'usability|prototype|test|guerrilla|uji|purwarupa'), lk('Synthesis into insights', 'Sintesis menjadi insight', 'synthes|pattern|insight|affinity|sintesis|pola')]),
          Q('ux_scope', 'craft', 'situational', ['structure'], 2,
            P('Engineering says your design will take three sprints instead of one. What do you do?', 'Tim engineering bilang desainmu butuh tiga sprint, bukan satu. Apa yang kamu lakukan?'),
            P('Protecting the user outcome while respecting constraints.', 'Menjaga hasil bagi pengguna sambil menghormati batasan.'),
            P('Understand what is expensive, separate the core from the polish, phase it, and agree what ships first and how you will measure it.', 'Pahami bagian yang mahal, pisahkan inti dari pemolesan, bagi bertahap, dan sepakati apa yang dirilis lebih dulu serta cara mengukurnya.'),
            [lk('Understand the constraint', 'Pahami batasannya', 'why|understand|what makes|ask|mengapa|memahami|tanya'), lk('Separate core from polish', 'Pisahkan inti dari pemolesan', 'core|mvp|essential|must.?have|inti|esensial|wajib'), lk('Phase the release', 'Rilis bertahap', 'phase|iteration|v1|later|tahap|iterasi|nanti'), lk('Agree together', 'Sepakati bersama', 'agree|together|align|sepakat|bersama|selaras')]),
          R('bh05', 'collab')
        ]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('close_any_questions', 'collab')])
      ],
      tips: [P('Show one project in depth rather than six in passing; the follow-up questions are where you win.', 'Tampilkan satu proyek secara mendalam daripada enam sekilas; pertanyaan lanjutanlah tempat kamu menang.')] },

    { id: 'pm-senior', cat: 'product', kind: 'manager', lvl: 'senior', persona: 'exec',
      personaTitle: P('VP of product · leadership round', 'VP produk · babak kepemimpinan'),
      title: P('Senior Product Manager · Strategy & Leadership', 'Senior Product Manager · Strategi & Kepemimpinan'),
      short: P('Product strategy and what to stop, prioritising between senior stakeholders, leading change and growing PMs.', 'Strategi produk dan apa yang dihentikan, memprioritaskan di antara pemangku kepentingan senior, memimpin perubahan, dan mengembangkan PM.'),
      about: P('At senior level the questions move from features to choices: where to play, what to stop, and how you lead through people you do not manage.', 'Di level senior, pertanyaannya bergeser dari fitur ke pilihan: di mana bermain, apa yang dihentikan, dan bagaimana kamu memimpin melalui orang yang tidak kamu kelola.'),
      img: 'assets/pe/th-summit.jpg', pos: '50% 50%', aud: ['early', 'mature'],
      dims: [D('strategy', 'Strategy', 'Strategi', 'Clear choices and what to stop.', 'Pilihan jelas dan apa yang dihentikan.'), D('metrics', 'Metrics', 'Metrik', 'Outcomes over output.', 'Hasil, bukan sekadar keluaran.'), D('influence', 'Influence', 'Pengaruh', 'Alignment without authority.', 'Keselarasan tanpa wewenang.'), D('leadership', 'Leadership', 'Kepemimpinan', 'Growing people and leading change.', 'Mengembangkan orang dan memimpin perubahan.')],
      sections: [
        S('strategy', 'Strategy', 'Strategi', [1, 1, 1], [
          Q('psr_strategy', 'strategy', 'situational', ['structure'], 3,
            P('Where would you take our product in the next two years, and what would you stop doing?', 'Ke mana kamu akan membawa produk kami dalam dua tahun ke depan, dan apa yang akan kamu hentikan?'),
            P('A point of view with choices, not a wish list.', 'Sudut pandang dengan pilihan, bukan daftar keinginan.'),
            P('A user or market insight, the one bet you would make, what you would stop to fund it, how you would sequence it and the metric that proves it.', 'Satu insight tentang pengguna atau pasar, satu taruhan yang akan kamu ambil, apa yang kamu hentikan untuk mendanainya, urutannya, dan metrik yang membuktikannya.'),
            [lk('An insight about users or market', 'Insight tentang pengguna atau pasar', 'user|customer|market|insight|trend|pengguna|pelanggan|pasar|tren'), lk('Something to stop', 'Sesuatu yang dihentikan', 'stop|kill|sunset|deprioriti|drop|hentikan|tutup|tidak lagi'), lk('Sequencing', 'Urutan', 'first|then|phase|year one|sequence|pertama|lalu|tahap|tahun pertama'), LK.metric])
        ]),
        S('influence', 'Influence', 'Pengaruh', [1, 2, 2], [
          Q('psr_prioritise', 'influence', 'situational', ['structure'], 3,
            P('Three senior stakeholders each say their project is the company’s top priority. How do you decide, and how do you tell the two who lose?', 'Tiga pemangku kepentingan senior masing-masing bilang proyeknya adalah prioritas utama perusahaan. Bagaimana kamu memutuskan, dan bagaimana kamu menyampaikannya kepada dua yang kalah?'),
            P('Transparent criteria and the courage to disappoint.', 'Kriteria yang transparan dan keberanian mengecewakan.'),
            P('Tie the choice to the company goal, estimate impact and effort with data, make the trade-off visible, decide or escalate with a recommendation, then tell the others in person with the reason and what would change the decision.', 'Kaitkan pilihan dengan tujuan perusahaan, perkirakan dampak dan usaha dengan data, buat trade-off terlihat, putuskan atau eskalasikan dengan rekomendasi, lalu sampaikan kepada yang lain secara langsung beserta alasan dan apa yang dapat mengubah keputusan.'),
            [lk('Criteria tied to company goals', 'Kriteria yang terkait tujuan perusahaan', 'goal|strategy|okr|criteria|objective|tujuan|strategi|kriteria|sasaran'), lk('Impact estimated with data', 'Dampak diperkirakan dengan data', 'impact|data|estimate|effort|revenue|dampak|perkira|usaha|pendapatan'), lk('A decision or escalation', 'Keputusan atau eskalasi', 'decide|escalat|recommend|memutuskan|eskalasi|rekomendasi'), lk('Telling the others directly', 'Menyampaikan langsung kepada yang lain', 'tell|explain|in person|one.?to.?one|reason|sampaikan|jelaskan|langsung|alasan')]),
          R('bh10', 'metrics')
        ]),
        S('lead', 'Leadership', 'Kepemimpinan', [1, 1, 2], [R('ld05', 'leadership'), R('ld07', 'leadership')]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('cl05', 'influence')])
      ],
      tips: [P('Senior interviews reward a strong opinion held loosely: state it, then show what evidence would change it.', 'Wawancara senior menghargai opini kuat yang tetap terbuka: nyatakan, lalu tunjukkan bukti apa yang akan mengubahnya.')] },

    /* ════════ FINANCE & BANKING ════════ */
    { id: 'audit-associate', cat: 'finance', kind: 'competency', lvl: 'entry', persona: 'hr',
      personaTitle: P('Audit manager & HR · combined round', 'Manajer audit & HR · babak gabungan'),
      title: P('Audit & Assurance Associate · Technical & Competency', 'Associate Audit & Assurance · Teknis & Kompetensi'),
      short: P('Why audit, testing inventory, professional scepticism with a friendly client and working in a team under deadlines.', 'Mengapa audit, menguji persediaan, skeptisisme profesional terhadap klien yang ramah, dan kerja tim di bawah tenggat.'),
      about: P('Audit firms combine competency questions with light technical ones. They look for accuracy, integrity under client pressure and the stamina for busy season.', 'Firma audit menggabungkan pertanyaan kompetensi dengan pertanyaan teknis ringan. Mereka mencari ketelitian, integritas di bawah tekanan klien, dan daya tahan untuk musim sibuk.'),
      img: 'assets/pe/ps-audit.jpg', pos: '50% 50%', aud: ['student', 'graduate'],
      dims: [D('motivation', 'Motivation', 'Motivasi', 'Why audit, really.', 'Mengapa audit, sungguh-sungguh.'), D('technical', 'Accounting & audit basics', 'Dasar akuntansi & audit', 'Knowing what evidence proves.', 'Mengetahui apa yang dibuktikan oleh bukti.'), D('integrity', 'Scepticism & integrity', 'Skeptisisme & integritas', 'Evidence over explanations.', 'Bukti di atas penjelasan.'), D('teamwork', 'Teamwork & stamina', 'Kerja tim & daya tahan', 'Busy season, together.', 'Musim sibuk, bersama.')],
      sections: [
        S('open', 'Opening', 'Pembuka', [1, 2, 2], [R('hr01', 'motivation'),
          Q('au_why', 'motivation', 'motivational', ['research'], 1,
            P('Why audit, when many of your classmates want corporate finance?', 'Mengapa audit, padahal banyak teman sekelasmu menginginkan keuangan korporat?'),
            P('A reason that will survive busy season.', 'Alasan yang akan bertahan di musim sibuk.'),
            P('Exposure to many businesses fast, a professional qualification, the discipline of evidence; and an honest view of the hours.', 'Paparan ke banyak bisnis dengan cepat, kualifikasi profesional, disiplin berbasis bukti; dan pandangan jujur tentang jam kerjanya.'),
            [lk('Exposure to many businesses', 'Paparan ke banyak bisnis', 'many (companies|clients|industries)|exposure|variety|banyak (perusahaan|klien|industri)|beragam'), lk('A qualification or learning path', 'Kualifikasi atau jalur belajar', 'cpa|acca|qualification|certif|learn|sertifikasi|kualifikasi|belajar'), lk('Realism about the workload', 'Realistis tentang beban kerja', 'busy season|long hours|deadline|pressure|musim sibuk|jam panjang|tenggat|tekanan')])
        ]),
        S('tech', 'Technical', 'Teknis', [1, 1, 2], [
          Q('au_inventory', 'technical', 'technical', ['structure'], 2,
            P('How would you test whether the inventory on a client’s balance sheet really exists, and is worth what they say?', 'Bagaimana kamu menguji apakah persediaan di neraca klien benar-benar ada, dan nilainya sesuai yang mereka klaim?'),
            P('Knowing which evidence answers which assertion.', 'Mengetahui bukti mana yang menjawab asersi mana.'),
            P('Attend the stock count and test counts both ways (records to floor and floor to records), check cut-off around year-end, and test valuation for slow-moving or damaged items.', 'Hadiri penghitungan fisik dan uji dua arah (dari catatan ke gudang dan dari gudang ke catatan), periksa cut-off di sekitar akhir tahun, dan uji penilaian untuk barang lambat laku atau rusak.'),
            [lk('Observe the stock count', 'Mengamati penghitungan fisik', 'stock count|stock take|stocktake|observ|physical|hitung fisik|stock opname|mengamati'), lk('Test both directions', 'Uji dua arah', 'both (ways|directions)|floor to|records to|sample|dua arah|sampel'), lk('Cut-off', 'Cut-off', 'cut.?off|year.?end|akhir tahun'), lk('Valuation and obsolescence', 'Penilaian dan keusangan', 'valu|obsolet|slow.?moving|damaged|net realisable|nilai|usang|lambat laku|rusak')]),
          Q('au_cutoff', 'integrity', 'situational', ['structure', 'honesty'], 3,
            P('The client’s finance manager is friendly and keen to finish quickly. You find invoices dated after year-end booked as this year’s sales. What do you do?', 'Manajer keuangan klien ramah dan ingin cepat selesai. Kamu menemukan faktur bertanggal setelah akhir tahun yang dicatat sebagai penjualan tahun ini. Apa yang kamu lakukan?'),
            P('Professional scepticism, politely.', 'Skeptisisme profesional, dengan sopan.'),
            P('Document what you found, ask for evidence rather than accepting an explanation, extend the test to see how big it is, and raise it with your senior or manager the same day. Stay courteous with the client.', 'Dokumentasikan temuanmu, minta bukti alih-alih menerima penjelasan begitu saja, perluas pengujian untuk melihat besarnya, dan sampaikan ke senior atau manajermu hari itu juga. Tetap sopan kepada klien.'),
            [lk('Document the finding', 'Dokumentasikan temuan', 'document|working paper|record|note|dokumentasi|kertas kerja|catat'), lk('Evidence, not explanations', 'Bukti, bukan penjelasan', 'evidence|support|delivery note|proof|bukti|surat jalan|dokumen pendukung'), lk('Size the problem', 'Ukur besarnya masalah', 'extend|more sample|how many|material|perluas|sampel tambahan|berapa banyak|material'), LK.escalate, lk('Stay professional with the client', 'Tetap profesional kepada klien', 'polite|professional|courteous|relationship|sopan|profesional|hubungan')])
        ]),
        S('team', 'Teamwork', 'Kerja tim', [1, 1, 2], [R('bh02', 'teamwork'), R('beh_repetitive_task', 'teamwork')]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('close_any_questions', 'motivation')])
      ],
      tips: [P('Use the words of the job: evidence, sample, cut-off, materiality. They show you already think like an auditor.', 'Pakai istilah pekerjaannya: bukti, sampel, cut-off, materialitas. Itu menunjukkan kamu sudah berpikir seperti auditor.')] },

    { id: 'credit-analyst', cat: 'finance', kind: 'technical', lvl: 'entry', persona: 'manager',
      personaTitle: P('Credit risk head · technical round', 'Kepala risiko kredit · babak teknis'),
      title: P('Credit Analyst · SME & Corporate Banking', 'Analis Kredit · Perbankan UKM & Korporat'),
      short: P('Assessing a working-capital loan, a debt service coverage ratio and holding your view when the relationship manager pushes.', 'Menilai pinjaman modal kerja, rasio cakupan layanan utang, dan mempertahankan pendapatmu saat relationship manager mendesak.'),
      about: P('Credit interviews test a framework for lending decisions, exact arithmetic on cash flow and the independence to say no with evidence. All figures are fictional.', 'Wawancara kredit menguji kerangka keputusan pemberian pinjaman, hitungan pasti atas arus kas, dan independensi untuk berkata tidak dengan bukti. Semua angka fiktif.'),
      img: 'assets/pe/ed-pay.jpg', pos: '50% 50%', aud: ['student', 'graduate', 'early'],
      dims: [D('analysis', 'Credit analysis', 'Analisis kredit', 'A complete lending framework.', 'Kerangka pemberian pinjaman yang lengkap.'), D('numeracy', 'Numbers', 'Angka', 'Ratios computed exactly.', 'Rasio dihitung dengan tepat.'), D('judgement', 'Independent judgement', 'Penilaian independen', 'A view held with evidence.', 'Pendapat yang dipertahankan dengan bukti.'), D('comm', 'Communication', 'Komunikasi', 'A clear credit memo, aloud.', 'Memo kredit yang jelas, secara lisan.')],
      sections: [
        S('frame', 'Framework', 'Kerangka', [1, 1, 1], [
          Q('ca_5c', 'analysis', 'technical', ['structure'], 2,
            P('How do you assess whether a small distributor should get a Rp 2 billion working-capital loan?', 'Bagaimana kamu menilai apakah sebuah distributor kecil layak mendapat pinjaman modal kerja Rp 2 miliar?'),
            P('A complete, ordered credit view.', 'Pandangan kredit yang lengkap dan berurutan.'),
            P('Character and track record, capacity from cash flow, capital, collateral, and conditions in the sector; then what would make you say no.', 'Karakter dan rekam jejak, kapasitas dari arus kas, modal, agunan, dan kondisi sektor; lalu apa yang membuatmu berkata tidak.'),
            [lk('Character and track record', 'Karakter dan rekam jejak', 'character|track record|history|slik|bi checking|reputation|karakter|rekam jejak|riwayat|reputasi'), lk('Capacity from cash flow', 'Kapasitas dari arus kas', 'cash flow|capacity|repay|dscr|arus kas|kapasitas|kemampuan bayar'), lk('Capital or leverage', 'Modal atau leverage', 'capital|equity|leverage|debt to equity|modal|ekuitas'), lk('Collateral', 'Agunan', 'collateral|guarantee|security|agunan|jaminan'), lk('Sector conditions', 'Kondisi sektor', 'industry|sector|condition|market|economy|industri|sektor|kondisi|pasar|ekonomi')])
        ]),
        S('num', 'Numbers', 'Angka', [1, 1, 2], [
          Q('ca_dscr', 'numeracy', 'case', ['metric'], 1,
            P('A borrower’s annual cash flow available for debt service is Rp 1.2 billion; annual principal plus interest is Rp 800 million. What is the debt service coverage ratio?', 'Arus kas tahunan peminjam yang tersedia untuk membayar utang adalah Rp 1,2 miliar; pokok ditambah bunga per tahun Rp 800 juta. Berapa debt service coverage ratio-nya?'),
            P('A core lending ratio, exactly.', 'Rasio inti pemberian pinjaman, dengan tepat.'),
            P('Cash available divided by debt service, then say what it means.', 'Kas yang tersedia dibagi kewajiban utang, lalu jelaskan artinya.'),
            null, { num: { v: 1.5, tol: 0.05, unit: '×' }, solution: P('1,200 ÷ 800 = 1.5×: the borrower generates Rp 1.50 for every rupiah it must pay. Many lenders look for at least 1.2 to 1.25×, so this passes with some headroom.', '1.200 ÷ 800 = 1,5×: peminjam menghasilkan Rp 1,50 untuk setiap rupiah yang harus dibayar. Banyak pemberi pinjaman mencari minimal 1,2 sampai 1,25×, jadi ini lolos dengan ruang yang cukup.') }),
          R('tech_fin_cash', 'analysis')
        ]),
        S('judge', 'Judgement', 'Penilaian', [1, 1, 1], [
          Q('ca_push', 'judgement', 'situational', ['structure'], 3,
            P('The relationship manager wants this loan approved by Friday; your analysis says the cash flow is too thin. How do you handle it?', 'Relationship manager ingin pinjaman ini disetujui paling lambat Jumat; analisismu mengatakan arus kasnya terlalu tipis. Bagaimana kamu menanganinya?'),
            P('Independence without being a blocker.', 'Independensi tanpa menjadi penghambat.'),
            P('Show the numbers, offer a structure that could work (smaller amount, longer tenor, more collateral, covenants), and let the credit committee decide on a clear recommendation.', 'Tunjukkan angkanya, tawarkan struktur yang bisa berhasil (jumlah lebih kecil, tenor lebih panjang, agunan tambahan, covenant), dan biarkan komite kredit memutuskan berdasarkan rekomendasi yang jelas.'),
            [lk('The numbers behind your view', 'Angka di balik pendapatmu', '\\d|ratio|cash flow|rasio|arus kas'), lk('An alternative structure', 'Struktur alternatif', 'smaller|tenor|collateral|covenant|guarantee|restructur|lebih kecil|agunan|jaminan|struktur'), lk('The committee decides', 'Komite yang memutuskan', 'committee|approval|authority|komite|persetujuan|wewenang'), lk('Keep the relationship', 'Jaga hubungan', 'relationship|together|support|client|hubungan|bersama|dukung|nasabah')])
        ]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('close_any_questions', 'comm')])
      ],
      tips: [P('End each technical answer with a decision: approve, decline, or approve with conditions.', 'Akhiri setiap jawaban teknis dengan keputusan: setujui, tolak, atau setujui dengan syarat.')] },

    { id: 'fpa-analyst', cat: 'finance', kind: 'manager', lvl: 'mid', persona: 'manager',
      personaTitle: P('Head of FP&A · hiring manager', 'Kepala FP&A · hiring manager'),
      title: P('FP&A / Financial Analyst · Hiring Manager Round', 'FP&A / Analis Keuangan · Babak Hiring Manager'),
      short: P('Explaining a variance, a percentage you must get right, building a rolling forecast and partnering with sales.', 'Menjelaskan selisih, persentase yang harus tepat, menyusun rolling forecast, dan bermitra dengan tim penjualan.'),
      about: P('FP&A managers hire people who can find the story in the numbers and make the business act on it. Expect variance questions and a test of your forecasting logic.', 'Manajer FP&A merekrut orang yang bisa menemukan cerita di balik angka dan membuat bisnis bertindak. Bersiaplah untuk pertanyaan selisih dan uji logika forecasting-mu.'),
      img: 'assets/pe/th-books.jpg', pos: '50% 50%', aud: ['graduate', 'early'],
      dims: [D('analysis', 'Analysis', 'Analisis', 'Finding the driver.', 'Menemukan pendorongnya.'), D('accuracy', 'Accuracy', 'Ketelitian', 'Numbers you can trust.', 'Angka yang bisa dipercaya.'), D('partner', 'Business partnering', 'Kemitraan bisnis', 'Making the business act.', 'Membuat bisnis bertindak.'), D('comm', 'Communication', 'Komunikasi', 'The story, not the spreadsheet.', 'Ceritanya, bukan spreadsheet-nya.')],
      sections: [
        S('variance', 'Variance', 'Selisih', [1, 2, 2], [
          Q('fp_variance', 'analysis', 'case', ['structure'], 2,
            P('Sales came in 10% below budget, but gross profit only 2% below. What could explain that, and what would you check?', 'Penjualan 10% di bawah anggaran, tetapi laba kotor hanya 2% di bawahnya. Apa yang bisa menjelaskannya, dan apa yang akan kamu periksa?'),
            P('Reading the drivers behind two numbers.', 'Membaca pendorong di balik dua angka.'),
            P('Mix towards higher-margin products, price increases, lower cost of goods, or a one-off; check by product, channel and month.', 'Bauran ke produk bermargin lebih tinggi, kenaikan harga, harga pokok lebih rendah, atau kejadian sekali saja; periksa per produk, kanal, dan bulan.'),
            [lk('Product mix', 'Bauran produk', 'mix|higher.?margin|premium|bauran|margin lebih tinggi'), lk('Price', 'Harga', 'price|pricing|harga'), lk('Cost of goods', 'Harga pokok', 'cost|cogs|input|supplier|biaya|harga pokok|pemasok'), lk('A one-off item', 'Pos sekali saja', 'one.?off|one time|reclass|accrual|sekali|reklasifikasi|akrual'), lk('Check by product, channel or month', 'Periksa per produk, kanal, atau bulan', 'by product|by channel|by month|by region|per produk|per kanal|per bulan|per wilayah')]),
          Q('fp_pct', 'accuracy', 'case', ['metric'], 1,
            P('Budgeted revenue was Rp 50 billion and actual revenue Rp 46 billion. By what percentage did actual fall short of budget?', 'Pendapatan yang dianggarkan Rp 50 miliar dan realisasinya Rp 46 miliar. Berapa persen realisasi di bawah anggaran?'),
            P('A clean percentage, with the right base.', 'Persentase yang bersih, dengan dasar yang benar.'),
            P('The gap divided by the budget, not by actual.', 'Selisih dibagi anggaran, bukan dibagi realisasi.'),
            null, { num: { v: 8, tol: 0.1, unit: '%' }, solution: P('(50 − 46) ÷ 50 = 4 ÷ 50 = 8% below budget. Dividing by actual (4 ÷ 46 ≈ 8.7%) is the common slip.', '(50 − 46) ÷ 50 = 4 ÷ 50 = 8% di bawah anggaran. Membagi dengan realisasi (4 ÷ 46 ≈ 8,7%) adalah kekeliruan yang umum.') })
        ]),
        S('forecast', 'Forecast & partnering', 'Forecast & kemitraan', [1, 1, 2], [
          Q('fp_forecast', 'partner', 'technical', ['structure'], 2,
            P('How would you build a rolling forecast for a business you joined last month?', 'Bagaimana kamu menyusun rolling forecast untuk bisnis yang baru kamu masuki bulan lalu?'),
            P('Driver-based thinking and ownership.', 'Berpikir berbasis pendorong dan kepemilikan.'),
            P('Identify the few drivers (volume, price, mix, headcount), use history for the baseline, get input from sales and operations, write down assumptions, and update monthly with scenarios.', 'Kenali beberapa pendorong utama (volume, harga, bauran, jumlah karyawan), pakai data historis sebagai dasar, minta masukan dari penjualan dan operasional, tuliskan asumsinya, dan perbarui setiap bulan dengan skenario.'),
            [lk('Key drivers', 'Pendorong utama', 'driver|volume|price|headcount|pendorong|harga|jumlah karyawan'), lk('History as baseline', 'Data historis sebagai dasar', 'histor|last year|trend|baseline|historis|tahun lalu|tren|dasar'), lk('Input from the business', 'Masukan dari bisnis', 'sales|operations|input|business owner|penjualan|operasional|masukan'), lk('Assumptions written down', 'Asumsi dituliskan', 'assumption|document|asumsi|dokumentasi'), lk('Regular update and scenarios', 'Pembaruan rutin dan skenario', 'monthly|update|scenario|sensitiv|bulanan|perbarui|skenario|sensitivitas')]),
          R('bh07', 'partner')
        ]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('close_any_questions', 'comm')])
      ],
      tips: [P('Say the headline before the numbers: “Revenue missed, but profit held because the mix improved.”', 'Sampaikan intinya sebelum angka: “Pendapatan meleset, tetapi laba bertahan karena bauran membaik.”')] },

    { id: 'cfo-final', cat: 'finance', kind: 'panel', lvl: 'exec', persona: 'exec',
      personaTitle: P('Board members · final panel', 'Anggota direksi & komisaris · panel final'),
      title: P('Finance Director / CFO · Board Panel', 'Direktur Keuangan / CFO · Panel Direksi'),
      short: P('Capital allocation, a governance problem in your first month, the industry outlook and how you would lead the finance team.', 'Alokasi modal, masalah tata kelola di bulan pertamamu, prospek industri, dan cara kamu memimpin tim keuangan.'),
      about: P('Executive finance panels test judgement, integrity and leadership more than technique. Expect sceptical follow-ups and questions without a right answer.', 'Panel keuangan tingkat eksekutif menguji penilaian, integritas, dan kepemimpinan lebih daripada teknik. Bersiaplah untuk pertanyaan lanjutan yang skeptis dan pertanyaan tanpa jawaban benar.'),
      img: 'assets/pe/ed-board.jpg', pos: '50% 45%', aud: ['mature'],
      dims: [D('capital', 'Capital allocation', 'Alokasi modal', 'Returns, risk and the balance sheet.', 'Imbal hasil, risiko, dan neraca.'), D('governance', 'Governance & integrity', 'Tata kelola & integritas', 'Doing the right thing, properly.', 'Melakukan hal yang benar, dengan benar.'), D('strategy', 'Strategic view', 'Pandangan strategis', 'The business, not only the numbers.', 'Bisnisnya, bukan hanya angkanya.'), D('leadership', 'Leadership', 'Kepemimpinan', 'Leading people through change.', 'Memimpin orang melalui perubahan.')],
      sections: [
        S('capital', 'Capital', 'Modal', [1, 1, 1], [
          Q('cfo_capital', 'capital', 'situational', ['structure'], 3,
            P('We have Rp 300 billion of free cash. The CEO wants an acquisition; several board members want a dividend. What is your recommendation?', 'Kita punya kas bebas Rp 300 miliar. CEO ingin akuisisi; beberapa anggota direksi ingin dividen. Apa rekomendasimu?'),
            P('A capital allocation framework, then a call.', 'Kerangka alokasi modal, lalu keputusan.'),
            P('Compare the expected return of the acquisition with the cost of capital, check strategic fit and integration risk, keep a safe balance sheet, and consider a split; then recommend.', 'Bandingkan imbal hasil yang diharapkan dari akuisisi dengan biaya modal, periksa kecocokan strategis dan risiko integrasi, jaga neraca tetap aman, dan pertimbangkan pembagian; lalu berikan rekomendasi.'),
            [lk('Return against cost of capital', 'Imbal hasil dibanding biaya modal', 'return|roic|irr|cost of capital|wacc|hurdle|imbal hasil|biaya modal'), lk('Strategic fit and integration risk', 'Kecocokan strategis dan risiko integrasi', 'strateg|fit|synerg|integrat|strategis|kecocokan|sinergi|integrasi'), lk('Balance sheet safety', 'Keamanan neraca', 'balance sheet|leverage|liquidity|buffer|neraca|likuiditas|cadangan'), lk('Shareholders’ view', 'Pandangan pemegang saham', 'shareholder|investor|dividend policy|pemegang saham|investor|kebijakan dividen'), LK.answerFirst])
        ]),
        S('gov', 'Governance', 'Tata kelola', [1, 1, 1], [
          Q('cfo_restate', 'governance', 'situational', ['structure', 'honesty'], 3,
            P('In your first month you discover a long-running revenue recognition practice that overstates results. What do you do?', 'Di bulan pertamamu kamu menemukan praktik pengakuan pendapatan yang sudah lama berlangsung dan melebih-lebihkan hasil. Apa yang kamu lakukan?'),
            P('Integrity and process under pressure.', 'Integritas dan proses di bawah tekanan.'),
            P('Establish the facts quickly, inform the audit committee, involve the external auditor and legal counsel, correct the numbers transparently, and fix the controls and culture that allowed it.', 'Pastikan faktanya dengan cepat, laporkan ke komite audit, libatkan auditor eksternal dan penasihat hukum, koreksi angkanya secara transparan, dan perbaiki pengendalian serta budaya yang memungkinkannya.'),
            [lk('Establish the facts', 'Pastikan faktanya', 'fact|verify|investigat|size|fakta|verifikasi|investigasi|besarnya'), lk('Audit committee or board', 'Komite audit atau direksi', 'audit committee|board|commissioner|komite audit|direksi|dewan komisaris'), lk('External auditor and legal', 'Auditor eksternal dan hukum', 'external auditor|legal|lawyer|auditor eksternal|hukum|pengacara'), lk('Correct transparently', 'Koreksi secara transparan', 'restat|correct|disclos|transparen|koreksi|ungkap|sajikan kembali'), lk('Controls and culture', 'Pengendalian dan budaya', 'control|culture|process|tone|pengendalian|budaya|proses')]),
          R('ld08', 'governance')
        ]),
        S('strategy', 'Strategy & people', 'Strategi & orang', [1, 2, 2], [R('val_industry_trend', 'strategy'), R('ld05', 'leadership')]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('cl05', 'leadership')])
      ],
      tips: [P('Boards hire a CFO they trust with bad news. Show how you deliver it: early, with facts, with a plan.', 'Direksi merekrut CFO yang mereka percaya untuk menyampaikan kabar buruk. Tunjukkan caranya: lebih awal, dengan fakta, dengan rencana.')] },

    { id: 'risk-compliance', cat: 'finance', kind: 'technical', lvl: 'mid', persona: 'manager',
      personaTitle: P('Chief compliance officer · technical round', 'Chief compliance officer · babak teknis'),
      title: P('Risk & Compliance Officer · AML and Controls', 'Petugas Risiko & Kepatuhan · APU-PPT dan Pengendalian'),
      short: P('A suspicious-transaction pattern, a control the business dislikes, regulatory change and a gift from a vendor.', 'Pola transaksi mencurigakan, pengendalian yang tidak disukai bisnis, perubahan regulasi, dan hadiah dari vendor.'),
      about: P('Compliance interviews test whether you know the red flags, follow the reporting process without tipping off the customer, and can make controls work for the business.', 'Wawancara kepatuhan menguji apakah kamu mengenali tanda bahaya, mengikuti proses pelaporan tanpa membocorkannya kepada nasabah, dan bisa membuat pengendalian berjalan bagi bisnis.'),
      img: 'assets/pe/ps-compass.jpg', pos: '50% 50%', aud: ['graduate', 'early', 'mature'],
      dims: [D('regulation', 'Regulatory knowledge', 'Pengetahuan regulasi', 'Red flags and duties.', 'Tanda bahaya dan kewajiban.'), D('judgement', 'Judgement', 'Penilaian', 'Proportionate, risk-based calls.', 'Keputusan proporsional berbasis risiko.'), D('controls', 'Controls', 'Pengendalian', 'Controls that work in practice.', 'Pengendalian yang berjalan dalam praktik.'), D('comm', 'Communication', 'Komunikasi', 'Firm and helpful.', 'Tegas dan membantu.')],
      sections: [
        S('aml', 'AML', 'APU-PPT', [1, 1, 1], [
          Q('rc_aml', 'regulation', 'situational', ['structure'], 2,
            P('A long-standing customer suddenly receives many small transfers from unrelated accounts and moves the money out the same day. What do you do?', 'Seorang nasabah lama tiba-tiba menerima banyak transfer kecil dari rekening yang tidak berkaitan dan memindahkan uangnya keluar di hari yang sama. Apa yang kamu lakukan?'),
            P('Recognising a pattern and following the process.', 'Mengenali pola dan mengikuti prosesnya.'),
            P('Name the red flags (structuring, pass-through), review the customer profile and KYC, escalate internally, report a suspicious transaction to the authority through the proper channel, do not tip off the customer, and document everything.', 'Sebut tanda bahayanya (pemecahan transaksi, rekening penampung), tinjau profil dan KYC nasabah, eskalasikan secara internal, laporkan transaksi keuangan mencurigakan ke otoritas melalui jalur resmi, jangan membocorkannya kepada nasabah, dan dokumentasikan semuanya.'),
            [lk('The red flags named', 'Tanda bahaya disebut', 'structur|smurf|pass.?through|unusual|inconsistent|pemecahan|penampung|tidak wajar|tidak sesuai profil'), lk('Review KYC and profile', 'Tinjau KYC dan profil', 'kyc|profile|due diligence|cdd|edd|profil|uji tuntas'), lk('Report a suspicious transaction', 'Laporkan transaksi mencurigakan', 'suspicious transaction|str|sar|report|ppatk|ltkm|transaksi keuangan mencurigakan|lapor'), lk('No tipping off', 'Tidak membocorkan', 'tip(ping)? off|not tell the customer|confidential|tidak memberi tahu nasabah|rahasia'), lk('Document', 'Dokumentasikan', 'document|record|audit trail|dokumentasi|catat')])
        ]),
        S('controls', 'Controls & change', 'Pengendalian & perubahan', [1, 2, 2], [
          Q('rc_business', 'controls', 'situational', ['structure'], 3,
            P('Sales says your new onboarding control slows account opening and loses customers. How do you respond?', 'Tim penjualan bilang pengendalian pembukaan rekening yang baru memperlambat proses dan membuat nasabah pergi. Bagaimana kamu menanggapinya?'),
            P('Risk-based thinking, not a wall.', 'Berpikir berbasis risiko, bukan tembok.'),
            P('Get the data on the delay and drop-off, apply the control by risk level, simplify or automate where you can, and agree the residual risk with management.', 'Ambil data keterlambatan dan nasabah yang batal, terapkan pengendalian sesuai tingkat risiko, sederhanakan atau otomatisasi jika memungkinkan, dan sepakati sisa risikonya dengan manajemen.'),
            [LK.data, lk('Risk-based application', 'Penerapan berbasis risiko', 'risk.?based|high.?risk|low.?risk|tier|berbasis risiko|risiko tinggi|risiko rendah'), lk('Simplify or automate', 'Sederhanakan atau otomatisasi', 'simplif|automat|digital|e.?kyc|sederhana|otomatis'), lk('Agree risk appetite', 'Sepakati selera risiko', 'risk appetite|management|accept|residual|selera risiko|manajemen|sisa risiko')]),
          Q('rc_reg', 'regulation', 'technical', ['structure'], 2,
            P('A new regulation comes out. How do you turn it into practice in the bank?', 'Sebuah regulasi baru terbit. Bagaimana kamu menerapkannya dalam praktik di bank?'),
            P('A disciplined implementation habit.', 'Kebiasaan implementasi yang disiplin.'),
            P('Read and interpret it, run a gap analysis against current policy, assign owners and deadlines, update procedures and train people, then test that it works.', 'Baca dan tafsirkan, lakukan analisis kesenjangan terhadap kebijakan saat ini, tetapkan penanggung jawab dan tenggat, perbarui prosedur dan latih orang-orangnya, lalu uji bahwa itu berjalan.'),
            [lk('Gap analysis', 'Analisis kesenjangan', 'gap|compare|current policy|kesenjangan|bandingkan|kebijakan saat ini'), lk('Owners and deadlines', 'Penanggung jawab dan tenggat', 'owner|deadline|timeline|penanggung jawab|tenggat|jadwal'), lk('Procedures and training', 'Prosedur dan pelatihan', 'procedure|sop|training|train|prosedur|pelatihan|latih'), lk('Test it works', 'Uji bahwa berjalan', 'test|monitor|review|uji|pantau|tinjau')]),
          R('sit_vendor_gift', 'judgement')
        ]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('close_any_questions', 'comm')])
      ],
      tips: [P('Show you can be firm on the rule and flexible on the method.', 'Tunjukkan kamu bisa tegas pada aturannya dan luwes pada caranya.')] },

    { id: 'bank-frontliner', cat: 'finance', kind: 'competency', lvl: 'entry', persona: 'hr',
      personaTitle: P('Branch manager & HR · frontliner selection', 'Kepala cabang & HR · seleksi frontliner'),
      title: P('Bank Frontliner · Teller & Customer Service', 'Frontliner Bank · Teller & Customer Service'),
      short: P('Service under pressure, a cash difference at closing, honesty with money and noticing a customer need without pushing.', 'Layanan di bawah tekanan, selisih kas saat tutup, kejujuran soal uang, dan mengenali kebutuhan nasabah tanpa memaksa.'),
      about: P('Frontliner interviews check composure, accuracy and integrity with cash, and a natural service manner. Expect role-play style questions.', 'Wawancara frontliner memeriksa ketenangan, ketelitian dan integritas dalam mengelola uang tunai, serta sikap melayani yang alami. Bersiaplah untuk pertanyaan bergaya bermain peran.'),
      img: 'assets/bg/stage-foundation.jpg', pos: '50% 50%', aud: ['student', 'graduate'],
      dims: [D('service', 'Service', 'Layanan', 'Warm, clear, helpful.', 'Hangat, jelas, membantu.'), D('integrity', 'Accuracy & integrity', 'Ketelitian & integritas', 'Every rupiah accounted for.', 'Setiap rupiah tercatat.'), D('composure', 'Composure', 'Ketenangan', 'Calm when it is busy.', 'Tenang saat ramai.'), D('sales', 'Sales awareness', 'Kepekaan penjualan', 'Spotting a need, respectfully.', 'Mengenali kebutuhan, dengan hormat.')],
      sections: [
        S('open', 'Opening', 'Pembuka', [1, 1, 1], [R('hr01', 'service')]),
        S('service', 'Service', 'Layanan', [1, 2, 2], [
          Q('bf_queue', 'composure', 'situational', ['structure'], 2,
            P('The queue is long, the system is slow and a customer starts raising their voice at you. What do you say first?', 'Antrean panjang, sistem lambat, dan seorang nasabah mulai meninggikan suara kepadamu. Apa yang kamu katakan pertama kali?'),
            P('Composure and de-escalation, in words.', 'Ketenangan dan meredakan situasi, dalam kata-kata.'),
            P('Stay calm, acknowledge and apologise for the wait, explain what is happening with a time estimate, offer an alternative, and involve your supervisor if it continues.', 'Tetap tenang, akui dan mohon maaf atas waktu tunggunya, jelaskan apa yang terjadi beserta perkiraan waktu, tawarkan alternatif, dan libatkan atasan jika berlanjut.'),
            [LK.calm, lk('Explain with a time estimate', 'Jelaskan dengan perkiraan waktu', 'minute|time|estimate|explain|system|menit|waktu|perkiraan|jelaskan|sistem'), lk('Offer an alternative', 'Tawarkan alternatif', 'alternative|instead|mobile|app|atm|another|alternatif|aplikasi|mobile banking'), lk('Involve a supervisor if needed', 'Libatkan atasan bila perlu', 'supervisor|manager|head|atasan|kepala|supervisor')]),
          R('beh_frustrated_customer', 'service')
        ]),
        S('cash', 'Cash & integrity', 'Kas & integritas', [1, 1, 2], [R('sit_cash_difference', 'integrity'), R('beh_trusted_money', 'integrity')]),
        S('sales', 'Customer needs', 'Kebutuhan nasabah', [0, 1, 1], [
          Q('bf_need', 'sales', 'situational', ['structure'], 2,
            P('A customer comes in only to update their address. How would you notice whether another product could help them, without pushing?', 'Seorang nasabah datang hanya untuk memperbarui alamat. Bagaimana kamu mengenali apakah produk lain bisa membantunya, tanpa memaksa?'),
            P('Consultative service rather than hard selling.', 'Layanan konsultatif, bukan penjualan memaksa.'),
            P('Finish their request well first, ask one natural question about their needs, mention one relevant product only if it fits, ask permission, and respect a no.', 'Selesaikan permintaannya dengan baik dulu, ajukan satu pertanyaan wajar tentang kebutuhannya, sebut satu produk yang relevan hanya jika cocok, minta izin, dan hormati penolakannya.'),
            [lk('Serve the request first', 'Layani permintaannya dulu', 'first|finish|complete|update|dulu|selesaikan|perbarui'), lk('Ask about needs', 'Tanyakan kebutuhan', 'ask|need|plan|moving|kids|tanya|kebutuhan|rencana|pindah'), lk('One relevant product', 'Satu produk yang relevan', 'product|saving|insurance|deposit|card|produk|tabungan|asuransi|deposito|kartu'), lk('Respect a no', 'Hormati penolakan', 'no pressure|respect|if not|decline|tanpa paksaan|hormati|jika tidak|menolak')])
        ]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('close_any_questions', 'service')])
      ],
      tips: [P('Answer role-play questions with the exact words you would say, as if the customer were in front of you.', 'Jawab pertanyaan bermain peran dengan kata-kata persis yang akan kamu ucapkan, seolah nasabah ada di depanmu.')] },

    /* ════════ MARKETING ════════ */
    { id: 'digital-marketing', cat: 'marketing', kind: 'technical', lvl: 'entry', persona: 'manager',
      personaTitle: P('Growth lead · technical round', 'Growth lead · babak teknis'),
      title: P('Digital Marketing · Performance & Growth', 'Pemasaran Digital · Performance & Growth'),
      short: P('A leaking funnel, ROAS in your head, a launch budget for students and judging whether a campaign worked.', 'Corong yang bocor, ROAS di kepala, anggaran peluncuran untuk mahasiswa, dan menilai apakah sebuah kampanye berhasil.'),
      about: P('Performance marketing interviews test funnel thinking, comfort with numbers and a test-and-learn habit. The brand and figures are fictional.', 'Wawancara performance marketing menguji cara berpikir corong, kenyamanan dengan angka, dan kebiasaan uji-dan-belajar. Merek dan angkanya fiktif.'),
      img: 'assets/pe/ps-presence.jpg', pos: '50% 50%', aud: ['student', 'graduate', 'early'],
      dims: [D('funnel', 'Funnel thinking', 'Berpikir corong', 'Where the leak is.', 'Di mana kebocorannya.'), D('numbers', 'Numbers', 'Angka', 'ROAS, CAC, conversion.', 'ROAS, CAC, konversi.'), D('planning', 'Planning', 'Perencanaan', 'Budgets that test then scale.', 'Anggaran yang menguji lalu memperbesar.'), D('results', 'Results', 'Hasil', 'Proving what worked.', 'Membuktikan apa yang berhasil.')],
      sections: [
        S('funnel', 'Funnel', 'Corong', [1, 1, 1], [
          Q('dm_funnel', 'funnel', 'case', ['structure'], 2,
            P('Our ads get many clicks but few purchases. Where do you look?', 'Iklan kami mendapat banyak klik tetapi sedikit pembelian. Di mana kamu mencari penyebabnya?'),
            P('Walking the funnel step by step.', 'Menelusuri corong langkah demi langkah.'),
            P('Targeting and message match, the landing page and its speed, the offer and price, checkout friction, and whether tracking is even correct.', 'Penargetan dan kesesuaian pesan, landing page dan kecepatannya, penawaran dan harga, hambatan di checkout, dan apakah pelacakannya benar.'),
            [lk('Audience or targeting', 'Audiens atau penargetan', 'audience|target|segment|audiens|sasaran|segmen'), lk('Landing page', 'Landing page', 'landing|page|load|speed|halaman|kecepatan'), lk('Offer or price', 'Penawaran atau harga', 'offer|price|promo|penawaran|harga'), lk('Checkout friction', 'Hambatan checkout', 'checkout|payment|cart|form|pembayaran|keranjang|formulir'), lk('Tracking correct', 'Pelacakan benar', 'tracking|pixel|attribution|utm|analytics|pelacakan|atribusi')])
        ]),
        S('num', 'Numbers & plan', 'Angka & rencana', [1, 2, 3], [
          Q('dm_roas', 'numbers', 'case', ['metric'], 1,
            P('We spent Rp 20 million on ads and they generated Rp 90 million in revenue. What is the ROAS?', 'Kami menghabiskan Rp 20 juta untuk iklan dan menghasilkan pendapatan Rp 90 juta. Berapa ROAS-nya?'),
            P('A core performance ratio.', 'Rasio performa inti.'),
            P('Revenue divided by ad spend; then say whether it is good, which depends on margin.', 'Pendapatan dibagi biaya iklan; lalu katakan apakah itu bagus, yang bergantung pada margin.'),
            null, { num: { v: 4.5, tol: 0.05, unit: '×' }, solution: P('90 ÷ 20 = 4.5×. Whether that is profitable depends on gross margin: at a 30% margin, Rp 90 million of revenue earns Rp 27 million of gross profit against Rp 20 million of spend.', '90 ÷ 20 = 4,5×. Untung atau tidaknya bergantung pada margin kotor: dengan margin 30%, pendapatan Rp 90 juta menghasilkan laba kotor Rp 27 juta dibanding biaya Rp 20 juta.') }),
          Q('dm_budget', 'planning', 'case', ['structure'], 2,
            P('You have Rp 50 million for one month to launch a skincare product to university students. How do you split it?', 'Kamu punya Rp 50 juta untuk satu bulan guna meluncurkan produk perawatan kulit kepada mahasiswa. Bagaimana kamu membaginya?'),
            P('A plan that learns before it spends.', 'Rencana yang belajar sebelum membelanjakan.'),
            P('Pick two or three channels where students are, test small creatives in week one, scale the winners, keep a reserve, and name the KPI for each channel.', 'Pilih dua atau tiga kanal tempat mahasiswa berada, uji materi iklan kecil di minggu pertama, perbesar yang menang, sisakan cadangan, dan sebut KPI untuk tiap kanal.'),
            [lk('Channels named', 'Kanal disebut', 'tiktok|instagram|youtube|campus|influencer|kol|shopee|kampus'), lk('Test small, then scale', 'Uji kecil, lalu perbesar', 'test|pilot|scale|week one|uji|perbesar|minggu pertama'), lk('A split in numbers', 'Pembagian dalam angka', '\\d'), LK.metric]),
          R('tech_mkt_campaign', 'results')
        ]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('close_any_questions', 'results')])
      ],
      tips: [P('Bring one campaign you ran, even a small one, with the numbers before and after.', 'Bawa satu kampanye yang pernah kamu jalankan, sekecil apa pun, dengan angka sebelum dan sesudahnya.')] },

    /* ════════ SALES & BUSINESS DEVELOPMENT ════════ */
    { id: 'sales-b2b', cat: 'sales', kind: 'technical', lvl: 'mid', persona: 'manager',
      personaTitle: P('Sales director · role-play round', 'Direktur penjualan · babak bermain peran'),
      title: P('B2B Sales · Account Executive, with Role-Play', 'Penjualan B2B · Account Executive, dengan Bermain Peran'),
      short: P('Discovery questions in a live pitch, a price objection, a quarter behind target and persuading a sceptic.', 'Pertanyaan penggalian dalam pitch langsung, keberatan soal harga, kuartal yang tertinggal dari target, dan meyakinkan orang yang skeptis.'),
      about: P('Sales interviews are part conversation, part performance. The interviewer plays the buyer: they want questions before pitches, value before price and a clear next step.', 'Wawancara penjualan sebagian percakapan, sebagian pertunjukan. Pewawancara berperan sebagai pembeli: mereka ingin pertanyaan sebelum pitch, nilai sebelum harga, dan langkah berikutnya yang jelas.'),
      img: 'assets/pe/ed-handshake.jpg', pos: '50% 45%', aud: ['graduate', 'early', 'mature'],
      dims: [D('discovery', 'Discovery', 'Penggalian', 'Questions before pitches.', 'Pertanyaan sebelum pitch.'), D('value', 'Value', 'Nilai', 'Benefits in the buyer’s numbers.', 'Manfaat dalam angka pembeli.'), D('objection', 'Objections', 'Keberatan', 'Handling no without folding.', 'Menangani penolakan tanpa menyerah.'), D('pipeline', 'Pipeline discipline', 'Disiplin pipeline', 'Numbers, forecast, close.', 'Angka, prakiraan, closing.')],
      sections: [
        S('pitch', 'Role-play', 'Bermain peran', [1, 2, 2], [
          Q('sb_sell', 'discovery', 'situational', ['structure'], 2,
            P('Sell me this: our HR software, to a factory owner with 800 workers who still runs payroll on spreadsheets. Start with your first questions.', 'Jual ini kepada saya: perangkat lunak HR kami, kepada pemilik pabrik dengan 800 pekerja yang masih mengelola penggajian dengan spreadsheet. Mulailah dengan pertanyaan pertamamu.'),
            P('Discovery, then value tied to the buyer’s pain.', 'Penggalian, lalu nilai yang terkait dengan masalah pembeli.'),
            P('Ask about the pain (time, errors, compliance), quantify it, link one or two features to it, give a similar customer example, and ask for a next step.', 'Tanyakan masalahnya (waktu, kesalahan, kepatuhan), kuantifikasi, kaitkan satu atau dua fitur dengannya, beri contoh pelanggan serupa, dan minta langkah berikutnya.'),
            [lk('Questions about the pain', 'Pertanyaan tentang masalahnya', '\\?|how (long|many|much)|what happens|berapa lama|berapa banyak|apa yang terjadi'), lk('Quantified cost of the problem', 'Biaya masalah yang dikuantifikasi', '\\d|hours|days|error|cost|jam|hari|kesalahan|biaya'), lk('Benefit tied to their pain', 'Manfaat yang terkait masalahnya', 'save|reduce|automat|accurate|compliance|hemat|kurangi|otomatis|akurat|kepatuhan'), lk('A similar customer', 'Pelanggan serupa', 'similar|another factory|customer like|case|serupa|pabrik lain|pelanggan seperti'), lk('Ask for a next step', 'Minta langkah berikutnya', 'demo|meeting|trial|next step|pilot|jadwal|pertemuan|uji coba|langkah berikut')]),
          Q('sb_price', 'objection', 'situational', ['structure'], 2,
            P('“Your price is 30% higher than your competitor’s.” Respond to me as the buyer.', '“Harga kalian 30% lebih mahal dari pesaing.” Tanggapi saya sebagai pembeli.'),
            P('Holding value without discounting at once.', 'Mempertahankan nilai tanpa langsung memberi diskon.'),
            P('Acknowledge, clarify what is being compared, show the return in their numbers, offer options rather than a discount, and move to a next step.', 'Akui, perjelas apa yang dibandingkan, tunjukkan imbal hasilnya dalam angka mereka, tawarkan pilihan alih-alih diskon, dan arahkan ke langkah berikutnya.'),
            [LK.calm, lk('Clarify the comparison', 'Perjelas perbandingannya', 'compar|same scope|include|apples|dibandingkan|cakupan sama|termasuk'), lk('Return in their numbers', 'Imbal hasil dalam angka mereka', 'roi|return|save|payback|\\d|hemat|balik modal'), lk('Options, not an instant discount', 'Pilihan, bukan diskon instan', 'option|package|phase|term|pilihan|paket|tahap|termin'), lk('Next step', 'Langkah berikutnya', 'next step|trial|proposal|meeting|langkah berikut|uji coba|proposal|pertemuan')])
        ]),
        S('pipe', 'Pipeline', 'Pipeline', [1, 1, 2], [
          Q('sb_quarter', 'pipeline', 'situational', ['structure', 'metric'], 2,
            P('You are at 60% of your quarterly target with three weeks left. What do you do?', 'Kamu baru mencapai 60% target kuartal dengan sisa tiga minggu. Apa yang kamu lakukan?'),
            P('Pipeline realism and focus.', 'Realisme pipeline dan fokus.'),
            P('Review the pipeline deal by deal, focus on what can close this quarter, remove blockers, give your manager an honest forecast, and fix the activity gap for next quarter.', 'Tinjau pipeline per transaksi, fokus pada yang bisa ditutup kuartal ini, singkirkan hambatan, beri atasan prakiraan yang jujur, dan perbaiki kekurangan aktivitas untuk kuartal berikutnya.'),
            [lk('Review deal by deal', 'Tinjau per transaksi', 'pipeline|deal|review|stage|transaksi|tinjau|tahap'), lk('Focus on closable deals', 'Fokus pada yang bisa ditutup', 'close|closable|this quarter|focus|tutup|kuartal ini|fokus'), lk('Honest forecast', 'Prakiraan jujur', 'forecast|honest|manager|tell|prakiraan|jujur|atasan'), LK.numbers]),
          R('bh05', 'objection')
        ]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('cl06', 'value')])
      ],
      tips: [P('In a role-play, ask before you pitch. The candidate who asks three good questions usually wins.', 'Dalam bermain peran, bertanyalah sebelum pitch. Kandidat yang mengajukan tiga pertanyaan bagus biasanya menang.')] },

    { id: 'kam-fmcg', cat: 'sales', kind: 'manager', lvl: 'mid', persona: 'manager',
      personaTitle: P('Head of modern trade · hiring manager', 'Kepala modern trade · hiring manager'),
      title: P('Key Account Manager · FMCG Modern Trade', 'Key Account Manager · FMCG Modern Trade'),
      short: P('A tough listing negotiation, promotion return in your head, a festive-season stock-out and a difficult buyer.', 'Negosiasi listing yang alot, imbal hasil promosi di kepala, kehabisan stok saat musim hari raya, dan pembeli yang sulit.'),
      about: P('Key account roles sit between a retailer’s buyer and your own company. Interviewers look for commercial numbers, negotiation discipline and calm problem-solving. The retailer and figures are fictional.', 'Peran key account berada di antara pembeli peritel dan perusahaanmu sendiri. Pewawancara mencari angka komersial, disiplin negosiasi, dan pemecahan masalah yang tenang. Peritel dan angkanya fiktif.'),
      img: 'assets/pe/th-network.jpg', pos: '50% 50%', aud: ['early', 'mature'],
      dims: [D('negotiation', 'Negotiation', 'Negosiasi', 'Give and get, with limits.', 'Memberi dan menerima, dengan batas.'), D('commercial', 'Commercial numbers', 'Angka komersial', 'Promotions that pay.', 'Promosi yang menguntungkan.'), D('problem', 'Problem-solving', 'Pemecahan masalah', 'Fast fixes in the field.', 'Perbaikan cepat di lapangan.'), D('relationship', 'Relationships', 'Hubungan', 'Trust with the buyer.', 'Kepercayaan dengan pembeli.')],
      sections: [
        S('nego', 'Negotiation', 'Negosiasi', [1, 1, 1], [
          Q('kam_listing', 'negotiation', 'situational', ['structure'], 3,
            P('A national minimarket chain wants a bigger listing fee and extra promotion support next year. How do you prepare for that negotiation?', 'Jaringan minimarket nasional ingin biaya listing lebih besar dan dukungan promosi tambahan tahun depan. Bagaimana kamu mempersiapkan negosiasinya?'),
            P('Preparation, trade-offs and a walk-away point.', 'Persiapan, trade-off, dan titik batas.'),
            P('Know the sell-out numbers and profitability of the account, set your walk-away point and alternatives, plan what you will ask in return for each concession, and frame it as a joint business plan.', 'Kuasai angka sell-out dan profitabilitas akun ini, tetapkan titik batas dan alternatifmu, rencanakan apa yang kamu minta sebagai imbalan setiap konsesi, dan bingkai sebagai rencana bisnis bersama.'),
            [lk('Account numbers', 'Angka akun', 'sell.?out|sales|margin|profitab|data|penjualan|profitabilitas'), lk('Walk-away point or alternatives', 'Titik batas atau alternatif', 'walk.?away|batna|limit|alternative|batas|alternatif'), lk('Give-and-get', 'Memberi dan meminta', 'in return|exchange|trade|give.*get|sebagai imbalan|tukar|ganti'), lk('Joint business plan', 'Rencana bisnis bersama', 'joint|together|jbp|partnership|growth plan|bersama|kemitraan')])
        ]),
        S('num', 'Numbers & problems', 'Angka & masalah', [1, 2, 2], [
          Q('kam_promo', 'commercial', 'case', ['metric'], 2,
            P('A promotion costs Rp 60 million and adds 8,000 units at Rp 9,000 gross profit each. What is the promotion’s net return, in Rp million?', 'Sebuah promosi berbiaya Rp 60 juta dan menambah 8.000 unit dengan laba kotor Rp 9.000 per unit. Berapa imbal hasil bersih promosi itu, dalam juta rupiah?'),
            P('Judging a promotion on profit, not volume.', 'Menilai promosi dari laba, bukan volume.'),
            P('Incremental gross profit minus the cost.', 'Laba kotor tambahan dikurangi biayanya.'),
            null, { num: { v: 12, tol: 0.5, unit: 'Rp mn' }, solution: P('8,000 × Rp 9,000 = Rp 72 million of extra gross profit; minus Rp 60 million of cost = Rp 12 million net, a 20% return on the spend, if the 8,000 units are truly extra and not borrowed from next month.', '8.000 × Rp 9.000 = Rp 72 juta laba kotor tambahan; dikurangi biaya Rp 60 juta = Rp 12 juta bersih, imbal hasil 20% atas biaya, asalkan 8.000 unit itu benar-benar tambahan dan bukan dipinjam dari penjualan bulan depan.') }),
          R('sit_ramadan_stockout', 'problem')
        ]),
        S('rel', 'Relationships', 'Hubungan', [1, 1, 1], [R('bh07', 'relationship')]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('close_any_questions', 'relationship')])
      ],
      tips: [P('Never give a concession without asking for something back, even something small.', 'Jangan pernah memberi konsesi tanpa meminta sesuatu sebagai imbalan, sekecil apa pun.')] },

    { id: 'medrep', cat: 'sales', kind: 'competency', lvl: 'entry', persona: 'hr',
      personaTitle: P('District manager & HR · selection', 'District manager & HR · seleksi'),
      title: P('Medical Representative · Pharmaceutical Sales', 'Medical Representative · Penjualan Farmasi'),
      short: P('Two minutes with a busy doctor, an unethical request, planning a territory and learning science fast.', 'Dua menit dengan dokter yang sibuk, permintaan yang tidak etis, merencanakan wilayah, dan belajar sains dengan cepat.'),
      about: P('Pharmaceutical companies hire representatives who communicate science clearly, plan their territory with discipline and hold firm ethical lines. Industry codes of conduct are strict on gifts and incentives.', 'Perusahaan farmasi merekrut representatif yang menyampaikan sains dengan jelas, merencanakan wilayahnya dengan disiplin, dan memegang teguh batas etika. Kode etik industri sangat ketat soal hadiah dan insentif.'),
      img: 'assets/pe/ed-conversations.jpg', pos: '50% 50%', aud: ['student', 'graduate', 'early'],
      dims: [D('message', 'Scientific communication', 'Komunikasi ilmiah', 'One clear message with evidence.', 'Satu pesan jelas dengan bukti.'), D('ethics', 'Ethics', 'Etika', 'Firm lines, kindly held.', 'Batas tegas, dipegang dengan santun.'), D('planning', 'Planning', 'Perencanaan', 'A territory run on data.', 'Wilayah yang dikelola dengan data.'), D('learning', 'Learning', 'Belajar', 'New science, fast.', 'Sains baru, dengan cepat.')],
      sections: [
        S('open', 'Opening', 'Pembuka', [1, 1, 1], [R('hr01', 'message')]),
        S('field', 'In the field', 'Di lapangan', [1, 2, 3], [
          Q('mr_doctor', 'message', 'situational', ['structure'], 2,
            P('A busy doctor gives you two minutes between patients. How do you use them?', 'Seorang dokter yang sibuk memberimu dua menit di antara pasien. Bagaimana kamu memanfaatkannya?'),
            P('Respect for time and one evidence-based message.', 'Menghargai waktu dan satu pesan berbasis bukti.'),
            P('One key message relevant to their patients, one piece of evidence, one question about their practice, and agree a follow-up.', 'Satu pesan utama yang relevan dengan pasiennya, satu bukti, satu pertanyaan tentang praktiknya, dan sepakati tindak lanjut.'),
            [lk('One key message', 'Satu pesan utama', 'one (key )?message|main point|focus|satu pesan|poin utama|fokus'), lk('Evidence', 'Bukti', 'study|evidence|trial|data|journal|studi|bukti|uji klinis|jurnal'), lk('A question about their patients', 'Pertanyaan tentang pasiennya', '\\?|ask|patients|tanya|pasien'), lk('A follow-up', 'Tindak lanjut', 'follow.?up|next visit|send|tindak lanjut|kunjungan berikut|kirim')]),
          Q('mr_ethics', 'ethics', 'situational', ['structure', 'honesty'], 2,
            P('A doctor hints that they would prescribe more of your product if your company sponsored a family holiday. How do you respond?', 'Seorang dokter mengisyaratkan akan meresepkan lebih banyak produkmu jika perusahaanmu mensponsori liburan keluarganya. Bagaimana kamu menanggapinya?'),
            P('A clear ethical line, kept courteous.', 'Batas etika yang jelas, tetap santun.'),
            P('Decline politely and clearly, refer to the code of conduct, offer legitimate support such as scientific events or materials, and inform your manager.', 'Tolak dengan sopan dan jelas, rujuk kode etik, tawarkan dukungan yang sah seperti acara ilmiah atau materi, dan informasikan atasanmu.'),
            [lk('Decline clearly', 'Menolak dengan jelas', 'declin|cannot|can not|not able|no|tolak|tidak bisa|tidak dapat'), lk('Code of conduct or rules', 'Kode etik atau aturan', 'code|ethic|regulation|policy|compliance|kode etik|aturan|kebijakan|kepatuhan'), lk('Legitimate alternative', 'Alternatif yang sah', 'scientific|seminar|education|symposium|material|ilmiah|seminar|edukasi|simposium|materi'), lk('Inform your manager', 'Informasikan atasan', 'manager|supervisor|report|atasan|lapor')]),
          Q('mr_territory', 'planning', 'technical', ['structure'], 2,
            P('You have 120 doctors in your territory. How would you plan your visits each month?', 'Ada 120 dokter di wilayahmu. Bagaimana kamu merencanakan kunjungan setiap bulan?'),
            P('Prioritising by potential and running on data.', 'Memprioritaskan berdasarkan potensi dan bekerja dengan data.'),
            P('Segment doctors by potential, set visit frequency per segment, plan routes by area, log visits in the CRM and review results monthly.', 'Segmentasikan dokter berdasarkan potensi, tetapkan frekuensi kunjungan per segmen, rencanakan rute per area, catat kunjungan di CRM, dan tinjau hasilnya setiap bulan.'),
            [lk('Segment by potential', 'Segmentasi berdasarkan potensi', 'segment|potential|priorit|a.?b.?c|tier|segmen|potensi|prioritas'), lk('Frequency per segment', 'Frekuensi per segmen', 'frequen|times a month|weekly|frekuensi|kali sebulan|mingguan'), lk('Route planning', 'Perencanaan rute', 'route|area|cluster|geograph|rute|wilayah|klaster'), lk('CRM and review', 'CRM dan tinjauan', 'crm|log|record|review|catat|tinjau')]),
          R('bh09', 'learning')
        ]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('close_any_questions', 'message')])
      ],
      tips: [P('Show you can say no to a customer without losing them; it is the question most candidates fear.', 'Tunjukkan kamu bisa menolak pelanggan tanpa kehilangannya; ini pertanyaan yang paling ditakuti banyak kandidat.')] },

    /* ════════ HR & PEOPLE ════════ */
    { id: 'hr-generalist', cat: 'people', kind: 'competency', lvl: 'mid', persona: 'manager',
      personaTitle: P('HR manager · competency round', 'Manajer HR · babak kompetensi'),
      title: P('HR Generalist / HR Business Partner', 'HR Generalist / HR Business Partner'),
      short: P('A rushed dismissal request, turnover in one branch, proving HR’s value and measuring training.', 'Permintaan pemberhentian yang terburu-buru, turnover di satu cabang, membuktikan nilai HR, dan mengukur pelatihan.'),
      about: P('HR interviews test due process and fairness, data-driven diagnosis and the ability to partner with line managers. Labour rules differ by country; show you would check them, not recite them.', 'Wawancara HR menguji proses yang adil dan semestinya, diagnosis berbasis data, dan kemampuan bermitra dengan manajer lini. Aturan ketenagakerjaan berbeda di tiap negara; tunjukkan bahwa kamu akan memeriksanya, bukan sekadar menghafalnya.'),
      img: 'assets/pe/ed-room.jpg', pos: '50% 50%', aud: ['graduate', 'early', 'mature'],
      dims: [D('er', 'Employee relations', 'Hubungan karyawan', 'Fair process, every time.', 'Proses yang adil, setiap saat.'), D('diagnosis', 'Diagnosis with data', 'Diagnosis dengan data', 'Causes, not symptoms.', 'Penyebab, bukan gejala.'), D('partner', 'Business partnering', 'Kemitraan bisnis', 'HR that moves a business number.', 'HR yang menggerakkan angka bisnis.'), D('judgement', 'Judgement & integrity', 'Penilaian & integritas', 'Firm when it matters.', 'Tegas saat diperlukan.')],
      sections: [
        S('er', 'Employee relations', 'Hubungan karyawan', [1, 1, 1], [
          Q('hg_dismiss', 'er', 'situational', ['structure'], 3,
            P('A line manager asks you to dismiss an employee “by the end of the week” for poor performance, with no documentation. What do you do?', 'Seorang manajer lini memintamu memberhentikan seorang karyawan “paling lambat akhir pekan ini” karena kinerja buruk, tanpa dokumentasi. Apa yang kamu lakukan?'),
            P('Protecting fairness and the company at the same time.', 'Menjaga keadilan dan perusahaan sekaligus.'),
            P('Explain the risk, ask for the evidence, set up a documented improvement process with warnings as the rules require, check the labour regulation and policy, and support the manager through it.', 'Jelaskan risikonya, minta buktinya, siapkan proses perbaikan yang terdokumentasi dengan surat peringatan sesuai aturan, periksa regulasi ketenagakerjaan dan kebijakan perusahaan, dan dampingi manajer selama prosesnya.'),
            [lk('Ask for evidence', 'Minta bukti', 'evidence|document|record|example|bukti|dokumentasi|catatan|contoh'), lk('An improvement process and warnings', 'Proses perbaikan dan peringatan', 'improvement plan|pip|warning|coaching|sp1|surat peringatan|rencana perbaikan|pembinaan'), lk('Labour law and policy', 'Hukum ketenagakerjaan dan kebijakan', 'law|regulation|policy|legal|undang|regulasi|kebijakan|hukum'), lk('Advise and support the manager', 'Beri saran dan dampingi manajer', 'advise|support|coach|explain|manager|saran|dampingi|jelaskan|manajer'), LK.risks])
        ]),
        S('data', 'Diagnosis', 'Diagnosis', [1, 2, 2], [
          Q('hg_turnover', 'diagnosis', 'case', ['structure'], 2,
            P('Turnover in one sales branch is double the company average. How do you find out why, and what would you do?', 'Turnover di satu cabang penjualan dua kali lipat rata-rata perusahaan. Bagaimana kamu mencari tahu penyebabnya, dan apa yang akan kamu lakukan?'),
            P('Diagnosing before prescribing.', 'Mendiagnosis sebelum memberi resep.'),
            P('Exit data and tenure patterns, the branch manager, pay against the market, stay interviews with people who remain, then an action plan with a metric.', 'Data exit interview dan pola masa kerja, manajer cabangnya, gaji dibanding pasar, stay interview dengan yang masih bertahan, lalu rencana aksi dengan metrik.'),
            [lk('Exit and tenure data', 'Data keluar dan masa kerja', 'exit|tenure|when they leave|resign|data keluar|masa kerja|mengundurkan diri'), lk('The manager', 'Manajernya', 'manager|leader|supervisor|manajer|pemimpin|atasan'), lk('Pay or workload', 'Gaji atau beban kerja', 'pay|salary|incentive|target|workload|gaji|insentif|beban kerja'), lk('Talk to those who stay', 'Bicara dengan yang bertahan', 'stay interview|survey|focus group|talk to|survei|diskusi'), lk('Action plan and metric', 'Rencana aksi dan metrik', 'action|plan|measure|track|rencana|tindakan|ukur|pantau')]),
          R('tech_hr_training', 'partner')
        ]),
        S('judge', 'Partnering & integrity', 'Kemitraan & integritas', [1, 1, 2], [
          Q('hg_value', 'partner', 'motivational', ['metric'], 2,
            P('How do you show the business that HR adds value beyond administration? Give me an example.', 'Bagaimana kamu menunjukkan kepada bisnis bahwa HR memberi nilai lebih dari administrasi? Beri contoh.'),
            P('Linking HR work to a business number.', 'Mengaitkan pekerjaan HR dengan angka bisnis.'),
            P('One initiative, the business problem it addressed, the data you used and the business result.', 'Satu inisiatif, masalah bisnis yang dijawabnya, data yang kamu pakai, dan hasil bisnisnya.'),
            [lk('A business problem', 'Masalah bisnis', 'sales|productivity|turnover|cost|business|penjualan|produktivitas|biaya|bisnis'), LK.data, LK.numbers]),
          R('bh20', 'judgement')
        ]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('close_any_questions', 'partner')])
      ],
      tips: [P('Interviewers for HR roles listen for one word above all: fair. Show the process that makes a decision fair.', 'Pewawancara untuk peran HR mendengarkan satu kata di atas segalanya: adil. Tunjukkan proses yang membuat keputusan menjadi adil.')] },

    { id: 'talent-acquisition', cat: 'people', kind: 'technical', lvl: 'entry', persona: 'hr',
      personaTitle: P('Talent acquisition lead · functional round', 'Talent acquisition lead · babak fungsional'),
      title: P('Talent Acquisition Specialist · Recruiting', 'Talent Acquisition Specialist · Rekrutmen'),
      short: P('Hiring ten engineers in a tight market, structured and fair assessment, a funnel calculation and candidate experience.', 'Merekrut sepuluh engineer di pasar yang ketat, penilaian yang terstruktur dan adil, hitungan corong, dan pengalaman kandidat.'),
      about: P('Recruiters are interviewed on sourcing strategy, fair assessment and the numbers of the hiring funnel.', 'Rekruter diwawancarai tentang strategi sourcing, penilaian yang adil, dan angka corong rekrutmen.'),
      img: 'assets/pe/ps-interviews.jpg', pos: '50% 50%', aud: ['student', 'graduate', 'early'],
      dims: [D('sourcing', 'Sourcing', 'Sourcing', 'Finding people who are not looking.', 'Menemukan orang yang tidak sedang mencari.'), D('assessment', 'Fair assessment', 'Penilaian adil', 'Structured, evidence-based.', 'Terstruktur, berbasis bukti.'), D('funnel', 'Funnel numbers', 'Angka corong', 'Planning backwards from the hire.', 'Merencanakan mundur dari rekrutmen.'), D('experience', 'Candidate experience', 'Pengalaman kandidat', 'Every candidate treated well.', 'Setiap kandidat diperlakukan dengan baik.')],
      sections: [
        S('source', 'Sourcing', 'Sourcing', [1, 1, 1], [
          Q('ta_hard', 'sourcing', 'case', ['structure'], 2,
            P('We need ten data engineers in two months and the market is tight. What is your plan?', 'Kami butuh sepuluh data engineer dalam dua bulan dan pasarnya ketat. Apa rencanamu?'),
            P('A multi-channel plan with numbers.', 'Rencana multikanal dengan angka.'),
            P('Agree the profile with the hiring manager, use several channels (referrals, communities, direct sourcing), sharpen the value proposition, speed up the process, and track the pipeline weekly.', 'Sepakati profil dengan hiring manager, gunakan beberapa kanal (rujukan, komunitas, sourcing langsung), pertajam proposisi nilai, percepat prosesnya, dan pantau pipeline setiap minggu.'),
            [lk('Profile agreed with the manager', 'Profil disepakati dengan manajer', 'hiring manager|profile|intake|requirement|profil|kebutuhan'), lk('Several channels', 'Beberapa kanal', 'referral|linkedin|community|meetup|github|agency|rujukan|komunitas'), lk('Value proposition', 'Proposisi nilai', 'employer brand|value proposition|why join|benefit|merek pemberi kerja|alasan bergabung'), lk('A fast process', 'Proses cepat', 'fast|speed|days|quick|cepat|hari'), LK.numbers])
        ]),
        S('assess', 'Assessment & numbers', 'Penilaian & angka', [1, 2, 3], [
          Q('ta_fair', 'assessment', 'technical', ['structure'], 2,
            P('How do you make sure a structured interview judges every candidate fairly?', 'Bagaimana kamu memastikan wawancara terstruktur menilai setiap kandidat dengan adil?'),
            P('Knowing what makes interviews predictive and fair.', 'Mengetahui apa yang membuat wawancara prediktif dan adil.'),
            P('Define the competencies before interviewing, ask everyone the same core questions, score against anchored rubrics, ask for evidence and calibrate between interviewers.', 'Tetapkan kompetensinya sebelum wawancara, ajukan pertanyaan inti yang sama kepada semua, nilai dengan rubrik berjangkar, minta bukti, dan kalibrasi antar-pewawancara.'),
            [lk('Competencies defined first', 'Kompetensi ditetapkan dulu', 'competenc|criteria|before|kompetensi|kriteria|sebelum'), lk('Same questions for all', 'Pertanyaan sama untuk semua', 'same question|consistent|structured|pertanyaan yang sama|konsisten|terstruktur'), lk('Scoring rubric', 'Rubrik penilaian', 'rubric|score|scale|anchor|rubrik|skor|skala|jangkar'), lk('Bias and calibration', 'Bias dan kalibrasi', 'bias|calibrat|panel|diverse|kalibrasi|beragam')]),
          Q('ta_funnel', 'funnel', 'case', ['metric'], 2,
            P('To hire 10 people: 80% of offers are accepted, you make one offer for every 4 interviews, and 25% of screened candidates reach interview. How many candidates must you screen?', 'Untuk merekrut 10 orang: 80% tawaran diterima, kamu membuat satu tawaran untuk setiap 4 wawancara, dan 25% kandidat yang disaring sampai ke wawancara. Berapa kandidat yang harus kamu saring?'),
            P('Planning the funnel backwards.', 'Merencanakan corong secara mundur.'),
            P('Work back from hires to offers, offers to interviews, interviews to screens.', 'Hitung mundur dari rekrutmen ke tawaran, tawaran ke wawancara, wawancara ke penyaringan.'),
            null, { num: { v: 200, tol: 5, unit: '' }, solution: P('Offers: 10 ÷ 0.8 = 12.5. Interviews: 12.5 × 4 = 50. Screened: 50 ÷ 0.25 = 200 candidates.', 'Tawaran: 10 ÷ 0,8 = 12,5. Wawancara: 12,5 × 4 = 50. Disaring: 50 ÷ 0,25 = 200 kandidat.') }),
          R('beh_frustrated_customer', 'experience')
        ]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('close_any_questions', 'experience')])
      ],
      tips: [P('Talk about candidates the way you want hiring managers to: with evidence, not adjectives.', 'Bicarakan kandidat seperti yang kamu harapkan dari hiring manager: dengan bukti, bukan kata sifat.')] },

    { id: 'hr-director', cat: 'people', kind: 'panel', lvl: 'exec', persona: 'exec',
      personaTitle: P('CEO & board · executive panel', 'CEO & direksi · panel eksekutif'),
      title: P('HR Director / CHRO · Executive Panel', 'Direktur HR / CHRO · Panel Eksekutif'),
      short: P('A people strategy for growth, a headcount reduction done with dignity, culture change and what you would change here.', 'Strategi SDM untuk pertumbuhan, pengurangan karyawan yang dilakukan dengan bermartabat, perubahan budaya, dan apa yang akan kamu ubah di sini.'),
      about: P('Executive HR panels test whether you think like a business leader who owns people outcomes, and whether you can carry hard decisions humanely.', 'Panel HR tingkat eksekutif menguji apakah kamu berpikir seperti pemimpin bisnis yang memiliki hasil terkait orang, dan apakah kamu mampu menjalankan keputusan sulit secara manusiawi.'),
      img: 'assets/pe/ed-seats.jpg', pos: '50% 50%', aud: ['mature'],
      dims: [D('strategy', 'People strategy', 'Strategi SDM', 'Capability for the business plan.', 'Kapabilitas untuk rencana bisnis.'), D('change', 'Culture & change', 'Budaya & perubahan', 'Leading people through change.', 'Memimpin orang melalui perubahan.'), D('acumen', 'Business acumen', 'Ketajaman bisnis', 'Numbers the CEO cares about.', 'Angka yang diperhatikan CEO.'), D('integrity', 'Courage & integrity', 'Keberanian & integritas', 'Hard calls, humanely.', 'Keputusan sulit, secara manusiawi.')],
      sections: [
        S('strategy', 'Strategy', 'Strategi', [1, 1, 1], [
          Q('hd_strategy', 'strategy', 'situational', ['structure'], 3,
            P('We plan to double in size in three years. What does the people strategy look like?', 'Kami berencana tumbuh dua kali lipat dalam tiga tahun. Seperti apa strategi SDM-nya?'),
            P('Workforce and leadership planning tied to the business plan.', 'Perencanaan tenaga kerja dan kepemimpinan yang terkait rencana bisnis.'),
            P('The capabilities the plan needs, build-buy-borrow choices, a leadership pipeline and succession, culture as you scale, reward and retention of critical talent, and the metrics.', 'Kapabilitas yang dibutuhkan rencana, pilihan membangun-merekrut-meminjam, jalur kepemimpinan dan suksesi, budaya saat berkembang, imbalan dan retensi talenta kunci, serta metriknya.'),
            [lk('Capabilities and workforce plan', 'Kapabilitas dan rencana tenaga kerja', 'capabilit|workforce plan|skills|headcount|kapabilitas|rencana tenaga kerja|keahlian'), lk('Build, buy or borrow', 'Bangun, rekrut, atau pinjam', 'build|buy|borrow|develop|hire|bangun|kembangkan|rekrut'), lk('Leadership pipeline and succession', 'Jalur kepemimpinan dan suksesi', 'leadership|succession|pipeline|kepemimpinan|suksesi'), lk('Culture', 'Budaya', 'culture|values|budaya|nilai'), LK.metric])
        ]),
        S('change', 'Hard calls', 'Keputusan sulit', [1, 2, 2], [
          Q('hd_reduce', 'integrity', 'situational', ['structure'], 3,
            P('We have to reduce headcount by 10%. How do you lead it?', 'Kita harus mengurangi jumlah karyawan sebesar 10%. Bagaimana kamu memimpinnya?'),
            P('Fairness, legality and dignity in a hard decision.', 'Keadilan, kepatuhan hukum, dan martabat dalam keputusan sulit.'),
            P('Test alternatives first, set fair and lawful selection criteria, communicate honestly and in person, support those leaving with severance and outplacement, and look after those who stay.', 'Uji alternatif lebih dulu, tetapkan kriteria seleksi yang adil dan sesuai hukum, berkomunikasi dengan jujur dan langsung, dukung yang keluar dengan pesangon dan outplacement, dan perhatikan yang bertahan.'),
            [lk('Alternatives first', 'Alternatif lebih dulu', 'alternative|freeze|voluntary|redeploy|alternatif|pembekuan|sukarela|pindah tugas'), lk('Fair, lawful criteria', 'Kriteria adil dan sah', 'criteria|fair|legal|law|union|kriteria|adil|hukum|serikat'), lk('Honest, in-person communication', 'Komunikasi jujur dan langsung', 'communicat|honest|in person|face|komunikasi|jujur|langsung|tatap muka'), lk('Support for those leaving', 'Dukungan bagi yang keluar', 'severance|outplacement|support|pesangon|dukungan'), lk('Those who stay', 'Yang bertahan', 'stay|remain|survivor|morale|engagement|bertahan|moral|keterlibatan')]),
          R('ld05', 'change')
        ]),
        S('view', 'Your view', 'Pandanganmu', [1, 1, 1], [R('val_change_company', 'acumen')]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('cl05', 'acumen')])
      ],
      tips: [P('Speak in business outcomes: revenue per employee, time to fill critical roles, regretted attrition.', 'Bicaralah dalam hasil bisnis: pendapatan per karyawan, waktu pengisian posisi kunci, attrisi yang disesalkan.')] },

    /* ════════ OPERATIONS & ENGINEERING ════════ */
    { id: 'supply-chain', cat: 'ops', kind: 'technical', lvl: 'entry', persona: 'manager',
      personaTitle: P('Supply chain manager · technical round', 'Manajer rantai pasok · babak teknis'),
      title: P('Supply Chain & Operations Analyst', 'Analis Rantai Pasok & Operasional'),
      short: P('Forecasting a new product, a reorder point, late deliveries after the rains and finding a bottleneck.', 'Meramal permintaan produk baru, titik pemesanan ulang, keterlambatan pengiriman setelah musim hujan, dan menemukan bottleneck.'),
      about: P('Operations interviews test structured problem-solving with real constraints and exact, simple arithmetic. The company and figures are fictional.', 'Wawancara operasional menguji pemecahan masalah terstruktur dengan batasan nyata dan hitungan sederhana yang tepat. Perusahaan dan angkanya fiktif.'),
      img: 'assets/pe/th-route.jpg', pos: '50% 50%', aud: ['student', 'graduate', 'early'],
      dims: [D('planning', 'Planning', 'Perencanaan', 'Demand and inventory.', 'Permintaan dan persediaan.'), D('numbers', 'Numbers', 'Angka', 'Exact and explained.', 'Tepat dan dijelaskan.'), D('problem', 'Problem-solving', 'Pemecahan masalah', 'Causes before fixes.', 'Penyebab sebelum perbaikan.'), D('comm', 'Communication', 'Komunikasi', 'Clear to the floor and the office.', 'Jelas bagi lapangan dan kantor.')],
      sections: [
        S('plan', 'Planning', 'Perencanaan', [1, 2, 2], [
          Q('sc_forecast', 'planning', 'case', ['structure'], 2,
            P('How would you forecast demand for a new instant-noodle flavour that has no sales history?', 'Bagaimana kamu meramal permintaan untuk rasa mi instan baru yang belum punya riwayat penjualan?'),
            P('Forecasting without data, honestly.', 'Meramal tanpa data, dengan jujur.'),
            P('Use an analogue product launch, adjust for distribution and promotion, consider seasonality, state the assumptions as a range, and review weekly after launch.', 'Pakai peluncuran produk serupa sebagai acuan, sesuaikan dengan distribusi dan promosi, pertimbangkan musiman, nyatakan asumsi sebagai rentang, dan tinjau setiap minggu setelah peluncuran.'),
            [lk('An analogue product', 'Produk acuan', 'analog|similar|previous launch|benchmark|serupa|peluncuran sebelumnya|acuan'), lk('Distribution and promotion', 'Distribusi dan promosi', 'distribut|store|outlet|promo|distribusi|toko|gerai'), lk('Seasonality', 'Musiman', 'season|ramadan|holiday|lebaran|musim|hari raya'), lk('A range, not a point', 'Rentang, bukan satu angka', 'range|scenario|low|high|rentang|skenario|rendah|tinggi'), lk('Review after launch', 'Tinjau setelah peluncuran', 'weekly|review|update|adjust|mingguan|tinjau|perbarui|sesuaikan')]),
          Q('sc_rop', 'numbers', 'case', ['metric'], 1,
            P('Average daily demand is 400 cartons, supplier lead time is 5 days and safety stock is 600 cartons. What is the reorder point, in cartons?', 'Permintaan harian rata-rata 400 karton, lead time pemasok 5 hari, dan stok pengaman 600 karton. Berapa titik pemesanan ulangnya, dalam karton?'),
            P('A core inventory formula.', 'Rumus persediaan inti.'),
            P('Demand during the lead time plus safety stock.', 'Permintaan selama lead time ditambah stok pengaman.'),
            null, { num: { v: 2600, tol: 0, unit: '' }, solution: P('400 × 5 = 2,000 cartons used while you wait for the order, plus 600 safety stock = reorder at 2,600 cartons.', '400 × 5 = 2.000 karton terpakai selama menunggu pesanan, ditambah 600 stok pengaman = pesan ulang pada 2.600 karton.') })
        ]),
        S('problem', 'Problems', 'Masalah', [1, 1, 2], [R('case_late_deliveries', 'problem'), R('tech_ops_bottleneck', 'problem')]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('close_any_questions', 'comm')])
      ],
      tips: [P('Write the formula aloud before the numbers; it earns credit even when the arithmetic slips.', 'Ucapkan rumusnya sebelum angkanya; itu mendapat nilai meski hitungannya meleset.')] },

    { id: 'plant-manager', cat: 'ops', kind: 'manager', lvl: 'senior', persona: 'manager',
      personaTitle: P('Operations director · hiring manager', 'Direktur operasional · hiring manager'),
      title: P('Operations / Plant Manager · Hiring Manager Round', 'Manajer Operasional / Pabrik · Babak Hiring Manager'),
      short: P('A near-miss nobody reported, output 15% below plan, OEE in your head, and managing a struggling supervisor.', 'Nyaris celaka yang tidak dilaporkan, output 15% di bawah rencana, OEE di kepala, dan mengelola supervisor yang kesulitan.'),
      about: P('Plant leadership interviews start with safety and move to performance and people. Expect follow-ups on how you work on the floor, not only in the office.', 'Wawancara kepemimpinan pabrik dimulai dari keselamatan lalu ke kinerja dan orang. Bersiaplah untuk pertanyaan lanjutan tentang caramu bekerja di lantai produksi, bukan hanya di kantor.'),
      img: 'assets/pe/th-trail.jpg', pos: '50% 50%', aud: ['early', 'mature'],
      dims: [D('safety', 'Safety leadership', 'Kepemimpinan keselamatan', 'Safety first, in practice.', 'Keselamatan dulu, dalam praktik.'), D('performance', 'Performance', 'Kinerja', 'Output, quality, cost.', 'Output, kualitas, biaya.'), D('people', 'People', 'Orang', 'Supervisors who lead.', 'Supervisor yang memimpin.'), D('improvement', 'Continuous improvement', 'Perbaikan berkelanjutan', 'Root causes and standards.', 'Akar masalah dan standar.')],
      sections: [
        S('safety', 'Safety', 'Keselamatan', [1, 1, 1], [
          Q('pl_nearmiss', 'safety', 'situational', ['structure'], 3,
            P('A near-miss happened on the night shift and the supervisor did not report it. You heard from an operator. What do you do?', 'Terjadi nyaris celaka di shift malam dan supervisornya tidak melaporkannya. Kamu mendengarnya dari seorang operator. Apa yang kamu lakukan?'),
            P('Safety and a reporting culture together.', 'Keselamatan dan budaya pelaporan sekaligus.'),
            P('Make the area safe, investigate the root cause, talk to the supervisor about why it was not reported without punishing honest reporting, fix the cause and share the lesson across shifts.', 'Amankan areanya, selidiki akar masalah, bicarakan dengan supervisor mengapa tidak dilaporkan tanpa menghukum pelaporan yang jujur, perbaiki penyebabnya, dan bagikan pelajarannya ke semua shift.'),
            [lk('Make it safe first', 'Amankan dulu', 'safe|stop|isolat|secure|aman|hentikan|isolasi'), lk('Root cause', 'Akar masalah', 'root cause|investigat|why|5 why|akar masalah|selidiki|penyebab'), lk('Reporting culture, no blame for reporting', 'Budaya melapor, tanpa menyalahkan pelapor', 'report|culture|no blame|encourage|speak up|lapor|budaya|tanpa menyalahkan|berani bicara'), lk('Corrective action', 'Tindakan korektif', 'correct|action|fix|prevent|korektif|tindakan|perbaiki|cegah'), lk('Share the lesson', 'Bagikan pelajarannya', 'share|all shifts|toolbox|briefing|bagikan|semua shift|pengarahan')])
        ]),
        S('perf', 'Performance', 'Kinerja', [1, 2, 3], [
          Q('pl_output', 'performance', 'case', ['structure'], 3,
            P('A line’s output has been 15% below plan for three months. Walk me through how you would fix it.', 'Output sebuah lini sudah 15% di bawah rencana selama tiga bulan. Jelaskan bagaimana kamu memperbaikinya.'),
            P('Data, the floor and the team.', 'Data, lantai produksi, dan tim.'),
            P('Break the loss into availability, performance and quality, go to the floor, find root causes with the team, fix the biggest loss first and standardise what works.', 'Uraikan kerugiannya menjadi availability, performance, dan quality, turun ke lantai produksi, temukan akar masalah bersama tim, perbaiki kerugian terbesar dulu, dan bakukan yang berhasil.'),
            [lk('Break the loss down (OEE)', 'Uraikan kerugiannya (OEE)', 'oee|availability|downtime|speed|quality|scrap|reject|ketersediaan|kecepatan|kualitas|cacat'), lk('Go to the floor', 'Turun ke lantai produksi', 'gemba|floor|line|go and see|lantai produksi|lini|turun langsung'), lk('Root causes with the team', 'Akar masalah bersama tim', 'root cause|team|operator|5 why|fishbone|akar masalah|tim'), lk('Biggest loss first', 'Kerugian terbesar dulu', 'biggest|pareto|priorit|largest|terbesar|prioritas'), lk('Standardise', 'Bakukan', 'standard|sop|sustain|baku|standar|pertahankan')]),
          Q('pl_oee', 'performance', 'case', ['metric'], 1,
            P('A line runs at 90% availability, 80% performance and 95% quality. What is its OEE, in percent?', 'Sebuah lini berjalan dengan availability 90%, performance 80%, dan quality 95%. Berapa OEE-nya, dalam persen?'),
            P('The standard efficiency measure.', 'Ukuran efisiensi standar.'),
            P('Multiply the three factors.', 'Kalikan ketiga faktornya.'),
            null, { num: { v: 68.4, tol: 0.3, unit: '%' }, solution: P('0.90 × 0.80 × 0.95 = 0.684, an OEE of 68.4%. Performance (80%) is the biggest loss, so that is where to look first.', '0,90 × 0,80 × 0,95 = 0,684, OEE 68,4%. Performance (80%) adalah kerugian terbesar, jadi di situlah yang pertama dicari.') }),
          R('ld04', 'people')
        ]),
        S('change', 'Change', 'Perubahan', [0, 1, 1], [R('ld05', 'improvement')]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('cl05', 'people')])
      ],
      tips: [P('Open every story in operations with safety, even when the question is about output.', 'Buka setiap kisah di operasional dengan keselamatan, bahkan saat pertanyaannya tentang output.')] },

    { id: 'project-manager', cat: 'ops', kind: 'competency', lvl: 'mid', persona: 'manager',
      personaTitle: P('PMO head · competency round', 'Kepala PMO · babak kompetensi'),
      title: P('Project Manager · Delivery & Stakeholders', 'Project Manager · Delivery & Pemangku Kepentingan'),
      short: P('A late, demoralised project, scope creep, a risk register people use and a status that is greener than reality.', 'Proyek yang terlambat dan kehilangan semangat, cakupan yang melebar, daftar risiko yang benar-benar dipakai, dan status yang lebih hijau dari kenyataan.'),
      about: P('Project management interviews test planning discipline, honesty about status and the ability to steer stakeholders.', 'Wawancara manajemen proyek menguji disiplin perencanaan, kejujuran tentang status, dan kemampuan mengarahkan pemangku kepentingan.'),
      img: 'assets/pe/ed-horizon.jpg', pos: '50% 50%', aud: ['early', 'mature'],
      dims: [D('planning', 'Planning & risk', 'Perencanaan & risiko', 'Seeing problems early.', 'Melihat masalah sejak awal.'), D('stakeholders', 'Stakeholders', 'Pemangku kepentingan', 'Scope and expectations.', 'Cakupan dan ekspektasi.'), D('delivery', 'Delivery', 'Delivery', 'Recovering and finishing.', 'Memulihkan dan menuntaskan.'), D('honesty', 'Honest reporting', 'Pelaporan jujur', 'Status that means something.', 'Status yang bermakna.')],
      sections: [
        S('deliver', 'Delivery', 'Delivery', [1, 2, 2], [R('st10', 'delivery'), R('st05', 'stakeholders')]),
        S('risk', 'Risk & status', 'Risiko & status', [1, 1, 2], [
          Q('pj_risk', 'planning', 'technical', ['structure'], 2,
            P('How do you build a risk register that people actually use?', 'Bagaimana kamu membuat daftar risiko yang benar-benar dipakai orang?'),
            P('Risk management as a habit, not a document.', 'Manajemen risiko sebagai kebiasaan, bukan dokumen.'),
            P('Identify risks with the team, rate likelihood and impact, give each an owner and a mitigation, and review the top few in every status meeting.', 'Identifikasi risiko bersama tim, nilai kemungkinan dan dampaknya, beri tiap risiko penanggung jawab dan mitigasi, dan tinjau beberapa yang teratas di setiap rapat status.'),
            [lk('Identified with the team', 'Diidentifikasi bersama tim', 'team|workshop|together|tim|lokakarya|bersama'), lk('Likelihood and impact', 'Kemungkinan dan dampak', 'likelihood|probability|impact|kemungkinan|probabilitas|dampak'), lk('Owner per risk', 'Penanggung jawab per risiko', 'owner|responsible|penanggung jawab|pemilik'), lk('Mitigation', 'Mitigasi', 'mitigat|plan|contingen|mitigasi|rencana|kontinjensi'), lk('Reviewed regularly', 'Ditinjau rutin', 'review|weekly|meeting|regular|tinjau|mingguan|rapat|rutin')]),
          Q('pj_green', 'honesty', 'situational', ['structure', 'honesty'], 3,
            P('Your project is green on the dashboard, but privately you think it is amber. The steering committee meets tomorrow. What do you do?', 'Proyekmu berwarna hijau di dasbor, tetapi diam-diam kamu menilai statusnya kuning. Komite pengarah rapat besok. Apa yang kamu lakukan?'),
            P('Telling the truth early, with a plan.', 'Mengatakan yang sebenarnya lebih awal, dengan rencana.'),
            P('Change the status, show the evidence behind it, bring a recovery plan and the decision you need, and brief the sponsor before the meeting.', 'Ubah statusnya, tunjukkan bukti di baliknya, bawa rencana pemulihan dan keputusan yang kamu butuhkan, dan beri tahu sponsor sebelum rapat.'),
            [lk('Change the status honestly', 'Ubah status dengan jujur', 'amber|change|honest|flag|kuning|ubah|jujur|tandai'), lk('Evidence', 'Bukti', 'evidence|data|because|milestone|bukti|data|karena|tonggak'), lk('A recovery plan', 'Rencana pemulihan', 'recovery|plan|option|mitigat|pemulihan|rencana|opsi'), lk('Brief the sponsor first', 'Beri tahu sponsor dulu', 'sponsor|before the meeting|pre.?brief|sebelum rapat')])
        ]),
        S('juggle', 'Priorities', 'Prioritas', [0, 1, 1], [R('bh11', 'planning')]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('close_any_questions', 'stakeholders')])
      ],
      tips: [P('“Watermelon status”, green outside and red inside, is what every sponsor fears. Show you are the cure.', '“Status semangka”, hijau di luar dan merah di dalam, adalah yang ditakuti setiap sponsor. Tunjukkan kamu obatnya.')] },

    { id: 'graduate-engineer', cat: 'ops', kind: 'technical', lvl: 'entry', persona: 'manager',
      personaTitle: P('Site engineering manager · technical round', 'Manajer teknik lapangan · babak teknis'),
      title: P('Graduate Engineer · Mining, Energy & Manufacturing', 'Graduate Engineer · Pertambangan, Energi & Manufaktur'),
      short: P('Your final-year project in plain words, speaking up on safety, life on a remote site and solving a technical problem.', 'Tugas akhirmu dalam bahasa sederhana, berani bicara soal keselamatan, kehidupan di lokasi terpencil, dan memecahkan masalah teknis.'),
      about: P('Engineering graduate programmes in heavy industry test fundamentals, safety attitude and whether you will thrive on a rotation far from home.', 'Program graduate engineer di industri berat menguji pemahaman dasar, sikap terhadap keselamatan, dan apakah kamu akan berkembang dengan pola rotasi yang jauh dari rumah.'),
      img: 'assets/pe/ed-specialise.jpg', pos: '50% 50%', aud: ['student', 'graduate'],
      dims: [D('fundamentals', 'Technical fundamentals', 'Dasar teknis', 'Explaining your engineering.', 'Menjelaskan rekayasamu.'), D('safety', 'Safety attitude', 'Sikap keselamatan', 'Speaking up, every time.', 'Berani bicara, setiap saat.'), D('problem', 'Problem-solving', 'Pemecahan masalah', 'Structured and practical.', 'Terstruktur dan praktis.'), D('adapt', 'Adaptability', 'Adaptasi', 'Remote sites and rotations.', 'Lokasi terpencil dan rotasi.')],
      sections: [
        S('tech', 'Engineering', 'Rekayasa', [1, 1, 2], [
          Q('ge_project', 'fundamentals', 'technical', ['structure'], 2,
            P('Explain the main technical decision in your final-year project to a site manager who has three minutes.', 'Jelaskan keputusan teknis utama dalam tugas akhirmu kepada manajer lapangan yang hanya punya tiga menit.'),
            P('Technical clarity for a practical audience.', 'Kejelasan teknis bagi audiens yang praktis.'),
            P('The problem, the decision and why, one alternative you rejected, and the result with a number.', 'Masalahnya, keputusannya dan alasannya, satu alternatif yang kamu tolak, dan hasilnya dengan angka.'),
            [lk('The problem', 'Masalahnya', 'problem|aim|objective|masalah|tujuan'), lk('The decision and why', 'Keputusan dan alasannya', 'chose|decid|because|selected|memilih|memutuskan|karena'), lk('An alternative rejected', 'Alternatif yang ditolak', 'instead|alternative|rather than|rejected|alih-alih|alternatif|daripada|ditolak'), LK.numbers]),
          R('beh_problem_solving', 'problem')
        ]),
        S('safety', 'Safety', 'Keselamatan', [1, 1, 1], [
          Q('ge_lockout', 'safety', 'situational', ['structure'], 2,
            P('On site, an experienced operator skips the lock-out procedure to save time. You are the new graduate. What do you do?', 'Di lokasi kerja, seorang operator berpengalaman melewatkan prosedur lock-out untuk menghemat waktu. Kamu graduate baru. Apa yang kamu lakukan?'),
            P('Speaking up despite seniority.', 'Berani bicara meski ada senioritas.'),
            P('Stop the work respectfully, explain the risk, follow the procedure together, report it to your supervisor, and do not compromise on it.', 'Hentikan pekerjaan dengan sopan, jelaskan risikonya, jalankan prosedurnya bersama, laporkan ke supervisor, dan jangan berkompromi soal itu.'),
            [lk('Stop the work', 'Hentikan pekerjaan', 'stop|pause|halt|hentikan|berhenti'), lk('Respectfully', 'Dengan sopan', 'respect|polite|calm|hormat|sopan|tenang'), lk('Follow the procedure', 'Ikuti prosedurnya', 'procedure|lock.?out|loto|tag|prosedur'), lk('Report to the supervisor', 'Lapor ke supervisor', 'supervisor|report|safety officer|lapor|petugas k3'), lk('No compromise on safety', 'Tidak berkompromi soal keselamatan', 'never|no compromise|always|safety first|tidak pernah|tanpa kompromi|selalu|keselamatan nomor satu')])
        ]),
        S('remote', 'Remote site', 'Lokasi terpencil', [1, 1, 1], [R('sit_far_placement', 'adapt')]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('close_any_questions', 'adapt')])
      ],
      tips: [P('Safety questions have one right direction: speak up. Spend your words on how you do it respectfully.', 'Pertanyaan keselamatan punya satu arah yang benar: berani bicara. Gunakan kata-katamu untuk menjelaskan caranya dengan sopan.')] },

    /* ════════ GRADUATE & EARLY CAREERS ════════ */
    { id: 'internship', cat: 'graduate', kind: 'screen', lvl: 'entry', persona: 'hr',
      personaTitle: P('Recruiter & supervisor · internship interview', 'Rekruter & pembimbing · wawancara magang'),
      title: P('Internship Interview · Any Function', 'Wawancara Magang · Fungsi Apa Pun'),
      short: P('Who you are, why this internship, learning a tool fast, a group project and what you want to have contributed.', 'Siapa kamu, mengapa magang ini, belajar alat baru dengan cepat, proyek kelompok, dan kontribusi yang ingin kamu berikan.'),
      about: P('Internship interviews are short and practical. They want enthusiasm with a reason, evidence that you learn fast, and confidence that you can balance it with your studies.', 'Wawancara magang singkat dan praktis. Mereka mencari antusiasme yang beralasan, bukti bahwa kamu cepat belajar, dan keyakinan bahwa kamu bisa menyeimbangkannya dengan kuliah.'),
      img: 'assets/pe/ed-study.jpg', pos: '50% 50%', aud: ['student'],
      dims: [D('motivation', 'Motivation', 'Motivasi', 'Why here, why now.', 'Mengapa di sini, mengapa sekarang.'), D('learning', 'Learning speed', 'Kecepatan belajar', 'New things, fast.', 'Hal baru, dengan cepat.'), D('teamwork', 'Teamwork', 'Kerja sama tim', 'Group work that worked.', 'Kerja kelompok yang berhasil.'), D('comm', 'Communication', 'Komunikasi', 'Clear and concise.', 'Jelas dan ringkas.')],
      sections: [
        S('open', 'Opening', 'Pembuka', [1, 2, 2], [R('hr01', 'comm'), R('hr04', 'motivation')]),
        S('evidence', 'Evidence', 'Bukti', [1, 2, 3], [R('beh_learning_new_tool', 'learning'), R('beh_member_no_contribution', 'teamwork'), R('self_taught_six_months', 'learning')]),
        S('plan', 'Your internship', 'Magangmu', [1, 1, 2], [
          Q('in_contribute', 'motivation', 'motivational', ['structure'], 1,
            P('You will be with us for three months. What do you want to have contributed by the end?', 'Kamu akan bersama kami selama tiga bulan. Kontribusi apa yang ingin kamu berikan di akhir masa magang?'),
            P('A specific, realistic goal.', 'Tujuan yang spesifik dan realistis.'),
            P('One concrete output for the team, one skill you want to build, how you would ask for feedback, and how you would know you succeeded.', 'Satu hasil konkret untuk tim, satu keterampilan yang ingin kamu bangun, cara kamu meminta umpan balik, dan cara kamu tahu bahwa kamu berhasil.'),
            [lk('A concrete output', 'Hasil konkret', 'report|project|analysis|dashboard|deliver|laporan|proyek|analisis|hasil'), lk('A skill to build', 'Keterampilan yang dibangun', 'learn|skill|improve|belajar|keterampilan|meningkatkan'), lk('Asking for feedback', 'Meminta umpan balik', 'feedback|mentor|supervisor|umpan balik|pembimbing'), LK.metric]),
          Q('in_balance', 'comm', 'situational', ['honesty'], 1,
            P('How will you balance this internship with your classes?', 'Bagaimana kamu menyeimbangkan magang ini dengan kuliahmu?'),
            P('An honest, specific plan.', 'Rencana yang jujur dan spesifik.'),
            P('Your actual schedule, the days and hours you can commit, how you would handle exam weeks, and that you would tell your supervisor early about any clash.', 'Jadwalmu yang sebenarnya, hari dan jam yang bisa kamu berikan, cara menangani minggu ujian, dan bahwa kamu akan memberi tahu pembimbing lebih awal jika ada bentrok.'),
            [lk('Specific days or hours', 'Hari atau jam yang spesifik', 'monday|tuesday|wednesday|thursday|friday|days|hours|senin|selasa|rabu|kamis|jumat|hari|jam'), lk('Exam weeks', 'Minggu ujian', 'exam|uts|uas|test|ujian'), lk('Tell your supervisor early', 'Beri tahu pembimbing lebih awal', 'tell|inform|early|communicat|beri tahu|kabari|lebih awal|komunikasi')])
        ]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('close_any_questions', 'motivation')])
      ],
      tips: [P('An internship interview is won with curiosity: prepare two questions about the team’s current work.', 'Wawancara magang dimenangkan dengan rasa ingin tahu: siapkan dua pertanyaan tentang pekerjaan tim saat ini.')] },

    { id: 'regulator-panel', cat: 'public', kind: 'panel', lvl: 'entry', persona: 'exec',
      personaTitle: P('Panel of senior officials · graduate programme', 'Panel pejabat senior · program lulusan'),
      title: P('Central Bank & Financial Regulator · Graduate Programme Panel', 'Bank Sentral & Regulator Keuangan · Panel Program Lulusan'),
      short: P('Public-service motivation, an inflation trade-off, protecting consumers from predatory lending, integrity and placement.', 'Motivasi pelayanan publik, trade-off inflasi, melindungi konsumen dari pinjaman yang merugikan, integritas, dan penempatan.'),
      about: P('Modelled on the panel interviews used by central banks and financial regulators for their graduate development programmes, including Indonesia’s: motivation for public service, economic understanding, integrity and readiness for placement. Independent practice, not affiliated with any institution.', 'Mengikuti format panel wawancara yang dipakai bank sentral dan regulator keuangan untuk program pengembangan lulusannya, termasuk di Indonesia: motivasi pelayanan publik, pemahaman ekonomi, integritas, dan kesiapan penempatan. Latihan independen, tidak berafiliasi dengan lembaga mana pun.'),
      img: 'assets/pe/th-senior-interview.jpg', pos: '50% 45%', aud: ['student', 'graduate'],
      dims: [D('motivation', 'Public-service motivation', 'Motivasi pelayanan publik', 'Why serve, sincerely.', 'Mengapa mengabdi, dengan tulus.'), D('economics', 'Economic understanding', 'Pemahaman ekonomi', 'Trade-offs, not slogans.', 'Trade-off, bukan slogan.'), D('integrity', 'Integrity', 'Integritas', 'Under pressure and temptation.', 'Di bawah tekanan dan godaan.'), D('presence', 'Communication', 'Komunikasi', 'Calm and structured.', 'Tenang dan terstruktur.')],
      sections: [
        S('open', 'Opening', 'Pembuka', [1, 2, 2], [R('hr01', 'presence'),
          Q('rg_why', 'motivation', 'motivational', ['research', 'honesty'], 2,
            P('Why public service at a regulator, when the private sector may pay more?', 'Mengapa memilih pelayanan publik di lembaga regulator, padahal sektor swasta bisa membayar lebih tinggi?'),
            P('A sincere, specific reason.', 'Alasan yang tulus dan spesifik.'),
            P('The mandate that matters to you, a function you want to work in, what you would bring, and an honest word about pay versus purpose.', 'Mandat yang penting bagimu, fungsi yang ingin kamu tekuni, apa yang akan kamu bawa, dan pandangan jujur tentang gaji dibanding tujuan.'),
            [lk('The mandate', 'Mandatnya', 'stability|inflation|consumer|public interest|mandate|stabilitas|inflasi|konsumen|kepentingan publik|mandat'), lk('A specific function', 'Fungsi spesifik', 'monetary|payment|supervision|macroprudential|research|moneter|sistem pembayaran|pengawasan|makroprudensial|riset'), lk('Your contribution', 'Kontribusimu', 'contribut|bring|skill|background|kontribusi|membawa|keahlian|latar belakang'), lk('Honest about pay', 'Jujur soal gaji', 'pay|salary|money|purpose|gaji|uang|tujuan')])
        ]),
        S('econ', 'Economics & policy', 'Ekonomi & kebijakan', [1, 2, 2], [
          Q('rg_inflation', 'economics', 'technical', ['structure'], 3,
            P('Inflation rises above target while growth is slowing. What trade-offs does a central bank face?', 'Inflasi naik di atas target sementara pertumbuhan melambat. Trade-off apa yang dihadapi bank sentral?'),
            P('Understanding policy as a balance of risks.', 'Memahami kebijakan sebagai keseimbangan risiko.'),
            P('Raising rates fights inflation and anchors expectations but may slow growth further; consider the cause (supply or demand), the exchange rate, financial stability and clear communication.', 'Menaikkan suku bunga melawan inflasi dan menjangkar ekspektasi, tetapi bisa makin memperlambat pertumbuhan; pertimbangkan penyebabnya (sisi penawaran atau permintaan), nilai tukar, stabilitas keuangan, dan komunikasi yang jelas.'),
            [lk('Interest rate as the tool', 'Suku bunga sebagai alat', 'interest rate|policy rate|tighten|raise rates|suku bunga|bi rate|pengetatan'), lk('Inflation expectations', 'Ekspektasi inflasi', 'expectation|anchor|credib|ekspektasi|jangkar|kredibilitas'), lk('The cost to growth', 'Biaya bagi pertumbuhan', 'growth|unemployment|credit|slowdown|pertumbuhan|pengangguran|kredit|perlambatan'), lk('Supply versus demand cause', 'Penyebab sisi penawaran atau permintaan', 'supply|demand|food|energy|import|penawaran|permintaan|pangan|energi|impor'), lk('Exchange rate or stability', 'Nilai tukar atau stabilitas', 'exchange rate|rupiah|currency|stability|nilai tukar|stabilitas')]),
          Q('rg_lending', 'economics', 'situational', ['structure'], 2,
            P('A popular online lending app charges very high fees and its collectors harass borrowers. What should a financial regulator do?', 'Sebuah aplikasi pinjaman daring populer mengenakan biaya sangat tinggi dan penagihnya mengintimidasi peminjam. Apa yang sebaiknya dilakukan regulator keuangan?'),
            P('Consumer protection with legal and practical sense.', 'Perlindungan konsumen dengan pemahaman hukum dan praktis.'),
            P('Check whether it is licensed, act against illegal operators with other authorities, enforce rules and sanctions on licensed ones, set conduct standards for fees and collection, and invest in financial literacy.', 'Periksa apakah aplikasi itu berizin, tindak operator ilegal bersama otoritas lain, tegakkan aturan dan sanksi bagi yang berizin, tetapkan standar perilaku soal biaya dan penagihan, dan perkuat literasi keuangan.'),
            [lk('Licensed or illegal', 'Berizin atau ilegal', 'licen|registered|illegal|izin|terdaftar|ilegal'), lk('Enforcement and sanctions', 'Penegakan dan sanksi', 'sanction|enforce|block|revoke|fine|sanksi|tindak|blokir|cabut|denda'), lk('Conduct standards', 'Standar perilaku', 'conduct|fee cap|collection rules|code|standar|batas biaya|aturan penagihan|kode etik'), lk('Coordination with other authorities', 'Koordinasi dengan otoritas lain', 'police|ministry|coordinat|task force|polisi|kementerian|koordinasi|satgas'), lk('Financial literacy', 'Literasi keuangan', 'literacy|educat|awareness|literasi|edukasi|kesadaran')])
        ]),
        S('integrity', 'Integrity & placement', 'Integritas & penempatan', [1, 1, 2], [R('val_right_thing_cost', 'integrity'), R('elig_placement', 'motivation')]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('close_any_questions', 'presence')])
      ],
      tips: [P('Read the institution’s latest annual report and one recent policy statement; quote one idea, not the whole page.', 'Baca laporan tahunan terbaru lembaganya dan satu pernyataan kebijakan terkini; kutip satu gagasan, bukan seluruh halaman.')] },

    /* ════════ START-UPS ════════ */
    { id: 'startup-generalist', cat: 'tech', kind: 'manager', lvl: 'entry', persona: 'exec',
      personaTitle: P('Co-founder · hiring round', 'Co-founder · babak rekrutmen'),
      title: P('Start-up · Founder’s Office & Generalist', 'Start-up · Founder’s Office & Generalist'),
      short: P('A vague problem with no data owner, speed versus quality, going beyond your job and what you would change here.', 'Masalah yang samar tanpa pemilik data, kecepatan dibanding kualitas, melampaui deskripsi pekerjaan, dan apa yang akan kamu ubah di sini.'),
      about: P('Founders hire generalists for ownership, speed and judgement in ambiguity. Expect direct questions and a test of how you start when nobody tells you how.', 'Founder merekrut generalis karena rasa kepemilikan, kecepatan, dan penilaian dalam ketidakpastian. Bersiaplah untuk pertanyaan langsung dan uji cara kamu memulai saat tidak ada yang memberi tahu caranya.'),
      img: 'assets/pe/ed-pivot.jpg', pos: '50% 50%', aud: ['graduate', 'early'],
      dims: [D('ownership', 'Ownership', 'Kepemilikan', 'Starting without permission.', 'Memulai tanpa menunggu izin.'), D('ambiguity', 'Ambiguity', 'Ketidakpastian', 'Structure from a vague brief.', 'Struktur dari arahan yang samar.'), D('judgement', 'Judgement', 'Penilaian', 'Speed with care.', 'Cepat namun cermat.'), D('fit', 'Founder fit', 'Kecocokan dengan founder', 'Candour and drive.', 'Keterusterangan dan dorongan.')],
      sections: [
        S('vague', 'Ambiguity', 'Ketidakpastian', [1, 1, 1], [
          Q('su_repeat', 'ambiguity', 'case', ['structure'], 2,
            P('Your first task: “find out why our repeat-order rate fell”. Nobody owns the data. What do you do this week?', 'Tugas pertamamu: “cari tahu mengapa tingkat pesanan ulang kami turun”. Tidak ada yang memegang datanya. Apa yang kamu lakukan minggu ini?'),
            P('Turning a vague brief into progress in days.', 'Mengubah arahan yang samar menjadi kemajuan dalam hitungan hari.'),
            P('Define the metric precisely, pull the data yourself, talk to customers and the operations team, form two or three hypotheses, and share early findings by Friday.', 'Definisikan metriknya dengan tepat, ambil datanya sendiri, bicara dengan pelanggan dan tim operasional, susun dua atau tiga hipotesis, dan bagikan temuan awal paling lambat Jumat.'),
            [lk('Define the metric', 'Definisikan metriknya', 'defin|metric|how we measure|cohort|definisi|metrik|cara mengukur|kohort'), lk('Get the data yourself', 'Ambil datanya sendiri', 'pull|query|sql|export|myself|ambil|tarik|sendiri'), lk('Talk to customers and ops', 'Bicara dengan pelanggan dan operasional', 'customer|call|ops|operations|support|pelanggan|telepon|operasional'), lk('Hypotheses', 'Hipotesis', 'hypothes|maybe|could be|suspect|hipotesis|mungkin|dugaan'), lk('Share early', 'Bagikan lebih awal', 'share|friday|update|early|bagikan|jumat|kabari|lebih awal')]),
          Q('su_speed', 'judgement', 'situational', ['structure'], 2,
            P('You can ship something rough in two days or polished in two weeks. How do you choose?', 'Kamu bisa merilis sesuatu yang kasar dalam dua hari atau yang rapi dalam dua minggu. Bagaimana kamu memilih?'),
            P('Matching speed to the cost of being wrong.', 'Menyesuaikan kecepatan dengan biaya jika keliru.'),
            P('Ask whether the decision is reversible and who is affected if it is wrong, ship fast to learn when it is cheap to undo, polish what touches money, safety or trust, and say which you are doing.', 'Tanyakan apakah keputusannya bisa dibatalkan dan siapa yang terdampak jika keliru, rilis cepat untuk belajar jika mudah dibatalkan, rapikan bagian yang menyangkut uang, keselamatan, atau kepercayaan, dan sampaikan mana yang kamu pilih.'),
            [lk('Reversible or not', 'Bisa dibatalkan atau tidak', 'reversib|undo|two.?way door|roll back|bisa dibatalkan|kembalikan'), lk('Who is affected', 'Siapa yang terdampak', 'customer|user|affected|trust|money|pelanggan|pengguna|terdampak|kepercayaan|uang'), lk('Learn fast', 'Belajar cepat', 'learn|test|feedback|iterate|belajar|uji|umpan balik|iterasi'), lk('Communicate the choice', 'Sampaikan pilihannya', 'tell|communicat|explain|align|sampaikan|jelaskan|selaras')])
        ]),
        S('own', 'Ownership', 'Kepemilikan', [1, 2, 2], [R('beh_not_my_job', 'ownership'), R('bh08', 'ownership')]),
        S('view', 'Your view', 'Pandanganmu', [0, 1, 1], [R('val_change_company', 'fit')]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('cl01', 'fit')])
      ],
      tips: [P('Founders listen for verbs: what you started, shipped and fixed, without being asked.', 'Founder mendengarkan kata kerja: apa yang kamu mulai, rilis, dan perbaiki, tanpa disuruh.')] },

    /* ════════ LEADERSHIP & SENIOR ════════ */
    { id: 'first-time-manager', cat: 'leadership', kind: 'competency', lvl: 'mid', persona: 'manager',
      personaTitle: P('Department head · leadership competency', 'Kepala departemen · kompetensi kepemimpinan'),
      title: P('First-time People Manager · Leadership Competency', 'Manajer Pertama Kali · Kompetensi Kepemimpinan'),
      short: P('Managing former peers, giving feedback in exact words, delegating what you are best at and an underperformer.', 'Memimpin mantan rekan sejawat, memberi umpan balik dengan kata-kata yang tepat, mendelegasikan keahlianmu, dan menangani karyawan berkinerja rendah.'),
      about: P('The first promotion into management is judged on new behaviours: delegating, giving feedback and setting expectations, rather than being the best individual contributor.', 'Promosi pertama ke posisi manajer dinilai dari perilaku baru: mendelegasikan, memberi umpan balik, dan menetapkan ekspektasi, bukan lagi menjadi kontributor individu terbaik.'),
      img: 'assets/pe/th-year1.jpg', pos: '50% 50%', aud: ['early', 'mature'],
      dims: [D('transition', 'Transition', 'Transisi', 'From peer to manager.', 'Dari rekan menjadi atasan.'), D('feedback', 'Feedback', 'Umpan balik', 'Specific, kind, clear.', 'Spesifik, santun, jelas.'), D('delegation', 'Delegation', 'Delegasi', 'Letting go to grow others.', 'Melepas agar orang lain berkembang.'), D('performance', 'Performance', 'Kinerja', 'Handling the hard conversations.', 'Menangani percakapan sulit.')],
      sections: [
        S('transition', 'Transition', 'Transisi', [1, 1, 1], [
          Q('fm_peers', 'transition', 'situational', ['structure'], 2,
            P('You have just been promoted to manage people who were your peers last week, and one of them also applied for the job. What do you do in your first two weeks?', 'Kamu baru dipromosikan untuk memimpin orang-orang yang pekan lalu masih rekan sejawatmu, dan salah satunya juga melamar posisi itu. Apa yang kamu lakukan dalam dua minggu pertama?'),
            P('Handling a delicate transition with maturity.', 'Menangani transisi yang sensitif dengan dewasa.'),
            P('One-to-ones with everyone, acknowledge the change openly, talk privately and respectfully with the other candidate, set clear expectations, and agree an early win together.', 'Lakukan pertemuan empat mata dengan semua orang, akui perubahannya secara terbuka, bicara secara pribadi dan penuh hormat dengan kandidat lain itu, tetapkan ekspektasi yang jelas, dan sepakati satu keberhasilan awal bersama.'),
            [lk('One-to-ones', 'Pertemuan empat mata', 'one.?to.?one|1:1|individual|each person|empat mata|satu per satu|masing-masing'), lk('Acknowledge the change', 'Akui perubahannya', 'acknowledg|openly|awkward|different now|akui|terbuka|canggung'), lk('The other candidate', 'Kandidat lain', 'applied|other candidate|disappoint|respect|melamar|kandidat lain|kecewa|hormat'), lk('Clear expectations', 'Ekspektasi yang jelas', 'expectation|role|standard|ekspektasi|peran|standar'), lk('An early win', 'Keberhasilan awal', 'quick win|early win|first goal|kemenangan cepat|keberhasilan awal|target pertama')]),
          Q('fm_feedback', 'feedback', 'situational', ['structure'], 2,
            P('Give me the exact words you would use to tell a team member that their reports are often late.', 'Sampaikan kata-kata persis yang akan kamu gunakan untuk memberi tahu anggota tim bahwa laporannya sering terlambat.'),
            P('Feedback that is specific and kind.', 'Umpan balik yang spesifik dan santun.'),
            P('A specific example, its impact, a question about their view, and an agreed action with a date; in the words you would actually say.', 'Satu contoh spesifik, dampaknya, pertanyaan tentang pandangan mereka, dan tindakan yang disepakati beserta tanggalnya; dengan kata-kata yang benar-benar akan kamu ucapkan.'),
            [lk('A specific example', 'Contoh spesifik', 'last (week|month|tuesday)|on \\w+day|three times|minggu lalu|bulan lalu|tiga kali|hari \\w+'), lk('The impact', 'Dampaknya', 'impact|means|affect|because|dampak|berarti|memengaruhi|karena'), lk('Ask their view', 'Tanyakan pandangannya', 'what do you think|how do you see|\\?|help me understand|menurutmu|bagaimana pandanganmu'), lk('An agreed action and date', 'Tindakan dan tanggal yang disepakati', 'agree|by (friday|monday|next)|deadline|plan|sepakat|paling lambat|tenggat|rencana')])
        ]),
        S('lead', 'Leading', 'Memimpin', [1, 2, 3], [R('ld03', 'delegation'), R('ld04', 'performance'), R('ld07', 'delegation')]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('cl04', 'transition')])
      ],
      tips: [P('For leadership stories, the result is about the team: what they achieved and how they grew.', 'Untuk kisah kepemimpinan, hasilnya tentang tim: apa yang mereka capai dan bagaimana mereka berkembang.')] },

    { id: 'gm-executive', cat: 'leadership', kind: 'panel', lvl: 'exec', persona: 'exec',
      personaTitle: P('CEO & board · executive round', 'CEO & direksi · babak eksekutif'),
      title: P('General Manager / Business Unit Head · Executive Round', 'General Manager / Kepala Unit Bisnis · Babak Eksekutif'),
      short: P('A twelve-month turnaround, defending a forecast in the boardroom, an industry threat and leading resisted change.', 'Pemulihan dalam dua belas bulan, mempertahankan proyeksi di ruang direksi, ancaman industri, dan memimpin perubahan yang ditolak.'),
      about: P('Executive rounds probe judgement under uncertainty, ownership of a P&L and how you lead leaders. Interviewers think in years and test you with scepticism.', 'Babak eksekutif menggali penilaian dalam ketidakpastian, tanggung jawab atas laba-rugi, dan caramu memimpin para pemimpin. Pewawancara berpikir dalam hitungan tahun dan mengujimu dengan sikap skeptis.'),
      img: 'assets/pe/the-inflection.jpg', pos: '50% 50%', aud: ['mature'],
      dims: [D('strategy', 'Strategy', 'Strategi', 'Choices under uncertainty.', 'Pilihan dalam ketidakpastian.'), D('pnl', 'P&L ownership', 'Tanggung jawab laba-rugi', 'Cash, cost and growth.', 'Kas, biaya, dan pertumbuhan.'), D('leadership', 'Leading leaders', 'Memimpin para pemimpin', 'The team that executes.', 'Tim yang mengeksekusi.'), D('board', 'Board presence', 'Kehadiran di depan direksi', 'Candour and command.', 'Terus terang dan berwibawa.')],
      sections: [
        S('turn', 'Turnaround', 'Pemulihan', [1, 1, 1], [
          Q('gm_turn', 'pnl', 'situational', ['structure'], 3,
            P('Your business unit has lost money for two years. The board gives you twelve months. What do you do?', 'Unit bisnismu sudah merugi dua tahun. Direksi memberimu dua belas bulan. Apa yang kamu lakukan?'),
            P('Diagnosis, cash, focus and team, in sequence.', 'Diagnosis, kas, fokus, dan tim, secara berurutan.'),
            P('Diagnose where money is lost, protect cash and cut the obvious costs quickly, focus on the profitable core and stop the rest, put the right leaders in place, and set milestones the board can track.', 'Diagnosis di mana uang hilang, amankan kas dan pangkas biaya yang jelas dengan cepat, fokus pada inti yang menguntungkan dan hentikan sisanya, tempatkan pemimpin yang tepat, dan tetapkan tonggak yang bisa dipantau direksi.'),
            [lk('Diagnose first', 'Diagnosis dulu', 'diagnos|understand|where we lose|by product|by customer|diagnosis|memahami|di mana rugi'), lk('Cash and cost', 'Kas dan biaya', 'cash|cost|working capital|kas|biaya|modal kerja'), lk('Focus and stop', 'Fokus dan hentikan', 'focus|core|stop|exit|close|fokus|inti|hentikan|keluar|tutup'), lk('The leadership team', 'Tim kepemimpinan', 'team|leader|people|talent|tim|pemimpin|orang'), lk('Milestones for the board', 'Tonggak untuk direksi', 'milestone|month|quarter|kpi|track|tonggak|bulan|kuartal|pantau')])
        ]),
        S('board', 'Boardroom', 'Ruang direksi', [1, 1, 2], [
          Q('gm_forecast', 'board', 'situational', ['structure'], 3,
            P('The board challenges your forecast as too optimistic. How do you respond in the room?', 'Direksi menilai proyeksimu terlalu optimistis. Bagaimana kamu menanggapinya di dalam ruangan?'),
            P('Composure, transparency and accountability.', 'Ketenangan, transparansi, dan akuntabilitas.'),
            P('Listen to the specific concern, show the assumptions and the evidence for each, present a downside scenario and what you would do in it, and commit to the measures you will report.', 'Dengarkan kekhawatiran spesifiknya, tunjukkan asumsi dan bukti untuk masing-masing, sajikan skenario terburuk dan apa yang akan kamu lakukan di dalamnya, dan berkomitmen pada ukuran yang akan kamu laporkan.'),
            [lk('Listen to the concern', 'Dengarkan kekhawatirannya', 'listen|which part|concern|understand|dengar|bagian mana|kekhawatiran|memahami'), lk('Assumptions and evidence', 'Asumsi dan bukti', 'assumption|evidence|driver|data|asumsi|bukti|pendorong'), lk('A downside scenario', 'Skenario terburuk', 'downside|scenario|worst|if it|skenario|terburuk|jika'), lk('Accountability', 'Akuntabilitas', 'commit|accountab|report back|own|komitmen|akuntabilitas|lapor kembali|tanggung jawab')]),
          R('val_industry_trend', 'strategy')
        ]),
        S('lead', 'Leadership', 'Kepemimpinan', [1, 1, 2], [R('ld05', 'leadership'), R('ld08', 'strategy')]),
        S('close', 'Close', 'Penutup', [1, 1, 1], [R('cl05', 'board')])
      ],
      tips: [P('Executives are hired for judgement. Name the trade-off you are making in every answer.', 'Eksekutif direkrut karena penilaiannya. Sebut trade-off yang kamu ambil di setiap jawaban.')] }
  ];

  NEW.forEach(function (p) { if (!SP.paths.some(function (x) { return x.id === p.id; })) SP.paths.push(p); });
  SP.more = { version: 1, added: NEW.length };
})();
