/**
 * E-mail through Resend (https://resend.com). Nothing here runs without
 * RESEND_API_KEY and a verified sending domain (SPF, DKIM, DMARC on
 * metanoialabs.net). Every function returns { sent, reason } and never throws,
 * so a missing provider degrades to "not sent" that the caller can report
 * honestly to the user.
 *
 * Every attempt is written to mail_log when a database is bound (class, kind,
 * recipient hash, day, status): the lifecycle quota and the "send once" rules
 * in server/lib/lifecycle.js read that table. Transactional mail is never held
 * back by the quota; the Worker caps lifecycle mail before calling sendMail.
 */

const RESEND = 'https://api.resend.com/emails';

export async function sendMail(env, { to, subject, text, html, replyTo, headers, cls = 'transactional', kind = 'other', ref = null }) {
  if (!env.RESEND_API_KEY) return { sent: false, reason: 'mail not configured' };
  if (!to) return { sent: false, reason: 'no recipient' };
  let result;
  try {
    const r = await fetch(RESEND, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${env.RESEND_API_KEY}` },
      body: JSON.stringify({ from: env.MAIL_FROM || 'Metanoia Labs <hello@metanoialabs.net>', to: [to], subject, text, html: html || `<pre style="font:15px/1.5 -apple-system,Segoe UI,sans-serif;white-space:pre-wrap">${escapeHtml(text)}</pre>`, ...(replyTo ? { reply_to: replyTo } : {}), ...(headers ? { headers } : {}) })
    });
    if (!r.ok) {
      /* visible in Pages → Deployments → Functions → Real-time logs; the body names the cause (domain, from address, quota) */
      let detail = '';
      try { detail = (await r.text()).slice(0, 300); } catch (e) {}
      console.error('resend', r.status, subject, detail);
      result = { sent: false, reason: `provider ${r.status}` };
    } else result = { sent: true };
  } catch (e) {
    console.error('resend unreachable', String(e && e.message || e).slice(0, 200));
    result = { sent: false, reason: 'provider unreachable' };
  }
  await logMail(env, { cls, kind, ref, to, sent: result.sent, reason: result.reason });
  return result;
}

async function logMail(env, { cls, kind, ref, to, sent, reason }) {
  if (!env.DB) return;
  try {
    const now = new Date().toISOString();
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(to).trim().toLowerCase()));
    const toHash = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    await env.DB.prepare('INSERT INTO mail_log (id, class, kind, ref, to_hash, day, status, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(crypto.randomUUID().replace(/-/g, ''), cls, kind, ref, toHash, now.slice(0, 10), sent ? 'sent' : 'failed', sent ? null : (reason || null), now).run();
  } catch (e) {
    /* the table arrives with migration 0004; a missing table must never block a message */
    console.error('mail_log', String(e && e.message || e).slice(0, 200));
  }
}

/**
 * Many messages in one provider call (Resend batch API, up to 100 messages per call). Letters and the daily
 * lifecycle run use it, so a day's mail costs one outbound request whatever its size, which keeps the Worker
 * inside the free plan's limit on outbound requests. The provider accepts or rejects the call as a whole; the
 * caller decides what to do with a rejection. Only accepted messages are written to mail_log.
 *   messages: [{ to, subject, text, html, headers, kind?, ref? }]   (kind and ref default to the call's)
 * Without a mail key nothing is sent. MAIL_MOCK=1 (local runs and the end-to-end workflow only) records the
 * messages as sent so the batch logic can be tested without a provider.
 */
export async function sendMailBatch(env, messages, { cls = 'lifecycle', kind = 'letter', ref = null } = {}) {
  if (!messages || !messages.length) return { sent: 0 };
  if (messages.length > 100) return { sent: 0, reason: 'batch too large' };
  let mock = false;
  if (!env.RESEND_API_KEY) {
    if (env.MAIL_MOCK !== '1') return { sent: 0, reason: 'mail not configured' };
    mock = true;
  } else {
    try {
      const from = env.MAIL_FROM || 'Metanoia Labs <hello@metanoialabs.net>';
      const r = await fetch(RESEND + '/batch', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${env.RESEND_API_KEY}` },
        body: JSON.stringify(messages.map(m => ({ from, to: [m.to], subject: m.subject, text: m.text, html: m.html, headers: m.headers })))
      });
      if (!r.ok) {
        let detail = '';
        try { detail = (await r.text()).slice(0, 300); } catch (e) {}
        console.error('resend batch', r.status, detail);
        return { sent: 0, reason: `provider ${r.status}` };
      }
    } catch (e) {
      console.error('resend unreachable', String(e && e.message || e).slice(0, 200));
      return { sent: 0, reason: 'provider unreachable' };
    }
  }
  if (env.DB) {
    try {
      const now = new Date().toISOString();
      const stmt = env.DB.prepare('INSERT INTO mail_log (id, class, kind, ref, to_hash, day, status, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
      const rows = [];
      for (const m of messages) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(m.to).trim().toLowerCase()));
        const toHash = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
        rows.push(stmt.bind(crypto.randomUUID().replace(/-/g, ''), cls, m.kind || kind, m.ref === undefined ? ref : m.ref, toHash, now.slice(0, 10), 'sent', null, now));
      }
      await env.DB.batch(rows);
    } catch (e) { console.error('mail_log', String(e && e.message || e).slice(0, 200)); }
  }
  return { sent: messages.length, mock };
}

const escapeHtml = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const MONTHS = { en: ['January','February','March','April','May','June','July','August','September','October','November','December'], id: ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'] };
/* 'YYYY-MM-DD' → '14 December 2026' / '14 Desember 2026' (a calendar day, so no time zone is involved) */
export const longDay = (iso, locale) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); if (!m) return String(iso || ''); return `${Number(m[3])} ${MONTHS[locale === 'id' ? 'id' : 'en'][Number(m[2]) - 1]} ${m[1]}`; };

/* what the account can open, in one sentence: { kind: 'beta' | 'all' | 'grace' | 'sample', until, pricingUrl } */
const ACCESS = {
  en: a => a.kind === 'beta' ? 'During the beta, every product is open to your account.'
    : a.kind === 'all' ? 'Every product is open to your account.'
    : a.kind === 'grace' ? `Every product is open to your account until ${a.until}. After that the first lesson of each stays open, and a membership opens the rest.`
    : `The first lesson of every product is open to your account, and a membership opens all five:\n${a.pricingUrl}`,
  id: a => a.kind === 'beta' ? 'Selama masa beta, semua produk terbuka untuk akunmu.'
    : a.kind === 'all' ? 'Semua produk terbuka untuk akunmu.'
    : a.kind === 'grace' ? `Semua produk terbuka untuk akunmu sampai ${a.until}. Setelah itu pelajaran pertama setiap produk tetap terbuka, dan keanggotaan membuka sisanya.`
    : `Pelajaran pertama setiap produk terbuka untuk akunmu, dan keanggotaan membuka kelima produk:\n${a.pricingUrl}`
};

/* the countdown's advice for each step (days before the exam) */
const EXAM_STEPS = {
  en: {
    30: 'A month is enough time to move a score. This week, take one diagnostic to see where you stand, then put three short sessions a week in your plan, weakest section first. Short and regular beats long and rare.',
    14: 'Two weeks out. Open your weakness map and spend most of this week on the two weakest sub-types: untimed first, then timed. End the week with one full mock under exam timing.',
    7: 'One week out. Take a full mock under real timing this week, then go through every wrong answer in your error log. From here on, practise the format rather than learning new material.',
    3: 'Three days out. Keep sessions short: one timed set of 15 to 20 items a day keeps you sharp without tiring you. Settle the practical side now: the venue or the online setup, your ID and documents, and when you need to be there.',
    1: 'No new material today: a short warm-up at most, then rest. Sleep does more for tomorrow than one more set. On the day, read the instructions slowly, and when an item stalls, move on and come back to it if time allows.'
  },
  id: {
    30: 'Sebulan cukup untuk menaikkan skor. Minggu ini, kerjakan satu diagnostik untuk melihat posisimu, lalu masukkan tiga sesi singkat per minggu ke rencanamu, mulai dari bagian terlemah. Singkat dan rutin mengalahkan panjang dan jarang.',
    14: 'Dua minggu lagi. Buka peta kelemahanmu dan habiskan sebagian besar minggu ini pada dua subtipe terlemah: tanpa batas waktu dulu, lalu dengan waktu. Tutup minggu ini dengan satu simulasi penuh dengan waktu ujian.',
    7: 'Seminggu lagi. Kerjakan satu simulasi penuh dengan waktu sungguhan minggu ini, lalu telusuri setiap jawaban salah di log kesalahanmu. Mulai sekarang, latih formatnya, bukan mempelajari materi baru.',
    3: 'Tiga hari lagi. Buat sesi tetap singkat: satu set berwaktu berisi 15 sampai 20 soal sehari menjaga ketajaman tanpa melelahkan. Bereskan sisi praktisnya sekarang: lokasi atau perangkat untuk tes daring, KTP dan dokumen, serta jam kamu harus tiba.',
    1: 'Tidak ada materi baru hari ini: paling banyak pemanasan singkat, lalu istirahat. Tidur lebih berguna untuk besok daripada satu set lagi. Saat ujian, baca petunjuk dengan tenang, dan jika satu soal macet, lanjutkan dulu lalu kembali bila waktu masih ada.'
  }
};

const T = {
  en: {
    verifySubject: 'Confirm your Metanoia Labs e-mail',
    verify: (name, url) => `Hi ${name},\n\nConfirm this address to finish setting up your Metanoia Labs account:\n${url}\n\nThe link works for 24 hours. If you did not create an account, ignore this message.\n\nMetanoia Labs`,
    resetSubject: 'Reset your Metanoia Labs password',
    reset: (name, url) => `Hi ${name},\n\nSomeone asked to reset the password for this account. If that was you, choose a new password here:\n${url}\n\nThe link works for one hour. If it was not you, nothing changes.\n\nMetanoia Labs`,
    mentorSubject: 'Your mentor application has been received',
    mentor: (name, id) => `Hi ${name},\n\nThank you for applying to mentor with Metanoia Labs. Your application (reference ${id}) has been stored and a member of the team will review it. We reply to every application within ten business days.\n\nMetanoia Labs`,
    mentorInviteSubject: 'Your Metanoia Labs mentor account is ready',
    mentorInvite: (name, url) => `Hi ${name},\n\nYour mentor application to Metanoia Labs has been accepted, and an account is ready for you under this address.\n\nChoose a password to open it:\n${url}\n\nThe link works for seven days. After that, use "Forgot password" on the sign-in page and a new link will reach this address.\n\nIf you did not apply to mentor with Metanoia Labs, ignore this message and nothing happens.\n\nMetanoia Labs`,
    enterpriseSubject: 'Your enterprise inquiry has been received',
    enterprise: (name, id) => `Hi ${name},\n\nThank you for your inquiry (reference ${id}). We respond within two business days with a scoped recommendation.\n\nMetanoia Labs`,
    newsletterSubject: 'Confirm your subscription to Letters from the expedition',
    newsletter: url => `Confirm that you want to receive Letters from the expedition from Metanoia Labs:\n${url}\n\nIf you did not sign up, ignore this message and nothing will be sent.\n\nMetanoia Labs`,
    waitlistSubject: 'You are on the Metanoia Labs waitlist',
    waitlist: name => `Hi${name ? ' ' + name : ''},\n\nYou are on the list. Accounts on Metanoia Labs open in stages, and this address will get one message from us when yours is ready, with nothing else in between.\n\nUntil then the free Career Map assessment is open to everyone at https://metanoialabs.net/career-map-assessment\n\nIf you did not ask for this, ignore this message and nothing further will be sent.\n\nMetanoia Labs`,
    magicSubject: 'Your sign-in link for Metanoia Labs',
    magic: (url, minutes) => `Hi,\n\nHere is your one-time sign-in link for Metanoia Labs:\n${url}\n\nIt works for ${minutes} minutes and only once. If you did not ask for it, ignore this message and nothing changes.\n\nMetanoia Labs`,
    resultsSubject: (total, band) => `Your Career Map result: ${total}/100, ${band}`,
    deleteConfirmSubject: 'Confirm the deletion of your Metanoia Labs account',
    deleteConfirm: (name, url) => `Hi${name ? ' ' + name : ''},\n\nYou asked to delete your Metanoia Labs account. Because this account signs in without a password, the address confirms it. Click to confirm:\n${url}\n\nThe link works for one hour. If you did not ask for this, ignore this message and nothing changes.\n\nMetanoia Labs`,
    deleteScheduledSubject: 'Your Metanoia Labs account will be deleted',
    deleteScheduled: (name, hours, cancelUrl) => `Hi${name ? ' ' + name : ''},\n\nYour deletion request is confirmed. Every device has been signed out, and the account, its progress, results and sessions will be removed within ${hours} hours. You will receive one last message when that has happened.\n\nChanged your mind? Cancel here before then and everything stays as it was:\n${cancelUrl}\n\nMetanoia Labs`,
    deletedSubject: 'Your Metanoia Labs account has been deleted',
    deleted: (name) => `Hi${name ? ' ' + name : ''},\n\nYour Metanoia Labs account and the data held with it have been deleted: profile, progress, results, applications, sessions and the record of the e-mail we sent you. Usage statistics that were never linked to a name remain, and cannot be traced back to you.\n\nThank you for climbing with us. The free Career Map stays open to everyone at https://metanoialabs.net/career-map-assessment should you ever want to return.\n\nMetanoia Labs`,
    welcomeSubject: 'Welcome to Metanoia Labs',
    welcome: (name, access, assessmentUrl, portalUrl, labUrl, settingsUrl) => `Hi${name ? ' ' + name : ''},\n\nYour account is ready. Three things are worth doing in your first week:\n\n1. Take the Career Map (15 minutes). It scores you on the five gates of the hiring process and shows which one to work on first:\n${assessmentUrl}\n\n2. Open your first lesson:\n${portalUrl}\n${ACCESS.en(access)}\n\n3. Preparing for a test? Put the exam date in the Test Lab and tick "E-mail me a countdown". You will get a short note 30, 14, 7, 3 and 1 day before, each with the work that fits that moment:\n${labUrl}\n\nYour progress is saved to your account, so you can move between your laptop and your phone and carry on where you stopped.\n\nYour settings, including which e-mails you receive, are here:\n${settingsUrl}\n\nMetanoia Labs`,
    day7Subject: 'Your first week on the mountain',
    day7: (name, products, focus, access, examSet, portalUrl, assessmentUrl, labUrl, unsubscribe) => {
      const touched = products.length ? `It is a week since you joined Metanoia Labs. So far you have worked in ${products.join(', ')}. Pick up where you left off:\n${portalUrl}` : `It is a week since you joined Metanoia Labs, and you have not opened a lesson yet. The first one is a good place to start:\n${portalUrl}`;
      const next = focus
        ? `Your Career Map points at ${focus.name} (${focus.score}/15) as the gate to work on first. The product built for it is ${focus.product}:\n${focus.url}`
        : `The Career Map tells you which gate of the hiring process to work on first, in 15 minutes:\n${assessmentUrl}`;
      const exam = examSet ? '' : `\n\nGot a test date coming? Set it in the Test Lab and we will send a short countdown before it:\n${labUrl}`;
      return `Hi${name ? ' ' + name : ''},\n\n${touched}\n\n${next}\n\n${ACCESS.en(access)}${exam}\n\nFrom next week this note comes once a week, with what moved. You receive it because you opted in at registration. Stop it with one click (sign-in links and results you ask for still arrive):\n${unsubscribe}\n\nMetanoia Labs`;
    },
    examSubject: (exam, days) => days <= 1 ? `Tomorrow: your ${exam}` : `${days} days to your ${exam}`,
    exam: (name, exam, date, days, step, labUrl, official, stop) => `Hi${name ? ' ' + name : ''},\n\n${days <= 1 ? `Your ${exam} is tomorrow, ${date}.` : `Your ${exam} is on ${date}: ${days} days from today.`}\n\n${EXAM_STEPS.en[step]}\n\nOpen the Test Lab:\n${labUrl}${official ? '\n\nFormats, time limits and passing grades can change between rounds. Check the official announcement for yours.' : ''}\n\nYou asked for this countdown in the Test Lab. Stop it with one click:\n${stop}\n\nMetanoia Labs`,
    weakestSubject: (dim) => `One gate to work on first: ${dim}`,
    weakest: (name, dim, score, product, productUrl, resultUrl, total, band, unsubscribe) => `Hi${name ? ' ' + name : ''},\n\nA few days ago your Career Map came back at ${total}/100, ${band}. The dimension that scored lowest was ${dim}, at ${score}/15.\n\nThat is the gate to work on first, because the hiring process is sequential: a weak ${dim} is not compensated by a strong score elsewhere. The product built for it is ${product}:\n${productUrl}\n\nYour full report, with the 90-day route, is still open at:\n${resultUrl}\n\nYou asked for e-mail about your result when you took the assessment. Stop these follow-ups with one click:\n${unsubscribe}\n\nMetanoia Labs`,
    /* the two follow-ups for people who finished the Career Map and hold no pass (docs/25); sent only when the owner has turned them on */
    lessonSubject: (product) => `The first lesson of ${product} is open to you`,
    lesson: (name, dim, product, lessonUrl, sample, resultUrl, unsubscribe) => `Hi${name ? ' ' + name : ''},\n\nYour Career Map pointed at ${dim} as the gate to work on first. ${sample ? `The quickest way to judge whether ${product} would help is to read its first lesson. It is open to everyone, with no account and no payment:` : `${product} is the tracker that keeps the other four products moving. See what it does here:`}\n${lessonUrl}\n\n${sample ? 'Read it at your own pace. If it is useful, the rest of the product continues from there.\n\n' : ''}Your full report is still open at:\n${resultUrl}\n\nYou asked for e-mail about your result when you took the assessment. Stop these follow-ups with one click:\n${unsubscribe}\n\nMetanoia Labs`,
    offerSubject: (days) => `All five products for ${days} days`,
    offer: (name, score, price, perDay, days, pricingUrl, resultUrl, unsubscribe) => `Hi${name ? ' ' + name : ''},\n\nA last note about your Career Map result${score ? ` (${score})` : ''}.\n\nIf you want to work on it properly, a membership pass opens all five products: The Map, The Pack, The Rope, The Route and The Compass. All access for ${days} days is ${price}, about ${perDay} a day. It is paid once by QRIS, it never renews by itself, and it is refunded in full if you ask within 14 days.\n\nPasses and prices:\n${pricingUrl}\n\nIf now is not the time, the Career Map, your report and the first lesson of every product stay free:\n${resultUrl}\n\nThis is the last follow-up about this result. Stop e-mail about your result with one click:\n${unsubscribe}\n\nMetanoia Labs`,
    weeklySubject: 'Your week on the mountain',
    weekly: (name, products, lastAt, focus, portalUrl, assessmentUrl, unsubscribe) => {
      const touched = products.length ? `This week you worked in ${products.join(', ')}.` : 'Nothing moved this week.';
      const last = lastAt ? ` Your last session was on ${new Date(lastAt).toUTCString().slice(0, 16)}.` : '';
      const next = focus
        ? `Your Career Map still points at ${focus.name} (${focus.score}/15) as the gate to work on first. The product built for it is ${focus.product}:\n${focus.url}`
        : `If you have not taken the free Career Map assessment yet, it tells you which gate to work on first, in 15 minutes:\n${assessmentUrl}`;
      return `Hi${name ? ' ' + name : ''},\n\n${touched}${last}\n\n${next}\n\nPick up where you left off:\n${portalUrl}\n\nYou receive this weekly note because you opted in at registration. Stop it with one click (sign-in links and results you ask for still arrive):\n${unsubscribe}\n\nMetanoia Labs`;
    },
    results: (name, total, band, lines, url, days) => `Hi${name ? ' ' + name : ''},\n\nHere is your Career Map readiness result.\n\nOverall: ${total}/100, ${band}\n\n${lines.join('\n')}\n\nOpen the full report, with your strengths, the gaps that matter most and a 90-day route, at:\n${url}\n\nThe link works for ${days} days and shows only this report. You can download it as a PDF from that page.\n\nIf you did not take the assessment, ignore this message and nothing further will be sent.\n\nMetanoia Labs`
  },
  id: {
    verifySubject: 'Konfirmasi e-mail Metanoia Labs-mu',
    verify: (name, url) => `Halo ${name},\n\nKonfirmasi alamat ini untuk menyelesaikan pembuatan akun Metanoia Labs-mu:\n${url}\n\nTautan berlaku 24 jam. Jika kamu tidak membuat akun, abaikan pesan ini.\n\nMetanoia Labs`,
    resetSubject: 'Atur ulang kata sandi Metanoia Labs-mu',
    reset: (name, url) => `Halo ${name},\n\nSeseorang meminta pengaturan ulang kata sandi untuk akun ini. Jika itu kamu, pilih kata sandi baru di sini:\n${url}\n\nTautan berlaku satu jam. Jika bukan kamu, tidak ada yang berubah.\n\nMetanoia Labs`,
    mentorSubject: 'Lamaran mentormu telah kami terima',
    mentor: (name, id) => `Halo ${name},\n\nTerima kasih telah melamar sebagai mentor Metanoia Labs. Lamaranmu (referensi ${id}) telah tersimpan dan akan ditinjau oleh tim. Kami membalas setiap lamaran dalam sepuluh hari kerja.\n\nMetanoia Labs`,
    mentorInviteSubject: 'Akun mentor Metanoia Labs-mu sudah siap',
    mentorInvite: (name, url) => `Halo ${name},\n\nLamaranmu sebagai mentor Metanoia Labs diterima, dan akun atas alamat e-mail ini sudah kami siapkan.\n\nPilih kata sandi untuk membukanya:\n${url}\n\nTautan berlaku tujuh hari. Setelah itu, gunakan "Lupa kata sandi" di halaman masuk dan tautan baru akan dikirim ke alamat ini.\n\nJika kamu tidak pernah melamar sebagai mentor Metanoia Labs, abaikan pesan ini dan tidak ada yang berubah.\n\nMetanoia Labs`,
    enterpriseSubject: 'Pertanyaan enterprise Anda telah kami terima',
    enterprise: (name, id) => `Halo ${name},\n\nTerima kasih atas pertanyaan Anda (referensi ${id}). Kami merespons dalam dua hari kerja dengan rekomendasi yang terukur.\n\nMetanoia Labs`,
    newsletterSubject: 'Konfirmasi langgananmu untuk Surat dari ekspedisi',
    newsletter: url => `Konfirmasi bahwa kamu ingin menerima Surat dari ekspedisi dari Metanoia Labs:\n${url}\n\nJika kamu tidak mendaftar, abaikan pesan ini dan tidak ada yang akan dikirim.\n\nMetanoia Labs`,
    waitlistSubject: 'Kamu sudah masuk daftar tunggu Metanoia Labs',
    waitlist: name => `Halo${name ? ' ' + name : ''},\n\nKamu sudah masuk daftar. Akun Metanoia Labs dibuka bertahap, dan alamat ini akan menerima satu pesan dari kami saat giliranmu tiba, tanpa pesan lain di antaranya.\n\nSementara itu, asesmen Career Map gratis terbuka untuk semua orang di https://metanoialabs.net/career-map-assessment\n\nJika kamu tidak meminta ini, abaikan pesan ini dan tidak ada yang akan dikirim lagi.\n\nMetanoia Labs`,
    magicSubject: 'Tautan masuk Metanoia Labs-mu',
    magic: (url, minutes) => `Halo,\n\nIni tautan masuk sekali pakai untuk Metanoia Labs:\n${url}\n\nTautan berlaku ${minutes} menit dan hanya sekali. Jika kamu tidak memintanya, abaikan pesan ini dan tidak ada yang berubah.\n\nMetanoia Labs`,
    resultsSubject: (total, band) => `Hasil Career Map-mu: ${total}/100, ${band}`,
    deleteConfirmSubject: 'Konfirmasi penghapusan akun Metanoia Labs-mu',
    deleteConfirm: (name, url) => `Halo${name ? ' ' + name : ''},\n\nKamu meminta penghapusan akun Metanoia Labs-mu. Karena akun ini masuk tanpa kata sandi, alamat e-mail inilah yang mengonfirmasi. Klik untuk mengonfirmasi:\n${url}\n\nTautan berlaku satu jam. Jika kamu tidak memintanya, abaikan pesan ini dan tidak ada yang berubah.\n\nMetanoia Labs`,
    deleteScheduledSubject: 'Akun Metanoia Labs-mu akan dihapus',
    deleteScheduled: (name, hours, cancelUrl) => `Halo${name ? ' ' + name : ''},\n\nPermintaan penghapusanmu sudah dikonfirmasi. Semua perangkat telah dikeluarkan, dan akun ini beserta progres, hasil, dan sesinya akan dihapus dalam ${hours} jam. Kamu akan menerima satu pesan terakhir saat itu selesai.\n\nBerubah pikiran? Batalkan di sini sebelum itu dan semuanya tetap seperti semula:\n${cancelUrl}\n\nMetanoia Labs`,
    deletedSubject: 'Akun Metanoia Labs-mu telah dihapus',
    deleted: (name) => `Halo${name ? ' ' + name : ''},\n\nAkun Metanoia Labs-mu dan data yang tersimpan bersamanya telah dihapus: profil, progres, hasil, lamaran, sesi, dan catatan e-mail yang kami kirimkan kepadamu. Statistik penggunaan yang tidak pernah terhubung ke nama tetap ada, dan tidak bisa dilacak kembali kepadamu.\n\nTerima kasih telah mendaki bersama kami. Career Map gratis tetap terbuka untuk semua orang di https://metanoialabs.net/career-map-assessment jika suatu saat kamu ingin kembali.\n\nMetanoia Labs`,
    welcomeSubject: 'Selamat datang di Metanoia Labs',
    welcome: (name, access, assessmentUrl, portalUrl, labUrl, settingsUrl) => `Halo${name ? ' ' + name : ''},\n\nAkunmu sudah siap. Tiga hal yang layak dikerjakan di minggu pertamamu:\n\n1. Kerjakan Career Map (15 menit). Asesmen ini menilai lima gerbang proses rekrutmen dan menunjukkan gerbang mana yang perlu digarap lebih dulu:\n${assessmentUrl}\n\n2. Buka pelajaran pertamamu:\n${portalUrl}\n${ACCESS.id(access)}\n\n3. Sedang bersiap untuk tes? Masukkan tanggal ujianmu di Test Lab dan centang "Kirimi saya hitung mundur lewat e-mail". Kamu akan menerima catatan singkat 30, 14, 7, 3, dan 1 hari sebelumnya, masing-masing dengan latihan yang pas untuk saat itu:\n${labUrl}\n\nProgresmu tersimpan di akunmu, jadi kamu bisa berpindah antara laptop dan ponsel dan melanjutkan dari tempat kamu berhenti.\n\nPengaturanmu, termasuk e-mail apa saja yang kamu terima, ada di sini:\n${settingsUrl}\n\nMetanoia Labs`,
    day7Subject: 'Minggu pertamamu di gunung',
    day7: (name, products, focus, access, examSet, portalUrl, assessmentUrl, labUrl, unsubscribe) => {
      const touched = products.length ? `Sudah seminggu sejak kamu bergabung dengan Metanoia Labs. Sejauh ini kamu bekerja di ${products.join(', ')}. Lanjutkan dari tempat kamu berhenti:\n${portalUrl}` : `Sudah seminggu sejak kamu bergabung dengan Metanoia Labs, dan kamu belum membuka satu pelajaran pun. Pelajaran pertama adalah tempat yang baik untuk mulai:\n${portalUrl}`;
      const next = focus
        ? `Career Map-mu menunjuk ${focus.name} (${focus.score}/15) sebagai gerbang yang perlu digarap lebih dulu. Produk yang dibangun untuk itu adalah ${focus.product}:\n${focus.url}`
        : `Career Map menunjukkan gerbang proses rekrutmen mana yang perlu digarap lebih dulu, dalam 15 menit:\n${assessmentUrl}`;
      const exam = examSet ? '' : `\n\nAda tanggal tes yang mendekat? Masukkan di Test Lab dan kami akan mengirim hitung mundur singkat sebelumnya:\n${labUrl}`;
      return `Halo${name ? ' ' + name : ''},\n\n${touched}\n\n${next}\n\n${ACCESS.id(access)}${exam}\n\nMulai minggu depan catatan ini datang seminggu sekali, berisi apa yang bergerak. Kamu menerimanya karena memilihnya saat mendaftar. Hentikan dengan satu klik (tautan masuk dan hasil yang kamu minta tetap dikirim):\n${unsubscribe}\n\nMetanoia Labs`;
    },
    examSubject: (exam, days) => days <= 1 ? `Besok: ${exam}-mu` : `${days} hari lagi menuju ${exam}-mu`,
    exam: (name, exam, date, days, step, labUrl, official, stop) => `Halo${name ? ' ' + name : ''},\n\n${days <= 1 ? `${exam[0].toUpperCase() + exam.slice(1)}-mu besok, ${date}.` : `${exam[0].toUpperCase() + exam.slice(1)}-mu pada ${date}: ${days} hari dari hari ini.`}\n\n${EXAM_STEPS.id[step]}\n\nBuka Test Lab:\n${labUrl}${official ? '\n\nFormat, batas waktu, dan nilai ambang bisa berubah antarperiode. Periksa pengumuman resmi untuk periodemu.' : ''}\n\nKamu meminta hitung mundur ini di Test Lab. Hentikan dengan satu klik:\n${stop}\n\nMetanoia Labs`,
    weakestSubject: (dim) => `Satu gerbang untuk digarap lebih dulu: ${dim}`,
    weakest: (name, dim, score, product, productUrl, resultUrl, total, band, unsubscribe) => `Halo${name ? ' ' + name : ''},\n\nBeberapa hari lalu Career Map-mu menunjukkan ${total}/100, ${band}. Dimensi dengan skor terendah adalah ${dim}, yaitu ${score}/15.\n\nItulah gerbang yang perlu digarap lebih dulu, karena proses rekrutmen berjalan berurutan: ${dim} yang lemah tidak tertutup oleh skor tinggi di bagian lain. Produk yang dibangun untuk itu adalah ${product}:\n${productUrl}\n\nLaporan lengkapmu, dengan rute 90 hari, masih bisa dibuka di:\n${resultUrl}\n\nKamu meminta e-mail tentang hasilmu saat mengerjakan asesmen. Hentikan tindak lanjut ini dengan satu klik:\n${unsubscribe}\n\nMetanoia Labs`,
    lessonSubject: (product) => `Pelajaran pertama ${product} terbuka untukmu`,
    lesson: (name, dim, product, lessonUrl, sample, resultUrl, unsubscribe) => `Halo${name ? ' ' + name : ''},\n\nCareer Map-mu menunjukkan ${dim} sebagai gerbang yang perlu digarap lebih dulu. ${sample ? `Cara tercepat menilai apakah ${product} cocok untukmu adalah membaca pelajaran pertamanya. Pelajaran itu terbuka untuk semua orang, tanpa akun dan tanpa pembayaran:` : `${product} adalah pelacak yang menjaga keempat produk lain tetap berjalan. Lihat cara kerjanya di sini:`}\n${lessonUrl}\n\n${sample ? 'Baca dengan kecepatanmu sendiri. Kalau terasa berguna, isi produk selanjutnya melanjutkan dari sana.\n\n' : ''}Laporan lengkapmu masih bisa dibuka di:\n${resultUrl}\n\nKamu meminta e-mail tentang hasilmu saat mengerjakan asesmen. Hentikan tindak lanjut ini dengan satu klik:\n${unsubscribe}\n\nMetanoia Labs`,
    offerSubject: (days) => `Kelima produk selama ${days} hari`,
    offer: (name, score, price, perDay, days, pricingUrl, resultUrl, unsubscribe) => `Halo${name ? ' ' + name : ''},\n\nSatu catatan terakhir tentang hasil Career Map-mu${score ? ` (${score})` : ''}.\n\nKalau kamu ingin menggarapnya dengan serius, paket keanggotaan membuka kelima produk: The Map, The Pack, The Rope, The Route, dan The Compass. Semua akses selama ${days} hari seharga ${price}, sekitar ${perDay} per hari. Dibayar sekali lewat QRIS, tidak pernah diperpanjang otomatis, dan dananya dikembalikan penuh jika kamu memintanya dalam 14 hari.\n\nPaket dan harga:\n${pricingUrl}\n\nKalau sekarang belum waktunya, Career Map, laporanmu, dan pelajaran pertama setiap produk tetap gratis:\n${resultUrl}\n\nIni tindak lanjut terakhir tentang hasil ini. Hentikan e-mail tentang hasilmu dengan satu klik:\n${unsubscribe}\n\nMetanoia Labs`,
    weeklySubject: 'Minggumu di gunung',
    weekly: (name, products, lastAt, focus, portalUrl, assessmentUrl, unsubscribe) => {
      const touched = products.length ? `Minggu ini kamu bekerja di ${products.join(', ')}.` : 'Belum ada yang bergerak minggu ini.';
      const last = lastAt ? ` Sesi terakhirmu pada ${new Date(lastAt).toUTCString().slice(0, 16)}.` : '';
      const next = focus
        ? `Career Map-mu masih menunjuk ${focus.name} (${focus.score}/15) sebagai gerbang yang perlu digarap lebih dulu. Produk yang dibangun untuk itu adalah ${focus.product}:\n${focus.url}`
        : `Jika kamu belum mengerjakan asesmen Career Map gratis, asesmen itu menunjukkan gerbang mana yang perlu digarap lebih dulu, dalam 15 menit:\n${assessmentUrl}`;
      return `Halo${name ? ' ' + name : ''},\n\n${touched}${last}\n\n${next}\n\nLanjutkan dari tempat kamu berhenti:\n${portalUrl}\n\nKamu menerima catatan mingguan ini karena memilihnya saat mendaftar. Hentikan dengan satu klik (tautan masuk dan hasil yang kamu minta tetap dikirim):\n${unsubscribe}\n\nMetanoia Labs`;
    },
    results: (name, total, band, lines, url, days) => `Halo${name ? ' ' + name : ''},\n\nIni hasil kesiapan Career Map-mu.\n\nKeseluruhan: ${total}/100, ${band}\n\n${lines.join('\n')}\n\nBuka laporan lengkapnya, dengan kekuatanmu, celah yang paling menentukan, dan rute 90 hari, di:\n${url}\n\nTautan berlaku ${days} hari dan hanya menampilkan laporan ini. Kamu bisa mengunduhnya sebagai PDF dari halaman itu.\n\nJika kamu tidak mengerjakan asesmen ini, abaikan pesan ini dan tidak ada yang akan dikirim lagi.\n\nMetanoia Labs`
  }
};

const t = locale => T[locale === 'id' ? 'id' : 'en'];

export const mailVerify = (env, { to, name, url, locale }) => sendMail(env, { to, kind: 'verify', subject: t(locale).verifySubject, text: t(locale).verify(name, url) });
export const mailReset = (env, { to, name, url, locale }) => sendMail(env, { to, kind: 'reset', subject: t(locale).resetSubject, text: t(locale).reset(name, url) });
export const mailMentorReceived = (env, { to, name, id, locale }) => sendMail(env, { to, kind: 'mentor', ref: id, subject: t(locale).mentorSubject, text: t(locale).mentor(name, id) });
export const mailMentorInvite = (env, { to, name, url, locale, ref }) => sendMail(env, { to, kind: 'mentor-invite', ref, subject: t(locale).mentorInviteSubject, text: t(locale).mentorInvite(name, url) });
export const mailEnterpriseReceived = (env, { to, name, id, locale }) => sendMail(env, { to, kind: 'enterprise', ref: id, subject: t(locale).enterpriseSubject, text: t(locale).enterprise(name, id) });
export const mailNewsletterConfirm = (env, { to, url, locale }) => sendMail(env, { to, kind: 'newsletter', subject: t(locale).newsletterSubject, text: t(locale).newsletter(url) });
export const mailWaitlistReceived = (env, { to, name, locale }) => sendMail(env, { to, kind: 'waitlist', subject: t(locale).waitlistSubject, text: t(locale).waitlist(name) });
export const mailMagic = (env, { to, url, minutes, locale }) => sendMail(env, { to, kind: 'magic', subject: t(locale).magicSubject, text: t(locale).magic(url, minutes) });
export const mailResults = (env, { to, name, total, band, lines, url, days, locale, ref }) => sendMail(env, { to, kind: 'results', ref, subject: t(locale).resultsSubject(total, band), text: t(locale).results(name, total, band, lines, url, days) });

export const mailDeleteConfirm = (env, { to, name, url, locale, ref }) => sendMail(env, { to, kind: 'delete-confirm', ref, subject: t(locale).deleteConfirmSubject, text: t(locale).deleteConfirm(name, url) });
export const mailDeleteScheduled = (env, { to, name, hours, cancelUrl, locale, ref }) => sendMail(env, { to, kind: 'delete-scheduled', ref, subject: t(locale).deleteScheduledSubject, text: t(locale).deleteScheduled(name, hours, cancelUrl) });
export const mailDeleted = (env, { to, name, locale, ref }) => sendMail(env, { to, kind: 'deleted', ref, subject: t(locale).deletedSubject, text: t(locale).deleted(name) });

/* lifecycle class: built here, sent by server/lib/lifecycle.js in one batch a day, capped below the free tier.
   Opt-in messages carry a one-click unsubscribe in the body and the headers (RFC 2369 / 8058). */
export const unsubHeaders = url => ({ 'List-Unsubscribe': `<${url}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' });
export const weakestText = (locale, o) => ({ subject: t(locale).weakestSubject(o.dim), text: t(locale).weakest(o.name, o.dim, o.score, o.product, o.productUrl, o.resultUrl, o.total, o.band, o.unsubscribe) });
export const lessonText = (locale, o) => ({ subject: t(locale).lessonSubject(o.product), text: t(locale).lesson(o.name, o.dim, o.product, o.lessonUrl, !!o.sample, o.resultUrl, o.unsubscribe) });
export const offerText = (locale, o) => ({ subject: t(locale).offerSubject(o.days), text: t(locale).offer(o.name, o.score, o.price, o.perDay, o.days, o.pricingUrl, o.resultUrl, o.unsubscribe) });
export const weeklyText = (locale, o) => ({ subject: t(locale).weeklySubject, text: t(locale).weekly(o.name, o.products || [], o.lastAt, o.focus, o.portalUrl, o.assessmentUrl, o.unsubscribe) });
/* onboarding: the welcome once the address is confirmed (an account message: no opt-in needed, so no unsubscribe header),
   the first-week note for members who opted in (it takes the place of their first weekly summary), and the exam countdown
   the member asked for in the Test Lab, with its own one-click stop */
export const welcomeText = (locale, o) => ({ subject: t(locale).welcomeSubject, text: t(locale).welcome(o.name, o.access, o.assessmentUrl, o.portalUrl, o.labUrl, o.settingsUrl) });
export const day7Text = (locale, o) => ({ subject: t(locale).day7Subject, text: t(locale).day7(o.name, o.products || [], o.focus, o.access, !!o.examSet, o.portalUrl, o.assessmentUrl, o.labUrl, o.unsubscribe) });
export const examText = (locale, o) => ({ subject: t(locale).examSubject(o.exam, o.days), text: t(locale).exam(o.name, o.exam, o.date, o.days, o.step, o.labUrl, !!o.official, o.stop) });

/* internal notification to the team on every new lead */
export function mailLeadNotify(env, lead) {
  const to = env.LEADS_NOTIFY_TO;
  if (!to) return Promise.resolve({ sent: false, reason: 'LEADS_NOTIFY_TO unset' });
  const lines = Object.entries(lead.payload || {}).map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`).join('\n');
  return sendMail(env, {
    to, cls: 'internal', kind: 'notify', ref: lead.id,
    subject: `[Metanoia] New ${lead.kind} lead: ${lead.name || lead.email}`,
    text: `Kind: ${lead.kind}\nId: ${lead.id}\nE-mail: ${lead.email}\nSource: ${lead.source_page || ''}\n\n${lines}\n\nReview: ${env.SITE_URL || ''}/admin/`,
    replyTo: lead.email
  });
}
