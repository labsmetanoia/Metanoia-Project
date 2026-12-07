/* Month one: thirteen carousels in two languages (Indonesian for Instagram, English for LinkedIn) and four reels.
 *
 * Every claim and example comes from a Metanoia Labs lesson, named in `source`; nothing is added from outside.
 * In slide text, *phrase* is the emphasis. Page kinds are in ../kit.js, cover collages in ../art.js, the rules in
 * ../DESIGN-SYSTEM.md. Each post names its ground (paper, night or gold), its photograph and the object on its closing page.
 */
const SERIES = {
  intro: { id: 'Mulai di sini', en: 'Start here', code: { id: 'INTRO', en: 'INTRO' } },
  trail: { id: 'Catatan Jalur', en: 'Trail Notes', code: { id: 'CJ', en: 'TN' } },
  ba: { id: 'Sebelum → Sesudah', en: 'Before → After', code: { id: 'SS', en: 'BA' } },
  room: { id: 'Ruang Wawancara', en: 'The Interview Room', code: { id: 'RW', en: 'IR' } },
  minute: { id: 'Satu Menit', en: 'One Minute', code: { id: 'SM', en: 'OM' } }
};
const TAGS = { id: '#MetanoiaLabs #KarierIndonesia', en: '#MetanoiaLabs #CareerDevelopment' };

const posts = [
  /* ───────── pinned introduction ───────── */
  {
    id: 'intro', series: 'intro', ground: 'paper', photo: 'trail', end: 'climbers', no: '', week: 0, slug: 'start-here', source: 'metanoialabs.net',
    slides: {
      id: [
        { kind: 'cover', h: "Kamu belum diberi *petanya.*", sub: "Metanoia Labs: persiapan karier untuk pelajar, lulusan baru, dan profesional muda.",
          art: {type: "desk", label: ["Mulai di sini","Basecamp · gratis"]} },
        { kind: 'point', n: '01', h: 'Puluhan lamaran, *tanpa kabar.*', p: 'Pasar kerja punya aturan yang jarang diajarkan: cara CV dibaca, cara jawaban wawancara dinilai, cara posisi terisi sebelum lowongannya diumumkan. Itu bukan soal bakat. Itu soal peta.' },
        { kind: 'list', h: 'Lima produk, *satu sistem*', items: ['The Map: mengenal diri dan cara kerjamu', 'The Pack: CV, ATS, LinkedIn, surat lamaran, tes', 'The Rope: latihan wawancara sampai tawaran kerja', 'The Route: 90 hari pertama dan setelahnya', 'The Compass: kesiapanmu, dibaca dari bukti'] },
        { kind: 'list', h: 'Yang kamu temukan di akun ini', items: ['Catatan Jalur: cara kerja rekrutmen yang jarang dijelaskan', 'Sebelum → Sesudah: satu kalimat, ditulis ulang', 'Ruang Wawancara: satu pertanyaan, satu susunan jawaban', 'Satu Menit: film pendek dari pelajaran kami'] },
        { kind: 'cta', h: 'Basecamp *gratis, selamanya.*', p: 'Buat akun, lihat petanya, lalu putuskan sendiri langkah berikutnya.', small: 'Pass keanggotaan dibayar sekali lewat QRIS, tanpa perpanjangan otomatis.' }
      ],
      en: [
        { kind: 'cover', h: "You were never given *the map.*", sub: "Metanoia Labs. Career preparation for students, graduates and early professionals.",
          art: {type: "desk", label: ["Start here","Basecamp · free"]} },
        { kind: 'point', n: '01', h: 'Dozens of applications, *into silence.*', p: 'The job market runs on rules that are rarely taught: how a CV is read, how an interview answer is scored, how a role is filled before it is posted. That is not about talent. It is about the map.' },
        { kind: 'list', h: 'Five products, *one system*', items: ['The Map: know yourself and how you work', 'The Pack: CV, ATS, LinkedIn, letters, tests', 'The Rope: interview practice, through to the offer', 'The Route: the first 90 days and after', 'The Compass: your readiness, read from evidence'] },
        { kind: 'list', h: 'What you will find here', items: ['Trail Notes: how hiring works, said plainly', 'Before → After: one line, rewritten', 'The Interview Room: one question, one answer structure', 'One Minute: short films from our lessons'] },
        { kind: 'cta', h: 'Basecamp is *free, always.*', p: 'Create an account, see the map, then decide your next step yourself.', small: 'A membership pass is paid once, with no automatic renewal.' }
      ]
    },
    caption: {
      id: `Kamu tidak gagal. Kamu belum diberi petanya.

Metanoia Labs adalah persiapan karier untuk pelajar, lulusan baru, dan profesional muda: lima produk dalam satu sistem, dari mengenal diri sampai 90 hari pertama bekerja.

Di akun ini, empat hal setiap minggu: Catatan Jalur, Sebelum → Sesudah, Ruang Wawancara, dan Satu Menit.

Basecamp gratis, selamanya. Tautan ada di bio.

${TAGS.id} #PersiapanKarier #FreshGraduate`,
      en: `You are not failing. You were never given the map.

Most of what decides a job search is rarely taught: how a CV is actually read, how an interview answer is scored, how a role is filled before it is ever posted.

Metanoia Labs is career preparation for students, graduates and early professionals. Five products, one system, from knowing how you work to your first 90 days in the role.

On this page, three things a week:
• Trail Notes: how hiring works, said plainly
• Before → After: one line, rewritten
• The Interview Room: one question, one answer structure

Basecamp is free, always. The link is in the comments.

${TAGS.en} #JobSearch`
    }
  },

  /* ───────── week 1 ───────── */
  {
    id: 't1-ats', series: 'trail', ground: 'night', photo: 'towers', end: 'pen', no: '01', week: 1, slug: 'the-machine-sorts', source: 'The Pack · 4.1',
    slides: {
      id: [
        { kind: 'cover', h: "Mesin memilah. Manusia *memutuskan.*", sub: "“ATS menolak 75% CV” tidak jelas sumbernya. Ini yang sebenarnya terjadi.",
          art: {type: "noteshot", illus: true, photo: "towers", cut: "point", cutX: 440, cutY: 96, cutW: 420, note: {type: "rank", w: 470, y: 216, label: "Daftar pelamar · urut kecocokan", you: "CV-mu", fold: "Perekrut yang sibuk bisa berhenti di sini"}} },
        { kind: 'point', n: '01', h: 'Mesin memilah. *Manusia memutuskan.*', p: 'ATS membaca isi CV-mu, menyimpannya sebagai data, menyaring, mengurutkan, lalu menyajikannya ke perekrut. Yang memilih siapa yang lanjut tetap orang.' },
        { kind: 'point', n: '02', h: 'Yang menggugurkan di awal: *pertanyaan gugur dan filter.*', p: 'Satu jawaban “tidak” pada syarat wajib, atau filter yang dipasang perekrut pada daftar yang sudah diurutkan. Perekrut yang sibuk bisa saja tidak pernah melihat sampai ke bawah daftar.' },
        { kind: 'list', h: 'Tiga kegagalan yang *bisa kamu kendalikan*', items: ['Tidak terbaca: kolom ganda dan tabel membuat isi CV terbaca acak', 'Tidak tercakup: satu syarat wajib tidak muncul di CV-mu', 'Tidak lengkap atau tidak konsisten: berkas kurang, atau data berbeda antardokumen'] },
        { kind: 'list', h: 'Tiga saran yang sering beredar', items: ['Kata kunci huruf putih: merugikan. Teks yang dibaca sistem memperlihatkannya, dan terkesan curang', 'Makin banyak kata kunci, makin tinggi: setengah benar. Yang penting syarat wajib yang memang kamu punya', 'Desain dua kolom itu kreatif: format yang sederhana justru lebih aman'] },
        { kind: 'cta', h: 'Tulis untuk *keduanya:* mesin dan manusia.', p: 'Pelajaran lengkapnya ada di The Pack, Modul 4.' }
      ],
      en: [
        { kind: 'cover', h: "The machine sorts. A person *decides.*", sub: "“The ATS rejects 75% of CVs” is poorly sourced. Here is what actually happens.",
          art: {type: "noteshot", illus: true, photo: "towers", cut: "point", cutX: 440, cutY: 96, cutW: 420, note: {type: "rank", w: 470, y: 216, label: "Applicants · sorted by match", you: "Your CV", fold: "A busy recruiter may stop here"}} },
        { kind: 'point', n: '01', h: 'The machine sorts. *A person decides.*', p: 'An applicant tracking system parses your CV, indexes it, filters, ranks and presents. Who goes forward is still decided by a person.' },
        { kind: 'point', n: '02', h: 'The real early exits: *knockout questions and filters.*', p: 'One “no” on a must-have, or a filter the recruiter applies to a ranked list. A busy recruiter may never scroll down to your name.' },
        { kind: 'list', h: 'Three failures *you control*', items: ['Unreadable: columns and tables scramble what the software reads', 'Uncovered: a must-have never appears in your CV', 'Incomplete or inconsistent: a missing file, or details that differ between documents'] },
        { kind: 'list', h: 'Three tips you will hear', items: ['Hidden white-text keywords: harmful. The parsed text shows them, and it reads as manipulation', 'More keywords, higher rank: half true. What counts is covering the must-haves you really have', 'A two-column design shows creativity: boring formats win'] },
        { kind: 'cta', h: 'Write for *both:* the machine and the person.', p: 'The full lesson is in The Pack, Module 4.' }
      ]
    },
    caption: {
      id: `“ATS menolak 75% CV sebelum dilihat manusia.” Kamu pasti pernah dengar. Angka itu tidak jelas sumbernya.

Yang benar: mesin hanya memilah, manusia yang memutuskan. Yang menggugurkan di awal biasanya pertanyaan gugur dan filter yang dipasang perekrut.

Kabar baiknya, tiga penyebab paling umum bisa kamu kendalikan: CV yang tidak terbaca, syarat wajib yang tidak tercakup, dan berkas yang tidak lengkap atau tidak konsisten.

Simpan untuk lamaran berikutnya. Kirim ke teman yang masih percaya trik huruf putih.

${TAGS.id} #TipsCV #ATS #LamarKerja`,
      en: `“The ATS rejects 75% of CVs before a human sees them.”

You have heard it. The figure is poorly sourced.

What is true is less dramatic and more useful: the software sorts, and a person decides. Most early exits are knockout questions and the filters a recruiter applies to a ranked list.

Three failures are in your control:
• Unreadable: columns and tables scramble the parse
• Uncovered: a genuine must-have never appears
• Incomplete or inconsistent: a missing file, or details that differ between documents

And the tricks? Hidden white-text keywords show up in the parsed text and read as manipulation. Boring formats win.

Write for both readers: the machine and the person.

Which piece of ATS advice have you been given that you now doubt?

${TAGS.en} #JobSearch #CV`
    }
  },
  {
    id: 'b1-bullet', series: 'ba', family: 'structured', ground: 'paper', photo: 'notes', end: 'pen', no: '01', week: 1, slug: 'bullets-that-prove', source: 'The Pack · 3.4',
    slides: {
      id: [
        { kind: 'cover', h: "Dari tugas menjadi *bukti.*", sub: "Satu butir CV, ditulis ulang supaya dipercaya dalam hitungan detik.",
          art: {type: "swap", photo: "notes", pos: "80% 50%", cut: "pen", a: {label: "Sebelum", text: "“Bertanggung jawab mengelola keuangan HIMA.”"}, b: {label: "Sesudah", text: "“…audit fakultas mencatat nol temuan untuk pertama kalinya dalam 3 tahun.”"}} },
        { kind: 'compare', h: 'Setahun menjadi bendahara HIMA', a: { label: 'Sebelum', text: '“Bertanggung jawab mengelola keuangan HIMA.”' }, b: { label: 'Sesudah', text: '“Membenahi catatan keuangan HIMA Manajemen yang diwarisi dalam keadaan tidak lengkap; memperkenalkan buku kas bersama dan aturan kuitansi 3 hari, hingga audit fakultas mencatat nol temuan untuk pertama kalinya dalam 3 tahun.”' }, why: 'Ada konteks, tindakan, dan hasil yang bisa dicek.' },
        { kind: 'formula', h: 'Rumus butir', parts: ['Kata kerja kuat', 'Apa', 'Skala', 'Hasil', '(Cara)'], p: 'Tiga atau empat kata pertama adalah yang terbaca saat CV dipindai sekilas. Taruh kata kerja dan angkanya di sana.' },
        { kind: 'list', h: '“Aku tidak punya angka” *hampir tidak pernah benar*', items: ['Skala: berapa orang, berapa cabang, berapa peserta', 'Frekuensi: per hari, per sif, per minggu', 'Waktu: berapa lama, berapa cepat', 'Uang: yang digalang, dihemat, dikelola'], foot: '“Sekitar” dan rentang angka boleh dipakai. Angka karangan berakibat fatal.' },
        { kind: 'cta', h: 'Tulis ulang *satu butir* hari ini.', p: 'Pelajaran lengkapnya ada di The Pack, Modul 3.' }
      ],
      en: [
        { kind: 'cover', h: "From a duty to *evidence.*", sub: "One CV bullet, rewritten so a recruiter believes it in seconds.",
          art: {type: "swap", photo: "notes", pos: "80% 50%", cut: "pen", a: {label: "Before", text: "“Responsible for managing HIMA finances.”"}, b: {label: "After", text: "“…the faculty audit returned zero findings for the first time in 3 years.”"}} },
        { kind: 'compare', h: 'One year as treasurer of a student association', a: { label: 'Before', text: '“Responsible for managing HIMA finances.”' }, b: { label: 'After', text: '“Rebuilt HIMA Manajemen’s financial records after inheriting incomplete books; introduced a shared ledger and 3-day receipt rule, and the faculty audit returned zero findings for the first time in 3 years.”' }, why: 'Context, action, and a result that can be checked.' },
        { kind: 'formula', h: 'The bullet formula', parts: ['Strong verb', 'What', 'Scale', 'Result', '(How)'], p: 'The first three or four words are what the skim reads. Put the verb and the number there.' },
        { kind: 'list', h: '“I don’t have numbers” *is almost never true*', items: ['Scale: how many people, branches, participants', 'Frequency: per day, per shift, per week', 'Time: how long, how fast', 'Money: raised, saved, managed'], foot: '“About” and a range are fine. Invented numbers are fatal.' },
        { kind: 'cta', h: 'Rewrite *one bullet* today.', p: 'The full lesson is in The Pack, Module 3.' }
      ]
    },
    caption: {
      id: `“Bertanggung jawab mengelola keuangan HIMA.”

Kalimat itu jujur, tapi tidak membuktikan apa-apa. Perekrut tidak tahu apa yang kamu kerjakan, sebesar apa, dan apa hasilnya.

Rumusnya: kata kerja kuat + apa + skala + hasil (+ cara).

Dan kalau kamu merasa tidak punya angka: skala, frekuensi, waktu, atau uang hampir selalu bisa dihitung. Perkiraan yang jujur boleh. Angka karangan jangan.

Coba tulis ulang satu butir CV-mu, lalu bandingkan dengan versi lamanya.

${TAGS.id} #TipsCV #FreshGraduate #LamarKerja`,
      en: `“Responsible for managing the association’s finances.”

True, and it proves nothing. The reader cannot see what you did, at what scale, or what changed.

The same year as treasurer, rewritten:

“Rebuilt the association’s financial records after inheriting incomplete books; introduced a shared ledger and 3-day receipt rule, and the faculty audit returned zero findings for the first time in 3 years.”

The formula: strong verb + what + scale + result (+ how).

If you think you have no numbers, look again. Scale, frequency, time or money is nearly always countable. An honest “about” is fine. An invented figure is fatal, because it will be probed at interview.

Which bullet on your CV still starts with “responsible for”?

${TAGS.en} #CV #Graduates`
    }
  },
  {
    id: 'i1-opening', series: 'room', ground: 'gold', photo: 'deal', end: 'handshake', no: '01', week: 1, slug: 'tell-me-about-yourself', source: 'The Rope · 4.2',
    slides: {
      id: [
        { kind: 'cover', h: "Enam puluh detik, tiga *bagian.*", sub: "“Ceritakan tentang diri Anda.” CV sudah menyebutkan riwayatmu; pembuka bertugas meyakinkan.",
          art: {type: "strips", photo: "deal", items: [["10","detik: sekarang"],["35","detik: bukti"],["15","detik: ke depan"]]} },
        { kind: 'script', h: 'Susunan 60 detik', parts: [{ tag: '10 detik', label: 'Sekarang', text: 'Siapa kamu sekarang, diarahkan ke posisinya. Satu kalimat, tanpa kata sifat.' }, { tag: '35 detik', label: 'Bukti', text: 'Dua bukti dari tempat yang berbeda, masing-masing dengan satu angka.' }, { tag: '15 detik', label: 'Ke depan', text: 'Kenapa di sini, dengan satu fakta hasil riset, lalu umpan balik ke pewawancara.' }] },
        { kind: 'list', h: 'Yang ditinggalkan', items: ['Tempat lahir dan keluarga', 'Hobi', 'Kronologi lengkap dan IPK', '“Saya orangnya…” ditambah tiga kata sifat'], foot: 'Tidak ada satu pun yang bisa dinilai atau ditanyakan lebih lanjut oleh pewawancara.' },
        { kind: 'point', h: 'Contoh pembuka', ex: '“Perkenalkan, saya Nadia. Saya lulusan Manajemen dengan minat di operasional dan layanan perbankan. Dua hal yang ingin saya angkat: waktu internship di operasional cabang, saya merekonsiliasi laporan harian tiga cabang dan menemukan selisih terminal yang berulang. Dan sebagai kepala sponsorship kompetisi bisnis nasional, saya dan tim enam orang mengumpulkan Rp 85 juta dari sebelas sponsor…”' },
        { kind: 'point', n: '→', h: 'Hafalkan *susunannya,* bukan kalimatnya.', p: 'Fakta yang sama, pendengar berbeda: HR mendengar motivasi, user mendengar kemampuan, panel mendengar arah. Akhiri dengan tawaran: “Mungkin Bapak ingin saya ceritakan salah satunya lebih detail?”' },
        { kind: 'cta', h: 'Latih pembukamu *lima kali, lima cara.*', p: 'Pelajaran lengkapnya ada di The Rope, Modul 4.' }
      ],
      en: [
        { kind: 'cover', h: "Sixty seconds, three *parts.*", sub: "“Tell me about yourself.” Your CV already says it; the opening has to argue it.",
          art: {type: "strips", photo: "deal", items: [["10","seconds: present"],["35","seconds: proof"],["15","seconds: future"]]} },
        { kind: 'script', h: 'The 60-second structure', parts: [{ tag: '10 sec', label: 'Present', text: 'Who you are now, framed to the role. One sentence, no adjectives.' }, { tag: '35 sec', label: 'Proof', text: 'Two pieces of evidence from different settings, each with a number.' }, { tag: '15 sec', label: 'Future', text: 'Why here, with one researched fact, then a handover to the interviewer.' }] },
        { kind: 'list', h: 'What to leave out', items: ['Birthplace and family', 'Hobbies', 'A full chronology and your GPA', '“I am a person who is…” plus three adjectives'], foot: 'None of it gives the interviewer anything to score or to ask about next.' },
        { kind: 'point', h: 'An opening that argues', ex: '“I’m Nadia, a Management graduate with an interest in bank operations. Two things I’d highlight: during my internship in branch operations I reconciled daily reports for three branches and found a recurring terminal discrepancy. And as head of sponsorship for a national business competition, my team of six raised Rp 85 million from eleven sponsors…”' },
        { kind: 'point', n: '→', h: 'Memorise *the structure,* not the sentences.', p: 'Same facts, different listeners: HR hears motivation, the hiring manager hears capability, a panel hears direction. End with a handover: “Would you like me to go into either of those in more detail?”' },
        { kind: 'cta', h: 'Say your opening *five times, five ways.*', p: 'The full lesson is in The Rope, Module 4.' }
      ]
    },
    caption: {
      id: `Pertanyaan pertama hampir selalu sama: “Ceritakan tentang diri Anda.”

Kebanyakan orang menjawab dengan riwayat hidup: lahir di mana, anak ke berapa, hobi, IPK. Tidak ada satu pun yang bisa dinilai.

Susunan yang lebih kuat, 60 detik:
10 detik Sekarang: siapa kamu, diarahkan ke posisinya
35 detik Bukti: dua bukti, masing-masing dengan angka
15 detik Ke depan: kenapa di sini, lalu umpan balik ke pewawancara

Hafalkan susunannya, bukan kalimatnya.

Simpan, lalu latih malam ini.

${TAGS.id} #TipsWawancara #InterviewKerja #FreshGraduate`,
      en: `The first question is nearly always the same: “Tell me about yourself.”

Most answers are a biography: where I was born, what I studied, my hobbies, my grades. None of it can be scored.

A stronger shape, in sixty seconds:

10 seconds, Present: who you are now, framed to the role
35 seconds, Proof: two pieces of evidence, each with a number
15 seconds, Future: why here, one researched fact, then hand over

Then stop, and offer: “Would you like me to go into either of those in more detail?”

Memorise the structure and the facts, not the sentences. The same facts are weighted differently for HR, a hiring manager and a panel.

How long is your current opening if you time it?

${TAGS.en} #Interviews #Graduates`
    }
  },

  /* ───────── week 2 ───────── */
  {
    id: 't2-cv-read', series: 'trail', ground: 'paper', photo: 'pin', end: 'compass', no: '02', week: 2, slug: 'how-your-cv-is-read', source: 'The Pack · 3.1',
    slides: {
      id: [
        { kind: 'cover', h: "CV-mu diputuskan di bawah *semenit.*", sub: "CV bukan riwayat hidup. CV adalah alasan bahwa kamu cocok.",
          art: {type: "noteshot", photo: "pin", note: {type: "cvpage", w: 380, y: 120, rot: -3, zone: "Separuh atas memikul argumenmu"}} },
        { kind: 'point', n: '01', h: 'Keputusannya terjadi *jauh di bawah satu menit.*', p: 'Disimpan atau dibuang: itu yang diputuskan pada pembacaan pertama. Jadi separuh atas halaman harus memikul argumenmu.' },
        { kind: 'point', n: '02', h: 'Hasil *mengalahkan* tugas.', p: 'Dalam studi terkontrol, orang yang sama dinilai jauh lebih tinggi saat digambarkan lewat hasil, bukan lewat tugas. “Bertanggung jawab atas” adalah pembuka butir yang paling lemah.' },
        { kind: 'point', n: '03', h: 'Bukti *lebih kuat* daripada kata sifat.', p: '“Kemampuan komunikasi yang sangat baik” adalah klaim. Satu kalimat yang memperlihatkan kamu berkomunikasi adalah bukti.' },
        { kind: 'list', h: 'Satu aturan untuk setiap baris', items: ['Menaikkan kecocokan untuk pekerjaan ini? Pertahankan', 'Menurunkan? Buang', 'Netral? Hanya kalau ada ruang'], foot: 'Satu CV induk, banyak salinan yang disesuaikan.' },
        { kind: 'cta', h: 'Baca CV-mu *selama satu menit.* Apa yang tersisa?', p: 'Pelajaran lengkapnya ada di The Pack, Modul 3.' }
      ],
      en: [
        { kind: 'cover', h: "Your CV is decided in under *a minute.*", sub: "A CV is not a biography. It is an argument for fit.",
          art: {type: "noteshot", photo: "pin", note: {type: "cvpage", w: 380, y: 120, rot: -3, zone: "The top half carries the argument"}} },
        { kind: 'point', n: '01', h: 'The decision takes *well under a minute.*', p: 'Keep or discard: that is what the first read decides. So the top half of the page has to carry the argument.' },
        { kind: 'point', n: '02', h: 'Results *beat* duties.', p: 'In controlled studies, the same person described by results was rated far more highly than when described by duties. “Responsible for” is the weakest opener a bullet can have.' },
        { kind: 'point', n: '03', h: 'Evidence *beats* adjectives.', p: '“Excellent communication skills” is a claim. A sentence that shows you communicating is evidence.' },
        { kind: 'list', h: 'One rule for every line', items: ['Does it raise fit for this job? Keep it', 'Lower it? Remove it', 'Neutral? Only if there is space'], foot: 'One master CV, many tailored copies.' },
        { kind: 'cta', h: 'Read your CV *for one minute.* What is left?', p: 'The full lesson is in The Pack, Module 3.' }
      ]
    },
    caption: {
      id: `CV bukan riwayat hidup. CV adalah alasan bahwa kamu cocok untuk pekerjaan ini.

Keputusan disimpan atau dibuang terjadi jauh di bawah satu menit, jadi separuh atas halaman harus memikul argumenmu.

Tiga hal yang perlu diingat:
1. Hasil mengalahkan tugas
2. Bukti lebih kuat daripada kata sifat
3. Setiap baris harus menaikkan kecocokanmu, atau dibuang

Coba baca CV-mu sendiri selama satu menit. Apa yang masih kamu ingat setelahnya?

${TAGS.id} #TipsCV #LamarKerja #FreshGraduate`,
      en: `A CV is not a biography. It is an argument that you fit this job.

The keep-or-discard decision takes well under a minute, so the top half of the page has to carry that argument.

Three things follow:

1. Results beat duties. In controlled studies, the same person described by results was rated far more highly than when described by responsibilities.
2. Evidence beats adjectives. “Excellent communication skills” is a claim; a sentence showing you communicating is evidence.
3. Every line either raises fit for this job, or it goes.

A test worth ten minutes: read your own CV for sixty seconds, close it, and write down what you remember.

What survived?

${TAGS.en} #CV #JobSearch`
    }
  },
  {
    id: 'b2-headline', series: 'ba', family: 'structured', ground: 'night', photo: 'doors', end: 'pen', no: '02', week: 2, slug: 'the-linkedin-headline', source: 'The Pack · 5.2',
    slides: {
      id: [
        { kind: 'cover', h: "Headline yang bisa *dicari.*", sub: "Headline LinkedIn adalah baris yang paling mudah dicari. Versi bawaannya menyia-nyiakan itu.",
          art: {type: "swap", photo: "doors", bh: 236, a: {label: "Sebelum", text: "Fresh Graduate | Hardworking | Looking for opportunities"}, b: {label: "Sesudah", text: "Management Trainee candidate: FMCG & Banking | Bank operations intern · HIMA Treasurer"}} },
        { kind: 'compare', h: 'Dua headline', a: { label: 'Sebelum', text: '“Fresh Graduate | Hardworking | Looking for opportunities”' }, b: { label: 'Sesudah', text: '“Management Trainee candidate: FMCG & Banking | Bank operations intern · HIMA Treasurer | Excel · Negotiation”' }, why: 'Versi yang kuat memuat kata kunci yang bisa dicari sekaligus bukti.' },
        { kind: 'list', h: 'Kenapa versi pertama tidak bekerja', items: ['“Hardworking” bukan istilah pencarian', '“Looking for opportunities” ditulis semua profil yang belum punya sasaran', 'Tidak ada posisi yang dituju, tidak ada bukti'] },
        { kind: 'list', h: 'Susunan headline', ticks: true, items: ['Posisi yang dituju, dengan kata “candidate”', 'Bukti: pengalaman atau peran yang relevan', 'Dua atau tiga keahlian'], foot: 'Taruh kata terpenting di sekitar 70 karakter pertama. Setelah itu, hasil pencarian memotongnya.' },
        { kind: 'cta', h: 'Ganti headline-mu *sebelum melamar lagi.*', p: 'Pelajaran lengkapnya ada di The Pack, Modul 5.' }
      ],
      en: [
        { kind: 'cover', h: "A headline people can *search.*", sub: "Your LinkedIn headline is the most searchable line you have. The default version wastes it.",
          art: {type: "swap", photo: "doors", bh: 236, a: {label: "Before", text: "Fresh Graduate | Hardworking | Looking for opportunities"}, b: {label: "After", text: "Management Trainee candidate: FMCG & Banking | Bank operations intern · HIMA Treasurer"}} },
        { kind: 'compare', h: 'Two headlines', a: { label: 'Before', text: '“Fresh Graduate | Hardworking | Looking for opportunities”' }, b: { label: 'After', text: '“Management Trainee candidate: FMCG & Banking | Bank operations intern · HIMA Treasurer | Excel · Negotiation”' }, why: 'The strong version holds searchable keywords and proof.' },
        { kind: 'list', h: 'Why the first one fails', items: ['“Hardworking” is not a search term', '“Looking for opportunities” is what every profile without a target says', 'No target role, no proof'] },
        { kind: 'list', h: 'How to build one', ticks: true, items: ['The role you are aiming at, with the word “candidate”', 'Proof: relevant experience or a role you held', 'Two or three skills'], foot: 'Put the most important words in the first 70 characters or so. Search results truncate after that.' },
        { kind: 'cta', h: 'Change your headline *before your next application.*', p: 'The full lesson is in The Pack, Module 5.' }
      ]
    },
    caption: {
      id: `“Fresh Graduate | Hardworking | Looking for opportunities”

Headline seperti ini ada di ribuan profil, dan tidak satu kata pun yang dicari perekrut.

Headline adalah baris yang paling mudah dicari di profilmu. Isi dengan tiga hal: posisi yang kamu tuju, bukti, dan dua atau tiga keahlian. Taruh yang terpenting di sekitar 70 karakter pertama.

Buka LinkedIn-mu sekarang. Headline-mu masuk versi yang mana?

${TAGS.id} #TipsLinkedIn #PersonalBranding #FreshGraduate`,
      en: `“Fresh Graduate | Hardworking | Looking for opportunities”

This headline is on thousands of profiles, and not one word of it is something a recruiter searches for.

Your headline is the most searchable line you have. Build it from three parts:

• the role you are aiming at (say “candidate”)
• proof: relevant experience or a role you held
• two or three skills

For example: “Management Trainee candidate: FMCG & Banking | Bank operations intern · Student association treasurer | Excel · Negotiation”

Put the most important words in roughly the first 70 characters. That is where search results truncate.

What does your headline say right now?

${TAGS.en} #LinkedInTips #Graduates`
    }
  },
  {
    id: 'i2-why-us', series: 'room', ground: 'paper', photo: 'target', end: 'handshake', no: '02', week: 2, slug: 'why-this-company', source: 'The Rope · 4.3',
    slides: {
      id: [
        { kind: 'cover', h: "Pujian bukan *jawaban.*", sub: "“Kenapa perusahaan ini?” Yang ditanyakan: sudahkah kamu mencari tahu, dan akankah kamu bertahan?",
          art: {type: "noteshot", photo: "target", note: {type: "check", w: 480, y: 290, label: "REC · tiga bagian", items: [["*Riset:* satu fakta yang bisa dicek",1],["*Pengalaman:* kaitannya denganmu",1],["*Kontribusi:* yang kamu bawa",0]]}} },
        { kind: 'compare', h: 'Jawaban yang sama untuk semua perusahaan', a: { label: 'Sebelum', text: '“Karena perusahaan ini besar dan terkenal, lingkungan kerjanya bagus, dan saya ingin berkembang.”' }, b: { label: 'Sesudah', text: '“Tiga hal. Pertama, dari laporan keberlanjutan tahun lalu, perusahaan sedang menambah pusat distribusi di luar Jawa. Kedua, pengalaman saya paling kuat di operasional. Ketiga, saya ingin belajar perencanaan permintaan, dan program ini punya rotasinya.”' } },
        { kind: 'script', h: 'REC: tiga bagian', parts: [{ tag: 'R', label: 'Riset', text: 'Satu atau dua hal spesifik yang bisa dicek tentang perusahaan atau posisinya.' }, { tag: 'E', label: 'Pengalaman', text: 'Bagaimana latar belakangmu terhubung dengan hal itu.' }, { tag: 'C', label: 'Kontribusi', text: 'Apa yang kamu bawa, lalu apa yang ingin kamu pelajari di sana.' }] },
        { kind: 'list', h: 'Tiga “kenapa”, satu jawaban', items: ['Kenapa perusahaan ini: tekankan Riset', 'Kenapa posisi ini: pekerjaannya, tugas yang pernah kamu kerjakan dan kamu sukai', 'Kenapa kamu: tiga poin terkuat, ringkas'], foot: 'Alasan praktis itu sah. Dahulukan pekerjaannya; sebut yang praktis secara singkat kalau ditanya.' },
        { kind: 'cta', h: 'Cari *satu fakta* yang tidak berlaku untuk kompetitornya.', p: 'Pelajaran lengkapnya ada di The Rope, Modul 4.' }
      ],
      en: [
        { kind: 'cover', h: "Praise is not *an answer.*", sub: "“Why this company?” The question behind it: have you done the work, and will you stay?",
          art: {type: "noteshot", photo: "target", note: {type: "check", w: 480, y: 290, label: "REC · three parts", items: [["*Research:* one fact that can be checked",1],["*Experience:* how yours connects",1],["*Contribution:* what you bring",0]]}} },
        { kind: 'compare', h: 'An answer that fits any employer', a: { label: 'Before', text: '“Because it is a large, well-known company with a good working environment, and I want to grow.”' }, b: { label: 'After', text: '“Three things. First, last year’s sustainability report shows the company adding distribution centres outside Java. Second, my strongest experience is in operations. Third, I want to learn demand planning, and this programme has a rotation in it.”' } },
        { kind: 'script', h: 'REC: three parts', parts: [{ tag: 'R', label: 'Research', text: 'One or two specific, verifiable things about the company or the role.' }, { tag: 'E', label: 'Experience', text: 'How your background connects to them.' }, { tag: 'C', label: 'Contribution', text: 'What you bring, then what you want to learn there.' }] },
        { kind: 'list', h: 'Three “whys”, one answer', items: ['Why this company: weight the Research', 'Why this role: the work itself, tasks you have done and liked', 'Why you: your top three points, compact'], foot: 'Practical motives are legitimate. Lead with the work; mention the practical one briefly if asked.' },
        { kind: 'cta', h: 'Find *one fact* that is not true of the competitor.', p: 'The full lesson is in The Rope, Module 4.' }
      ]
    },
    caption: {
      id: `“Kenapa Anda ingin bekerja di sini?”

Kalau jawabanmu bisa dipakai untuk perusahaan mana pun, itu bukan jawaban.

Pakai REC:
R, Riset: satu atau dua hal spesifik yang bisa dicek
E, Pengalaman: bagaimana latar belakangmu terhubung
C, Kontribusi: apa yang kamu bawa, lalu apa yang ingin kamu pelajari

Tes cepat: apakah fakta yang kamu sebut juga berlaku untuk kompetitornya? Kalau iya, cari lagi.

Simpan untuk wawancara berikutnya.

${TAGS.id} #TipsWawancara #InterviewKerja #LamarKerja`,
      en: `“Why do you want to work here?”

If your answer would work for any employer, it is not an answer. “A large, well-known company where I can grow” is praise plus adjectives, and the motive is your own development.

Try REC:

R, Research: one or two specific, verifiable things about the company or the role
E, Experience: how your background connects to them
C, Contribution: what you bring, then what you want to learn

A quick test for the R: is the fact you chose also true of their main competitor? If so, keep looking.

And practical motives (location, pay, stability) are legitimate. Lead with the work, and mention the practical one briefly if asked.

What is the one verifiable fact you would use for your target employer?

${TAGS.en} #Interviews #JobSearch`
    }
  },

  /* ───────── week 3 ───────── */
  {
    id: 't3-scored', series: 'trail', ground: 'night', photo: 'stairs', end: 'pen', no: '03', week: 3, slug: 'how-answers-are-scored', source: 'The Rope · 1.2',
    slides: {
      id: [
        { kind: 'cover', h: "Jawabanmu diberi *angka.*", sub: "Lembar penilaian: empat sampai tujuh kompetensi, masing-masing dengan uraian perilaku tertulis.",
          art: {type: "noteshot", illus: true, photo: "stairs", cut: "pen", cutX: 610, cutY: 300, cutW: 290, note: {type: "score", w: 480, y: 130, rot: -3, label: "Lembar penilaian", a: "Jawaban A", b: "Jawaban B", marks: ["Spesifik","Milikmu: “saya”","Beralasan","Ada hasilnya","Ada refleksinya"], score: "Nilai"}} },
        { kind: 'list', h: 'Lima ciri jawaban bernilai tinggi', items: ['Spesifik: satu kejadian nyata, ada waktu dan tempatnya', 'Milikmu: “saya”, bukan “kami”', 'Beralasan: kenapa kamu memilih cara itu', 'Ada hasilnya: apa yang berubah, dengan skala yang jujur', 'Ada refleksinya: apa yang akan kamu ubah kalau mengulang'], foot: 'Nilai tertinggi butuh kelimanya.' },
        { kind: 'compare', h: '“Ceritakan saat kamu memecahkan masalah sulit.”', a: { label: 'Nilai 2', text: '“Waktu internship, ada masalah data yang tidak cocok. Kami tim mencari tahu penyebabnya dan akhirnya berhasil diselesaikan.”' }, b: { label: 'Nilai 4', text: '“Saya ambil data tiga bulan dan kelompokkan per jenis transaksi; ternyata sebagian besar selisih berasal dari satu terminal. Saya usulkan perbaikan dan uji coba di satu sif dulu. Koreksi manual berkurang sekitar tiga puluh menit per hari.”' }, why: 'Nilai 2 adalah contoh nyata tanpa tindakanmu sendiri atau tanpa hasil.' },
        { kind: 'list', h: 'Lima tanda bahaya', p: 'Ini bisa mengalahkan nilai teknis yang tinggi.', items: ['Fakta berubah antartahap', 'Menyalahkan orang lain', 'Meremehkan staf junior', 'Tidak punya pertanyaan', 'Minta gaji tanpa dasar'] },
        { kind: 'point', n: '→', h: 'Pewawancara *mencocokkan catatan* setelah kamu pulang.', p: 'Keputusan dibuat dari catatan, bukan dari kesan. Simpan satu catatan fakta untuk setiap angka, tanggal, dan nama, supaya ceritamu sama di setiap ruangan.' },
        { kind: 'cta', h: 'Hitung berapa kali kamu bilang *“kami”.*', p: 'Pelajaran lengkapnya ada di The Rope, Modul 1.' }
      ],
      en: [
        { kind: 'cover', h: "Your answers get *a number.*", sub: "The scoresheet: four to seven competencies, each with written behavioural descriptions.",
          art: {type: "noteshot", illus: true, photo: "stairs", cut: "pen", cutX: 610, cutY: 300, cutW: 290, note: {type: "score", w: 480, y: 130, rot: -3, label: "Scoresheet", a: "Answer A", b: "Answer B", marks: ["Specific","Owned: “I”","Reasoned","Resulted","Reflected"], score: "Score"}} },
        { kind: 'list', h: 'Five marks of a top-scoring answer', items: ['Specific: one real event, with a time and a place', 'Owned: “I”, not “we”', 'Reasoned: why you chose that approach', 'Resulted: what changed, at an honest scale', 'Reflected: what you would do differently'], foot: 'A top score needs all five.' },
        { kind: 'compare', h: '“Tell me about a time you solved a difficult problem.”', a: { label: 'Score 2', text: '“During my internship there was a data mismatch. We as a team looked for the cause and in the end it was resolved.”' }, b: { label: 'Score 4', text: '“I took three months of data and grouped it by transaction type; most of the discrepancies came from one terminal. I proposed a fix and trialled it on one shift first. Manual corrections fell by about thirty minutes a day.”' }, why: 'A 2 is a real example that is missing your own actions or the result.' },
        { kind: 'list', h: 'Five red flags', p: 'These can override a strong technical score.', items: ['Facts that change between rounds', 'Blaming others', 'Disrespect to junior staff', 'No questions', 'Salary demands with no reasoning'] },
        { kind: 'point', n: '→', h: 'Interviewers *compare notes* after you leave.', p: 'The decision is made on the notes, not on the impression. Keep one source of truth for every number, date and name, so your story is the same in every room.' },
        { kind: 'cta', h: 'Count how often you say *“we”.*', p: 'The full lesson is in The Rope, Module 1.' }
      ]
    },
    caption: {
      id: `Di banyak proses seleksi, jawaban wawancaramu tidak dinilai dari kesan. Jawabanmu diberi angka.

Lembar penilaiannya berisi empat sampai tujuh kompetensi, dan jawaban bernilai tinggi punya lima ciri: spesifik, milikmu, beralasan, ada hasilnya, ada refleksinya.

Kesalahan paling umum: terlalu banyak “kami”. Pewawancara tidak bisa menilai apa yang kamu kerjakan kalau kamu tidak menyebutnya.

Latihan malam ini: rekam satu jawabanmu, lalu hitung berapa kali kamu bilang “kami”.

${TAGS.id} #TipsWawancara #InterviewKerja #STAR`,
      en: `In a structured selection process, your interview answer is not judged on impression. It gets a number.

The scoresheet lists four to seven competencies for the role, each with written behavioural descriptions. A top-scoring answer has five marks:

• Specific: one real event, with a time and a place
• Owned: “I”, not “we”
• Reasoned: why you chose that approach
• Resulted: what changed, at an honest scale
• Reflected: what you would do differently

The most common way to score a 2: a real example told as “we”, with no result. The interviewer cannot score what you did if you never say it.

And afterwards, interviewers compare notes. Facts that change between rounds become the topic.

Tonight’s drill: record one answer and count the “we”s.

${TAGS.en} #Interviews #Graduates`
    }
  },
  {
    id: 'b3-first-message', series: 'ba', family: 'structured', ground: 'paper', photo: 'crew', end: 'compass', no: '03', week: 3, slug: 'the-first-message', source: 'The Pack · 2.3',
    slides: {
      id: [
        { kind: 'cover', h: "Minta saran, bukan *pekerjaan.*", sub: "Pesan pertama ke alumni: di bawah 75 kata, dan lebih dari separuhnya tentang mereka.",
          art: {type: "noteshot", photo: "crew", note: {type: "message", w: 500, y: 150, rot: -3, label: "Pesan pertama · di bawah 75 kata", msg: "Selamat siang Pak Hendra, perkenalkan, saya Nadia, alumni Manajemen angkatan 2022 dari kampus yang sama dengan Bapak. Mohon maaf mengganggu. Saya melihat Bapak memulai karier lewat program ODP. Apakah Bapak berkenan berbagi pengalaman sekitar 15 menit, mungkin minggu depan?"}} },
        { kind: 'cards', h: 'Pesan yang sama, dua versi', cards: [{ tone: 'weak', label: 'Sebelum', text: '“Selamat siang Pak, saya Nadia, lulusan Manajemen IPK 3,38, pengalaman magang di bank, bendahara HIMA, dan barista. Saya sangat berminat bekerja di sana dan mohon bantuan Bapak untuk memberikan referensi. Terlampir CV saya.”' }, { tone: 'good', label: 'Sesudah', text: '“Selamat siang Pak Hendra, perkenalkan, saya Nadia, alumni Manajemen angkatan 2022 dari kampus yang sama dengan Bapak. Mohon maaf mengganggu. Saya melihat Bapak memulai karier lewat program ODP. Apakah Bapak berkenan berbagi pengalaman sekitar 15 menit, mungkin minggu depan?”' }] },
        { kind: 'list', h: 'Kenapa versi kedua mudah dijawab “ya”', ticks: true, items: ['Menyebut kesamaan di awal', 'Satu pertanyaan kecil tentang pengalaman mereka', 'Meminta saran, bukan referensi', 'Bisa dibaca dalam satu layar ponsel'] },
        { kind: 'list', h: 'Kalau tidak dibalas', items: ['Hari ke-3: hubungi orang kedua di perusahaan yang sama', 'Hari ke-7: satu kali tindak lanjut ke orang pertama, lalu berhenti'], foot: 'Kira-kira seperlima sampai dua perlima pesan mendapat balasan. Rencanakan tiga pesan untuk satu obrolan.' },
        { kind: 'cta', h: 'Kirim *satu pesan* minggu ini.', p: 'Pelajaran lengkapnya ada di The Pack, Modul 2.' }
      ],
      en: [
        { kind: 'cover', h: "Ask for advice, not *a job.*", sub: "The first message to an alumnus: under 75 words, more than half of them about the other person.",
          art: {type: "noteshot", photo: "crew", note: {type: "message", w: 500, y: 150, rot: -3, label: "The first message · under 75 words", msg: "Good afternoon Mr Hendra, my name is Nadia, a Management alumna of the class of 2022 from your university. Sorry to interrupt. I saw that you began your career through the officer programme. Would you be willing to share your experience for about 15 minutes, perhaps next week?"}} },
        { kind: 'cards', h: 'One message, two versions', cards: [{ tone: 'weak', label: 'Before', text: '“Good afternoon Sir, I am Nadia, a Management graduate with a GPA of 3.38, an internship at a bank, treasurer of the student association and a barista. I am very keen to work there and would be grateful if you could refer me. My CV is attached.”' }, { tone: 'good', label: 'After', text: '“Good afternoon Mr Hendra, my name is Nadia, a Management alumna of the class of 2022 from your university. Sorry to interrupt. I saw that you began your career through the officer programme. Would you be willing to share your experience for about 15 minutes, perhaps next week?”' }] },
        { kind: 'list', h: 'Why the second is easy to say yes to', ticks: true, items: ['It leads with the connection', 'One small question about their experience', 'It asks for advice, not a referral', 'It fits on one phone screen'] },
        { kind: 'list', h: 'If there is no reply', items: ['Day 3: contact a second person at the same employer', 'Day 7: one follow-up to the first, then stop'], foot: 'Roughly a fifth to two-fifths of messages get an answer. Plan three messages for one conversation.' },
        { kind: 'cta', h: 'Send *one message* this week.', p: 'The full lesson is in The Pack, Module 2.' }
      ]
    },
    caption: {
      id: `Banyak posisi terisi lewat obrolan, sebelum lowongannya muncul. Obrolan itu biasanya dimulai dari satu pesan.

Pesan yang gagal: semua tentang dirimu, meminta referensi, CV terlampir.

Pesan yang dibalas: menyebut kesamaan di awal, satu pertanyaan kecil, meminta saran selama 15 menit, dan muat di satu layar ponsel.

Kalau tidak dibalas, itu wajar. Kira-kira hanya seperlima sampai dua perlima pesan yang mendapat balasan. Satu kali tindak lanjut di hari ke-7, lalu lanjut ke orang berikutnya.

Siapa satu alumni yang bisa kamu hubungi minggu ini?

${TAGS.id} #Networking #LamarKerja #FreshGraduate`,
      en: `Many roles are filled through a conversation before they are ever posted. That conversation usually starts with one message.

The message that fails is all about you: your grades, your interest in the company, a request for a referral, a CV attached.

The message that gets answered:

• leads with the connection (same university, same programme)
• asks one small question about their experience
• asks for 15 minutes of advice, never a job
• is under 75 words, and fits on one phone screen

No reply is normal. Roughly a fifth to two-fifths of messages get an answer, so plan three messages for one conversation. One follow-up on day 7, then move on.

Who is one person, two to five years ahead of you, that you could write to this week?

${TAGS.en} #Networking #JobSearch`
    }
  },
  {
    id: 'i3-weakness', series: 'room', ground: 'gold', photo: 'rope', end: 'climbers', no: '03', week: 3, slug: 'the-real-weakness', source: 'The Rope · 4.4',
    slides: {
      id: [
        { kind: 'cover', h: "Lima bagian jawaban *kelemahan.*", sub: "“Apa kelemahan terbesar Anda?” Jawaban ini dinilai dari sistemmu, bukan dari kelemahannya.",
          art: {type: "strips", photo: "rope", items: [["1","Nama"],["2","Bukti"],["3","Sistem"],["4","Kemajuan"],["5","Yang masih dilatih"]]} },
        { kind: 'compare', h: 'Klise, dan jawaban yang bisa dinilai', a: { label: 'Sebelum', text: '“Kelemahan saya perfeksionis, jadi kadang terlalu detail. Tapi justru itu yang membuat pekerjaan saya rapi.”' }, b: { label: 'Sesudah', text: '“Saya cenderung terlambat minta bantuan. Waktu kepanitiaan, saya mengerjakan rekap keuangan sendiri sampai larut; laporannya telat dua hari. Sekarang aturannya: kalau satu tugas sudah makan waktu dua kali lipat dari perkiraan, saya wajib diskusikan dengan orang lain.”' } },
        { kind: 'script', h: 'Lima bagian', parts: [{ tag: '1', label: 'Nama', text: 'Satu kelemahan nyata dan spesifik. Tanpa dilunakkan.' }, { tag: '2', label: 'Bukti', text: 'Kapan itu muncul, dan apa akibatnya.' }, { tag: '3', label: 'Sistem', text: 'Aturan yang kamu pakai sekarang. Ini yang dinilai.' }, { tag: '4', label: 'Kemajuan', text: 'Contoh terbaru saat aturan itu berhasil.' }, { tag: '5', label: 'Yang masih dilatih', text: 'Bagian yang belum selesai, apa adanya.' }] },
        { kind: 'list', h: 'Memilih kelemahan', items: ['Nyata: pernah benar-benar terjadi', 'Masuk akal: pewawancara percaya', 'Bukan syarat utama posisinya'], foot: 'Contoh: terlambat minta bantuan, sulit mendelegasikan, terlalu banyak mengiyakan, bicara di depan umum.' },
        { kind: 'cta', h: 'Tulis *aturanmu* dalam satu kalimat.', p: 'Pelajaran lengkapnya ada di The Rope, Modul 4.' }
      ],
      en: [
        { kind: 'cover', h: "Five parts of a weakness *answer.*", sub: "“What is your greatest weakness?” It is scored on your system, not on the weakness.",
          art: {type: "strips", photo: "rope", items: [["1","Name"],["2","Evidence"],["3","System"],["4","Progress"],["5","Edge"]]} },
        { kind: 'compare', h: 'The cliché, and an answer that can be scored', a: { label: 'Before', text: '“My weakness is that I’m a perfectionist, so I can be too detailed. But that is what makes my work tidy.”' }, b: { label: 'After', text: '“I tend to ask for help late. On a committee I did the financial summary alone until late at night; the report was two days late. My rule now: if a task has taken twice as long as I estimated, I must talk it through with someone.”' } },
        { kind: 'script', h: 'Five parts', parts: [{ tag: '1', label: 'Name', text: 'One real, specific weakness. No softening.' }, { tag: '2', label: 'Evidence', text: 'How it showed up, and what it cost.' }, { tag: '3', label: 'System', text: 'The rule you follow now. This is the part that is scored.' }, { tag: '4', label: 'Progress', text: 'A recent example where the rule held.' }, { tag: '5', label: 'Edge', text: 'What you are still working on, honestly.' }] },
        { kind: 'list', h: 'Choosing the weakness', items: ['Real: it actually happened', 'Credible: the interviewer believes it', 'Not a core requirement of the role'], foot: 'For example: asking for help late, delegating, over-committing, public speaking.' },
        { kind: 'cta', h: 'Write *your rule* in one sentence.', p: 'The full lesson is in The Rope, Module 4.' }
      ]
    },
    caption: {
      id: `“Kelemahan saya perfeksionis.”

Pewawancara sudah mendengarnya ribuan kali, dan pertanyaan lanjutannya langsung menguji apakah ada sesuatu di baliknya.

Jawaban kelemahan dinilai dari sistemmu:
1. Nama: satu kelemahan nyata
2. Bukti: kapan muncul, apa akibatnya
3. Sistem: aturan yang kamu pakai sekarang
4. Kemajuan: contoh terbaru
5. Yang masih dilatih

Pilih kelemahan yang nyata, masuk akal, dan bukan syarat utama posisinya.

Apa aturanmu? Tulis dalam satu kalimat.

${TAGS.id} #TipsWawancara #InterviewKerja #FreshGraduate`,
      en: `“My weakness is that I’m a perfectionist.”

The interviewer has heard it a thousand times, and the follow-up question finds out at once whether there is anything behind it.

A weakness answer is scored on the system, not on the weakness:

1. Name: one real, specific weakness, with no softening
2. Evidence: how it showed up, and what it cost
3. System: the rule you follow now
4. Progress: a recent example where the rule held
5. Edge: what you are still working on

Choose something real, credible and not a core requirement of the role. Asking for help late, delegating, over-committing and public speaking are all workable.

What is your rule, in one sentence?

${TAGS.en} #Interviews #JobSearch`
    }
  },

  /* ───────── week 4 ───────── */
  {
    id: 't4-stations', series: 'trail', ground: 'night', photo: 'ridge', end: 'climbers', no: '04', week: 4, slug: 'thirteen-stations', source: 'The Pack · 1.2',
    slides: {
      id: [
        { kind: 'cover', fig: "13 tahap", h: "Jarak terjauh dari posisi kosong ke hari pertamamu. *Setiap tahap menyaring satu hal.*", cap: "Sumber: The Pack · 1.2 · Tidak semua proses melewati semuanya",
          art: {type: "number", photo: "ridge", cut: "mountain", cutX: 330, cutY: 230, cutW: 620} },
        { kind: 'grid', h: 'Tiga belas tahap', items: ['Ada posisi kosong', 'Pencarian internal', 'Lowongan', 'Lamaran', 'Seleksi administrasi', 'Seleksi CV', 'Tes online', 'Diskusi kelompok atau studi kasus', 'Wawancara HR', 'Wawancara user', 'Wawancara akhir atau panel', 'Pengecekan akhir', 'Tawaran, lalu mulai bekerja'], foot: 'Tidak semua proses melewati semuanya.' },
        { kind: 'cards', h: 'Dua jalur yang berbeda', cards: [{ tone: 'plain', label: 'Jalur seleksi resmi', text: 'Jadwal tetap, syarat wajib berupa angka, seleksi administrasi yang ketat, tes yang seragam. Rekomendasi orang dalam hampir tidak berpengaruh.' }, { tone: 'plain', label: 'Jalur relasi', text: 'Ada posisi kosong, manajernya bertanya ke kenalannya, dan posisi itu sering terisi dalam beberapa minggu. Kamu perlu sudah dikenal sebelum lowongan dibuka.' }], foot: 'Kebanyakan lulusan baru perlu menempuh keduanya sekaligus.' },
        { kind: 'list', h: 'Tiga titik di mana usahamu *berpengaruh*', items: ['Sebelum melamar', 'Di tahap dokumen', 'Setelah setiap obrolan'], foot: 'Di antaranya, hampir tidak ada yang bisa kamu ubah. Mengetahui ini membuat pencarian terasa lebih tenang.' },
        { kind: 'point', n: '→', h: 'Tidak ada kabar *biasanya karena prosesnya,* bukan karena dirimu.', p: 'Ada kandidat internal, anggaran dibekukan, posisinya diubah, atau persetujuannya lambat.' },
        { kind: 'cta', h: 'Lowongan incaranmu ada di *jalur yang mana?*', p: 'Pelajaran lengkapnya ada di The Pack, Modul 1.' }
      ],
      en: [
        { kind: 'cover', fig: "13 stations", h: "The longest route from an open role to your first day. *Each one filters for something specific.*", cap: "Source: The Pack · 1.2 · Not every process passes through all of them",
          art: {type: "number", photo: "ridge", cut: "mountain", cutX: 330, cutY: 230, cutW: 620} },
        { kind: 'grid', h: 'Thirteen stations', items: ['A role opens', 'Internal search', 'Posting', 'Application', 'Administrative screening', 'CV screening', 'Online assessment', 'Group assessment or case', 'HR interview', 'User interview', 'Final or panel', 'Checks', 'Offer, and you start'], foot: 'Not every process passes through all of them.' },
        { kind: 'cards', h: 'Two different tracks', cards: [{ tone: 'plain', label: 'The process track', text: 'Fixed windows, hard eligibility rules, heavy administrative screening and standardised tests. Referrals carry little weight.' }, { tone: 'plain', label: 'The network track', text: 'A role opens, the manager asks around, and it is often filled within weeks. You need to be known before the posting.' }], foot: 'Most graduates need to run both at once.' },
        { kind: 'list', h: 'Three points where your effort *changes the outcome*', items: ['Before applying', 'At the paper gate', 'After each conversation'], foot: 'In between, there is almost nothing you can change. Knowing that makes a search calmer.' },
        { kind: 'point', n: '→', h: 'Silence is *usually the process,* not you.', p: 'An internal candidate, a frozen budget, a role that changed, or an approval that is slow.' },
        { kind: 'cta', h: 'Which *track* is your target role on?', p: 'The full lesson is in The Pack, Module 1.' }
      ]
    },
    caption: {
      id: `Dari “ada posisi kosong” sampai “kamu mulai bekerja”, sebuah proses bisa melewati sampai tiga belas tahap. Setiap tahap menyaring satu hal.

Dan prosesnya berjalan di dua jalur:
Jalur seleksi resmi: jadwal tetap, syarat berupa angka, tes
Jalur relasi: posisi terisi lewat obrolan, sering sebelum lowongannya muncul

Kebanyakan lulusan baru perlu menempuh keduanya sekaligus.

Satu hal lagi: tidak ada kabar biasanya karena prosesnya, bukan karena dirimu.

Lowongan incaranmu ada di jalur yang mana?

${TAGS.id} #LamarKerja #Rekrutmen #FreshGraduate`,
      en: `From “a role opens” to “you start”, a hiring process can pass through up to thirteen stations. Each one filters for something specific.

And the line runs on two tracks:

The process track: fixed windows, hard eligibility rules, heavy screening and standardised tests. Referrals carry little weight.

The network track: a role opens, the manager asks around, and it is often filled within weeks. You need to be known before the posting.

Most graduates need to run both at once, and they reward different things: preparation and precision on one, being known on the other.

You have real influence at three points: before applying, at the paper gate, and after each conversation. In between, almost none.

One more thing. Silence after an application is usually the process, not you.

Which track is your target role on?

${TAGS.en} #JobSearch #Graduates`
    }
  },
  {
    id: 'b4-three-ways', series: 'ba', family: 'structured', ground: 'paper', photo: 'arrow', end: 'pen', no: '04', week: 4, slug: 'three-versions', source: 'The Pack · 3.4',
    slides: {
      id: [
        { kind: 'cover', h: "Satu fakta, tiga *versi.*", sub: "Terlalu merendah, pas, atau berlebihan: perekrut bisa membedakannya. Bidik yang tengah.",
          art: {type: "swap", photo: "arrow", ah: 150, bh: 216, a: {label: "Terlalu merendah", text: "“Sempat kerja paruh waktu di kafe sambil kuliah.”"}, b: {label: "Pas", text: "“Melayani 120–150 pelanggan per sif selama 14 bulan…; melatih 3 barista baru.”"}, c: {label: "Berlebihan", text: "“Menjalankan operasional merek kopi ternama.”"}} },
        { kind: 'cards', h: 'Kerja paruh waktu di kafe', cards: [{ tone: 'weak', label: 'Terlalu merendah', text: '“Sempat kerja paruh waktu di kafe sambil kuliah.”' }, { tone: 'good', label: 'Pas', text: '“Melayani 120–150 pelanggan per sif selama 14 bulan sambil menjalani kuliah penuh; melatih 3 barista baru.”' }, { tone: 'over', label: 'Berlebihan', text: '“Menjalankan operasional merek kopi ternama dan mengubah total pengalaman pelanggannya.”' }] },
        { kind: 'cards', h: 'Mencari sponsor untuk acara kampus', cards: [{ tone: 'weak', label: 'Terlalu merendah', text: '“Sedikit bantu-bantu urusan sponsor.”' }, { tone: 'good', label: 'Pas', text: '“Mendapatkan 4 dari 11 sponsor tim dan menyusun paket bertingkat yang dipresentasikan tim.”' }, { tone: 'over', label: 'Berlebihan', text: '“Seorang diri menggalang Rp 85 juta.”' }] },
        { kind: 'point', n: '→', h: 'Melaporkan apa yang kamu kerjakan *bukan sombong.*', p: 'Rasa sungkan membuat kebanyakan gambaran diri jauh di bawah rekam jejak sebenarnya. Kalau sesuatu tidak bisa kamu katakan secara positif sekaligus jujur, pertimbangkan untuk tidak menuliskannya.' },
        { kind: 'cta', h: 'Tulis satu butirmu *dalam tiga versi.*', p: 'Pelajaran lengkapnya ada di The Pack, Modul 3.' }
      ],
      en: [
        { kind: 'cover', h: "One fact, three *versions.*", sub: "Undersold, sold well, or oversold: a recruiter can tell which. Aim for the middle.",
          art: {type: "swap", photo: "arrow", ah: 150, bh: 216, a: {label: "Too negative", text: "“Did some part-time work in a café while studying.”"}, b: {label: "Good selling", text: "“Served 120–150 customers a shift for 14 months…; trained 3 new baristas.”"}, c: {label: "Over the top", text: "“Ran operations for a leading coffee brand.”"}} },
        { kind: 'cards', h: 'A part-time job in a café', cards: [{ tone: 'weak', label: 'Too negative', text: '“Did some part-time work in a café while studying.”' }, { tone: 'good', label: 'Good selling', text: '“Served 120–150 customers a shift for 14 months alongside a full course load; trained 3 new baristas.”' }, { tone: 'over', label: 'Over the top', text: '“Ran operations for a leading coffee brand and transformed its customer experience.”' }] },
        { kind: 'cards', h: 'Finding sponsors for a campus event', cards: [{ tone: 'weak', label: 'Too negative', text: '“Helped a bit with the sponsorship.”' }, { tone: 'good', label: 'Good selling', text: '“Secured 4 of the team’s 11 sponsors and drafted the tiered package the team pitched.”' }, { tone: 'over', label: 'Over the top', text: '“Single-handedly raised Rp 85 million.”' }] },
        { kind: 'point', n: '→', h: 'Reporting what you did *is not boasting.*', p: 'Modesty keeps most self-descriptions well inside the real record. If you cannot say something positively and truthfully, consider not saying it.' },
        { kind: 'cta', h: 'Write one bullet *three ways.*', p: 'The full lesson is in The Pack, Module 3.' }
      ]
    },
    caption: {
      id: `Fakta yang sama bisa ditulis dalam tiga versi.

Terlalu merendah: “Sempat kerja paruh waktu di kafe sambil kuliah.”
Pas: “Melayani 120–150 pelanggan per sif selama 14 bulan sambil menjalani kuliah penuh; melatih 3 barista baru.”
Berlebihan: “Menjalankan operasional merek kopi ternama.”

Kebanyakan dari kita menulis versi pertama karena sungkan. Padahal melaporkan apa yang kamu kerjakan bukan sombong.

Bidik yang tengah: benar dan positif.

Coba tulis satu butir CV-mu dalam tiga versi, lalu pilih yang tengah.

${TAGS.id} #TipsCV #FreshGraduate #LamarKerja`,
      en: `The same fact can be written three ways.

Too negative: “Did some part-time work in a café while studying.”

Good selling: “Served 120–150 customers a shift for 14 months alongside a full course load; trained 3 new baristas.”

Over the top: “Ran operations for a leading coffee brand and transformed its customer experience.”

Most graduates write the first version out of modesty. But reporting what you did is not boasting, and the third version is the one that sinks an application.

Aim for the middle: true and positive. And if you cannot say something positively and truthfully, consider leaving it out.

An exercise that takes five minutes: take one bullet from your CV and write all three versions.

${TAGS.en} #CV #Graduates`
    }
  },
  {
    id: 'i4-salary', series: 'room', ground: 'night', photo: 'offer', end: 'handshake', no: '04', week: 4, slug: 'salary-expectations', source: 'The Rope · 5.3',
    slides: {
      id: [
        { kind: 'cover', fig: "Rp 6,5–8 juta", h: "Rentang hasil riset, bukan “terserah”. *Angka pertama menjadi jangkar.*", cap: "Contoh dari The Rope · 5.3 · Gaji kotor per bulan, Jakarta",
          art: {type: "number", photo: "offer", pos: "50% 30%", cut: "handshake", cutX: 470, cutY: 200, cutW: 470} },
        { kind: 'compare', h: 'Menit kelima wawancara telepon', a: { label: 'Sebelum', text: '“Terserah perusahaan saja, Bu, yang penting saya bisa belajar.”' }, b: { label: 'Sesudah', text: '“Berdasarkan riset saya untuk posisi sejenis di Jakarta, survei tahunan dan dua lowongan yang mencantumkan kisaran, angkanya Rp 6,5 sampai 8 juta kotor per bulan. Tapi saya lebih ingin memahami total paketnya.”' }, why: '“Terserah” menunjukkan kamu belum riset, dan menyerahkan jangkarnya ke HR.' },
        { kind: 'list', h: 'Dari mana angkanya', items: ['Survei gaji dari firma rekrutmen', 'Lowongan yang mencantumkan kisaran', 'Alumni dan senior', 'Data komunitas, kalau ada', 'Upah minimum kota sebagai batas bawah'], foot: 'Rentangmu adalah irisan dari sumber-sumber itu, untuk kota yang sama.' },
        { kind: 'list', h: 'Empat bentuk jawaban', items: ['Rentang hasil riset', 'Program berpaket tetap: tanyakan komponennya, dahulukan programnya', 'Minta rentang dari mereka', 'Gaji sebelumnya, apa adanya'], foot: 'Sebut sebagai gaji kotor per bulan, kecuali diminta lain.' },
        { kind: 'cta', h: 'Cari *tiga sumber* sebelum wawancara berikutnya.', p: 'Pelajaran lengkapnya ada di The Rope, Modul 5.' }
      ],
      en: [
        { kind: 'cover', fig: "Rp 6.5–8 million", h: "A researched range, not “up to you”. *The first number anchors.*", cap: "Example from The Rope · 5.3 · Gross a month, Jakarta",
          art: {type: "number", photo: "offer", pos: "50% 30%", cut: "handshake", cutX: 470, cutY: 200, cutW: 470} },
        { kind: 'compare', h: 'The fifth minute of a phone screen', a: { label: 'Before', text: '“It’s up to the company, as long as I can learn.”' }, b: { label: 'After', text: '“Based on my research for similar roles in Jakarta, an annual survey and two postings that state a range, the figure is Rp 6.5 to 8 million gross a month. But I would like to understand the total package.”' }, why: '“Up to you” signals no research and hands the anchor to HR.' },
        { kind: 'list', h: 'Where the number comes from', items: ['Recruitment-firm salary surveys', 'Postings that state a range', 'Alumni and seniors', 'Community data, where it exists', 'The city’s minimum wage as the floor'], foot: 'Your range is where those sources overlap, for the same city.' },
        { kind: 'list', h: 'Four shapes of answer', items: ['A researched range', 'A fixed-package programme: ask for the components, put the programme first', 'Ask for their range', 'Your previous salary, truthfully'], foot: 'State it as gross monthly unless asked otherwise.' },
        { kind: 'cta', h: 'Find *three sources* before your next interview.', p: 'The full lesson is in The Rope, Module 5.' }
      ]
    },
    caption: {
      id: `“Berapa ekspektasi gaji Anda?”

“Terserah perusahaan saja” terdengar sopan, tapi artinya kamu belum riset, dan kamu menyerahkan angka pertama ke HR.

Angka pertama menjadi jangkar. Jadi sebutlah rentang yang punya dasar: survei gaji, lowongan yang mencantumkan kisaran, alumni dan senior, dengan upah minimum kota sebagai batas bawah.

Sebut sebagai gaji kotor per bulan, dan tanyakan total paketnya.

Simpan untuk wawancara berikutnya.

${TAGS.id} #TipsWawancara #NegosiasiGaji #InterviewKerja`,
      en: `“What are your salary expectations?”

“It’s up to the company” sounds polite. What it says is that you have not done the research, and it hands the first number to HR.

The first number anchors. So name a range with a basis:

• recruitment-firm salary surveys
• postings that state a range
• alumni and seniors in similar roles
• the city’s minimum wage as the floor

Your range is where those sources overlap, for the same city. State it as gross monthly, and ask about the total package.

One exception: structured programmes usually have a fixed package. There, the right move is to ask what it includes.

How did you answer this the last time you were asked?

${TAGS.en} #Interviews #SalaryNegotiation`
    }
  }
];

/* Reels: a lesson film in a vertical frame, with its subtitles set large under the picture */
const reels = [
  { id: 'r1', week: 1, film: 'map-1-1-two-muscles', source: 'The Map · 1.1', title: { id: 'Dua otot: *adaptabilitas dan ketangguhan*', en: 'Two muscles: *adaptability and resilience*' },
    caption: { id: `Dua kabar buruk dalam satu pagi. Tapi keduanya bukan masalah yang sama.

Yang satu menuntutmu mengubah cara kerja: itu adaptabilitas. Yang lain menguras energimu, dan untuk memulihkannya kamu butuh ketangguhan. Keduanya bisa dilatih.

Satu menit dari The Map, pelajaran 1.1.

${TAGS.id} #Adaptabilitas #Resiliensi #PengembanganDiri` } },
  { id: 'r2', week: 2, film: 'pack-3-4-a-number-you-can-defend', source: 'The Pack · 3.4', title: { id: 'Angka yang *bisa dipertanggungjawabkan*', en: 'A number *you can defend*' },
    caption: { id: `“Aku tidak punya angka untuk CV-ku.” Hampir tidak pernah benar.

Skala, frekuensi, waktu, atau uang: salah satunya hampir selalu bisa dihitung. Yang penting, angkanya bisa kamu pertanggungjawabkan saat ditanya di wawancara.

Satu menit dari The Pack, pelajaran 3.4.

${TAGS.id} #TipsCV #LamarKerja #FreshGraduate` } },
  { id: 'r3', week: 3, film: 'rope-1-2-nine-kami', source: 'The Rope · 1.2', title: { id: 'Sembilan “kami”, *satu “saya”*', en: 'Nine “we”, *one “I”*' },
    caption: { id: `Nadia memutar ulang rekaman simulasi wawancaranya dan menghitung: sembilan kali “kami”, satu kali “saya”.

Ceritanya nyata, tapi perannya sendiri tidak terlihat. Dan yang dinilai pewawancara adalah peranmu.

Satu menit dari The Rope, pelajaran 1.2. Lima ciri jawaban bernilai tinggi ada di Catatan Jalur minggu ini.

${TAGS.id} #TipsWawancara #InterviewKerja #FreshGraduate` } },
  { id: 'r4', week: 4, film: 'pack-4-machine-sorts', source: 'The Pack · Modul 4', title: { id: 'Mesin memilah, *manusia memutuskan*', en: 'The machine sorts, *a person decides*' },
    caption: { id: `ATS tidak “menolak” CV-mu. Mesin memilah, manusia yang memutuskan.

Yang bisa kamu kendalikan: CV yang terbaca, syarat wajib yang tercakup, dan berkas yang lengkap dan konsisten.

Satu menit dari The Pack, Modul 4.

${TAGS.id} #ATS #TipsCV #LamarKerja` } }
];

/* which post goes out on which day: Instagram four a week, LinkedIn three */
const calendar = {
  instagram: { days: ['Senin', 'Rabu', 'Jumat', 'Minggu'], time: '19.00 WIB', order: ['trail', 'ba', 'room', 'minute'] },
  linkedin: { days: ['Tuesday', 'Wednesday', 'Thursday'], time: '08.00 WIB', order: ['trail', 'ba', 'room'] }
};

module.exports = { SERIES, posts, reels, calendar };
