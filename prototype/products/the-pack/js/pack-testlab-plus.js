/**
 * THE PACK — TEST LAB · TRACKS AND FULL EXPLANATIONS (loaded by js/pack-testlab.js when the Lab opens)
 * ----------------------------------------------------------------------------------------------------
 * 1. A catalogue in the Interview Specialist's style: categories (CPNS, management trainee, internship,
 *    central-bank and regulator graduate programmes, BUMN, psychotests), a card per track and a track page
 *    that lists what the assessment usually contains and starts each part.
 * 2. New content from data/pack/testlab-plus.js: industry practice packs, knowledge sets, an SKB primer and
 *    three self-discovery inventories with a profile report.
 * 3. A full explanation for every item, old and new: why the key is right, the method, why the option the
 *    member chose is wrong (authored for new items; derived from the ranking ladder, the numbers or the
 *    item's traps for the existing bank), and the concept underneath.
 * Runs inside the Lab's own run, timer, grid and report (window.MT_TESTLAB_UI); stores inventory results
 * under tl_inv_* (synced with the account like the rest of the Lab).
 */
(function () {
  'use strict';
  if (window.MT_TESTLAB_PLUS) return;
  var SH = window.MT_SHELL, C = window.MT_TESTLAB_CORE;
  if (!SH || !C) return;
  var el = SH.el, esc = SH.esc;
  function lang() { try { return localStorage.getItem('mtLang') === 'id' ? 'id' : 'en'; } catch (e) { return 'en'; } }
  function T(en, id) { return lang() === 'id' ? id : en; }
  function P(en, id) { return { en: en, id: id }; }
  function B(p) { return p == null ? '' : typeof p === 'string' ? p : (p[lang()] || p.en || p.id || ''); }
  function letter(k) { return String.fromCharCode(65 + k); }

  /* ─── data: wait for the content file ─── */
  var D = null, ready = new Promise(function (res) {
    if (window.MT_TESTLAB_PLUS_DATA) return res(window.MT_TESTLAB_PLUS_DATA);
    var s = document.createElement('script'); s.src = '../../data/pack/testlab-plus.js';
    s.onload = function () { res(window.MT_TESTLAB_PLUS_DATA || null); }; s.onerror = function () { res(null); };
    document.head.appendChild(s);
  }).then(function (d) {
    D = d;
    if (!d) return d;
    d.items.forEach(function (it) { C.byId[it.id] = it; });
    Object.assign(C.FAMILY, {
      industri: { en: 'Industry practice', id: 'Latihan industri', icon: 'briefcase' }, bank_sentral: { en: 'Central banking', id: 'Kebanksentralan', icon: 'coins' },
      regulator_keuangan: { en: 'Financial services regulation', id: 'Regulasi jasa keuangan', icon: 'shieldTick' }, skb: { en: 'SKB primer', id: 'Bekal SKB', icon: 'doc' }
    });
    Object.assign(C.SUB, { perbankan: 'Perbankan', perbankan_sjt: 'Perbankan · SJT', fmcg: 'FMCG', fmcg_sjt: 'FMCG · SJT', konglomerasi: 'Konglomerasi', konglomerasi_sjt: 'Konglomerasi · SJT', energi_otomotif: 'Energi & otomotif', energi_otomotif_sjt: 'Energi & otomotif · SJT', teknologi: 'Teknologi', teknologi_sjt: 'Teknologi · SJT', moneter: 'Moneter', makroprudensial: 'Makroprudensial', sistem_pembayaran: 'Sistem pembayaran', nilai_tukar: 'Nilai tukar', kelembagaan: 'Kelembagaan', perlindungan_konsumen: 'Perlindungan konsumen', kesehatan_bank: 'Kesehatan bank', pasar_modal: 'Pasar modal', asn: 'ASN', pelayanan_publik: 'Pelayanan publik', integritas: 'Integritas', pemerintahan_digital: 'Pemerintahan digital' });
    return d;
  });

  /* tables in item exhibits */
  var assetBase = C.assetHtml;
  C.assetHtml = function (a) {
    if (a && a.kind === 'table') {
      var cell = function (v) { return esc(B(v)); };
      return '<div class="tlx-tab"><b>' + esc(B(a.title)) + '</b><div class="tlx-tw"><table><thead><tr>' + a.head.map(function (h) { return '<th>' + cell(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        a.rows.map(function (r) { return '<tr>' + r.map(function (v, i) { return i ? '<td>' + cell(v) + '</td>' : '<th>' + cell(v) + '</th>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' + (a.note ? '<small>' + esc(B(a.note)) + '</small>' : '') + '</div>';
    }
    return assetBase(a);
  };

  /* ═══ EXPLANATIONS ═══ */
  var CONCEPT = {
    deret_angka: P('Number series: the next term follows one rule. Test, in order, a constant difference, a difference that itself changes, a ratio, two interleaved series, then squares or cubes.', 'Deret angka: suku berikutnya mengikuti satu aturan. Uji berurutan: selisih tetap, selisih yang berubah, rasio, dua deret berselang-seling, lalu kuadrat atau kubik.'),
    deret_huruf: P('Letter series: turn letters into their alphabet positions (A = 1 … Z = 26) and solve it as a number series; watch for wrap-around after Z.', 'Deret huruf: ubah huruf menjadi urutan abjad (A = 1 … Z = 26) lalu selesaikan sebagai deret angka; perhatikan putaran setelah Z.'),
    aritmetika: P('Arithmetic: order of operations, fractions, percentages and simplifying before computing. Estimate first so you can reject options that are clearly too big or too small.', 'Aritmetika: urutan operasi, pecahan, persentase, dan menyederhanakan sebelum menghitung. Perkirakan dulu agar bisa membuang opsi yang jelas terlalu besar atau kecil.'),
    perbandingan_kuantitatif: P('Quantity comparison (P vs Q): compute or bound each side; if a variable can make either side larger, the relation cannot be determined.', 'Perbandingan kuantitatif (P vs Q): hitung atau batasi tiap sisi; jika variabel bisa membuat sisi mana pun lebih besar, hubungannya tidak dapat ditentukan.'),
    cerita: P('Word problems: translate each sentence into a quantity or equation, keep units, and check the answer against the story.', 'Soal cerita: terjemahkan tiap kalimat menjadi besaran atau persamaan, jaga satuannya, dan periksa jawaban terhadap ceritanya.'),
    tabel_grafik: P('Data interpretation: read the title, units and base before any number; growth divides by the starting value, shares divide by the total.', 'Interpretasi data: baca judul, satuan, dan basis sebelum angka; pertumbuhan dibagi nilai awal, pangsa dibagi total.'),
    silogisme: P('Syllogism: a conclusion is valid only if it must be true whenever both premises are true. Draw the sets; “some” and “not all” never become “all”.', 'Silogisme: kesimpulan sah hanya jika pasti benar setiap kali kedua premis benar. Gambar himpunannya; “sebagian” dan “tidak semua” tidak pernah menjadi “semua”.'),
    kondisional: P('Conditionals: “if P then Q” allows only modus ponens (P, so Q) and modus tollens (not Q, so not P). Affirming Q or denying P proves nothing.', 'Kondisional: “jika P maka Q” hanya mengizinkan modus ponens (P, maka Q) dan modus tollens (tidak Q, maka tidak P). Mengiyakan Q atau mengingkari P tidak membuktikan apa pun.'),
    ingkaran: P('Negation: the negation of “all are” is “some are not”; of “if P then Q” is “P and not Q”; of “P and Q” is “not P or not Q”.', 'Ingkaran: ingkaran “semua adalah” adalah “ada yang tidak”; ingkaran “jika P maka Q” adalah “P dan tidak Q”; ingkaran “P dan Q” adalah “tidak P atau tidak Q”.'),
    analitik: P('Analytical reasoning: list the fixed facts, draw a grid or line, place the most constrained element first, then test each option against every rule.', 'Penalaran analitis: catat fakta yang pasti, gambar tabel atau garis, tempatkan unsur yang paling terbatas dulu, lalu uji tiap opsi terhadap semua aturan.'),
    deret_gambar: P('Figure series: track one attribute at a time (position, rotation, count, shading, size) across the frames.', 'Deret gambar: lacak satu atribut setiap kali (posisi, rotasi, jumlah, arsiran, ukuran) di sepanjang bingkai.'),
    analogi_gambar: P('Figure analogy: find the change from the first figure to the second, then apply exactly that change to the third.', 'Analogi gambar: temukan perubahan dari gambar pertama ke kedua, lalu terapkan perubahan yang sama persis pada gambar ketiga.'),
    beda_gambar: P('Odd one out: find the rule four figures share; the answer breaks it, often by a mirror image instead of a rotation.', 'Gambar yang berbeda: temukan aturan yang dimiliki empat gambar; jawabannya melanggarnya, sering berupa cerminan alih-alih putaran.'),
    matriks: P('Figure matrix: rows and columns each follow a rule; solve the row rule, check it on the columns.', 'Matriks gambar: baris dan kolom masing-masing mengikuti aturan; selesaikan aturan baris, periksa pada kolom.'),
    spasial: P('Spatial reasoning: fold the net mentally from one fixed face; faces that are opposite in the cube can never touch.', 'Penalaran spasial: lipat jaring-jaring dalam pikiran dari satu sisi tetap; sisi yang berseberangan di kubus tidak pernah bersentuhan.'),
    sinonim: P('Synonyms: define the word in your own sentence first, then find the option that can replace it in that sentence without changing the meaning.', 'Sinonim: definisikan kata itu dalam kalimatmu sendiri dulu, lalu cari opsi yang dapat menggantikannya dalam kalimat itu tanpa mengubah makna.'),
    antonim: P('Antonyms: the opposite of the core meaning, not a related word or a weaker form.', 'Antonim: lawan dari makna inti, bukan kata yang berkaitan atau bentuk yang lebih lemah.'),
    analogi: P('Word analogy: name the relation in a sentence (“A is used for B”, “A is a kind of B”), then find the pair with the same relation in the same direction.', 'Analogi kata: rumuskan hubungannya dalam kalimat (“A dipakai untuk B”, “A adalah jenis B”), lalu cari pasangan dengan hubungan sama dan arah sama.'),
    wacana: P('Reading: answer from the text only; the main idea covers the whole passage, details are stated, inferences must follow necessarily.', 'Bacaan: jawab hanya dari teks; gagasan utama mencakup seluruh bacaan, rincian tersurat, kesimpulan harus pasti mengikuti.'),
    structure: P('Grammar: find the subject and the verb first; agreement and tense follow from them, not from the nearest noun.', 'Tata bahasa: temukan subjek dan kata kerja dulu; kesesuaian dan tenses mengikuti keduanya, bukan kata benda terdekat.'),
    reading_main_idea: P('Main idea: the statement the whole passage supports, not a detail from one sentence.', 'Gagasan utama: pernyataan yang didukung seluruh bacaan, bukan rincian dari satu kalimat.'),
    reading_referent: P('Referents: a pronoun points back to the nearest noun that fits in number and meaning.', 'Rujukan: kata ganti merujuk ke kata benda terdekat yang cocok dalam jumlah dan makna.'),
    reading_inference: P('Inference: what must be true given the text, not what could be true or what you know from outside.', 'Inferensi: apa yang pasti benar berdasarkan teks, bukan yang mungkin benar atau yang kamu ketahui dari luar.'),
    pancasila: P('Pancasila: its formulation history (1 June, 22 June, 18 August 1945), the five principles and how each applies in practice.', 'Pancasila: sejarah perumusannya (1 Juni, 22 Juni, 18 Agustus 1945), lima sila, dan penerapan masing-masing dalam praktik.'),
    uud: P('UUD 1945: the four amendments (1999 to 2002), the institutions and their powers, and citizens’ rights and duties.', 'UUD 1945: empat amandemen (1999 sampai 2002), lembaga negara dan kewenangannya, serta hak dan kewajiban warga negara.'),
    nkri: P('NKRI: the unitary state, its territory and the commitments that hold it together.', 'NKRI: negara kesatuan, wilayahnya, dan komitmen yang menyatukannya.'),
    bti: P('Bhinneka Tunggal Ika: unity in diversity in everyday public life.', 'Bhinneka Tunggal Ika: persatuan dalam keberagaman di kehidupan publik sehari-hari.'),
    nasionalisme: P('Nationalism: love of country expressed through contribution, not exclusion.', 'Nasionalisme: cinta tanah air yang diwujudkan lewat kontribusi, bukan pengucilan.'),
    integritas: P('Integrity: consistency between rules, words and actions, especially when no one is watching.', 'Integritas: konsistensi antara aturan, kata, dan tindakan, terutama saat tidak ada yang melihat.'),
    bela_negara: P('State defence: a right and duty of every citizen (UUD 1945 Pasal 27(3) and 30), mostly expressed through one’s profession.', 'Bela negara: hak dan kewajiban setiap warga negara (UUD 1945 Pasal 27(3) dan 30), sebagian besar diwujudkan melalui profesi.'),
    anti_radikalisme: P('Anti-radicalism: rejecting violence and intolerance while respecting differences and the law.', 'Anti-radikalisme: menolak kekerasan dan intoleransi sambil menghormati perbedaan dan hukum.'),
    bahasa: P('Bahasa Indonesia: standard spelling (EYD), word formation and effective sentences.', 'Bahasa Indonesia: ejaan baku (EYD), pembentukan kata, dan kalimat efektif.'),
    pelayanan_publik: P('Public service judgement: serve within your authority, solve what you can today, keep the procedure.', 'Pertimbangan pelayanan publik: layani dalam kewenanganmu, selesaikan yang bisa hari ini, jaga prosedurnya.'),
    jejaring_kerja: P('Networking: build working relationships that help the task, not personal favours.', 'Jejaring kerja: bangun hubungan kerja yang membantu tugas, bukan bantuan pribadi.'),
    sosial_budaya: P('Social and cultural adaptation: respect local customs and adapt without giving up principles.', 'Adaptasi sosial budaya: hormati adat setempat dan beradaptasi tanpa melepas prinsip.'),
    tik: P('Using technology at work: adopt tools that improve service, protect data, help others learn.', 'Pemanfaatan teknologi di tempat kerja: pakai alat yang memperbaiki layanan, lindungi data, bantu orang lain belajar.'),
    profesionalisme: P('Professionalism: quality, responsibility and keeping work and personal matters apart.', 'Profesionalisme: kualitas, tanggung jawab, dan memisahkan urusan kerja dari pribadi.'),
    amanah: P('Amanah: being trustworthy with tasks, money and information.', 'Amanah: dapat dipercaya dalam tugas, uang, dan informasi.'),
    kompeten: P('Kompeten: keep learning and deliver the best quality you can.', 'Kompeten: terus belajar dan memberi kualitas terbaik.'),
    harmonis: P('Harmonis: care for others and value differences.', 'Harmonis: peduli pada sesama dan menghargai perbedaan.'),
    loyal: P('Loyal: dedication to the organisation and the nation, not blind obedience to a person.', 'Loyal: dedikasi pada organisasi dan negara, bukan kepatuhan buta pada seseorang.'),
    adaptif: P('Adaptif: embrace change and innovate.', 'Adaptif: menyambut perubahan dan berinovasi.'),
    kolaboratif: P('Kolaboratif: build cooperation that creates value together.', 'Kolaboratif: membangun kerja sama yang menciptakan nilai bersama.'),
    industri: P('Online assessments by employers combine data interpretation (read the exhibit, compute exactly) with situational judgement (pick the response that solves the problem within your role and the rules).', 'Asesmen daring pemberi kerja menggabungkan interpretasi data (baca eksibit, hitung dengan tepat) dan penilaian situasional (pilih respons yang menyelesaikan masalah dalam peran dan aturanmu).'),
    bank_sentral: P('Central banking: the policy rate, liquidity and macroprudential tools aim at price, financial-system and payment-system stability; fiscal policy (taxes and spending) belongs to the government.', 'Kebanksentralan: suku bunga kebijakan, likuiditas, dan instrumen makroprudensial menyasar stabilitas harga, sistem keuangan, dan sistem pembayaran; kebijakan fiskal (pajak dan belanja) milik pemerintah.'),
    regulator_keuangan: P('Financial regulation: licensing, supervision of soundness (capital, liquidity, risk) and consumer protection; each institution has its own mandate.', 'Regulasi keuangan: perizinan, pengawasan kesehatan (modal, likuiditas, risiko), dan perlindungan konsumen; tiap lembaga punya mandatnya sendiri.'),
    skb: P('The civil-service framework: ASN law, core values, public-service standards, integrity rules and digital government. SKB itself tests the field competence of the position.', 'Kerangka ASN: undang-undang ASN, nilai dasar, standar pelayanan publik, aturan integritas, dan pemerintahan digital. SKB sendiri menguji kompetensi bidang jabatan.')
  };
  var TRAP = {
    rumusan_lama: P('an outdated formulation (before amendment or revision)', 'rumusan lama (sebelum amandemen atau revisi)'), lembaga_tertukar: P('institutions swapped', 'lembaga yang tertukar'), angka_mirip: P('a similar number or date', 'angka atau tanggal yang mirip'),
    opsi_terbaik_kedua: P('the second-best response', 'respons terbaik kedua'), cermin_vs_putaran: P('a mirror image instead of a rotation', 'cerminan alih-alih putaran'), basis: P('the wrong base for a percentage', 'basis persentase yang salah'), satuan: P('a unit not converted', 'satuan yang tidak dikonversi'),
    offOne: P('a value off by one step', 'nilai yang meleset satu langkah'), langkah_terlewat: P('a skipped step', 'langkah yang terlewat'), heroik_di_luar_kewenangan: P('a heroic act outside your authority', 'tindakan heroik di luar kewenangan'), lastDiff: P('repeating the last difference', 'mengulang selisih terakhir'),
    lane: P('mixing up the two interleaved series', 'mencampur dua deret berselang-seling'), uji_satu_nilai: P('testing only one value', 'menguji hanya satu nilai'), tanda: P('a sign error', 'kesalahan tanda'), balik_arah: P('a reversed conclusion', 'kesimpulan terbalik'),
    perluasan_sebagian: P('turning “some” into “all”', 'mengubah “sebagian” menjadi “semua”'), suku_tengah: P('an undistributed middle term', 'suku tengah yang tidak terdistribusi'), loyal_buta: P('blind loyalty instead of loyalty to rules', 'loyalitas buta alih-alih setia pada aturan'),
    mengiyakan_akibat: P('affirming the consequent', 'mengiyakan akibat'), mengingkari_sebab: P('denying the antecedent', 'mengingkari sebab'), langkah_sebelumnya: P('the value one step earlier', 'nilai satu langkah sebelumnya'), perubahan_sebagian: P('applying only part of the change', 'menerapkan sebagian perubahan saja'),
    antonim_sebagai_sinonim: P('an antonym offered as a synonym', 'antonim yang ditawarkan sebagai sinonim'), mirip_bunyi: P('a word that only sounds similar', 'kata yang hanya mirip bunyinya'), sinonim_sebagai_antonim: P('a synonym offered as an antonym', 'sinonim yang ditawarkan sebagai antonim'),
    hubungan_lain: P('a different relation', 'hubungan yang berbeda'), arah_terbalik: P('the right relation in the wrong direction', 'hubungan yang benar dengan arah terbalik'), lawan_ekstrem: P('an extreme opposite', 'lawan yang ekstrem'), negasi_ganda: P('a double negation', 'negasi ganda'),
    satu_susunan: P('only one possible arrangement considered', 'hanya satu susunan yang dipertimbangkan'), pasti_vs_mungkin: P('“could be true” taken as “must be true”', '“mungkin benar” dianggap “pasti benar”'), aturan_sebagian: P('following only part of the rule', 'mengikuti sebagian aturan saja'),
    salin_tetangga: P('copying a neighbouring cell', 'menyalin sel tetangga'), nearest_noun_agreement: P('agreeing with the nearest noun instead of the subject', 'menyesuaikan dengan kata benda terdekat, bukan subjek'), tense_marker_ignored: P('ignoring the time marker', 'mengabaikan penanda waktu'),
    outside_knowledge: P('outside knowledge instead of the text', 'pengetahuan luar alih-alih teks'), keyword_match: P('a keyword match without the meaning', 'kecocokan kata kunci tanpa makna'), pertanyaan_salah_baca: P('a misread question', 'pertanyaan yang salah dibaca'), pengetahuan_luar: P('outside knowledge instead of the text', 'pengetahuan luar alih-alih teks'),
    kata_kunci_menyesatkan: P('a misleading keyword', 'kata kunci yang menyesatkan'), ratio: P('a ratio applied instead of a difference', 'rasio diterapkan alih-alih selisih'), putaran_180: P('a 180-degree turn', 'putaran 180 derajat'), sign: P('a sign error', 'kesalahan tanda'), sisi_bersebelahan: P('faces that cannot be adjacent', 'sisi yang tidak mungkin bersebelahan')
  };
  var LADDER = {
    4: P('scores 4 of 5: a good response, but partial or passive; the best option solves more of the problem within your authority.', 'bernilai 4 dari 5: respons yang baik, tetapi sebagian atau pasif; opsi terbaik menyelesaikan lebih banyak masalah dalam kewenanganmu.'),
    3: P('scores 3 of 5: it defers or hands the problem to someone else without solving it.', 'bernilai 3 dari 5: menunda atau menyerahkan masalah kepada orang lain tanpa menyelesaikannya.'),
    2: P('scores 2 of 5: it avoids the problem.', 'bernilai 2 dari 5: menghindari masalah.'),
    1: P('scores 1 of 5: it makes things worse or breaks a rule.', 'bernilai 1 dari 5: memperburuk keadaan atau melanggar aturan.')
  };
  function nums(s) { return (String(s).match(/-?\d+(?:[.,]\d+)*/g) || []).map(function (x) { return parseFloat(x.replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')); }); }
  function numericWhy(it, ans) {
    var o = B(it.options[ans]), k = B(it.options[it.answer]);
    if (!/^\s*-?[\d.,\s/]+\s*$/.test(o) || !/^\s*-?[\d.,\s/]+\s*$/.test(k)) return null;
    var c = nums(o)[0], key = nums(k)[0]; if (c == null || key == null) return null;
    var stemN = nums(B(it.stem) + ' ' + (it.passage ? B(it.passage) : ''));
    if (Math.abs(c - key) === 1) return T('Your answer is one away from the key: usually a slip in the last step of the calculation or the pattern.', 'Jawabanmu selisih satu dari kunci: biasanya terpeleset di langkah terakhir hitungan atau pola.');
    if (key && (Math.abs(c / key - 10) < 1e-9 || Math.abs(c / key - 0.1) < 1e-9)) return T('Your answer is the key with the decimal point in the wrong place.', 'Jawabanmu adalah kunci dengan letak koma desimal yang salah.');
    if (c === -key) return T('Your answer has the right size but the wrong sign.', 'Besaran jawabanmu benar tetapi tandanya salah.');
    if (stemN.indexOf(c) >= 0) return T('Your answer already appears in the question: it is one of the given values, not the result.', 'Jawabanmu sudah muncul di soal: itu salah satu nilai yang diberikan, bukan hasilnya.');
    if (it.subtype === 'deret_angka' || it.subtype === 'deret_huruf') return T('Your answer continues a different pattern from the one in the series: write the differences between the terms and check them on every pair.', 'Jawabanmu melanjutkan pola yang berbeda dari deret: tulis selisih antarsuku dan periksa pada setiap pasangan.');
    return null;
  }
  function whyEl(it, ans) {
    var box = el('div', 'tlx-why');
    var ranked = it.format === 'ranked5', ok = ranked ? it.weights[ans] === 5 : ans === it.answer;
    var keyIdx = ranked ? it.weights.indexOf(5) : it.answer, x = it.explanation || {};
    var row = function (title, html, cls) { var d = el('div', 'tlx-wr' + (cls ? ' ' + cls : '')); d.innerHTML = '<span>' + esc(title) + '</span><div>' + html + '</div>'; box.appendChild(d); };
    /* 1 · why the key is right */
    var kt = it.options[keyIdx] && it.options[keyIdx].fig ? T('the figure marked ', 'gambar bertanda ') + letter(keyIdx) : '“' + esc(B(it.options[keyIdx])) + '”';
    row(T('Why the key is right', 'Mengapa kuncinya benar'), '<b>' + letter(keyIdx) + '</b> · ' + kt + (it.why ? ' · ' + esc(B(it.why[keyIdx])) : x.pola ? ' · ' + esc(B(x.pola)) : ''), 'ok');
    /* 2 · why your answer is not the key */
    if (ans != null && !ok) {
      var w = null;
      if (it.why) w = esc(B(it.why[ans]));
      else if (ranked) w = esc(T('Your option ', 'Opsimu ') + letter(ans) + ' ' + B(LADDER[it.weights[ans]] || LADDER[3]));
      else {
        var nw = numericWhy(it, ans);
        var traps = (it.trap_tags || []).map(function (t) { return TRAP[t] ? B(TRAP[t]) : null; }).filter(Boolean);
        w = (nw ? esc(nw) + ' ' : '') + (traps.length ? esc(T('The wrong options in this item are built on ', 'Opsi yang salah di soal ini dibangun dari ') + traps.join('; ') + '.') : '') + (x.jebakan ? ' <em>' + esc(T('In this item:', 'Di soal ini:')) + '</em> ' + esc(B(x.jebakan)) : '');
        if (!nw && !traps.length && !x.jebakan) w = esc(T('Test your option against the rule above: it breaks it at one step.', 'Uji opsimu terhadap aturan di atas: opsimu melanggarnya di satu langkah.'));
      }
      row(T('Why ', 'Mengapa ') + letter(ans) + T(' is not the answer', ' bukan jawabannya'), w, 'bad');
    }
    /* 3 · method */
    var meth = [x.langkah, x.cepat].filter(Boolean).map(function (v) { return esc(B(v)); }).join(' <em>' + esc(T('Faster:', 'Lebih cepat:')) + '</em> ');
    if (meth) row(T('Method', 'Cara mengerjakan'), meth);
    /* 4 · concept */
    var con = CONCEPT[it.subtype] || CONCEPT[it.family];
    if (con) row(T('The concept', 'Konsepnya'), esc(B(con)));
    /* every option, for new items */
    if (it.why) {
      var det = el('details', 'tlx-all'); det.appendChild(el('summary', null, esc(T('Every option explained', 'Penjelasan setiap opsi'))));
      it.options.forEach(function (o, k) { var r = el('div', 'tlx-o' + (k === keyIdx ? ' key' : '')); r.innerHTML = '<i>' + letter(k) + (ranked ? ' · ' + it.weights[k] : '') + '</i><b>' + esc(B(o)) + '</b><span>' + esc(B(it.why[k])) + '</span>'; det.appendChild(r); });
      box.appendChild(det);
    }
    if (it.verify) box.appendChild(el('div', 'tlx-wr ver', '<span>' + esc(T('Check the source', 'Periksa sumbernya')) + '</span><div>' + esc(B(it.verify)) + '</div>'));
    return box;
  }

  /* ═══ CATALOGUE ═══ */
  var CATS = [
    ['all', P('All tracks', 'Semua jalur'), 'layers'], ['cpns', P('CPNS', 'CPNS'), 'flag'], ['mt', P('Management Trainee', 'Management Trainee'), 'briefcase'], ['intern', P('Internship', 'Magang'), 'graduate'],
    ['bi', P('Central bank (PCPM)', 'Bank sentral (PCPM)'), 'coins'], ['ojk', P('Financial regulator (PCAM)', 'Regulator keuangan (PCAM)'), 'shieldTick'], ['bumn', P('BUMN', 'BUMN'), 'star'], ['psy', P('Psychotests & more', 'Psikotes & lainnya'), 'brain']
  ];
  function pre(p, label, hint, icon) { return { kind: 'preset', p: p, label: label, hint: hint, icon: icon || 'stopwatch' }; }
  function plus(f, label, hint, opts) { return Object.assign({ kind: 'plus', f: f, label: label, hint: hint, icon: 'checkSq' }, opts || {}); }
  function inv(k, hint) { return { kind: 'inv', k: k, hint: hint, icon: k === 'personality' ? 'smile' : k === 'interest' ? 'compass' : 'people' }; }
  var NOTE_FMT = P('Formats, item counts and timing change between cycles and employers. Always read the official announcement; these are Metanoia practice forms, not anyone’s official test.', 'Format, jumlah soal, dan waktu berubah antarperiode dan antarpemberi kerja. Selalu baca pengumuman resmi; ini formulir latihan Metanoia, bukan tes resmi siapa pun.');
  var TRACKS = [
    { id: 'cpns-skd', cat: 'cpns', img: 'assets/bg/gauntlet/new-gate-02-screening.jpg', title: P('CPNS · SKD full simulation', 'CPNS · Simulasi penuh SKD'), short: P('TWK, TIU and TKP in one 110-item CAT-style run with the current thresholds.', 'TWK, TIU, dan TKP dalam satu putaran 110 soal bergaya CAT dengan ambang terbaru.'),
      about: P('The basic competence test (SKD) every applicant sits: national insight (TWK), general intelligence (TIU) and personal characteristics (TKP), on a computer with a single timer. Practise the full form, then each section.', 'Seleksi kompetensi dasar (SKD) yang diikuti semua pelamar: wawasan kebangsaan (TWK), intelegensia umum (TIU), dan karakteristik pribadi (TKP), di komputer dengan satu pengatur waktu. Latih formulir penuh, lalu tiap bagian.'),
      parts: [pre('cat:skd110', P('SKD-110 · 100 min · auto-submit', 'SKD-110 · 100 mnt · kirim otomatis'), P('The full simulation with thresholds by formation', 'Simulasi penuh dengan ambang per formasi'), 'laptop'), pre('cat:walkthrough', P('Walkthrough · no timer', 'Telusur · tanpa waktu'), P('Learn the grid, the doubt flag and the submit flow', 'Pelajari kisi, tanda ragu, dan alur kirim'), 'eye'), pre('section:twk', P('TWK section · 30', 'Bagian TWK · 30'), P('Pancasila, UUD 1945, NKRI, integrity, state defence', 'Pancasila, UUD 1945, NKRI, integritas, bela negara')), pre('section:tiu', P('TIU section · 35', 'Bagian TIU · 35'), P('Verbal, numerical and reasoning', 'Verbal, numerik, dan penalaran')), pre('section:tkp', P('TKP section · 45', 'Bagian TKP · 45'), P('Judgement, scored 1 to 5 per option', 'Pertimbangan, bernilai 1 sampai 5 per opsi'))],
      tips: [P('TKP has no wrong answer, only better ones: learn the ladder and never leave an item blank.', 'TKP tidak punya jawaban salah, hanya yang lebih baik: pelajari tangganya dan jangan biarkan soal kosong.')] },
    { id: 'cpns-twk', cat: 'cpns', img: 'assets/pe/th-books.jpg', title: P('CPNS · TWK · national insight', 'CPNS · TWK · wawasan kebangsaan'), short: P('Drill each TWK topic with explanations, then sit the timed section.', 'Latih tiap topik TWK dengan pembahasan, lalu kerjakan bagian berbatas waktu.'),
      about: P('Thirty items on Pancasila, the constitution, the unitary state, Bhinneka Tunggal Ika, nationalism, integrity, state defence, anti-radicalism and Bahasa Indonesia. Most misses are swapped dates and institutions: the explanations show both.', 'Tiga puluh soal tentang Pancasila, konstitusi, NKRI, Bhinneka Tunggal Ika, nasionalisme, integritas, bela negara, anti-radikalisme, dan Bahasa Indonesia. Sebagian besar kesalahan berupa tanggal dan lembaga yang tertukar: pembahasannya menunjukkan keduanya.'),
      parts: ['pancasila', 'uud', 'nkri', 'integritas', 'bela_negara', 'bahasa'].map(function (s) { return pre('drill:twk/' + s, P('Drill · ' + C.SUB[s], 'Latihan · ' + C.SUB[s]), P('Instant explanation after each item', 'Pembahasan langsung setelah tiap soal'), 'pen'); }).concat([pre('section:twk', P('TWK section · 30 items', 'Bagian TWK · 30 soal'), P('Timed, end feedback', 'Berbatas waktu, pembahasan di akhir'))]) },
    { id: 'cpns-tiu', cat: 'cpns', img: 'assets/pe/th-data.jpg', title: P('CPNS · TIU · general intelligence', 'CPNS · TIU · intelegensia umum'), short: P('Verbal, numerical and logical reasoning, figural included, as drills and timed sets.', 'Penalaran verbal, numerik, dan logis, termasuk figural, sebagai latihan dan set berbatas waktu.'),
      about: P('TIU rewards speed with accuracy. Drill the sub-types the weakness map marks red, then train the 72-second rhythm in timed sets.', 'TIU menghargai kecepatan dengan ketepatan. Latih subtipe yang ditandai merah di peta kelemahan, lalu latih ritme 72 detik di set berbatas waktu.'),
      parts: [pre('timed:verbal', P('Verbal · 20', 'Verbal · 20')), pre('timed:numerik', P('Numerical · 20', 'Numerik · 20')), pre('timed:penalaran', P('Logical reasoning · 12', 'Penalaran logis · 12')), pre('timed:figural', P('Figural · 12', 'Figural · 12')), pre('section:tiu', P('TIU section · 35', 'Bagian TIU · 35'), P('The SKD section format', 'Format bagian SKD'))] },
    { id: 'cpns-tkp', cat: 'cpns', img: 'assets/pe/ps-presence.jpg', title: P('CPNS · TKP · personal characteristics', 'CPNS · TKP · karakteristik pribadi'), short: P('Judgement items scored 1 to 5, the “4 or 5?” drill and the timed section.', 'Soal pertimbangan bernilai 1 sampai 5, latihan “4 atau 5?”, dan bagian berbatas waktu.'),
      about: P('Six dimensions: public service, networking, social and cultural adaptation, technology, professionalism and anti-radicalism. Every option scores; the ladder in each explanation shows why.', 'Enam dimensi: pelayanan publik, jejaring kerja, sosial budaya, TIK, profesionalisme, dan anti-radikalisme. Setiap opsi bernilai; tangga di tiap pembahasan menunjukkan alasannya.'),
      parts: [pre('drill:tkp/pelayanan_publik', P('Drill · public service', 'Latihan · pelayanan publik'), null, 'pen'), pre('drill:tkp/profesionalisme', P('Drill · professionalism', 'Latihan · profesionalisme'), null, 'pen'), pre('tkp-45', P('“4 or 5?” drill', 'Latihan “4 atau 5?”'), P('Only the two best options: train the final choice', 'Hanya dua opsi terbaik: latih pilihan akhir'), 'balance'), pre('section:tkp', P('TKP section · 45', 'Bagian TKP · 45'))] },
    { id: 'cpns-skb', cat: 'cpns', img: 'assets/pe/ed-requirements.jpg', title: P('CPNS · SKB · field competence', 'CPNS · SKB · kompetensi bidang'), short: P('What SKB tests, how to prepare for your position, and a primer on the civil-service framework.', 'Apa yang diuji SKB, cara bersiap untuk jabatanmu, dan bekal tentang kerangka ASN.'),
      about: P('After SKD, the field competence selection (SKB) tests what your specific position needs; its materials and methods (CAT, interview, practical test, psychotest) are set by each agency. Prepare from your agency’s announcement and the job description; the primer below covers the civil-service framework every position shares.', 'Setelah SKD, seleksi kompetensi bidang (SKB) menguji kebutuhan jabatanmu secara spesifik; materi dan metodenya (CAT, wawancara, tes praktik, psikotes) ditetapkan tiap instansi. Bersiaplah dari pengumuman instansi dan uraian jabatanmu; bekal di bawah mencakup kerangka ASN yang berlaku untuk semua jabatan.'),
      parts: [plus('skb', P('SKB primer · civil-service framework', 'Bekal SKB · kerangka ASN'), P('Six items with every option explained', 'Enam soal dengan setiap opsi dijelaskan')), inv('personality', P('Many agencies add a psychotest: know your profile', 'Banyak instansi menambah psikotes: kenali profilmu'))],
      tips: [P('List the technical topics in your position’s job description and build a one-page summary for each: SKB rewards depth in your own field.', 'Daftar topik teknis di uraian jabatanmu dan buat ringkasan satu halaman untuk masing-masing: SKB menghargai kedalaman di bidangmu sendiri.')] },
    { id: 'mt-personality', cat: 'mt', img: 'assets/pe/th-compass.jpg', title: P('Personality Discovery', 'Personality Discovery'), short: P('Thirty statements, a five-trait profile and what assessors read into it.', 'Tiga puluh pernyataan, profil lima sifat, dan cara asesor membacanya.'),
      about: P('Most management-trainee online assessments include a personality questionnaire. There are no right answers, but there are consistent ones: see your profile and how it is used before the real test.', 'Sebagian besar asesmen daring management trainee memuat kuesioner kepribadian. Tidak ada jawaban benar, tetapi ada jawaban yang konsisten: lihat profilmu dan cara pemakaiannya sebelum tes sungguhan.'), parts: [inv('personality')] },
    { id: 'mt-interest', cat: 'mt', img: 'assets/pe/strategic-target-list.jpg', title: P('Work Interest Discovery', 'Work Interest Discovery'), short: P('Thirty activities, your top three interest areas and the roles that match.', 'Tiga puluh aktivitas, tiga area minat teratas, dan peran yang cocok.'),
      about: P('Interest inventories help programmes place trainees in rotations. Know your profile so you can explain your preferred track convincingly.', 'Inventori minat membantu program menempatkan trainee di rotasi. Kenali profilmu agar bisa menjelaskan jalur pilihanmu dengan meyakinkan.'), parts: [inv('interest')] },
    { id: 'mt-culture', cat: 'mt', img: 'assets/pe/ed-people.jpg', title: P('Work Culture Discovery', 'Work Culture Discovery'), short: P('Twenty-four statements, the cultures you thrive in, and questions to ask employers.', 'Dua puluh empat pernyataan, budaya tempat kamu berkembang, dan pertanyaan untuk pemberi kerja.'),
      about: P('Culture-fit questionnaires compare what you value with how the company works. Use your profile to target employers and to ask sharper questions.', 'Kuesioner kecocokan budaya membandingkan apa yang kamu hargai dengan cara perusahaan bekerja. Gunakan profilmu untuk memilih pemberi kerja dan mengajukan pertanyaan yang lebih tajam.'), parts: [inv('culture')] },
    { id: 'mt-reasoning', cat: 'mt', img: 'assets/pe/th-mapread.jpg', title: P('Verbal, numerical & logical reasoning', 'Penalaran verbal, numerik & logis'), short: P('The aptitude core of every online assessment, timed.', 'Inti bakat dari setiap asesmen daring, berbatas waktu.'),
      about: P('Online aptitude tests measure verbal, numerical and logical reasoning under time. The Lab’s items are in Bahasa Indonesia; the reasoning is the same in any language.', 'Tes bakat daring mengukur penalaran verbal, numerik, dan logis di bawah tekanan waktu. Soal Lab dalam Bahasa Indonesia; penalarannya sama dalam bahasa apa pun.'),
      parts: [pre('timed:verbal', P('Verbal reasoning · 20', 'Penalaran verbal · 20')), pre('timed:numerik', P('Numerical reasoning · 20', 'Penalaran numerik · 20')), pre('timed:penalaran', P('Logical reasoning · 12', 'Penalaran logis · 12')), pre('timed:figural', P('Abstract reasoning · 12', 'Penalaran abstrak · 12')), pre('timed:english20', P('English · 20', 'Bahasa Inggris · 20'))] },
    { id: 'mt-banking', cat: 'mt', ind: 1, img: 'assets/pe/ed-pay.jpg', title: P('Banking & financial services', 'Perbankan & jasa keuangan'), short: P('Loan-book data, NPL ratios and two integrity judgements.', 'Data portofolio kredit, rasio NPL, dan dua penilaian integritas.'),
      about: P('Bank trainee assessments mix numerical reasoning on financial tables with situational judgement on integrity and customers.', 'Asesmen trainee bank menggabungkan penalaran numerik pada tabel keuangan dengan penilaian situasional tentang integritas dan nasabah.'), parts: [plus('industri:perbankan', P('Banking pack · 6 items', 'Paket perbankan · 6 soal'), P('Four data questions and two judgements', 'Empat soal data dan dua penilaian'), { both: true })] },
    { id: 'mt-fmcg', cat: 'mt', ind: 1, img: 'assets/pe/th-commercial.jpg', title: P('FMCG & consumer goods', 'FMCG & barang konsumsi'), short: P('Brand sales by quarter, promotion return and two field judgements.', 'Penjualan merek per kuartal, imbal hasil promosi, dan dua penilaian lapangan.'),
      about: P('FMCG assessments test commercial numbers and judgement in the field: stock, promotions and customers.', 'Asesmen FMCG menguji angka komersial dan penilaian di lapangan: stok, promosi, dan pelanggan.'), parts: [plus('industri:fmcg', P('FMCG pack · 6 items', 'Paket FMCG · 6 soal'), P('Four data questions and two judgements', 'Empat soal data dan dua penilaian'), { both: true })] },
    { id: 'mt-conglomerate', cat: 'mt', ind: 1, img: 'assets/pe/ed-board.jpg', title: P('Conglomerates', 'Konglomerasi'), short: P('Division margins and profit shares, plus rotation judgements.', 'Margin dan pangsa laba divisi, ditambah penilaian rotasi.'),
      about: P('Group trainee programmes rotate across divisions; their tests read multi-division results and judgement in new teams.', 'Program trainee grup merotasi lintas divisi; tesnya membaca hasil multidivisi dan penilaian di tim baru.'), parts: [plus('industri:konglomerasi', P('Conglomerate pack · 6 items', 'Paket konglomerasi · 6 soal'), P('Four data questions and two judgements', 'Empat soal data dan dua penilaian'), { both: true })] },
    { id: 'mt-energy', cat: 'mt', ind: 1, img: 'assets/pe/th-trail.jpg', title: P('Energy & automotive', 'Energi & otomotif'), short: P('Production, defect rates and energy use, plus safety judgements.', 'Produksi, tingkat cacat, dan pemakaian energi, ditambah penilaian keselamatan.'),
      about: P('Industrial trainee assessments test operational numbers and a safety-first attitude.', 'Asesmen trainee industri menguji angka operasional dan sikap keselamatan nomor satu.'), parts: [plus('industri:energi_otomotif', P('Energy & automotive pack · 6 items', 'Paket energi & otomotif · 6 soal'), P('Four data questions and two judgements', 'Empat soal data dan dua penilaian'), { both: true })] },
    { id: 'mt-tech', cat: 'mt', ind: 1, img: 'assets/pe/ed-startup.jpg', title: P('Technology & digital economy', 'Teknologi & ekonomi digital'), short: P('A product funnel, revenue drivers and two judgements on launches and data.', 'Corong produk, pendorong pendapatan, dan dua penilaian tentang peluncuran dan data.'),
      about: P('Tech and e-commerce assessments test funnel analytics, revenue arithmetic and judgement on risk and data privacy.', 'Asesmen teknologi dan e-commerce menguji analitik corong, hitungan pendapatan, dan penilaian tentang risiko dan privasi data.'), parts: [plus('industri:teknologi', P('Tech pack · 6 items', 'Paket teknologi · 6 soal'), P('Four data questions and two judgements', 'Empat soal data dan dua penilaian'), { both: true })] },
    { id: 'intern-oa', cat: 'intern', img: 'assets/pe/ed-study.jpg', title: P('Internship online assessment', 'Asesmen daring magang'), short: P('A short mixed aptitude set and a personality profile, as most internship screens use.', 'Set bakat campuran singkat dan profil kepribadian, seperti yang dipakai sebagian besar seleksi magang.'),
      about: P('Internship screens are shorter: a few minutes each of verbal, numerical and logical items, sometimes a personality questionnaire.', 'Seleksi magang lebih singkat: beberapa menit masing-masing untuk soal verbal, numerik, dan logis, kadang ditambah kuesioner kepribadian.'),
      parts: [{ kind: 'mix', label: P('Mixed aptitude · 18 items · 15 min', 'Bakat campuran · 18 soal · 15 mnt'), hint: P('Six verbal, six numerical, six logical', 'Enam verbal, enam numerik, enam logis'), icon: 'stopwatch', mix: { verbal: 6, numerik: 6, penalaran: 6 }, secs: 900 }, inv('personality'), pre('diagnostic:mixed40', P('Full diagnostic · 40', 'Diagnostik lengkap · 40'), P('Untimed; draws your weakness map', 'Tanpa waktu; menggambar peta kelemahanmu'), 'target')] },
    { id: 'bi-pcpm', cat: 'bi', img: 'assets/pe/ed-abroad-map.jpg', title: P('Central bank graduate programme (PCPM)', 'Program lulusan bank sentral (PCPM)'), short: P('Aptitude, English, central-banking knowledge and a psychotest rhythm, in one plan.', 'Bakat, Bahasa Inggris, pengetahuan kebanksentralan, dan ritme psikotes, dalam satu rencana.'),
      about: P('Central-bank graduate programmes such as Indonesia’s PCPM are publicly described as selecting through stages that include aptitude and academic potential tests, English, psychological assessment, group discussion, interviews and a health check. This track practises the tested parts; it is independent and not affiliated with any central bank.', 'Program lulusan bank sentral seperti PCPM di Indonesia secara publik digambarkan menyeleksi melalui tahap yang mencakup tes potensi akademik, Bahasa Inggris, asesmen psikologi, diskusi kelompok, wawancara, dan pemeriksaan kesehatan. Jalur ini melatih bagian yang diujikan; independen dan tidak berafiliasi dengan bank sentral mana pun.'),
      parts: [pre('mock:tpa60', P('Academic potential · TPA-60', 'Potensi akademik · TPA-60'), P('60 items · 45 min', '60 soal · 45 mnt'), 'checkSq'), pre('timed:english20', P('English · 20', 'Bahasa Inggris · 20')), plus('bank_sentral', P('Central-banking knowledge · 8', 'Pengetahuan kebanksentralan · 8'), P('Monetary policy, payments, exchange rates, institutions', 'Kebijakan moneter, pembayaran, nilai tukar, kelembagaan')), pre('kraepelin', P('Kraepelin-style rhythm', 'Ritme gaya Kraepelin'), P('Speed and consistency', 'Kecepatan dan konsistensi'), 'zap'), inv('personality')],
      tips: [P('Read the latest monetary policy statement before the interview: be ready to explain one decision in plain words.', 'Baca pernyataan kebijakan moneter terbaru sebelum wawancara: bersiaplah menjelaskan satu keputusan dengan bahasa sederhana.')] },
    { id: 'ojk-pcam', cat: 'ojk', img: 'assets/pe/ps-compass.jpg', title: P('Financial regulator graduate programme (PCAM)', 'Program lulusan regulator keuangan (PCAM)'), short: P('Aptitude, English, financial-regulation knowledge and your personality profile.', 'Bakat, Bahasa Inggris, pengetahuan regulasi keuangan, dan profil kepribadianmu.'),
      about: P('Financial-regulator graduate programmes such as Indonesia’s PCAM (formerly PCS) are publicly described as selecting through administrative screening, academic potential and English tests, psychological assessment, interviews and a health check. This track practises the tested parts; it is independent and not affiliated with any regulator.', 'Program lulusan regulator keuangan seperti PCAM (sebelumnya PCS) di Indonesia secara publik digambarkan menyeleksi melalui seleksi administrasi, tes potensi akademik dan Bahasa Inggris, asesmen psikologi, wawancara, dan pemeriksaan kesehatan. Jalur ini melatih bagian yang diujikan; independen dan tidak berafiliasi dengan regulator mana pun.'),
      parts: [pre('mock:tpa60', P('Academic potential · TPA-60', 'Potensi akademik · TPA-60'), P('60 items · 45 min', '60 soal · 45 mnt'), 'checkSq'), pre('timed:english20', P('English · 20', 'Bahasa Inggris · 20')), plus('regulator_keuangan', P('Financial-regulation knowledge · 6', 'Pengetahuan regulasi keuangan · 6'), P('Supervision, bank soundness, consumer protection', 'Pengawasan, kesehatan bank, perlindungan konsumen')), inv('personality'), inv('culture')],
      tips: [P('Know the difference between the central bank, the financial services authority and the deposit insurer: it is the most common interview opener.', 'Pahami perbedaan bank sentral, otoritas jasa keuangan, dan lembaga penjamin simpanan: ini pembuka wawancara yang paling umum.')] },
    { id: 'bumn-rbb', cat: 'bumn', img: 'assets/bg/gauntlet/new-gate-06-final-interview.jpg', title: P('BUMN joint recruitment', 'Rekrutmen Bersama BUMN'), short: P('Basic competence, AKHLAK core values and English, as a full practice form.', 'Tes kompetensi dasar, nilai inti AKHLAK, dan Bahasa Inggris, sebagai formulir latihan penuh.'),
      about: P('The joint recruitment of state-owned enterprises combines a basic competence test, a core-values (AKHLAK) test and English, with learning agility in some cycles. Counts change by cycle.', 'Rekrutmen bersama BUMN menggabungkan tes kompetensi dasar, tes nilai inti (AKHLAK), dan Bahasa Inggris, dengan learning agility di sebagian periode. Jumlah soal berubah tiap periode.'),
      parts: [pre('mock:bumn-t1', P('BUMN-T1 · TKD 60 then AKHLAK 30', 'BUMN-T1 · TKD 60 lalu AKHLAK 30'), P('Two parts with a break', 'Dua bagian dengan jeda'), 'checkSq'), pre('timed:tkd40', P('TKD timed set · 40', 'Set TKD · 40')), pre('akhlak-45', P('AKHLAK “4 or 5?” drill', 'Latihan AKHLAK “4 atau 5?”'), null, 'balance'), pre('timed:english20', P('English · 20', 'Bahasa Inggris · 20')), pre('mirror', P('Consistency mirror', 'Cermin konsistensi'), P('Six value pairs', 'Enam pasangan nilai'), 'balance')] },
    { id: 'psy', cat: 'psy', img: 'assets/pe/th-judgement.jpg', title: P('Psychotests & aptitude', 'Psikotes & bakat'), short: P('Kraepelin-style rhythm, figural reasoning, a full TPA and the consistency mirror.', 'Ritme gaya Kraepelin, penalaran figural, TPA lengkap, dan cermin konsistensi.'),
      about: P('Classic psychotests used across employers: speed and consistency (Kraepelin-style), abstract reasoning and academic potential.', 'Psikotes klasik yang dipakai banyak pemberi kerja: kecepatan dan konsistensi (gaya Kraepelin), penalaran abstrak, dan potensi akademik.'),
      parts: [pre('kraepelin', P('Kraepelin-style simulator', 'Simulator gaya Kraepelin'), P('Rhythm and work curve', 'Ritme dan kurva kerja'), 'zap'), pre('timed:figural', P('Figural · 12', 'Figural · 12')), pre('mock:tpa60', P('TPA-60', 'TPA-60'), P('60 items · 45 min', '60 soal · 45 mnt'), 'checkSq'), pre('mirror', P('Consistency mirror', 'Cermin konsistensi'), null, 'balance'), inv('personality')] }
  ];
  function partsOf(f) {
    if (!D) return [];
    var bits = f.split(':');
    return D.items.filter(function (it) { return it.family === bits[0] && (!bits[1] || it.subtype.indexOf(bits[1]) === 0); });
  }
  function invRes(k) { try { return JSON.parse(localStorage.getItem('tl_inv_' + k) || 'null'); } catch (e) { return null; } }

  var cur = 'all', A = null;   /* A: the Lab's api for this paint */
  function home(api) {
    A = api;
    var host = api.host;
    var main = el('div', 'ts-main tlx');
    var hero = SH.hero({
      kicker: P('Station 1 · Test Lab', 'Pos 1 · Test Lab'),
      title: { en: ['Practise the test', 'you will actually sit'], id: ['Latih tes yang', 'benar-benar akan kamu hadapi'] },
      sub: P('Tracks for CPNS, management-trainee online assessments, internships, central-bank and regulator programmes, BUMN and psychotests. Every item explains why the key is right, why your answer is wrong and the concept underneath.', 'Jalur untuk CPNS, asesmen daring management trainee, magang, program bank sentral dan regulator, BUMN, dan psikotes. Setiap soal menjelaskan mengapa kuncinya benar, mengapa jawabanmu salah, dan konsep di baliknya.'),
      chip: api.label, chipIcon: 'shieldTick',
      side: [{ icon: 'compass', title: P('Next, with its reason', 'Berikutnya, dengan alasannya'), text: api.rec.reason }, { icon: 'info', title: P('About past questions', 'Tentang soal tahun lalu'), text: T('Official and past papers are not published for reuse, and leaked ones are neither legal nor reliable. Every item here is original, modelled on the formats these tests are publicly described as using.', 'Soal resmi dan soal tahun lalu tidak dipublikasikan untuk dipakai ulang, dan bocoran tidak sah maupun andal. Setiap soal di sini asli, dimodelkan dari format yang secara publik digambarkan dipakai tes-tes ini.') }],
      tagline: [{ en: 'Practice sharpens', id: 'Latihan mengasah' }, { en: 'potential.', id: 'potensi.' }]
    });
    var cyc = api.cycleCta && api.cycleCta(); if (cyc) main.appendChild(cyc);   /* the selection the SKD tracks are preparing for */
    main.appendChild(SH.cta({ icon: 'compass', title: P('Recommended next set', 'Set berikutnya yang disarankan'), text: api.rec.reason, actions: [SH.btn(api.presetLabel(api.rec.preset), { onClick: function () { api.preset(api.rec.preset); } }), SH.btn(P('Progress & tools', 'Perkembangan & alat'), { ghost: true, icon: 'chart', onClick: function () { api.classic(); } })] }));
    /* catalogue */
    var cat = el('div', 'ts-card tlx-cat');
    cat.appendChild(el('div', 'ts-kick', esc(T('Tracks', 'Jalur'))));
    cat.appendChild(el('h3', null, esc(T('Choose the assessment you are preparing for', 'Pilih asesmen yang sedang kamu persiapkan'))));
    var chips = el('div', 'rp-chips tlx-chips'), grid = el('div', 'tlx-grid');
    CATS.forEach(function (c) {
      var nn = c[0] === 'all' ? TRACKS.length : TRACKS.filter(function (t) { return t.cat === c[0]; }).length;
      var b = el('button', 'rp-chip' + (cur === c[0] ? ' on' : ''), SH.ico(c[2]) + '<span>' + esc(B(c[1])) + '</span><em>' + nn + '</em>'); b.type = 'button';
      b.addEventListener('click', function () { cur = c[0]; chips.querySelectorAll('.rp-chip').forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); draw(); });
      chips.appendChild(b);
    });
    function draw() {
      grid.innerHTML = '';
      var list = TRACKS.filter(function (t) { return cur === 'all' || t.cat === cur; });
      var lastInd = null;
      list.forEach(function (t) {
        if (cur === 'mt' && t.ind && !lastInd) { lastInd = 1; grid.appendChild(el('div', 'tlx-sub', esc(T('Practice by industry', 'Latihan per industri')))); }
        grid.appendChild(card(t));
      });
    }
    cat.appendChild(chips); cat.appendChild(grid); draw();
    main.appendChild(cat);
    main.appendChild(SH.note(esc(B(NOTE_FMT)), 'shieldTick'));
    host.appendChild(SH.stage(hero, main));
  }
  function card(t) {
    var b = el('button', 'tlx-card'); b.type = 'button';
    var done = t.parts.filter(function (p) { return p.kind === 'inv' && invRes(p.k); }).length;
    b.innerHTML = '<span class="tlx-img"><img src="../../' + t.img + '" alt="" loading="lazy" decoding="async"><em>' + esc(B((CATS.filter(function (c) { return c[0] === t.cat; })[0] || CATS[0])[1])) + '</em>' + (done ? '<i>' + SH.ico('check') + esc(T('Profile ready', 'Profil siap')) + '</i>' : '') + '</span><span class="tlx-body"><b>' + esc(B(t.title)) + '</b><span>' + esc(B(t.short)) + '</span><small>' + t.parts.length + ' ' + esc(T(t.parts.length === 1 ? 'part' : 'parts', 'bagian')) + '</small></span>';
    b.addEventListener('click', function () { A.go('plus', { plus: { view: 'track', id: t.id } }); });
    return b;
  }
  function trackPage(api, t) {
    var host = api.host, main = el('div', 'ts-main tlx');
    main.appendChild(SH.btn(P('All tracks', 'Semua jalur'), { quiet: true, iconL: 'arrowL', onClick: function () { api.go('home'); } }));
    var hd = el('div', 'tlx-ph'); hd.innerHTML = '<img src="../../' + t.img + '" alt=""><div class="tlx-veil"></div><div class="tlx-in"><span>' + esc(B((CATS.filter(function (c) { return c[0] === t.cat; })[0] || CATS[0])[1])) + '</span><h2>' + esc(B(t.title)) + '</h2></div>';
    main.appendChild(hd);
    var ab = SH.card({ kick: P('About this assessment', 'Tentang asesmen ini'), title: t.short });
    ab.appendChild(el('p', 'ts-p', esc(B(t.about))));
    ab.appendChild(SH.note(esc(B(NOTE_FMT)), 'info'));
    main.appendChild(ab);
    var pc = SH.card({ kick: P('Practise', 'Berlatih'), title: P('Each part of the test', 'Setiap bagian tes') });
    var rows = el('div', 'ts-rows');
    t.parts.forEach(function (p) {
      var acts = [], title = p.label, sub = p.hint;
      if (p.kind === 'preset') acts.push(SH.btn(P('Start', 'Mulai'), { sm: true, icon: 'arrow', onClick: function () { api.preset(p.p); } }));
      else if (p.kind === 'plus') {
        var its = partsOf(p.f);
        if (p.both) {
          acts.push(SH.btn(P('Practise', 'Latihan'), { sm: true, ghost: true, onClick: function () { api.startSet({ items: its, label: p.label, feedback: 'instant' }); } }));
          acts.push(SH.btn(P('Timed test', 'Tes berwaktu'), { sm: true, icon: 'arrow', onClick: function () { api.startSet({ items: its, label: p.label, feedback: 'end', timed: its.reduce(function (s, x) { return s + x.time_target_s; }, 0) }); } }));
        } else acts.push(SH.btn(P('Start', 'Mulai'), { sm: true, icon: 'arrow', onClick: function () { api.startSet({ items: its, label: p.label, feedback: 'instant' }); } }));
      } else if (p.kind === 'inv') {
        var inv0 = D && D.inventories[p.k], res = invRes(p.k);
        title = inv0 ? inv0.title : P('Inventory', 'Inventori'); sub = p.hint || (inv0 ? P(inv0.items.length + ' statements · about ' + Math.ceil(inv0.items.length / 4) + ' min', inv0.items.length + ' pernyataan · sekitar ' + Math.ceil(inv0.items.length / 4) + ' mnt') : null);
        if (res) acts.push(SH.btn(P('Your profile', 'Profilmu'), { sm: true, ghost: true, onClick: function () { api.go('plus', { plus: { view: 'invres', k: p.k } }); } }));
        acts.push(SH.btn(res ? P('Retake', 'Ulangi') : P('Start', 'Mulai'), { sm: true, icon: 'arrow', onClick: function () { api.go('plus', { plus: { view: 'inv', k: p.k, ans: {}, page: 0 } }); } }));
      } else if (p.kind === 'mix') acts.push(SH.btn(P('Start', 'Mulai'), { sm: true, icon: 'arrow', onClick: function () { var items = []; Object.keys(p.mix).forEach(function (f) { items = items.concat(C.sample(C.pool({ family: f }), p.mix[f])); }); api.startSet({ items: items, label: p.label, feedback: 'end', timed: p.secs }); } }));
      rows.appendChild(SH.rowi({ icon: p.icon || 'pen', title: title, sub: sub || '', actions: acts }));
    });
    pc.appendChild(rows); main.appendChild(pc);
    if (t.tips) { var tc = SH.card({ kick: P('Tip', 'Kiat'), title: '' }); var h3 = tc.querySelector('h3'); if (h3) h3.remove(); t.tips.forEach(function (x) { tc.appendChild(SH.note(esc(B(x)), 'bulb')); }); main.appendChild(tc); }
    host.appendChild(SH.stage(null, main));
  }

  /* ═══ INVENTORIES ═══ */
  var PER_PAGE = 6;
  function invPage(api, st) {
    var inv0 = D.inventories[st.k], host = api.host, main = el('div', 'ts-main tlx'); main.style.cssText = 'max-width:920px;margin:0 auto;width:100%';
    var pages = Math.ceil(inv0.items.length / PER_PAGE), pg = st.page || 0;
    var c = SH.card({ kick: P(B(inv0.title) + ' · ' + T('page ', 'halaman ') + (pg + 1) + '/' + pages, B(inv0.title) + ' · ' + T('page ', 'halaman ') + (pg + 1) + '/' + pages), title: pg === 0 ? P('How it works', 'Cara kerjanya') : P('Answer as you usually are', 'Jawab sebagaimana dirimu biasanya') });
    if (pg === 0) c.appendChild(el('p', 'ts-p', esc(B(inv0.intro))));
    var answered = Object.keys(st.ans).length;
    c.appendChild(SH.bar(answered / inv0.items.length * 100));
    var SCALE = inv0 === D.inventories.interest ? [P('Not at all', 'Sama sekali tidak'), P('A little', 'Sedikit'), P('Somewhat', 'Cukup'), P('Quite a lot', 'Cukup banyak'), P('Very much', 'Sangat')] : inv0 === D.inventories.culture ? [P('Not important', 'Tidak penting'), P('Slightly', 'Sedikit'), P('Moderately', 'Sedang'), P('Important', 'Penting'), P('Very important', 'Sangat penting')] : [P('Not like me', 'Tidak seperti saya'), P('A little', 'Sedikit'), P('Neutral', 'Netral'), P('Like me', 'Seperti saya'), P('Very like me', 'Sangat seperti saya')];
    var err = el('p', 'rp-err');
    inv0.items.slice(pg * PER_PAGE, pg * PER_PAGE + PER_PAGE).forEach(function (s, j) {
      var idx = pg * PER_PAGE + j, q = el('div', 'rp-q' + (st.miss && st.ans[idx] == null ? ' need' : ''));
      q.appendChild(el('p', null, '<b>' + (idx + 1) + '.</b> ' + esc(B(s))));
      var sc = el('div', 'rp-scale'); sc.setAttribute('role', 'radiogroup');
      SCALE.forEach(function (lab, v) {
        var b = el('button', 'rp-sc' + (st.ans[idx] === v + 1 ? ' on' : ''), '<b>' + (v + 1) + '</b><span>' + esc(B(lab)) + '</span>'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', st.ans[idx] === v + 1 ? 'true' : 'false');
        b.addEventListener('click', function () { st.ans[idx] = v + 1; sc.querySelectorAll('.rp-sc').forEach(function (x, xi) { x.classList.toggle('on', xi === v); x.setAttribute('aria-checked', xi === v ? 'true' : 'false'); }); q.classList.remove('need'); });
        sc.appendChild(b);
      });
      q.appendChild(sc); c.appendChild(q);
    });
    var nav = el('div', 'rp-nav');
    nav.appendChild(SH.btn(pg ? P('Back', 'Kembali') : P('Cancel', 'Batal'), { ghost: true, iconL: 'arrowL', onClick: function () { if (pg) { st.page = pg - 1; st.miss = false; api.go('plus', { plus: st }); } else api.go('home'); } }));
    nav.appendChild(SH.btn(pg < pages - 1 ? P('Next', 'Berikutnya') : P('See my profile', 'Lihat profilku'), { icon: 'arrow', onClick: function () {
      for (var i = pg * PER_PAGE; i < Math.min(inv0.items.length, pg * PER_PAGE + PER_PAGE); i++) if (st.ans[i] == null) { st.miss = true; err.textContent = T('Answer every statement on this page.', 'Jawab setiap pernyataan di halaman ini.'); api.go('plus', { plus: st }); return; }
      st.miss = false;
      if (pg < pages - 1) { st.page = pg + 1; api.go('plus', { plus: st }); return; }
      var res = score(st.k, st.ans); try { localStorage.setItem('tl_inv_' + st.k, JSON.stringify(res)); } catch (e) {}
      api.go('plus', { plus: { view: 'invres', k: st.k } });
    } }));
    c.appendChild(nav); c.appendChild(err);
    c.appendChild(SH.note(esc(T('A Metanoia self-discovery inventory for reflection and practice, not a validated psychometric test. Your answers stay on this device and in your account.', 'Inventori penemuan diri Metanoia untuk refleksi dan latihan, bukan tes psikometri yang tervalidasi. Jawabanmu tersimpan di perangkat ini dan di akunmu.')), 'lock'));
    main.appendChild(c); host.appendChild(SH.stage(null, main));
  }
  function score(k, ans) {
    var inv0 = D.inventories[k], sums = {}, cnt = {}, pos = {}, rev = {};
    inv0.items.forEach(function (s, i) { var v = ans[i]; if (v == null) return; var x = s.rev ? 6 - v : v; sums[s.s] = (sums[s.s] || 0) + x; cnt[s.s] = (cnt[s.s] || 0) + 1; if (s.rev) (rev[s.s] = rev[s.s] || []).push(6 - v); else (pos[s.s] = pos[s.s] || []).push(v); });
    var out = { at: Date.now(), k: k, scores: {} };
    Object.keys(inv0.scales).forEach(function (sc) { out.scores[sc] = cnt[sc] ? Math.round(sums[sc] / cnt[sc] * 10) / 10 : null; });
    /* consistency: how far the reversed statements disagree with the straight ones */
    var gaps = Object.keys(rev).map(function (sc) { var m = function (a) { return a.reduce(function (s, v) { return s + v; }, 0) / a.length; }; return pos[sc] ? Math.abs(m(pos[sc]) - m(rev[sc])) : 0; });
    if (gaps.length) out.consistency = Math.round(gaps.reduce(function (s, v) { return s + v; }, 0) / gaps.length * 10) / 10;
    var vals = inv0.items.map(function (s, i) { return ans[i]; }).filter(function (v) { return v != null; });
    out.flat = vals.length && vals.filter(function (v) { return v === vals[0]; }).length / vals.length > 0.8;
    return out;
  }
  function invResult(api, k) {
    var inv0 = D.inventories[k], res = invRes(k), host = api.host, main = el('div', 'ts-main tlx'); main.style.cssText = 'max-width:980px;margin:0 auto;width:100%';
    main.appendChild(SH.btn(P('All tracks', 'Semua jalur'), { quiet: true, iconL: 'arrowL', onClick: function () { api.go('home'); } }));
    if (!res) { api.go('home'); return; }
    var c = SH.card({ kick: inv0.title, title: P('Your profile', 'Profilmu') });
    c.appendChild(el('p', 'rp-muted', esc(T('Taken ', 'Diisi ') + new Date(res.at).toLocaleDateString(lang() === 'id' ? 'id-ID' : 'en-GB'))));
    var order = Object.keys(inv0.scales).sort(function (a, b) { return (res.scores[b] || 0) - (res.scores[a] || 0); });
    var bars = el('div', 'rp-bars');
    order.forEach(function (sc) { var v = res.scores[sc] || 0, b = el('div', 'rp-bar' + (v < 2.6 ? ' lo' : v < 3.6 ? ' mid' : '')); b.innerHTML = '<div class="rp-bar-h"><span>' + esc(B(inv0.scales[sc].name)) + '</span><b>' + String(v).replace('.', lang() === 'id' ? ',' : '.') + ' / 5</b></div>'; b.appendChild(SH.bar(v / 5 * 100)); bars.appendChild(b); });
    c.appendChild(bars);
    main.appendChild(c);
    var rd = SH.card({ kick: P('What it means', 'Artinya'), title: k === 'interest' ? P('Your top three areas and the roles that fit', 'Tiga area teratasmu dan peran yang cocok') : k === 'culture' ? P('The cultures you thrive in', 'Budaya tempat kamu berkembang') : P('How assessors read this profile', 'Cara asesor membaca profil ini') });
    if (k === 'personality') order.forEach(function (sc) { var v = res.scores[sc] || 0, s = inv0.scales[sc]; rd.appendChild(SH.rowi({ icon: v >= 3.6 ? 'trendUp' : v < 2.6 ? 'info' : 'balance', title: B(s.name) + ' · ' + (v >= 3.6 ? T('high', 'tinggi') : v < 2.6 ? T('low', 'rendah') : T('moderate', 'sedang')), sub: B(v >= 3.6 ? s.hi : v < 2.6 ? s.lo : s.mid) })); });
    if (k === 'interest') { var top = order.slice(0, 3); rd.appendChild(el('p', 'ts-p', '<b>' + esc(T('Your code: ', 'Kodemu: ')) + top.join('') + '</b> · ' + esc(top.map(function (sc) { return B(inv0.scales[sc].name); }).join(', ')))); top.forEach(function (sc) { rd.appendChild(SH.rowi({ icon: 'compass', title: B(inv0.scales[sc].name), sub: T('Roles that often fit: ', 'Peran yang sering cocok: ') + B(inv0.scales[sc].roles) })); }); rd.appendChild(SH.note(esc(T('Use the code to explain your preferred rotation or track in interviews: interest plus one piece of evidence that you are good at it.', 'Gunakan kodenya untuk menjelaskan rotasi atau jalur pilihanmu di wawancara: minat ditambah satu bukti bahwa kamu mampu.')), 'bulb')); }
    if (k === 'culture') order.slice(0, 2).forEach(function (sc, i) { var s = inv0.scales[sc]; rd.appendChild(SH.rowi({ icon: i ? 'people' : 'star', title: B(s.name), sub: B(s.fit) + ' ' + T('Ask: ', 'Tanyakan: ') + B(s.ask) })); });
    if (res.consistency != null) rd.appendChild(SH.note(esc(res.consistency > 1.2 ? T('Some of your answers to opposite statements disagree. Assessment centres check this: answer as you usually are, not as you think they want.', 'Sebagian jawabanmu pada pernyataan yang berlawanan tidak selaras. Pusat asesmen memeriksa ini: jawab sebagaimana dirimu biasanya, bukan seperti yang kamu kira mereka inginkan.') : T('Your answers to opposite statements agree: a consistent profile.', 'Jawabanmu pada pernyataan yang berlawanan selaras: profil yang konsisten.')), res.consistency > 1.2 ? 'info' : 'check'));
    if (res.flat) rd.appendChild(SH.note(esc(T('You gave almost the same rating to everything, so the profile says little. Retake it and use the whole scale.', 'Kamu memberi nilai yang hampir sama untuk semuanya, jadi profil ini kurang bermakna. Ulangi dan gunakan seluruh skala.')), 'info'));
    rd.appendChild(SH.note(esc(T('A Metanoia self-discovery inventory for reflection and practice, not a validated psychometric test, and it predicts no hiring decision.', 'Inventori penemuan diri Metanoia untuk refleksi dan latihan, bukan tes psikometri yang tervalidasi, dan tidak meramalkan keputusan rekrutmen apa pun.')), 'shieldTick'));
    var row = el('div', 'ts-row'); row.appendChild(SH.btn(P('Retake', 'Ulangi'), { ghost: true, onClick: function () { api.go('plus', { plus: { view: 'inv', k: k, ans: {}, page: 0 } }); } })); rd.appendChild(row);
    main.appendChild(rd);
    host.appendChild(SH.stage(null, main));
  }

  function paint(api) {
    A = api; var st = api.state.plus || {};
    if (!D) { api.go('home'); return; }
    if (st.view === 'track') { var t = TRACKS.filter(function (x) { return x.id === st.id; })[0]; if (t) return trackPage(api, t); }
    if (st.view === 'inv' && D.inventories[st.k]) return invPage(api, st);
    if (st.view === 'invres' && D.inventories[st.k]) return invResult(api, st.k);
    api.go('home');
  }

  window.MT_TESTLAB_PLUS = { ready: ready, home: home, paint: paint, why: whyEl, tracks: TRACKS };
})();
