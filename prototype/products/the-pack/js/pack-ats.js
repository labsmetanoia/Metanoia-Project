/**
 * THE PACK — ATS CHECK v2 (station 2 of the Screening Gym)
 * --------------------------------------------------------
 * A CV read against ONE job description, the way a recruiter and an applicant tracking system
 * read it, computed on this device with rules the member can see:
 *   1. requirements — every requirement line of the job description, matched to the CV line that
 *      evidences it (met · partial · missing);
 *   2. keywords     — the hard skills, tools, qualifications and terms the posting repeats, found
 *      or missing, with the section to put them in;
 *   3. content      — each experience bullet: verb first, a number, duties phrasing, length;
 *   4. structure and ATS compatibility — contact line, standard headings, length, dates, tables
 *      and columns, symbols, personal data, file text.
 * Every finding is an issue card: what is wrong, why it matters, where in the CV, how to fix it,
 * and suggested wording; the CV is shown with the lines that need work highlighted.
 * With the AI coach open to the member, a deeper review (kind 'ats') reads both documents.
 *
 * Honesty contract: a transparent lint, not a prediction of any employer's system; counts are
 * counts ("7 of 11 requirements evidenced"), not invented percentages. The CV and the posting are
 * not uploaded unless the member asks for the AI review. History: localStorage 'mt_pack_ats'
 * (last 12 checks: role, company and counts, no CV text), mirrored to a signed-in member's
 * account by js/mt-progress.js.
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
  var LS = 'mt_pack_ats';
  function hist() { try { return JSON.parse(localStorage.getItem(LS) || '[]') || []; } catch (e) { return []; } }
  function saveHist(h) { try { localStorage.setItem(LS, JSON.stringify(h.slice(-12))); } catch (e) {} }

  /* ─── vocabulary ─── */
  var HEAD = {
    contact: /^(contact|kontak|personal (details|information|data)|data (diri|pribadi)|informasi pribadi)\b/i,
    summary: /^(summary|profile|professional summary|about( me)?|objective|career objective|ringkasan|profil|tentang (saya|diri)|tujuan karier)\b/i,
    experience: /^(work |professional |relevant )?(experience|employment( history)?|work history|career history|pengalaman( kerja| profesional)?|riwayat (pekerjaan|kerja))\b/i,
    education: /^(education|academic (background|history)|qualifications?|pendidikan|riwayat pendidikan|latar belakang pendidikan)\b/i,
    skills: /^(skills?|technical skills|core (skills|competencies)|competencies|keahlian|keterampilan|kemampuan|kompetensi)\b/i,
    projects: /^(projects?|proyek|portfolio|portofolio)\b/i,
    org: /^(organi[sz]ational experience|organi[sz]ations?|leadership( experience)?|extracurricular|activities|volunteer(ing)?|pengalaman organisasi|organisasi|kepemimpinan|kegiatan|relawan)\b/i,
    certs: /^(certifications?|certificates?|licen[cs]es?|courses|training|sertifikasi|sertifikat|pelatihan|kursus)\b/i,
    awards: /^(awards?|achievements?|honou?rs|prestasi|penghargaan)\b/i,
    languages: /^(languages?|bahasa)\b/i
  };
  var SEC_NAME = { contact: P('Contact', 'Kontak'), summary: P('Summary', 'Ringkasan'), experience: P('Experience', 'Pengalaman'), education: P('Education', 'Pendidikan'), skills: P('Skills', 'Keahlian'), projects: P('Projects', 'Proyek'), org: P('Organisations', 'Organisasi'), certs: P('Certifications', 'Sertifikasi'), awards: P('Awards', 'Prestasi'), languages: P('Languages', 'Bahasa'), top: P('Top of the CV', 'Bagian atas CV') };
  var VERBS = ('achieved analysed analyzed automated built cut created delivered designed developed drove generated grew implemented improved increased launched led managed mentored negotiated optimised optimized organised organized planned presented produced raised reduced redesigned resolved saved secured simplified streamlined supervised trained won wrote coordinated conducted prepared reconciled handled facilitated established initiated introduced audited forecast forecasted modelled modeled tested migrated served ran sold taught tutored translated answered processed recruited hosted maintained monitored compiled collected interviewed surveyed mapped calculated drafted edited published consolidated standardised standardized scheduled onboarded closed acquired expanded doubled tripled halved earned founded co-founded represented volunteered researched evaluated assessed identified proposed persuaded pitched supported ' +
    'mencapai menganalisis mengotomatisasi membangun memangkas membuat menyusun mengembangkan mendorong menghasilkan menumbuhkan menerapkan meningkatkan meluncurkan memimpin mengelola membimbing menegosiasikan mengoptimalkan mengorganisasi merencanakan mempresentasikan memproduksi menggalang mengurangi merancang menyelesaikan menghemat mendapatkan menyederhanakan mengawasi melatih memenangkan menulis mengoordinasikan melakukan menyiapkan merekonsiliasi menangani memfasilitasi mendirikan menginisiasi memperkenalkan mengaudit memproyeksikan memodelkan menguji memigrasikan menurunkan').split(' ');
  var VSET = {}; VERBS.forEach(function (v) { VSET[v] = 1; });
  var DUTY = /\b(responsible for|duties include|in charge of|tasked with|worked on|helped( to)?|assisted( with| in)?|involved in|bertanggung jawab|bertugas|tugas(nya)? (adalah|meliputi)|membantu|terlibat dalam)\b/i;
  var WEAK = /\b(hard[- ]working|team player|fast learner|go[- ]getter|detail[- ]oriented|self[- ]motivated|passionate|dynamic|synergy|pekerja keras|cepat belajar|teliti|bertanggung jawab tinggi|mampu bekerja (sama|dalam tim)|disiplin)\b/i;
  var PERSONAL = /\b(religion|agama|marital status|status (perkawinan|pernikahan)|menikah|belum menikah|single|married|date of birth|tanggal lahir|tempat,? tanggal lahir|ttl|tinggi badan|berat badan|height|weight|islam|kristen|katolik|hindu|buddha|protestan|nik|ktp)\b/i;
  /* hard skills and qualifications worth matching as a whole term */
  var SKILLS = ['excel', 'microsoft excel', 'advanced excel', 'vlookup', 'pivot table', 'powerpoint', 'microsoft word', 'google sheets', 'sql', 'mysql', 'postgresql', 'python', 'sas', 'spss', 'stata', 'tableau', 'power bi', 'looker', 'google analytics', 'data studio', 'sap', 'oracle', 'accurate', 'jurnal', 'zahir', 'quickbooks', 'xero', 'myob', 'erp', 'crm', 'salesforce', 'hubspot',
    'javascript', 'typescript', 'java', 'kotlin', 'swift', 'golang', 'c++', 'c#', 'php', 'laravel', 'react', 'vue', 'angular', 'node.js', 'django', 'flask', 'spring', 'aws', 'gcp', 'azure', 'docker', 'kubernetes', 'git', 'linux', 'api', 'rest api', 'figma', 'adobe photoshop', 'illustrator', 'canva', 'autocad', 'solidworks', 'matlab', 'jira', 'confluence', 'notion', 'trello',
    'machine learning', 'deep learning', 'statistics', 'a/b testing', 'seo', 'sem', 'google ads', 'meta ads', 'facebook ads', 'social media', 'content marketing', 'digital marketing', 'copywriting', 'market research', 'financial modelling', 'financial modeling', 'financial analysis', 'valuation', 'budgeting', 'forecasting', 'accounting', 'audit', 'tax', 'perpajakan', 'psak', 'ifrs', 'gaap', 'reconciliation', 'rekonsiliasi', 'accounts payable', 'accounts receivable', 'cash flow', 'credit analysis', 'risk management', 'compliance', 'anti money laundering', 'aml', 'kyc',
    'supply chain', 'logistics', 'procurement', 'inventory', 'warehouse', 'demand planning', 'six sigma', 'lean', 'project management', 'pmp', 'scrum', 'agile', 'stakeholder management', 'negotiation', 'sales', 'b2b', 'b2c', 'key account', 'customer service', 'recruitment', 'payroll', 'hris', 'training', 'public speaking', 'english', 'toefl', 'ielts', 'toeic', 'mandarin', 'japanese', 'bahasa indonesia',
    'cpa', 'cfa', 'acca', 'brevet', 'chartered accountant', 'bachelor', "bachelor's degree", 'master', 's1', 's2', 'd3', 'gpa', 'ipk', 'sim a', 'sim c', 'driving licence', 'driving license'];
  var STOP = {};
  ('the a an and or of to in for with on at by from as is are was be this that it its your our their his her you we they i not no will can may all any each other more most such than then so if but do does did have has had who which what when where how into over under out up about after before between within across per via ' +
   'dan atau yang di ke dari untuk dengan pada oleh adalah akan bisa dapat tidak ini itu para kami kita mereka anda saya juga serta agar dalam atas bawah antara sebagai telah sudah belum harus lebih paling sangat secara memiliki mampu minimal maksimal ' +
   'ability able experience experienced work working strong good excellent great skills skill team candidate candidates role job description requirements requirement responsibilities responsibility preferred required minimum years year plus least must should well knowledge understanding familiarity proven track record ' +
   'pengalaman kemampuan keahlian kandidat posisi persyaratan kualifikasi tanggung jawab diutamakan tahun baik mampu memiliki').split(/\s+/).forEach(function (w) { STOP[w] = 1; });

  /* ─── helpers ─── */
  function norm(s) { return String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim(); }
  function stem(w) { return w.replace(/(ing|ed|es|s|ment|tion|ions|ation|ly)$/, '').replace(/^(meng|mem|men|me|ber|di|ter|pe|per)(?=[a-z]{4,})/, ''); }
  function words(s) { return norm(s).replace(/[^a-z0-9+#./\s-]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 1 && !STOP[w] && !/^\d+$/.test(w); }); }
  function hasTerm(textLow, term) { var t = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return new RegExp('(^|[^a-z0-9+#])' + t + '($|[^a-z0-9+#])', 'i').test(textLow); }
  function lines(text) { return String(text || '').replace(/\r/g, '').split('\n').map(function (l) { return l.replace(/\s+$/, ''); }); }
  function isBullet(l) { return /^\s*([•·▪◦‣∙*\-–>]|\d+[.)])\s+/.test(l); }
  function shortQ(s, n) { s = String(s).trim(); if (s.length <= n) return s; var c = s.slice(0, n); return c.slice(0, Math.max(c.lastIndexOf(' '), n * .6)).replace(/[\s,;:(]+$/, '') + '…'; }
  function isVerb(w) { return !!(w && (VSET[w] || (/^[a-z-]{4,}ed$/.test(w) && !/(need|based|related|skilled|detailed|experienced|interested|dedicated|motivated|oriented)$/.test(w)))); }
  /* the base verb after "helped (the team) (to)" turned into its past form: prepare → prepared */
  function pastOf(w) { w = (w || '').toLowerCase(); return VSET[w + 'd'] ? w + 'd' : VSET[w + 'ed'] ? w + 'ed' : VSET[w.replace(/e$/, '') + 'ed'] ? w.replace(/e$/, '') + 'ed' : /^(menyiapkan|membuat|menyusun|mengelola|menganalisis)$/.test(w) ? w : null; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function clean(l) { return l.replace(/^\s*([•·▪◦‣∙*\-–>]|\d+[.)])\s*/, '').trim(); }

  /* the CV into sections */
  function parseCv(text) {
    var ls = lines(text), out = { lines: [], sections: {}, order: [] }, cur = 'top';
    ls.forEach(function (raw, i) {
      var t = raw.trim(), h = null;
      if (t && t.length <= 48 && !/[.,;]$/.test(t) && t.split(/\s+/).length <= 6) {
        var tt = t.replace(/[:•\-–|_=#*]+/g, ' ').trim();
        Object.keys(HEAD).forEach(function (k) { if (!h && HEAD[k].test(tt)) h = k; });
      }
      if (h) { cur = h; if (out.order.indexOf(h) < 0) out.order.push(h); out.lines.push({ i: i, raw: raw, t: t, sec: h, head: true }); return; }
      out.lines.push({ i: i, raw: raw, t: t, sec: cur, bullet: isBullet(raw), head: false });
      if (t) (out.sections[cur] = out.sections[cur] || []).push(i);
    });
    return out;
  }
  /* the job description into requirement lines and terms */
  function parseJd(text) {
    var ls = lines(text).map(function (l) { return l.trim(); }).filter(Boolean), reqs = [], inReq = false, all = [];
    ls.forEach(function (l) {
      var h = l.replace(/[:]+$/, '');
      if (/^(requirements?|qualifications?|what you('ll)? need|who you are|you have|must have|nice to have|preferred|persyaratan|kualifikasi|syarat|kriteria|yang kami cari)\b/i.test(h) && h.length < 50) { inReq = true; return; }
      if (/^(responsibilities|what you('ll)? do|job description|the role|about (the role|us)|benefits|tanggung jawab|deskripsi pekerjaan|tentang|keuntungan|fasilitas)\b/i.test(h) && h.length < 50) { inReq = false; return; }
      var bullet = isBullet(l) || /^[a-z0-9]/i.test(l);
      var c = clean(l);
      if (c.length < 8 || c.length > 320) return;
      all.push(c);
      if (inReq && bullet) reqs.push(c);
    });
    /* no headed requirement block: take sentences that sound like requirements */
    if (reqs.length < 3) reqs = all.filter(function (c) { return /\b(degree|bachelor|s1|d3|experience|years?|proficien|knowledge|familiar|skill|able to|ability|fluent|minimum|min\.|must|required|preferred|gelar|lulusan|pengalaman|tahun|menguasai|mampu|memahami|fasih|minimal|wajib|diutamakan)\b/i.test(c); }).slice(0, 14);
    var low = norm(text), terms = [];
    SKILLS.forEach(function (sk) { if (hasTerm(low, sk) && !terms.some(function (t) { return t.indexOf(sk) >= 0 || sk.indexOf(t) >= 0 && t.length > 3; })) terms.push(sk); });
    /* repeated words and pairs the posting leans on */
    var w = words(text), freq = {};
    w.forEach(function (x) { if (x.length > 3) freq[x] = (freq[x] || 0) + 1; });
    for (var i = 0; i < w.length - 1; i++) { var bg = w[i] + ' ' + w[i + 1]; freq[bg] = (freq[bg] || 0) + 1.4; }
    Object.keys(freq).filter(function (t) { return freq[t] >= 2.4 && !terms.some(function (x) { return x === t || x.indexOf(t) >= 0 || t.indexOf(x) >= 0; }); }).sort(function (a, b) { return freq[b] - freq[a]; }).slice(0, 14).forEach(function (t) { terms.push(t); });
    var years = null;
    ls.forEach(function (l) { if (years != null || /\b(usia|umur|age|aged|years old|old)\b/i.test(l) || !/(experience|pengalaman)/i.test(l)) return; var ym = /(\d{1,2})\+?\s*(?:-|to|sampai|hingga)?\s*\d{0,2}\s*(years?|yrs?|tahun)/i.exec(l); if (ym) years = +ym[1]; });
    var age = /\b(usia|umur|age[d]?|years old)\b/i.test(text);
    var degree = /\b(bachelor|s1|sarjana|master|s2|magister|d3|diploma|phd|doctor)\b/i.exec(text);
    return { reqs: reqs.slice(0, 16), terms: terms.slice(0, 26), years: years, age: age, degree: degree ? degree[0] : null, title: (ls[0] || '').slice(0, 80) };
  }

  /* requirement → the CV line that evidences it */
  function matchReq(req, cv) {
    var rw = words(req).filter(function (w) { return w.length > 2; }).map(stem), rs = {}, uniq = [];
    rw.forEach(function (w) { if (!rs[w]) { rs[w] = 1; uniq.push(w); } });
    /* the optional part ("SQL or Power BI is a plus") does not count against the member */
    var reqLow = norm(req).split(/;|\.\s/).filter(function (seg) { return !/(a plus|nice to have|preferred|advantage|nilai tambah|diutamakan|lebih disukai)/.test(seg); }).join(' ; ') || norm(req);
    var skillHits = SKILLS.filter(function (sk) { return hasTerm(reqLow, sk) && !SKILLS.some(function (o) { return o !== sk && o.indexOf(sk) >= 0 && hasTerm(reqLow, o); }); });
    var alt = /\b(or|atau)\b|\//.test(reqLow);
    var best = null, bestS = 0;
    cv.lines.forEach(function (ln) {
      if (!ln.t || ln.head) return;
      var lw = {}; words(ln.t).forEach(function (w) { lw[stem(w)] = 1; });
      var hit = uniq.filter(function (w) { return lw[w]; }).length;
      var low = norm(ln.t), sk = skillHits.filter(function (k) { return hasTerm(low, k); }).length;
      var s = (uniq.length ? hit / uniq.length : 0) + sk * 0.35;
      if (s > bestS) { bestS = s; best = ln; }
    });
    var cvLow = norm(cv.lines.map(function (l) { return l.t; }).join('\n'));
    var skillsFound = skillHits.filter(function (k) { return hasTerm(cvLow, k); });
    var allSkills = skillHits.length && (alt ? skillsFound.length >= 1 && skillsFound.length >= skillHits.length - (reqLow.match(/\b(or|atau)\b|\//g) || []).length - 1 : skillsFound.length === skillHits.length);
    var status = skillHits.length ? (allSkills ? 'met' : skillsFound.length || bestS >= .28 ? 'partial' : 'missing') : bestS >= .55 ? 'met' : bestS >= .28 ? 'partial' : 'missing';
    /* a condition (age, placement) can be answered by a line in the CV */
    if (/\b(usia|umur|age[d]?|years old)\b/i.test(req) && /\b(date of birth|born|tanggal lahir|tgl\.? lahir|ttl|usia|umur|age)\b/i.test(cvLow)) status = 'met';
    if (/(placed|placement|ditempatkan|penempatan|relocat)/i.test(req) && /(placement|placed|relocat|ditempatkan|penempatan)/i.test(cvLow)) status = 'met';
    return { req: req, status: status, line: best && bestS >= .2 ? best : null, skillsMissing: skillHits.filter(function (k) { return skillsFound.indexOf(k) < 0; }) };
  }

  /* ─── the analysis ─── */
  function analyse(cvText, jdText, meta) {
    var cv = parseCv(cvText), jd = parseJd(jdText), issues = [], cvLow = norm(cvText);
    var wc = words(cvText).length + (cvText.match(/\b\d+\b/g) || []).length;
    function issue(o) { o.id = 'i' + issues.length; issues.push(o); return o; }

    /* 1 · requirements */
    var reqs = jd.reqs.map(function (r) { return matchReq(r, cv); });
    function spell(k, src) { var m = new RegExp(k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').exec(src); return m ? m[0] : k; }
    var STATE = /\b(willing|bersedia|open to|able to (relocate|travel|work (shifts|weekends))|relocat|placement|ditempatkan|penempatan|domicile|domisili|age|usia|umur|maximum \d+ years old|gender|pria|wanita|health|sehat|not (married|wearing)|belum menikah|driving licen[cs]e|sim [abc]|start (immediately|asap)|available|tersedia|work permit|citizen|wni)\b/i;
    reqs.forEach(function (r) {
      if (r.status === 'met') return;
      if (r.status === 'missing' && STATE.test(r.req)) {
        var placement = /(placed|placement|ditempatkan|penempatan|relocat)/i.test(r.req);
        issue({ sev: 2, cat: 'match', line: null, sec: 'summary',
          what: P('Not stated: “' + r.req + '”', 'Belum dinyatakan: “' + r.req + '”'),
          why: P('This is a condition, not a skill: screeners check it with a yes or no. If your CV is silent, a strict screen can read that as a no.', 'Ini syarat, bukan keahlian: penyaring memeriksanya dengan ya atau tidak. Jika CV-mu diam soal ini, penyaringan yang ketat bisa membacanya sebagai tidak.'),
          how: P('If it is true for you, say it in one plain line in your summary (or the cover letter). Do not claim it if it is not.', 'Jika memang benar bagimu, nyatakan dalam satu kalimat sederhana di ringkasan (atau surat lamaran). Jangan diklaim jika tidak benar.'),
          rw: placement ? T('Open to placement anywhere in Indonesia.', 'Bersedia ditempatkan di seluruh Indonesia.') : T('[State it plainly, e.g.] ', '[Nyatakan dengan jelas, mis.] ') + shortQ(r.req, 70) + '.' });
        return;
      }
      r.skillsMissing = r.skillsMissing.map(function (k) { return spell(k, r.req); });
      issue({ sev: r.status === 'missing' ? 3 : 2, cat: 'match', line: r.line ? r.line.i : null, sec: r.line ? r.line.sec : 'experience',
        what: r.status === 'missing' ? P('No evidence for: “' + r.req + '”', 'Belum ada bukti untuk: “' + r.req + '”') : P('Only partly evidenced: “' + r.req + '”', 'Baru sebagian terbukti: “' + r.req + '”'),
        why: P('Recruiters screen against the requirement list first; an ATS ranks CVs by how many of these it can find. A requirement you meet but do not show counts as missing.', 'Perekrut menyaring berdasarkan daftar persyaratan lebih dulu; ATS mengurutkan CV menurut berapa banyak persyaratan yang ditemukannya. Persyaratan yang kamu penuhi tapi tidak kamu tunjukkan dihitung sebagai tidak ada.'),
        how: r.skillsMissing.length ? P('If you have used ' + r.skillsMissing.join(', ') + ', name it in a bullet where you used it, and once in Skills.', 'Jika kamu pernah memakai ' + r.skillsMissing.join(', ') + ', sebutkan di butir tempat kamu memakainya, dan sekali di bagian Keahlian.') : r.line ? P('Strengthen the closest line (highlighted) so it states this requirement in the posting’s own words, with a result.', 'Perkuat baris terdekat (yang disorot) agar menyatakan persyaratan ini dengan kata-kata dari lowongan, beserta hasilnya.') : P('Add one bullet that proves it: where, what you did, the result. If you truly lack it, address it in the cover letter instead.', 'Tambahkan satu butir yang membuktikannya: di mana, apa yang kamu lakukan, hasilnya. Jika memang belum punya, bahas di surat lamaran.'),
        rw: r.line && r.skillsMissing.length && r.line.sec === 'skills' ? clean(r.line.t).replace(/[.]$/, '') + ', ' + r.skillsMissing.join(', ') + T(' [only the ones you can show]', ' [hanya yang bisa kamu buktikan]')
          : r.line && r.skillsMissing.length ? clean(r.line.t).replace(/[.]$/, '') + T(' using ', ' memakai ') + r.skillsMissing.join(', ') + T(' [only if true]', ' [hanya jika benar]')
          : r.line ? clean(r.line.t).replace(/[.]$/, '') + T(', [one clause in the posting’s words: “', ', [satu klausa dengan kata-kata lowongan: “') + shortQ(r.req, 64) + '”], ' + T('[result with a number]', '[hasil dengan angka]')
          : T('[Verb] [what you did that shows “', '[Kata kerja] [yang kamu lakukan yang menunjukkan “') + shortQ(r.req, 64) + T('”] at [place], [result with a number].', '”] di [tempat], [hasil dengan angka].') });
    });

    /* 2 · keywords */
    var kw = jd.terms.map(function (t) { return { t: t, found: hasTerm(cvLow, t) }; });
    var missKw = kw.filter(function (k) { return !k.found; });
    if (missKw.length) issue({ sev: missKw.length > 4 ? 3 : 2, cat: 'keywords', line: null, sec: 'skills',
      what: P(missKw.length + ' terms from the posting are not in your CV', missKw.length + ' istilah dari lowongan tidak ada di CV-mu'),
      why: P('An ATS matches words, not meaning: “data visualisation” does not match “Tableau”. Recruiters skim for the same terms.', 'ATS mencocokkan kata, bukan makna: “visualisasi data” tidak cocok dengan “Tableau”. Perekrut juga memindai istilah yang sama.'),
      how: P('For each term you can honestly claim, add it where you used it (a bullet) and once in Skills. Use the posting’s spelling, and spell out acronyms once.', 'Untuk tiap istilah yang memang bisa kamu klaim, tambahkan di tempat kamu memakainya (sebuah butir) dan sekali di Keahlian. Pakai ejaan dari lowongan, dan tulis kepanjangan akronim sekali.'),
      terms: missKw.map(function (k) { return k.t; }) });

    /* 3 · content: the bullets of experience, projects and organisations */
    var bulletsAll = cv.lines.filter(function (l) { return l.t && !l.head && ['experience', 'projects', 'org'].indexOf(l.sec) >= 0 && (l.bullet || l.t.split(/\s+/).length >= 7); });
    var noNum = [], dutyL = [], noVerb = [], long = [];
    bulletsAll.forEach(function (l) {
      var c = clean(l.t), first = norm(c).split(/\s+/)[0] || '';
      if (/\b(19|20)\d{2}\b/.test(c) && (!l.bullet || c.split(/\s+/).length < 10)) return; /* a date or title line */
      if (DUTY.test(c)) dutyL.push(l);
      else if (!isVerb(first) && !WEAK.test(c) && c.split(/\s+/).length >= 5) noVerb.push(l);
      if (!/\d/.test(c)) noNum.push(l);
      if (c.split(/\s+/).length > 38) long.push(l);
    });
    dutyL.slice(0, 4).forEach(function (l) {
      var c = clean(l.t);
      issue({ sev: 3, cat: 'content', line: l.i, sec: l.sec,
        what: P('A duty, not an achievement', 'Tugas, bukan pencapaian'),
        why: P('“Responsible for…” describes the job, not what you did in it. Recruiters in controlled studies rated achievement statements far above duty lists.', '“Bertanggung jawab atas…” menggambarkan pekerjaannya, bukan apa yang kamu lakukan di dalamnya. Dalam studi terkontrol, perekrut menilai pernyataan pencapaian jauh di atas daftar tugas.'),
        how: P('Start with the verb of what you did, then the scale, then the result.', 'Mulai dengan kata kerja dari yang kamu lakukan, lalu skalanya, lalu hasilnya.'),
        rw: (function () {
          var rest = c.replace(DUTY, '').replace(/^\s*(the team|my team|the|tim|for|to|atas|untuk)\s+/i, '').replace(/^\s*(to|untuk)\s+/i, '').replace(/[.]$/, '').trim();
          var w = rest.split(/\s+/)[0], pv = pastOf(w);
          return (pv ? cap(pv) + rest.slice(w.length) : T('[Verb, e.g. Prepared] ', '[Kata kerja, mis. Menyiapkan] ') + rest) + T(', [scale: how many, how often], [result with a number].', ', [skala: berapa banyak, seberapa sering], [hasil dengan angka].');
        })() });
    });
    noVerb.slice(0, 3).forEach(function (l) {
      issue({ sev: 2, cat: 'content', line: l.i, sec: l.sec, what: P('The line does not start with what you did', 'Baris ini tidak diawali dengan apa yang kamu lakukan'),
        why: P('Readers skim the first two or three words of each bullet. A strong verb up front tells them your contribution in one glance.', 'Pembaca memindai dua atau tiga kata pertama tiap butir. Kata kerja yang kuat di depan menunjukkan kontribusimu dalam sekali lihat.'),
        how: P('Rewrite it to open with an action verb in the past tense (led, built, reduced, negotiated).', 'Tulis ulang agar diawali kata kerja aktif (memimpin, menyusun, menurunkan, menegosiasikan).'),
        rw: T('[Verb] ', '[Kata kerja] ') + clean(l.t).replace(/[.]$/, '') + T(', [result].', ', [hasil].') });
    });
    if (bulletsAll.length && noNum.length / bulletsAll.length > .5) {
      issue({ sev: 2, cat: 'content', line: noNum[0].i, sec: noNum[0].sec, what: P(noNum.length + ' of ' + bulletsAll.length + ' bullets carry no number', noNum.length + ' dari ' + bulletsAll.length + ' butir tidak memuat angka'),
        why: P('Numbers make a claim checkable: how many, how much, how fast, how often. Without them every candidate sounds the same.', 'Angka membuat klaim bisa diperiksa: berapa banyak, berapa besar, seberapa cepat, seberapa sering. Tanpa angka, semua kandidat terdengar sama.'),
        how: P('Add one figure per bullet where you can: volume (120 customers a shift), money (Rp 85 juta raised), time (from 3 hours to 40 minutes), or rank (top 3 of 40).', 'Tambahkan satu angka per butir bila bisa: volume (120 pelanggan per sif), uang (Rp 85 juta terkumpul), waktu (dari 3 jam menjadi 40 menit), atau peringkat (3 besar dari 40).'),
        rw: clean(noNum[0].t).replace(/[.]$/, '') + T(', [number: volume, money, time or rank].', ', [angka: volume, uang, waktu, atau peringkat].') });
    }
    long.slice(0, 2).forEach(function (l) { issue({ sev: 1, cat: 'content', line: l.i, sec: l.sec, what: P('A bullet longer than two lines', 'Butir yang lebih dari dua baris'), why: P('Long bullets get skimmed past; the result at the end is never read.', 'Butir yang panjang dilewati; hasil di ujungnya tidak pernah terbaca.'), how: P('Keep one achievement per bullet, under about 25 words: verb, what, result.', 'Satu pencapaian per butir, kira-kira di bawah 25 kata: kata kerja, apa, hasil.') }); });
    var weakL = cv.lines.filter(function (l) { return l.t && WEAK.test(l.t); });
    if (weakL.length) issue({ sev: 1, cat: 'content', line: weakL[0].i, sec: weakL[0].sec, what: P('Self-descriptions with no proof', 'Deskripsi diri tanpa bukti'),
      why: P('“Hard-working” and “team player” appear on almost every CV and are believed by no one. Evidence beats adjectives.', '“Pekerja keras” dan “mampu bekerja dalam tim” ada di hampir setiap CV dan tidak dipercaya siapa pun. Bukti mengalahkan kata sifat.'),
      how: P('Delete the adjective and keep, or add, the bullet that shows it.', 'Hapus kata sifatnya, lalu pertahankan atau tambahkan butir yang menunjukkannya.'), quote: (WEAK.exec(weakL[0].t) || [''])[0] });

    /* 4 · structure and ATS compatibility */
    var email = /[\w.+-]+@[\w-]+\.[\w.]+/.test(cvText), phone = /(\+?\d[\d\s().-]{8,}\d)/.test(cvText);
    if (!email || !phone) issue({ sev: 3, cat: 'ats', line: 0, sec: 'top', what: !email ? P('No email address found', 'Alamat email tidak ditemukan') : P('No phone number found', 'Nomor telepon tidak ditemukan'),
      why: P('If the parser cannot find how to reach you, nobody calls. Contact details placed in a header or footer are often lost.', 'Jika sistem tidak menemukan cara menghubungimu, tidak ada yang menelepon. Kontak yang ditaruh di header atau footer sering hilang.'),
      how: P('Put name, email, phone, city and LinkedIn as plain text in the first two lines of the body.', 'Taruh nama, email, telepon, kota, dan LinkedIn sebagai teks biasa di dua baris pertama badan dokumen.') });
    ['experience', 'education', 'skills'].forEach(function (k) {
      if (cv.order.indexOf(k) < 0) issue({ sev: k === 'skills' ? 2 : 3, cat: 'ats', line: null, sec: k, what: P('No “' + SEC_NAME[k].en + '” heading found', 'Tidak ada judul bagian “' + SEC_NAME[k].id + '”'),
        why: P('Applicant tracking systems file what they read under standard headings. A creative or missing heading can leave a whole section unread.', 'ATS menyimpan isi CV menurut judul bagian yang lazim. Judul yang kreatif atau tidak ada bisa membuat satu bagian utuh tidak terbaca.'),
        how: P('Use the plain heading “' + SEC_NAME[k].en + '” on its own line.', 'Pakai judul sederhana “' + SEC_NAME[k].id + '” di barisnya sendiri.') });
    });
    if (wc < 200) issue({ sev: 2, cat: 'ats', line: null, sec: 'top', what: P('Very short: about ' + wc + ' words', 'Sangat pendek: sekitar ' + wc + ' kata'), why: P('Under about 250 words a CV rarely evidences enough requirements to be shortlisted. If you uploaded a designed PDF, the text may not have been read at all.', 'Di bawah sekitar 250 kata, CV jarang membuktikan cukup banyak persyaratan untuk lolos. Jika kamu mengunggah PDF yang didesain, bisa jadi teksnya tidak terbaca sama sekali.'), how: P('Check that the text above is your full CV. Add evidence bullets from organisations, projects and part-time work.', 'Pastikan teks di atas adalah CV lengkapmu. Tambahkan butir bukti dari organisasi, proyek, dan kerja paruh waktu.') });
    if (wc > 900) issue({ sev: 1, cat: 'ats', line: null, sec: 'top', what: P('Long: about ' + wc + ' words', 'Panjang: sekitar ' + wc + ' kata'), why: P('For a graduate or early-career role, one page (about 400 to 650 words) is read fully; three pages are skimmed.', 'Untuk peran lulusan baru atau awal karier, satu halaman (sekitar 400 sampai 650 kata) dibaca utuh; tiga halaman hanya dipindai.'), how: P('Apply the fit rule: keep a line only if it raises your fit for this job.', 'Terapkan aturan kecocokan: pertahankan baris hanya jika menaikkan kecocokanmu untuk pekerjaan ini.') });
    var tab = cv.lines.filter(function (l) { return /\t|\s{4,}\S+\s{4,}|\|/.test(l.raw); });
    if (tab.length >= 3) issue({ sev: 2, cat: 'ats', line: tab[0].i, sec: tab[0].sec, what: P('Columns or a table layout detected', 'Terdeteksi tata letak kolom atau tabel'), why: P('Many parsers read across columns line by line, mixing your dates, titles and bullets together.', 'Banyak sistem membaca melintasi kolom baris demi baris, sehingga tanggal, jabatan, dan butir tercampur.'), how: P('Use a single-column layout; put dates on the same line as the role, separated by a comma.', 'Pakai tata letak satu kolom; letakkan tanggal di baris yang sama dengan jabatan, dipisahkan koma.') });
    var sym = cvText.match(/[★☆✓✔✗➤➢►■□●○◆◇♦❖]/g);
    if (sym && sym.length >= 4) issue({ sev: 1, cat: 'ats', line: null, sec: 'top', what: P('Decorative symbols in the text', 'Simbol dekoratif di dalam teks'), why: P('Symbols such as stars or skill bars do not survive parsing and can break words around them.', 'Simbol seperti bintang atau bilah keahlian tidak bertahan saat diurai dan bisa merusak kata di sekitarnya.'), how: P('Use plain round bullets and words (“Advanced”, “Intermediate”) instead of stars or bars.', 'Pakai poin bulat biasa dan kata-kata (“Mahir”, “Menengah”) sebagai ganti bintang atau bilah.') });
    var PERS = jd.age ? new RegExp(PERSONAL.source.replace('|date of birth|tanggal lahir|tempat,? tanggal lahir|ttl', ''), 'i') : PERSONAL;
    var pers = cv.lines.filter(function (l) { return l.t && PERS.test(l.t); });
    if (pers.length) issue({ sev: 1, cat: 'ats', line: pers[0].i, sec: pers[0].sec, what: P('Personal data that is not needed', 'Data pribadi yang tidak diperlukan'), why: P('Religion, marital status, height or ID numbers add nothing to fit, take space and invite bias. International and many local employers do not expect them.', 'Agama, status pernikahan, tinggi badan, atau nomor KTP tidak menambah kecocokan, memakan tempat, dan membuka peluang bias. Pemberi kerja internasional dan banyak pemberi kerja lokal tidak mengharapkannya.'), how: P('Remove them unless the posting asks for them explicitly.', 'Hapus kecuali lowongan secara tegas memintanya.'), quote: (PERS.exec(pers[0].t) || [''])[0] });
    var dateStyles = { mon: /\b(jan|feb|mar|apr|may|mei|jun|jul|aug|agu|agt|sep|oct|okt|nov|dec|des)[a-z]*\.? (19|20)\d{2}\b/i.test(cvText), num: /\b\d{1,2}\/(19|20)\d{2}\b/.test(cvText), yr: /\b(19|20)\d{2}\s*[-–]\s*((19|20)\d{2}|present|now|sekarang)\b/i.test(cvText) };
    if (Object.keys(dateStyles).filter(function (k) { return dateStyles[k]; }).length >= 2) issue({ sev: 1, cat: 'ats', line: null, sec: 'experience', what: P('Dates in more than one format', 'Tanggal dalam lebih dari satu format'), why: P('Parsers compute your experience from dates; mixed formats can drop roles or miscount years.', 'Sistem menghitung pengalamanmu dari tanggal; format campuran bisa menghilangkan peran atau salah hitung tahun.'), how: P('Pick one format and use it everywhere, e.g. “Mar 2024 – Jun 2025”.', 'Pilih satu format dan pakai di semua tempat, mis. “Mar 2024 – Jun 2025”.') });
    if (cv.order.indexOf('summary') < 0 && jd.title) issue({ sev: 1, cat: 'ats', line: null, sec: 'summary', what: P('No summary line aimed at this role', 'Tidak ada ringkasan yang diarahkan ke peran ini'), why: P('The top third of page one gets the most attention. Two lines naming the target role and your strongest evidence frame everything below.', 'Sepertiga atas halaman pertama mendapat perhatian paling banyak. Dua baris yang menyebut peran sasaran dan bukti terkuatmu membingkai semua isi di bawahnya.'), how: P('Add two lines: who you are for this role, and the one result that proves it.', 'Tambahkan dua baris: siapa dirimu untuk peran ini, dan satu hasil yang membuktikannya.'), rw: T('[Degree] graduate targeting [role]: [strongest evidence with a number]. Skilled in [2 to 3 terms from the posting].', 'Lulusan [jurusan] yang membidik [peran]: [bukti terkuat dengan angka]. Terampil dalam [2 sampai 3 istilah dari lowongan].') });
    if (jd.years && jd.years >= 2) issue({ sev: 1, cat: 'match', line: null, sec: 'experience', what: P('The posting asks for ' + jd.years + '+ years', 'Lowongan meminta pengalaman ' + jd.years + '+ tahun'), why: P('A hard filter in many systems. Part-time, internship and organisation roles may count if they are dated and relevant.', 'Filter keras di banyak sistem. Peran paruh waktu, magang, dan organisasi bisa terhitung jika bertanggal dan relevan.'), how: P('Show dates on every role so the total can be computed; group relevant roles first.', 'Cantumkan tanggal di setiap peran agar totalnya bisa dihitung; dahulukan peran yang relevan.') });

    issues.sort(function (a, b) { return b.sev - a.sev; });
    var met = reqs.filter(function (r) { return r.status === 'met'; }).length, part = reqs.filter(function (r) { return r.status === 'partial'; }).length;
    var kwFound = kw.filter(function (k) { return k.found; }).length;
    var strong = bulletsAll.filter(function (l) { var c = clean(l.t), f = norm(c).split(/\s+/)[0] || ''; return /\d/.test(c) && !DUTY.test(c) && (VSET[f] || VSET[f.replace(/(ed|d)$/, '')]); }).length;
    var atsIssues = issues.filter(function (x) { return x.cat === 'ats'; });
    return { cv: cv, jd: jd, reqs: reqs, kw: kw, issues: issues, wc: wc,
      score: { req: [met, part, reqs.length], kw: [kwFound, kw.length], bullets: [strong, bulletsAll.length], ats: [Math.max(0, 8 - atsIssues.reduce(function (t, x) { return t + x.sev; }, 0)), 8] },
      meta: meta || {} };
  }

  /* ─── samples (fictional) ─── */
  var SAMPLE_CV = 'Nadia Putri\nSemarang · nadia.putri@example.com · +62 812 0000 0000 · linkedin.com/in/nadiaputri\n\nEducation\nBachelor of Management (Finance), Universitas Diponegoro, 2021 – 2025. GPA 3.58\n\nExperience\nFinance Intern, Bank Sinar Nusantara, Jan 2025 – Jun 2025\n• Responsible for daily reconciliation reports for branches\n• Helped the team prepare the monthly credit review deck\n• Built an Excel checklist that cut report errors from 6 to 1 per month\n\nBarista (part-time), Kopi Tepian, 2023 – 2024\n• Served 120–150 customers per shift at a campus outlet\n\nOrganisational Experience\nTreasurer, Student Association of Management, 2023\n• Managed the association budget\n• Hard-working and a team player\n\nSkills\nMicrosoft Excel, PowerPoint, Canva, English (TOEFL 560)\n\nPersonal Data\nReligion: Islam · Status: single · Height 160 cm';
  var SAMPLE_JD = 'Management Trainee, Finance & Risk\nPT Arunika Consumer Goods (fictional)\n\nResponsibilities\n- Prepare monthly management reports and variance analysis\n- Support budgeting and forecasting cycles\n\nRequirements\n- Bachelor\'s degree in Finance, Accounting or Economics, minimum GPA 3.25\n- Strong Excel skills (pivot table, VLOOKUP); SQL or Power BI is a plus\n- Experience with reconciliation or financial analysis through internships\n- Clear written reports and stakeholder communication\n- Fluent English\n- Willing to be placed anywhere in Indonesia';

  /* ─── the view ─── */
  var state = { cv: '', jd: '', role: '', company: '', cvFile: '', jdFile: '', res: null, ai: null, filter: 'all', pick: {}, kwAdd: {} };
  function loadCoach() { if (window.MT_COACH && window.MT_COACH.request) return Promise.resolve(window.MT_COACH); return new Promise(function (res) { var s = document.createElement('script'); s.src = '../../js/mt-coach.js'; s.onload = function () { res(window.MT_COACH || null); }; s.onerror = function () { res(null); }; document.head.appendChild(s); }); }
  var CAT = { match: [P('Fit to the job', 'Kecocokan dengan pekerjaan'), 'target'], keywords: [P('Keywords', 'Kata kunci'), 'search'], content: [P('Content', 'Isi'), 'pen'], ats: [P('Structure & ATS', 'Struktur & ATS'), 'doc'] };
  var SEV = { 3: [P('High', 'Tinggi'), 'hi'], 2: [P('Medium', 'Sedang'), 'mid'], 1: [P('Low', 'Rendah'), 'lo'] };

  function docBox(o) {
    var box = el('div', 'ats-doc');
    var h = el('div', 'ats-doc-h'); h.appendChild(el('span', 'ats-step', o.n)); var hi = el('div'); hi.appendChild(el('b', null, esc(L(o.title)))); hi.appendChild(el('small', null, esc(L(o.sub)))); h.appendChild(hi); box.appendChild(h);
    var ta = SH.input('textarea', { value: state[o.key], placeholder: o.ph }); ta.className = 'ats-ta'; ta.setAttribute('aria-label', L(o.title));
    var meta = el('div', 'ats-meta');
    function paintMeta() { var t = ta.value.trim(); meta.innerHTML = t ? esc(T(t.split(/\s+/).length + ' words', t.split(/\s+/).length + ' kata')) + (o.key === 'cv' ? ' · ' + esc(T('sections found: ', 'bagian ditemukan: ')) + esc(parseCv(t).order.map(function (k) { return L(SEC_NAME[k]); }).join(', ') || '–') : ' · ' + esc(T('requirement lines: ', 'baris persyaratan: ')) + parseJd(t).reqs.length) : esc(L(o.empty)); }
    ta.addEventListener('input', function () { state[o.key] = ta.value; paintMeta(); });
    var tools = el('div', 'ats-doc-t');
    if (window.MT_RANGE_DOC) {
      var file = el('input'); file.type = 'file'; file.accept = window.MT_RANGE_DOC.ACCEPT; file.hidden = true;
      var up = SH.btn(P('Upload a file', 'Unggah berkas'), { ghost: true, sm: true, iconL: 'upload', onClick: function () { file.click(); } });
      var stat = el('span', 'ats-file', state[o.key + 'File'] ? esc(state[o.key + 'File']) : '');
      file.addEventListener('change', function () {
        var f = file.files && file.files[0]; if (!f) return;
        stat.textContent = T('Reading on this device…', 'Membaca di perangkat ini…');
        window.MT_RANGE_DOC.extract(f).then(function (doc) {
          ta.value = doc.text; state[o.key] = doc.text; state[o.key + 'File'] = f.name; stat.textContent = '✓ ' + f.name; paintMeta();
          if (o.key === 'cv' && doc.text.trim().split(/\s+/).length < 60) stat.textContent += T(' · little text found: if this is a designed or scanned PDF, an ATS may read even less', ' · sedikit teks ditemukan: jika ini PDF desain atau hasil pindai, ATS bisa membaca lebih sedikit lagi');
        }).catch(function (err) { stat.textContent = window.MT_RANGE_DOC.message(err && err.message, lang() === 'id'); });
      });
      /* drop a file onto the box */
      box.addEventListener('dragover', function (e) { e.preventDefault(); box.classList.add('drag'); });
      box.addEventListener('dragleave', function () { box.classList.remove('drag'); });
      box.addEventListener('drop', function (e) { e.preventDefault(); box.classList.remove('drag'); var f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f) { var dt = new DataTransfer(); dt.items.add(f); file.files = dt.files; file.dispatchEvent(new Event('change')); } });
      tools.appendChild(up); tools.appendChild(file); tools.appendChild(stat);
    }
    box.appendChild(ta); box.appendChild(tools); box.appendChild(meta); paintMeta();
    return box;
  }

  function view(shell, onTab) {
    var hero = SH.hero({
      kicker: P('Station 2 · ATS check', 'Pos 2 · Cek ATS'),
      title: { en: ['Your CV, read for', 'this job'], id: ['CV-mu, dibaca untuk', 'pekerjaan ini'] },
      sub: P('Every requirement of the posting matched to the line of your CV that proves it, the keywords you are missing, the bullets that need work, and anything that could break an applicant tracking system. Each finding says what, why, where and how to fix it.', 'Setiap persyaratan lowongan dicocokkan dengan baris CV yang membuktikannya, kata kunci yang belum ada, butir yang perlu diperbaiki, dan apa pun yang bisa mengganggu sistem pelacak pelamar. Tiap temuan menjelaskan apa, mengapa, di mana, dan cara memperbaikinya.'),
      chip: P('Runs on this device. Your CV is not uploaded unless you ask for the AI review.', 'Berjalan di perangkat ini. CV-mu tidak diunggah kecuali kamu meminta ulasan AI.'), chipIcon: 'lock',
      side: [{ icon: 'target', title: P('For the best reading', 'Agar pembacaannya akurat'), list: [P('Paste the full posting, requirements included', 'Tempel lowongan lengkap, termasuk persyaratannya'), P('Use the CV you would actually send', 'Pakai CV yang benar-benar akan kamu kirim'), P('Check one posting at a time', 'Periksa satu lowongan setiap kali'), P('Re-run after each round of edits', 'Jalankan ulang setelah setiap putaran perbaikan')] }],
      quote: P('Same you. Higher chances.', 'Dirimu yang sama. Peluang yang lebih besar.')
    });
    var main = el('div', 'ts-main');

    /* input */
    var form = el('div', 'ts-card ats-form');
    form.appendChild(el('div', 'ts-kick', esc(T('The two documents', 'Dua dokumen'))));
    form.appendChild(el('h3', null, esc(T('Your CV and the job you are applying for', 'CV-mu dan pekerjaan yang kamu lamar'))));
    var two = el('div', 'ats-two');
    two.appendChild(docBox({ n: '1', key: 'cv', title: P('Your CV', 'CV-mu'), sub: P('Upload PDF, DOCX, ODT, RTF or TXT, or paste the text', 'Unggah PDF, DOCX, ODT, RTF, atau TXT, atau tempel teksnya'), ph: P('Paste your CV here, headings included…', 'Tempel CV-mu di sini, termasuk judul bagiannya…'), empty: P('No CV yet', 'Belum ada CV') }));
    two.appendChild(docBox({ n: '2', key: 'jd', title: P('The job description', 'Deskripsi pekerjaan'), sub: P('The full posting: responsibilities and requirements', 'Lowongan lengkap: tanggung jawab dan persyaratan'), ph: P('Paste the job description here…', 'Tempel deskripsi pekerjaan di sini…'), empty: P('No job description yet', 'Belum ada deskripsi pekerjaan') }));
    form.appendChild(two);
    var opt = el('div', 'ats-opt');
    [['role', P('Role (optional)', 'Posisi (opsional)'), P('e.g. Management Trainee, Finance', 'mis. Management Trainee, Keuangan')], ['company', P('Company (optional)', 'Perusahaan (opsional)'), P('e.g. PT Arunika', 'mis. PT Arunika')]].forEach(function (f) {
      var w = el('div'); var i = SH.input('text', { value: state[f[0]], placeholder: f[2] }); i.id = 'ats-' + f[0]; i.addEventListener('input', function () { state[f[0]] = i.value; });
      w.appendChild(el('label', 'rp-lbl', esc(L(f[1])))); w.lastChild.htmlFor = i.id; w.appendChild(i); opt.appendChild(w);
    });
    form.appendChild(opt);
    var err = el('p', 'rp-err');
    var row = el('div', 'ts-row');
    row.appendChild(SH.btn(P('Analyse my CV', 'Analisis CV-ku'), { icon: 'arrow', onClick: function () {
      if (state.cv.trim().split(/\s+/).length < 40) { err.textContent = T('Add your full CV first (at least a few sections).', 'Tambahkan dulu CV lengkapmu (minimal beberapa bagian).'); return; }
      if (state.jd.trim().split(/\s+/).length < 25) { err.textContent = T('Paste the full job description, requirements included.', 'Tempel deskripsi pekerjaan lengkap, termasuk persyaratannya.'); return; }
      err.textContent = ''; state.res = analyse(state.cv, state.jd, { role: state.role, company: state.company }); state.ai = null; state.filter = 'all'; state.pick = {}; state.kwAdd = {};
      var s = state.res.score, h = hist(); h.push({ at: Date.now(), role: state.role || state.res.jd.title, company: state.company, req: s.req, kw: s.kw, bullets: s.bullets, issues: state.res.issues.length }); saveHist(h);
      onTab(); setTimeout(function () { var r = shell.body.querySelector('[data-ats-res]'); if (r) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
    } }));
    row.appendChild(SH.btn(P('Try it with a sample', 'Coba dengan contoh'), { ghost: true, icon: 'sparkles', onClick: function () { state.cv = SAMPLE_CV; state.jd = SAMPLE_JD; state.role = 'Management Trainee, Finance & Risk'; state.company = 'PT Arunika (fictional)'; onTab(); } }));
    form.appendChild(row); form.appendChild(err);
    main.appendChild(form);

    if (state.res) main.appendChild(report(state.res, shell, onTab));

    var h = hist();
    if (h.length > 1) {
      var hc = SH.card({ kick: P('Your recent checks', 'Pemeriksaan terakhirmu'), title: T(h.length + ' saved', h.length + ' tersimpan') });
      var rows = el('div', 'ts-rows');
      h.slice(-6).reverse().forEach(function (x) { rows.appendChild(SH.rowi({ icon: 'docSearch', title: (x.role || T('Untitled role', 'Posisi tanpa nama')) + (x.company ? ' · ' + x.company : ''), sub: new Date(x.at).toLocaleDateString() + ' · ' + T('requirements ', 'persyaratan ') + x.req[0] + '/' + x.req[2] + ' · ' + T('keywords ', 'kata kunci ') + x.kw[0] + '/' + x.kw[1] + ' · ' + x.issues + T(' findings', ' temuan'), actions: [SH.pill(x.req[0] + '/' + x.req[2])] })); });
      hc.appendChild(rows); hc.appendChild(SH.note(esc(T('Run the same posting again after editing: the counts show what your edits fixed.', 'Jalankan lowongan yang sama lagi setelah mengedit: hitungannya menunjukkan apa yang sudah diperbaiki.')), 'refresh'));
      main.appendChild(hc);
    }
    return SH.stage(hero, main);
  }

  function meter(label, a, b, icon, note) {
    var m = el('div', 'ats-m');
    var ic = el('div', 'ts-ico'); ic.innerHTML = SH.ico(icon); m.appendChild(ic);
    var tx = el('div'); tx.appendChild(el('small', null, esc(L(label)))); tx.appendChild(el('b', null, a + ' <em>/ ' + b + '</em>')); tx.appendChild(SH.bar(b ? a / b * 100 : 0)); if (note) tx.appendChild(el('span', null, esc(L(note)))); m.appendChild(tx);
    return m;
  }

  function report(r, shell, onTab) {
    var wrap = el('div', 'ats-res'); wrap.setAttribute('data-ats-res', '1');
    var s = r.score;
    var top = SH.card({ kick: P('The reading', 'Hasil pembacaan'), title: (state.role || r.jd.title || T('This job', 'Pekerjaan ini')) + (state.company ? ' · ' + state.company : '') });
    var verdict = s.req[2] ? (s.req[0] / s.req[2] >= .7 ? P('A strong fit on paper: polish the findings below and send it.', 'Cocok di atas kertas: rapikan temuan di bawah, lalu kirim.') : s.req[0] / s.req[2] >= .4 ? P('A partial fit: the requirements marked missing are where to work first.', 'Cocok sebagian: persyaratan yang belum ada adalah tempat pertama untuk diperbaiki.') : P('A weak fit as written: either the CV hides your evidence, or this role is a reach.', 'Kecocokan lemah sebagaimana tertulis: CV menyembunyikan buktimu, atau peran ini memang jangkauan jauh.')) : P('No requirement lines were found in the posting; the keyword and content checks still apply.', 'Tidak ditemukan baris persyaratan di lowongan; pemeriksaan kata kunci dan isi tetap berlaku.');
    top.appendChild(el('p', 'ts-p', esc(L(verdict)) + ' ' + esc(T('A transparent reading by rules you can see, not a prediction of any employer’s system.', 'Pembacaan transparan dengan aturan yang bisa kamu lihat, bukan ramalan sistem pemberi kerja mana pun.'))));
    var ms = el('div', 'ats-ms');
    ms.appendChild(meter(P('Requirements evidenced', 'Persyaratan terbukti'), s.req[0], s.req[2], 'target', s.req[1] ? T(s.req[1] + ' more partly', s.req[1] + ' lagi sebagian') : null));
    ms.appendChild(meter(P('Posting keywords found', 'Kata kunci lowongan ditemukan'), s.kw[0], s.kw[1], 'search'));
    ms.appendChild(meter(P('Bullets with verb and number', 'Butir dengan kata kerja dan angka'), s.bullets[0], s.bullets[1], 'pen'));
    ms.appendChild(meter(P('Structure and ATS checks', 'Pemeriksaan struktur dan ATS'), s.ats[0], s.ats[1], 'doc'));
    top.appendChild(ms);
    wrap.appendChild(top);

    /* requirements table */
    if (r.reqs.length) {
      var rc = SH.card({ kick: P('Requirement by requirement', 'Persyaratan demi persyaratan'), title: P('What the posting asks, and where your CV proves it', 'Apa yang diminta lowongan, dan di mana CV-mu membuktikannya') });
      var tb = el('div', 'ats-reqs');
      r.reqs.forEach(function (q) {
        var row = el('div', 'ats-req ' + q.status);
        row.appendChild(el('span', 'ats-st', esc(q.status === 'met' ? T('Evidenced', 'Terbukti') : q.status === 'partial' ? T('Partly', 'Sebagian') : T('Missing', 'Belum ada'))));
        var tx = el('div'); tx.appendChild(el('b', null, esc(q.req)));
        tx.appendChild(el('small', null, q.line ? esc(T('Closest CV line: ', 'Baris CV terdekat: ')) + '“' + esc(clean(q.line.t).slice(0, 140)) + '”' : esc(T('No line in your CV addresses this yet.', 'Belum ada baris CV yang membahas ini.'))));
        row.appendChild(tx); tb.appendChild(row);
      });
      rc.appendChild(tb); wrap.appendChild(rc);
    }

    /* keywords */
    if (r.kw.length) {
      var kc = SH.card({ kick: P('Keywords', 'Kata kunci'), title: T(r.kw.filter(function (k) { return k.found; }).length + ' of ' + r.kw.length + ' terms from the posting are in your CV', r.kw.filter(function (k) { return k.found; }).length + ' dari ' + r.kw.length + ' istilah lowongan ada di CV-mu') });
      var tg = el('div', 'ats-kw'); r.kw.forEach(function (k) {
        if (k.found) { tg.appendChild(el('span', 'ats-k ok', '✓ ' + esc(k.t))); return; }
        var b = el('button', 'ats-k no' + (state.kwAdd[k.t] ? ' add' : ''), (state.kwAdd[k.t] ? '✓ ' : '+ ') + esc(k.t)); b.type = 'button'; b.setAttribute('aria-pressed', state.kwAdd[k.t] ? 'true' : 'false');
        b.title = T('I really have this skill: add it to Skills in the CV studio', 'Saya memang punya keahlian ini: tambahkan ke Keahlian di studio CV');
        b.addEventListener('click', function () { state.kwAdd[k.t] = !state.kwAdd[k.t]; b.classList.toggle('add', !!state.kwAdd[k.t]); b.innerHTML = (state.kwAdd[k.t] ? '✓ ' : '+ ') + esc(k.t); b.setAttribute('aria-pressed', state.kwAdd[k.t] ? 'true' : 'false'); });
        tg.appendChild(b);
      });
      kc.appendChild(tg); kc.appendChild(SH.note(esc(T('Tap a missing term only if you really have it: it goes into Skills when you rewrite the CV in the studio. Then add it to the bullet where you used it.', 'Ketuk istilah yang belum ada hanya jika kamu memang memilikinya: istilah itu masuk ke Keahlian saat kamu menulis ulang CV di studio. Lalu tambahkan ke butir tempat kamu memakainya.')), 'info'));
      wrap.appendChild(kc);
    }

    /* findings */
    var fc = SH.card({ kick: P('Recommendations', 'Rekomendasi'), title: T(r.issues.length + ' findings, most important first', r.issues.length + ' temuan, yang terpenting lebih dulu') });
    var fl = el('div', 'rp-chips');
    [['all', P('All', 'Semua')]].concat(Object.keys(CAT).map(function (k) { return [k, CAT[k][0]]; })).forEach(function (c) { var n = c[0] === 'all' ? r.issues.length : r.issues.filter(function (x) { return x.cat === c[0]; }).length; if (!n) return; var b = el('button', 'rp-chip sm' + (state.filter === c[0] ? ' on' : ''), esc(L(c[1])) + ' · ' + n); b.type = 'button'; b.addEventListener('click', function () { state.filter = c[0]; [].forEach.call(fl.children, function (x) { x.classList.remove('on'); }); b.classList.add('on'); paintIssues(); }); fl.appendChild(b); });
    fc.appendChild(fl);
    var list = el('div', 'ats-issues'); fc.appendChild(list);
    function paintIssues() {
      list.innerHTML = '';
      r.issues.filter(function (x) { return state.filter === 'all' || x.cat === state.filter; }).forEach(function (x) {
        var d = el('div', 'ats-i ' + SEV[x.sev][1]); d.id = 'ats-' + x.id;
        var h = el('div', 'ats-i-h'); var ic = el('span', 'ats-i-ic'); ic.innerHTML = SH.ico(CAT[x.cat][1]); h.appendChild(ic);
        h.appendChild(el('b', null, esc(L(x.what)))); h.appendChild(el('span', 'ats-sev', esc(L(SEV[x.sev][0])))); d.appendChild(h);
        var g = el('dl', 'ats-dl');
        g.innerHTML = '<dt>' + esc(T('Why it matters', 'Mengapa penting')) + '</dt><dd>' + esc(L(x.why)) + '</dd>' +
          '<dt>' + esc(T('Where', 'Di mana')) + '</dt><dd>' + esc(L(SEC_NAME[x.sec] || SEC_NAME.top)) + (x.line != null && r.cv.lines.filter(function (l) { return l.i === x.line; })[0] ? ': “' + esc(clean(r.cv.lines.filter(function (l) { return l.i === x.line; })[0].t).slice(0, 160)) + '”' : '') + (x.quote ? ' (“' + esc(x.quote) + '”)' : '') + '</dd>' +
          '<dt>' + esc(T('How to fix it', 'Cara memperbaikinya')) + '</dt><dd>' + esc(L(x.how)) + '</dd>';
        if (x.terms) g.innerHTML += '<dt>' + esc(T('Terms to consider', 'Istilah yang bisa dipertimbangkan')) + '</dt><dd>' + x.terms.map(function (t) { return '<span class="ats-k no">+ ' + esc(t) + '</span>'; }).join(' ') + '</dd>';
        if (x.rw) g.innerHTML += '<dt>' + esc(T('Suggested wording', 'Usulan kalimat')) + '</dt><dd class="ats-rw">' + esc(x.rw) + '</dd>';
        d.appendChild(g);
        if (x.rw && x.line != null) {
          if (state.pick[x.id] == null) state.pick[x.id] = x.cat === 'content' || x.cat === 'match';
          var lb = el('label', 'ats-use'), cb = el('input'); cb.type = 'checkbox'; cb.checked = !!state.pick[x.id];
          cb.addEventListener('change', function () { state.pick[x.id] = cb.checked; });
          lb.appendChild(cb); lb.appendChild(el('span', null, esc(T('Use this rewrite in the CV studio', 'Pakai tulisan ulang ini di studio CV')))); d.appendChild(lb);
        }
        if (x.line != null) { var jump = SH.btn(P('Show in my CV', 'Tunjukkan di CV-ku'), { ghost: true, sm: true, icon: 'eye', onClick: function () { var t = shell.body.querySelector('[data-cvl="' + x.line + '"]'); if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'center' }); t.classList.add('flash'); setTimeout(function () { t.classList.remove('flash'); }, 1600); } } }); d.appendChild(jump); }
        list.appendChild(d);
      });
    }
    paintIssues(); wrap.appendChild(fc);

    /* the CV with highlights */
    var cc = SH.card({ kick: P('Your CV, marked up', 'CV-mu, dengan tanda'), title: P('Lines with a finding are highlighted; select one to see it', 'Baris dengan temuan disorot; pilih untuk melihatnya') });
    var doc = el('div', 'ats-cv'), byLine = {};
    r.issues.forEach(function (x) { if (x.line != null) (byLine[x.line] = byLine[x.line] || []).push(x); });
    var evid = {}; r.reqs.forEach(function (q) { if (q.line && q.status === 'met') evid[q.line.i] = 1; });
    r.cv.lines.forEach(function (ln) {
      var d = el('div', 'ats-l' + (ln.head ? ' h' : '') + (byLine[ln.i] ? ' sev' + Math.max.apply(null, byLine[ln.i].map(function (x) { return x.sev; })) : evid[ln.i] ? ' evd' : ''), ln.t ? esc(ln.t) : '&nbsp;');
      d.setAttribute('data-cvl', ln.i);
      if (byLine[ln.i]) { d.tabIndex = 0; d.title = byLine[ln.i].map(function (x) { return L(x.what); }).join(' · '); d.addEventListener('click', function () { state.filter = 'all'; paintIssues(); var t = shell.body.querySelector('#ats-' + byLine[ln.i][0].id); if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'center' }); t.classList.add('flash'); setTimeout(function () { t.classList.remove('flash'); }, 1600); } }); }
      doc.appendChild(d);
    });
    cc.appendChild(doc);
    cc.appendChild(el('p', 'ats-legend', '<i class="s3"></i>' + esc(T('high', 'tinggi')) + ' <i class="s2"></i>' + esc(T('medium', 'sedang')) + ' <i class="s1"></i>' + esc(T('low', 'rendah')) + ' <i class="evd"></i>' + esc(T('evidences a requirement', 'membuktikan persyaratan'))));
    wrap.appendChild(cc);

    /* AI deep review */
    var ai = el('div', 'rp-ai');
    ai.innerHTML = '<div class="rp-ai-h">' + SH.ico('sparkles') + '<div><b>' + esc(T('AI deep review', 'Ulasan mendalam AI')) + '</b><span class="rp-beta">AI</span><p>' + esc(T('A recruiter-style model reads both documents and returns each requirement with your evidence, the issues in order of importance, and rewrites that use only your facts.', 'Model bergaya perekrut membaca kedua dokumen dan mengembalikan tiap persyaratan beserta buktimu, masalah sesuai urutan kepentingan, dan tulisan ulang yang hanya memakai faktamu.')) + '</p></div></div>';
    var ab = el('div', 'rp-ai-b'); ai.appendChild(ab);
    ab.appendChild(el('p', 'rp-muted', esc(T('Checking whether the AI coach is open to you…', 'Memeriksa apakah pelatih AI terbuka untukmu…'))));
    loadCoach().then(function (C) { return C ? C.statusFor('the-pack', 'ats').then(function (st) { return { C: C, st: st }; }) : { st: { available: false } }; }).then(function (x) {
      ab.innerHTML = '';
      if (!x.st.available) { ab.appendChild(el('p', 'rp-muted', esc(x.st.signed_in === false || !x.C ? T('Sign in to ask for the AI deep review. The reading above works without it.', 'Masuk untuk meminta ulasan mendalam AI. Pembacaan di atas tetap berjalan tanpanya.') : T('The AI coach is not open to members yet. The reading above works without it.', 'Pelatih AI belum dibuka untuk anggota. Pembacaan di atas tetap berjalan tanpanya.')))); return; }
      var out = el('div', 'rp-ai-out'), e2 = el('p', 'rp-err');
      if (state.ai) out.appendChild(aiReport(state.ai));
      var b = SH.btn(P('Run the AI deep review', 'Jalankan ulasan mendalam AI'), { icon: 'sparkles', onClick: function () {
        b.disabled = true; e2.textContent = ''; out.innerHTML = '<p class="rp-muted">' + esc(T('Reading both documents…', 'Membaca kedua dokumen…')) + '</p>';
        x.C.request('ats', { question: state.jd.slice(0, 6000), text: state.cv.slice(0, 12000) }).then(function (res) {
          b.disabled = false; out.innerHTML = '';
          if (!res.ok) { e2.textContent = res.message; return; }
          state.ai = res.feedback; out.appendChild(aiReport(res.feedback));
          if (res.note) out.appendChild(el('p', 'rp-muted', esc(res.note)));
        });
      } });
      var rw = el('div', 'ts-row'); rw.appendChild(b); ab.appendChild(rw); ab.appendChild(e2); ab.appendChild(out);
      ab.appendChild(el('p', 'rp-fine', esc(x.C.privacy ? x.C.privacy(x.st, true) : T('Written by an AI model and sometimes wrong: keep only what is true of you. Both documents are sent for this one review and are not stored on our servers.', 'Ditulis oleh model AI dan kadang keliru: simpan hanya yang benar tentang dirimu. Kedua dokumen dikirim untuk ulasan ini saja dan tidak disimpan di server kami.'))));
    });
    wrap.appendChild(ai);

    var act = el('div', 'ts-row');
    act.appendChild(SH.btn(P('Copy the recommendations', 'Salin rekomendasinya'), { ghost: true, icon: 'doc', onClick: function (e) {
      var t = (state.role || r.jd.title) + '\n\n' + r.issues.map(function (x, i) { return (i + 1) + '. [' + L(SEV[x.sev][0]) + '] ' + L(x.what) + '\n   ' + T('Why: ', 'Mengapa: ') + L(x.why) + '\n   ' + T('Fix: ', 'Perbaikan: ') + L(x.how) + (x.rw ? '\n   ' + T('Wording: ', 'Kalimat: ') + x.rw : ''); }).join('\n\n');
      try { navigator.clipboard.writeText(t); } catch (er) {} var sp = e.currentTarget.querySelector('span'); var o = sp.textContent; sp.textContent = T('Copied', 'Tersalin'); setTimeout(function () { sp.textContent = o; }, 1400);
    } }));
    act.appendChild(SH.btn(P('Rewrite my CV in the studio', 'Tulis ulang CV-ku di studio'), { icon: 'pen', onClick: function () { toStudio(r); } }));
    act.appendChild(SH.btn(P('Track this application', 'Lacak lamaran ini'), { ghost: true, icon: 'arrow', onClick: function () { var pf = { company: state.company, role: state.role || r.jd.title, jd: state.jd.slice(0, 4000), fit: s.req[0] + '/' + s.req[2] }; if (window.MT_PACK_TRACKER) window.MT_PACK_TRACKER.prefill(pf); if (window.MT_PACK_GYM) window.MT_PACK_GYM.open('tracker', { prefill: pf }); } }));
    wrap.appendChild(act);
    return wrap;
  }

  /* ─── hand-off to the CV studio (js/pack-studio.js): the CV in its sections, with the rewrites the member
     ticked put in place of the lines they fix and the missing skills they confirmed added to Skills ─── */
  function studioDraft(r) {
    var byLine = {}; r.issues.forEach(function (x) { if (x.rw && x.line != null && state.pick[x.id]) byLine[x.line] = x.rw; });
    var part = { top: [], summary: [], exp: [], edu: [], skills: [], extra: [] }, used = 0, dropped = 0;
    var where = { contact: 'top', top: 'top', summary: 'summary', experience: 'exp', projects: 'exp', org: 'exp', education: 'edu', skills: 'skills', certs: 'extra', awards: 'extra', languages: 'extra' };
    var lastSec = null;
    r.cv.lines.forEach(function (ln) {
      var bucket = where[ln.sec] || 'exp';
      if (ln.head) { if (bucket === 'exp' && part.exp.length) part.exp.push(''); if (bucket === 'exp' && ln.sec !== 'experience') part.exp.push(clean(ln.t).toUpperCase()); if (bucket === 'extra') part.extra.push(clean(ln.t)); lastSec = ln.sec; return; }
      if (!ln.t) { if (bucket === 'exp' && part.exp.length && part.exp[part.exp.length - 1] !== '') part.exp.push(''); return; }
      var t = ln.t;
      if (PERSONAL.test(t) && (bucket === 'top' || ln.sec === 'top')) { dropped++; return; }   /* the check recommends removing personal data */
      if (byLine[ln.i] != null) { t = (ln.bullet ? '• ' : '') + byLine[ln.i]; used++; }
      part[bucket].push(t);
    });
    var sumIssue = r.issues.filter(function (x) { return x.sec === 'summary' && x.cat === 'ats' && x.rw; })[0];
    var conditions = r.issues.filter(function (x) { return x.sec === 'summary' && x.cat === 'match' && x.rw; }).map(function (x) { return T('[if true] ', '[jika benar] ') + x.rw; });
    var skills = part.skills.join(', ').replace(/\s*,\s*,/g, ',');
    var add = Object.keys(state.kwAdd).filter(function (k) { return state.kwAdd[k]; }).map(function (k) {   /* in the posting's own spelling */
      var m = new RegExp(k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i').exec(state.jd || ''); return m ? m[0] : k;
    });
    if (add.length) skills = (skills ? skills + ', ' : '') + add.join(', ');
    return {
      name: part.top.join(' · '), summ: [part.summary.join(' ') || (sumIssue ? sumIssue.rw : '')].concat(conditions).filter(Boolean).join(' '), exp: part.exp.join('\n').replace(/\n{3,}/g, '\n\n').trim(),
      edu: part.edu.concat(part.extra.length ? [''].concat(part.extra) : []).join('\n').trim(), skills: skills, done: true,
      fromAts: { at: Date.now(), role: state.role || r.jd.title || '', company: state.company || '', rewrites: used, skills: add.length, dropped: dropped }
    };
  }
  function toStudio(r) {
    var st; try { st = JSON.parse(localStorage.getItem('mt_pack_studio') || '{}') || {}; } catch (e) { st = {}; }
    if (st.cv && (st.cv.exp || st.cv.summ)) st.cvPrev = st.cv;   /* the studio offers to restore it */
    st.cv = studioDraft(r);
    try { localStorage.setItem('mt_pack_studio', JSON.stringify(st)); } catch (e) {}
    if (window.MT_PACK_GYM && window.MT_PACK_GYM.close) window.MT_PACK_GYM.close();
    if (window.MT_PACK_STUDIO) window.MT_PACK_STUDIO.open('cv');
  }

  function aiReport(f) {
    var d = el('div', 'rp-ai-ans');
    if (f.text) { d.appendChild(el('p', null, esc(f.text))); return d; }
    if (f.summary) d.appendChild(el('p', 'rp-verdict', esc(f.summary)));
    if (f.strengths && f.strengths.length) { d.appendChild(el('h5', null, esc(T('Strengths', 'Kekuatan')))); var ul = el('ul'); f.strengths.forEach(function (x) { ul.appendChild(el('li', null, esc(x))); }); d.appendChild(ul); }
    if (f.requirements && f.requirements.length) {
      d.appendChild(el('h5', null, esc(T('Requirements', 'Persyaratan'))));
      var tb = el('div', 'ats-reqs');
      f.requirements.forEach(function (q) { var row = el('div', 'ats-req ' + q.status); row.appendChild(el('span', 'ats-st', esc(q.status === 'met' ? T('Evidenced', 'Terbukti') : q.status === 'partial' ? T('Partly', 'Sebagian') : T('Missing', 'Belum ada')))); var tx = el('div'); tx.appendChild(el('b', null, esc(q.req))); if (q.evidence) tx.appendChild(el('small', null, '“' + esc(q.evidence) + '”')); if (q.fix && q.status !== 'met') tx.appendChild(el('small', null, esc(T('Fix: ', 'Perbaikan: ') + q.fix))); row.appendChild(tx); tb.appendChild(row); });
      d.appendChild(tb);
    }
    if (f.issues && f.issues.length) {
      d.appendChild(el('h5', null, esc(T('Issues', 'Masalah'))));
      f.issues.forEach(function (x) { var i = el('div', 'ats-i mid'); i.innerHTML = '<div class="ats-i-h"><b>' + esc(x.problem) + '</b>' + (x.section ? '<span class="ats-sev">' + esc(x.section) + '</span>' : '') + '</div><dl class="ats-dl">' + (x.quote ? '<dt>' + esc(T('In your CV', 'Di CV-mu')) + '</dt><dd>“' + esc(x.quote) + '”</dd>' : '') + (x.why ? '<dt>' + esc(T('Why it matters', 'Mengapa penting')) + '</dt><dd>' + esc(x.why) + '</dd>' : '') + (x.fix ? '<dt>' + esc(T('How to fix it', 'Cara memperbaikinya')) + '</dt><dd>' + esc(x.fix) + '</dd>' : '') + (x.rewrite ? '<dt>' + esc(T('Suggested wording', 'Usulan kalimat')) + '</dt><dd class="ats-rw">' + esc(x.rewrite) + '</dd>' : '') + '</dl>'; d.appendChild(i); });
    }
    if (f.missing_keywords && f.missing_keywords.length) { d.appendChild(el('h5', null, esc(T('Missing keywords', 'Kata kunci yang belum ada')))); var kw = el('div', 'ats-kw'); f.missing_keywords.forEach(function (k) { kw.appendChild(el('span', 'ats-k no', '+ ' + esc(k))); }); d.appendChild(kw); }
    return d;
  }

  window.MT_PACK_ATS = { view: view, analyse: analyse, parseCv: parseCv, parseJd: parseJd, studioDraft: studioDraft };
})();
