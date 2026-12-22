'use strict';
/* Test Lab · versioned format configuration.
   Every count, time, score rule and threshold the Lab shows comes from here, never from
   lesson prose. `verified_on` is the date the structure below was last checked against the
   named source; `verify` marks values that must be re-checked against the current
   announcement before each cycle (the Lab prints the source and the date next to them). */
module.exports = {
  version: '2026.12',
  verified_on: '2026-12-22',
  verified_by: 'Metanoia content team (desk check of the sources named below; not an official confirmation)',
  practice_label: { id: 'Soal latihan Metanoia. Bukan soal resmi atau bocoran ujian mana pun.', en: 'Metanoia practice item. Not an official item or a leak from any examination.' },
  format_notice: { id: 'Format, jumlah soal, waktu, skor dan ambang batas berubah tiap siklus. Selalu cek pengumuman resmi.', en: 'Format, item counts, timing, scoring and thresholds change every cycle. Always check the official announcement.' },
  skd: {
    name: 'SKD CPNS (Seleksi Kompetensi Dasar)',
    items: 110, minutes: 100,
    sections: { twk: { label: 'TWK · Tes Wawasan Kebangsaan', items: 30, points: 5, max: 150 }, tiu: { label: 'TIU · Tes Intelegensia Umum', items: 35, points: 5, max: 175 }, tkp: { label: 'TKP · Tes Karakteristik Pribadi', items: 45, points: [1, 5], max: 225 } },
    max_total: 550,
    scoring: { twk_tiu: 'Benar 5, salah atau kosong 0', tkp: 'Setiap opsi bernilai 1 sampai 5; kosong 0' },
    /* Fiscal year 2026: one general requirement and two special requirements. The 2024 cycle's cumlaude
       and Kalimantan types are not named in the 2026 announcements read, so they are no longer offered. */
    thresholds: {
      umum: { twk: 65, tiu: 80, tkp: 166 },
      disabilitas: { total: 286, tiu: 60 },
      putra_putri_papua: { total: 286, tiu: 60 }
    },
    threshold_labels: {
      umum: { en: 'General requirement (kebutuhan umum)', id: 'Kebutuhan umum' },
      disabilitas: { en: 'Special requirement: persons with disabilities', id: 'Kebutuhan khusus: penyandang disabilitas' },
      putra_putri_papua: { en: 'Special requirement: sons and daughters of Papua', id: 'Kebutuhan khusus: putra/putri Papua' }
    },
    weights: { skd: 40, skb: 60 },
    invite_multiple: 3,
    tiebreak: ['tkp', 'tiu', 'twk'],
    blueprint: {
      twk: { nasionalisme: 5, integritas: 5, bela_negara: 4, pancasila: 4, uud: 4, nkri: 2, bti: 2, bahasa: 4 },
      tiu: { analogi: 4, silogisme: 5, analitis: 4, berhitung: 5, deret: 5, perbandingan: 4, cerita: 3, figural: 5 },
      tkp: { pelayanan_publik: 9, jejaring_kerja: 7, sosial_budaya: 7, tik: 6, profesionalisme: 8, anti_radikalisme: 8 }
    },
    source: 'KepmenPAN-RB No. 674 Tahun 2026 (mekanisme seleksi dan nilai ambang batas SKD Tahun Anggaran 2026), sebagaimana dikutip dalam pengumuman BPK dan KKP; jumlah soal per bagian dari pengumuman KKP; bobot dan pengali dari pengumuman BPS, MA, dan Kementan; format CAT BKN',
    verify: 'Ambang batas, jumlah soal, bobot SKD:SKB 40:60, dan pengali 3 dibaca dari pengumuman instansi Tahun Anggaran 2026, bukan dari naskah keputusan menterinya. Durasi 100 menit, nilai per soal, dan urutan penentu saat nilai sama tidak disebut ulang dalam pengumuman yang dibaca dan dibawa dari siklus 2024. Cek pengumuman instansimu dan SSCASN.',
    mock_notice: { id: 'Formulir latihan Metanoia dalam format mirip SKD; bukan tiruan tampilan atau merek lembaga mana pun.', en: 'A Metanoia practice form in an SKD-like format; not an imitation of any institution’s interface or brand.' }
  },
  /* The selection the SKD track is preparing members for right now. Dates are the official schedule; a
     member's own session date is announced later, so the Lab asks them to replace the window with it. */
  cycle: {
    id: 'cpns-2026',
    name: { en: 'CPNS selection, fiscal year 2026', id: 'Seleksi CPNS Tahun Anggaran 2026' },
    exam: { kind: 'skd', from: '2027-02-02', to: '2027-02-21' },
    dates: [
      { k: 'daftar', from: '2026-11-27', to: '2026-12-21', label: { en: 'Registration', id: 'Pendaftaran seleksi' } },
      { k: 'adm', from: '2027-01-05', to: '2027-01-08', label: { en: 'Administrative selection results announced', id: 'Pengumuman hasil seleksi administrasi' } },
      { k: 'sanggah', from: '2027-01-09', to: '2027-01-11', label: { en: 'Objection period', id: 'Masa sanggah' } },
      { k: 'pasca', from: '2027-01-14', to: '2027-01-16', label: { en: 'Results after objections', id: 'Pengumuman pasca masa sanggah' } },
      { k: 'jadwal', from: '2027-01-27', to: '2027-02-01', label: { en: 'Your SKD session announced: participants, time and place', id: 'Pengumuman daftar peserta, waktu, dan tempat SKD' }, tip: { en: 'Your own date appears here. Replace the test window with it.', id: 'Tanggalmu sendiri muncul di sini. Ganti rentang tes dengan tanggal itu.' } },
      { k: 'skd', from: '2027-02-02', to: '2027-02-21', label: { en: 'SKD test window', id: 'Pelaksanaan SKD' }, key: true },
      { k: 'hasil', from: '2027-03-01', to: '2027-03-07', label: { en: 'SKD results announced', id: 'Pengumuman hasil SKD' } },
      { k: 'jadwalskb', from: '2027-03-24', to: '2027-03-29', label: { en: 'SKB sessions announced', id: 'Pengumuman daftar peserta, waktu, dan tempat SKB dengan CAT' } },
      { k: 'skb', from: '2027-03-30', to: '2027-04-06', label: { en: 'SKB by computer (CAT)', id: 'Pelaksanaan SKB dengan CAT' } },
      { k: 'skbnon', from: '2027-04-03', to: '2027-04-12', label: { en: 'SKB without CAT', id: 'Pelaksanaan SKB non-CAT' } },
      { k: 'akhir', from: '2027-04-15', to: '2027-04-20', label: { en: 'Final results announced', id: 'Pengumuman hasil CPNS' } }
    ],
    rules: [
      { en: 'A score from the fiscal year 2024 SKD may be used again, with the same identity number and the same level of education, for the same or a different post or agency. It must still meet the 2026 pass mark for the requirement type applied for.', id: 'Nilai SKD Tahun Anggaran 2024 dapat dipakai lagi, dengan NIK yang sama dan jenjang pendidikan yang sama, untuk jabatan atau instansi yang sama maupun berbeda. Nilai itu tetap harus memenuhi nilai ambang batas 2026 pada jenis kebutuhan yang dilamar.' },
      { en: 'Choosing the 2024 score means not sitting the 2026 SKD. Choosing to sit the 2026 SKD means the 2026 score is the one used.', id: 'Memilih memakai nilai 2024 berarti tidak mengikuti SKD 2026. Memilih mengikuti SKD 2026 berarti nilai 2026 yang dipakai.' },
      { en: 'Those who pass go to the SKB, up to three times the number of posts, in rank order. The final score weighs the SKD at 40% and the SKB at 60%.', id: 'Yang lulus melanjutkan ke SKB, paling banyak tiga kali jumlah kebutuhan jabatan, menurut peringkat. Nilai akhir memberi bobot 40% untuk SKD dan 60% untuk SKB.' }
    ],
    links: [
      { url: 'https://sscasn.bkn.go.id', label: { en: 'SSCASN portal', id: 'Portal SSCASN' }, hint: { en: 'Announcements, your account and your exam card', id: 'Pengumuman, akun, dan kartu ujianmu' } },
      { url: 'https://helpdesk-sscasn.bkn.go.id', label: { en: 'SSCASN helpdesk', id: 'Helpdesk SSCASN' }, hint: { en: 'Official help for account and registration problems', id: 'Bantuan resmi untuk kendala akun dan pendaftaran' } },
      { url: 'https://cat.bkn.go.id/simulasi', label: { en: 'BKN CAT simulation', id: 'Simulasi CAT BKN' }, hint: { en: 'The official practice of the test system; places are limited', id: 'Latihan resmi sistem tes; kuotanya terbatas' } },
      { url: 'https://www.bkn.go.id', label: { en: 'Badan Kepegawaian Negara', id: 'Badan Kepegawaian Negara' }, hint: { en: 'Press releases and policy updates', id: 'Siaran pers dan pembaruan kebijakan' } }
    ],
    agencies: 24,
    source: 'Surat Kepala BKN No. 7758/B-KS.04.01/SD/K/2026 tanggal 24 November 2026 (jadwal seleksi pengadaan CPNS Tahun Anggaran 2026); ketentuan nilai SKD 2024 dari pengumuman KKP dan BIN',
    notice: { en: 'The schedule can change. Check sscasn.bkn.go.id and your agency’s announcement. Registration is free and is made only through SSCASN.', id: 'Jadwal dapat berubah. Cek sscasn.bkn.go.id dan pengumuman instansimu. Pendaftaran tidak dipungut biaya dan hanya dilakukan lewat SSCASN.' }
  },
  bumn: {
    name: 'Rekrutmen Bersama BUMN (RBB) · TKD dan Tes AKHLAK',
    stages: ['Registrasi dan seleksi administrasi', 'TKD dan Tes AKHLAK (daring)', 'Tes Bahasa Inggris dan learning agility', 'Tes dan wawancara oleh BUMN tujuan', 'Pengumuman dan onboarding'],
    tkd: { items: 60, minutes: 45, scoring: 'Benar 1, salah 0, kosong 0 (format latihan Metanoia)', families: { verbal: 15, numerik: 15, penalaran: 15, figural: 15 } },
    akhlak: { items: 30, minutes: 25, scoring: 'Setiap opsi bernilai 1 sampai 5 (kunci penalaran Metanoia)', values: ['amanah', 'kompeten', 'harmonis', 'loyal', 'adaptif', 'kolaboratif'] },
    english: { items: 20, minutes: 20 },
    timed_set: { items: 40, minutes: 30 },
    source: 'Pengumuman FHCI untuk siklus RBB terakhir dan panduan nilai inti AKHLAK Kementerian BUMN (SE-7/MBU/07/2020)',
    verify: 'Tahapan, jumlah soal, waktu, penalti jawaban salah dan penyedia tes bahasa Inggris berbeda per siklus RBB; diperiksa ulang pada setiap pengumuman FHCI.',
    mock_notice: { id: 'Formulir latihan Metanoia dalam format mirip TKD; bukan tiruan tampilan atau merek lembaga mana pun.', en: 'A Metanoia practice form in a TKD-like format; not an imitation of any institution’s interface or brand.' },
    akhlak_disclaimer: { id: 'Kunci penalaran Metanoia. FHCI tidak menerbitkan kunci. Peringkat ini adalah penalaran tim kami berdasarkan panduan perilaku AKHLAK; peringkat penyedia lain dapat berbeda.', en: 'Metanoia reasoning key. FHCI publishes no key. This ranking is our team’s reasoning from the AKHLAK behaviour guide; other providers may rank differently.' }
  },
  tpa: {
    name: 'TPA-60 · Tes Potensi Akademik (format latihan Metanoia)',
    items: 60, minutes: 45,
    families: { verbal: 20, numerik: 20, penalaran: 12, figural: 8 },
    scoring: 'Benar 1, salah 0, kosong 0; skor skala 200 sampai 800 tidak ditiru, laporan Lab memakai persentase per keluarga',
    source: 'Format latihan Metanoia; bukan tiruan tes potensi lembaga mana pun',
    verify: 'Jumlah soal dan waktu tes potensi berbeda per penyelenggara (perusahaan, universitas, lembaga); cek undangan tes masing-masing.'
  },
  tkp_disclaimer: { id: 'Kunci penalaran Metanoia. BKN tidak menerbitkan kunci TKP. Peringkat ini adalah penalaran tim kami berdasarkan nilai dasar ASN dan kisi-kisi PermenPAN-RB; peringkat penyedia lain dapat berbeda.', en: 'Metanoia reasoning key. BKN publishes no TKP key. This ranking is our team’s reasoning from the ASN core values and the PermenPAN-RB blueprint; other providers may rank differently.' },
  review_panel: { id: 'Kesepakatan penelaah: belum ditinjau panel tiga penelaah (draf tim konten Metanoia).', en: 'Reviewer agreement: not yet reviewed by a three-reviewer panel (Metanoia content team draft).' },
  psikotes_notice: { id: 'Nama instrumen disebut untuk orientasi; kami tidak mereproduksi soal berhak cipta.', en: 'Instrument names are given for orientation only; we do not reproduce copyrighted items.' },
  kraepelin: { interval_s: 30, intervals: 20, digits_per_column: 60 },
  pacing: { cat_item_s: 72, skip_at_multiple: 1.5, estimate_blank_pts: 3 },
  weakness_bands: { red: 50, amber: 75 }
};
