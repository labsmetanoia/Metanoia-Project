/**
 * BUILD STATUS — SINGLE SOURCE OF TRUTH FOR "WHAT'S LIVE TODAY"
 * -------------------------------------------------------------
 * Rendered by js/build-status.js into every element marked
 * data-build-status (pricing page). Update the lists when something
 * ships or moves; never edit the rendered lists by hand.
 *
 * `follows` holds the rows that depend on how this deployment is switched on.
 * They are not placed by hand: the renderer asks the site itself (GET
 * /api/health for accounts, the e-mail link and each sign-in provider; GET
 * /api/billing/plans for passes) and puts each row under "live" or "in
 * development" accordingly. Until the site has answered, and on a host
 * without the API, they sit under "in development", the cautious side.
 *
 * The date is stamped by the build: scripts/build-site.py writes
 * data/build-status.json { updated, commit, range_companies, mind_palace_articles }
 * on every deploy and the renderer prefers it over `updated` below, which is
 * only the fallback for a static host without the build output. The renderer
 * also flags the board when the stamp is older than 45 days.
 *
 * The beta ended on 2026-11-22 (wrangler.toml BETA_ENDS_AT). Membership passes follow; until they
 * are on sale, members keep free access (docs/14 "Paid membership").
 */
window.MT_BUILD_STATUS = {
  updated: '2026-11-29',
  betaEndsAt: '2026-11-22',
  live: [
    { en: 'Career Map assessment with readiness score, report by e-mail', id: 'Asesmen Career Map dengan skor kesiapan, laporan lewat e-mail' },
    { en: 'The Gauntlet: full 8-gate guide, free and public', id: 'The Gauntlet: panduan 8 gerbang lengkap, gratis dan publik' },
    { en: 'The Map: 36 lessons across 8 modules, with assignments and grades', id: 'The Map: 36 pelajaran dalam 8 modul, dengan tugas dan nilai' },
    { en: 'The Pack: 9 modules plus the Test Lab (psychometric practice); group and case interviews are trained in The Rope', id: 'The Pack: 9 modul plus Test Lab (latihan psikotes); diskusi kelompok dan wawancara kasus dilatih di The Rope' },
    { en: 'The Rope: interview curriculum and simulations', id: 'The Rope: kurikulum wawancara dan simulasi' },
    { en: 'The Route: early-career curriculum', id: 'The Route: kurikulum awal karier' },
    { en: 'The Range: real companies, each on its own page', id: 'The Range: perusahaan nyata, masing-masing di halamannya sendiri' },
    { en: 'Mind Palace: articles, playbooks and signals', id: 'Mind Palace: artikel, playbook, dan sinyal' },
    { en: 'The Compass tracker (beta)', id: 'Pelacak The Compass (beta)' },
    { en: 'Progress saved to your account and carried across devices, Test Lab history included', id: 'Progres tersimpan di akunmu dan terbawa lintas perangkat, termasuk riwayat Test Lab' },
    { en: 'Your data: export everything, or delete the account, from Settings', id: 'Datamu: ekspor semuanya, atau hapus akun, dari Pengaturan' },
    { en: 'Four editions: Student, Fresh Graduate, Early Professional and Mature Professional', id: 'Empat edisi: Mahasiswa, Fresh Graduate, Profesional Muda, dan Profesional Berpengalaman' }
  ],
  follows: [
    { when: 'accounts', en: 'Accounts: open registration with e-mail and password', id: 'Akun: pendaftaran terbuka dengan e-mail dan kata sandi' },
    { when: 'magic', en: 'Sign in by a one-time e-mail link, no password', id: 'Masuk lewat tautan e-mail sekali pakai, tanpa kata sandi' },
    { when: 'google', en: 'Sign in with Google', id: 'Masuk dengan Google' },
    { when: 'linkedin', en: 'Sign in with LinkedIn', id: 'Masuk dengan LinkedIn' },
    { when: 'passes', en: 'Membership passes, paid once by QRIS', id: 'Paket keanggotaan, dibayar sekali lewat QRIS' }
  ],
  coming: [
    { en: 'Mentor matching (concierge first, software later)', id: 'Pencocokan mentor (manual dahulu, perangkat lunak kemudian)' },
    { en: 'Enterprise reporting (aggregate, anonymised)', id: 'Pelaporan Enterprise (agregat, dianonimkan)' }
  ]
};
