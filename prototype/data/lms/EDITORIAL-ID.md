# Metanoia Labs: Panduan Editorial Bahasa Indonesia (LMS)

Suara: editor konten karier Indonesia yang berpengalaman, menulis untuk
mahasiswa dan profesional muda Indonesia. Cerdas, hangat, lugas, tidak
menggurui. Teks Indonesia **bukan terjemahan**: tulis seolah naskah aslinya
berbahasa Indonesia, untuk pembaca yang tidak pernah melihat versi Inggrisnya.

## Uji utama

Baca kalimatnya dengan suara keras. Kalau seorang mahasiswa tidak akan
mengucapkannya seperti itu kepada temannya, tulis ulang. Kalau maknanya baru
jelas setelah melihat versi Inggris, tulis ulang.

## Prinsip

1. **Makna dulu, baru kata.** Pahami maksud kalimat Inggrisnya, lalu sampaikan
   maksud itu dengan cara yang wajar dalam bahasa Indonesia. Jangan
   mempertahankan struktur, urutan, atau metafora Inggris kalau hasilnya kaku.
2. **Judul yang padat dalam bahasa Inggris hampir selalu perlu diurai.**
   “Two muscles, one loop” tidak bisa menjadi “Dua otot, satu putaran”.
   Tulis apa yang dimaksud: “Dua kemampuan, satu siklus pemulihan”.
3. **Metafora hanya dipakai kalau hidup dalam bahasa Indonesia.** Kalau
   tidak, ganti dengan makna harfiahnya (“a full stop” → “jalan buntu”,
   “taps your shoulder” → “menagih perhatian”, “levers” → “faktor” atau
   “cara”). Perumpamaan boleh dipertahankan sekali, di badan teks, dengan
   kata “seperti”.
4. **Subjek jelas, kalimat aktif, satu gagasan per kalimat.** Pecah kalimat
   panjang. Hindari “ia” atau “itu” untuk benda bila rujukannya kabur; ulangi
   saja nomina yang dimaksud.
5. **Hindari jejak Inggris.** Tidak ada “yang mana”, “di mana” sebagai
   penghubung, “melakukan + nomina”, “secara” berlebihan, “X lawan Y” untuk
   “X versus Y” (pakai “X atau Y”, “X dan Y”), “alih-alih” yang beruntun
   (pakai “bukan …, melainkan …”), dan “adalah tentang”.
6. **Ragam percakapan yang rapi.** Sapaan “kamu”; “kita” untuk pengalaman
   bersama; tidak ada “Anda”, kecuali dalam contoh ucapan kepada atasan
   (“Ibu”, “Bapak”, “Kakak” lebih wajar). Pakai “tidak”, bukan “tak”; “minggu”,
   bukan “pekan” (kecuali “akhir pekan”); “kalau” lebih sering daripada “jika”.
7. **Contoh harus terasa Indonesia.** Rupiah, IPK, dosen pembimbing, skripsi,
   organisasi kampus, magang, grup WhatsApp, sistem kebut semalam. Nama tokoh
   Indonesia. Contoh ucapan memakai sapaan yang lazim.
8. **Istilah asing**: pakai padanan Indonesia yang lazim. Pertahankan istilah
   Inggris hanya kalau memang dipakai sehari-hari di kantor Indonesia (CV,
   funnel, insight, deadline boleh “tenggat”, KPI, MECE, SMART). Saat sebuah
   istilah asing pertama kali muncul, jelaskan sekali dalam kurung.
9. **Satu konsep, satu istilah.** Slide, film, bacaan, kuis, dan halaman
   silabus harus memakai kata yang sama untuk konsep yang sama. Daftar di
   bawah ini mengikat.
10. **Isi tetap utuh.** Semua gagasan, angka, contoh, urutan langkah, dan
    penekanan (`<b>…</b>`) dipertahankan. Yang bebas diubah adalah susunan
    kalimatnya.
11. **Judul dan label**: ringkas, tanpa titik. Pada slide, frasa emas (`em`)
    harus muncul persis di dalam judul slide.
12. **Jangan** mengubah tag HTML, tanda panah, placeholder, nama produk (The
    Map, The Pack, The Rope, The Route, The Compass, The Range, Metanoia),
    nama alat, atau kode.

## Alat

- `node scripts/i18n/extract.js <slug> <pelajaran|module:N|all> [deck|film|body|earlier|all]`
  mencetak pasangan Inggris–Indonesia beserta kuncinya.
- `node scripts/i18n/apply.js <slug> <patch.txt> --lesson <n>` menerapkan teks
  baru per kunci; menolak kalau tag, panah, atau placeholder berubah.
- `node scripts/i18n/json.js extract|apply <spec.json> [patch.txt]` untuk
  naskah film; jumlah `*` (kata emas) harus tetap.
- `node scripts/i18n/check.js <slug> [--terms]` memeriksa frasa emas, tag, dan
  istilah yang sudah tidak dipakai.

## Glosarium The Map (mengikat)

**Modul 1.** setback → kegagalan · recovery loop → siklus pemulihan · Name →
Namai · Normalise → Bandingkan · Extract → Petik pelajaran · Next step →
Langkah berikutnya · base rate → angka rata-rata · two muscles → dua kemampuan
· verdict → vonis · full stop → jalan buntu · to-do item → tugas yang bisa
dikerjakan · self-talk → cara berbicara kepada diri sendiri · self-marketing →
memoles diri · honesty setting → penilaian yang jujur · Sunday signal → cek
hari Minggu · time budget → jatah waktu · working intention → niat yang
efektif · funnel (seleksi kerja) → seleksi berlapis.

**Modul 2.** lens → kacamata · self-directed → mandiri · trusted with others →
dipercaya dalam tim · the gap → jeda · stimulus → kejadian (nama model:
stimulus–jeda–respons) · ownership → tanggung jawab penuh · owner/passenger →
pengemudi/penumpang · script → skenario (warisan, media sosial, tawaran
pertama) · 3-year outcome → target 3 tahun · domain → bidang · evidence →
bukti · constraint → batasan · first landmark → patokan pertama · reverse
planning → menyusun rencana dari belakang · taps your shoulder → menagih
perhatian · graceful no → menolak dengan santun · weekly preview → tinjauan
mingguan.

**Modul 3.** loop → siklus · gap → kesenjangan (gap statement → rumusan
kesenjangan) · funnel → funnel · bottleneck → titik macet · hypothesis →
hipotesis; guess → dugaan · disprove → membantah · owner (of an action) →
penanggung jawab · solid goal → tujuan yang jelas · wish → keinginan ·
constraint (dalam tujuan) → syarat · option → pilihan · reason pyramid →
piramida alasan · weighted criteria → kriteria berbobot · impact × ease →
dampak × kemudahan · getting stuck → tersangkut.

**Modul 4.** burying the lead → inti pesan terkubur · curse of knowledge →
kutukan orang yang sudah paham · altitude → tiga tingkat ketinggian · insight
→ insight · close the loop → pastikan pesanmu sampai · cold email → email
perkenalan · interruption → dipotong · disagreeing upward → berbeda pendapat
dengan atasan · presence → pembawaan · vocal emphasis → penekanan suara ·
emotional connection → hubungan emosional · video call → rapat daring ·
grounding → menenangkan diri · the room → forum, pendengar, situasinya.

**Modul 5.** floor / target → batas minimum / target · stretch–recover →
dorong–pulih · effort dial → penentu rasa berat · levers → faktor · attention
(5.1) → konsentrasi; (5.3) → perhatian · working memory → daya ingat jangka
pendek · reframe → ubah cara pandang · positive reappraisal → cara pandang
baru yang positif · cool-down → pendinginan · self-compassion → berbelas kasih
pada diri sendiri · bids for connection → ajakan (kecil) untuk terhubung ·
turn toward / away / against → menanggapi / mengabaikan / menolak ·
compassion → kepedulian · vulnerability → keterbukaan · boundary → batasan ·
Disagreement Ladder → Tangga Berbeda Pendapat · fundamentals → ilmu dasar ·
tools expire → alat cepat usang · learning loop → siklus belajar · three
gates → tiga pintu · human in the loop → manusia yang tetap memegang kendali ·
tool (software) → aplikasi · employer → perusahaan · feedback → masukan ·
perceived effort → rasa berat · effort template → templat usaha · committed
action → tindakan berkomitmen · inner circle → lingkaran terdekat · cool-down
menu → daftar pendinginan · mismatch (conversation types) → salah sambung ·
understood disagreement → berbeda pendapat tetapi saling paham · restating →
mengulang dengan kata-kata sendiri · stakes → risiko · Task Exposure Map →
Peta Tugas dan AI · future scan → pemindaian masa depan · skill bets →
taruhan keterampilan · three chairs → tiga kursi · capture → penampung.

**Modul 6.** three-question debrief → refleksi tiga pertanyaan · worked
answer → contoh pembahasan · career signal → petunjuk karier · signal (to an
employer) → tanda minat · run (a track, a simulation) → kerjakan · direction
hypothesis → hipotesis arah · status call → rapat status · break point (in a
funnel) → titik macet · talent pool → daftar kandidat.

## Glosarium umum (semua produk)

adaptability → adaptabilitas · resilience → ketangguhan · self-awareness →
kesadaran diri · personal audit → audit pribadi · mindset → pola pikir ·
outcome → hasil akhir · framework → kerangka kerja · assessment → asesmen ·
takeaway → poin penting · module → modul · lesson → pelajaran · exhibit →
gambar · scenario → skenario · debrief → pembahasan · hiring manager → manajer
perekrut · offer → tawaran (kerja) · salary → gaji · negotiation → negosiasi ·
promotion → promosi · stakeholder → pemangku kepentingan · fit → kecocokan ·
screening → penyaringan · rejection → penolakan · follow-up → tindak lanjut ·
checklist → daftar periksa · benchmark → tolok ukur.

## Glosarium The Pack, The Rope, The Route (mengikat)

**The Pack.** pantry (evidence pantry) → lemari bahan · tracker → pelacak ·
bullet (CV) → poin · outreach message → pesan perkenalan · harvest note → kabar
perkembangan · process track / network track → jalur seleksi resmi / jalur
relasi · parse → membaca (oleh sistem) · knockout question → pertanyaan gugur ·
filter (recruiter) → filter · stylist, not ghostwriter → penata gaya, bukan
penulis bayaran · guardrail (prompt) → kalimat pengaman · ladder (SJT, TKP,
AKHLAK) → tangga skor · Booster / Obligate / Curmudgeon → nama tetap, dengan
penjelasan dalam kurung saat pertama muncul.

**The Rope.** Story Bank → Bank Cerita · depth card → kartu kedalaman · user
interview → wawancara user · scorecard → lembar penilaian · the room (panel)
→ peserta rapat / panel, bukan “ruangan”.

**The Route.** yield (of a role) → imbal hasil · asset gate → gerbang aset ·
way-station → perhentian · floor / Plan Z → jaring pengaman (Plan Z) · decision
gate → gerbang keputusan · tripwire → pemicu · presence → wibawa · sampled
moment → momen yang paling diingat · calibration room → rapat kalibrasi ·
monkey (Oncken) → beban tugas (“monyet”) · two-way / one-way door → pintu dua
arah (bisa dibatalkan) / pintu satu arah (sulit dibatalkan) · engineer the role
→ mengatur ulang peran. Nama lembar kerja tetap: Cetak Biru Lintasan Karier,
Sistem Visibilitas Pribadi, Berkas Kasus Promosi, Cetak Biru Lingkaran Dalam,
Portofolio Kehadiran Kepemimpinan.

**Aturan yang berubah-ubah** (pajak, BPJS, THR, PKWT, kisi-kisi seleksi):
tulis “(cek aturan terbaru)” / “(check the current rules)”, bukan “(verify)”
atau “(periksa)”, yang terbaca seperti catatan penulis.

**Alat slide.** `node scripts/i18n/decklint.js` memeriksa pola lemah di sumber
slide; `node scripts/i18n/deckpatch.js show|apply` menampilkan dan menerapkan
teks Indonesia baru per baris, tanpa menyentuh bahasa Inggris.

**Nada per produk**: The Map reflektif dan jelas; The Pack praktis dan taktis;
The Rope tenang dan percaya diri; The Route strategis; The Compass ringkas dan
suportif.
