/**
 * THE ROPE — POST-INTERVIEW ANALYSIS (loaded by js/rope-sim.js when the first report opens)
 * -----------------------------------------------------------------------------------------
 * A reading of the whole session from the rubric's own measurements: what went well, where answers
 * lost points (clarity, relevance, structure, evidence), delivery, the three biggest opportunities
 * with the lesson that trains each, and an optional AI review on the free-tier coach (only when the
 * owner has opened it to members). Every line names the answers it comes from, so it can be checked.
 * Each main answer also gets a stronger version built from the member's own sentences: STAR-L for
 * stories, every look-for for structured questions, point-reason-proof-link for the rest.
 *
 *   var R = MT_ROPE_REPORT.init(ctx);   ctx: T, L, esc, el, lang, close, LESSON_RECO, *_RE from rope-sim
 *   R.card(session, liveAnswers, scores) → element
 *   R.stronger(answer, question) → { kind, parts[[label, kept sentence | null, hint]], note } | null
 *   R.strongerEl(result) → element
 */
(function () {
  'use strict';
  if (window.MT_ROPE_REPORT) return;
  var CSS =
  '.rsx-anal .rsx-anal-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin-top:12px}' +
  '.rsx-anal-c{border:1px solid var(--gold-border);border-radius:14px;padding:14px 16px;background:rgba(255,255,255,.02)}' +
  '.rsx-anal-c h4{margin:0 0 8px;font-size:11.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--gold)}' +
  '.rsx-anal-c ul,.rsx-anal-c ol{margin:0;padding-left:18px;font-size:13.5px;line-height:1.55;color:var(--text-sub)}' +
  '.rsx-anal-c li{margin:5px 0}.rsx-anal-c li b{color:var(--text)}' +
  '.rsx-anal-c.ok{border-left:3px solid #4ADE80}.rsx-anal-c.gap{border-left:3px solid #EF6F5E}.rsx-anal-c.del{border-left:3px solid #60A5FA}.rsx-anal-c.opp{border-left:3px solid var(--gold)}' +
  '.rsx-lk{display:block;margin-top:5px;background:none;border:0;padding:0;color:var(--gold);font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;text-align:left}' +
  '.rsx-ai{margin-top:14px}.rsx-ai .rsx-beta{display:inline-block;padding:1px 7px;border-radius:999px;background:rgba(201,168,76,.18);color:var(--gold);font-size:10.5px;font-weight:800}' +
  '.rsx-ai-out h5{margin:12px 0 4px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--gold)}.rsx-ai-out ul{margin:0;padding-left:18px;font-size:13.5px;line-height:1.55}.rsx-ai-ov{font-weight:600}.rsx-better{color:var(--text-sub)}' +
  '.rsx-strong{margin-top:12px;border:1px solid var(--gold-border);border-radius:12px;padding:10px 14px;background:rgba(201,168,76,.05)}' +
  '.rsx-strong summary{cursor:pointer;color:var(--gold);font-size:13px;font-weight:700}' +
  '.rsx-strong-b{display:grid;gap:6px;margin-top:10px}' +
  '.rsx-strong-b .sp{display:grid;grid-template-columns:110px minmax(0,1fr) auto;gap:10px;align-items:start;font-size:13.5px;line-height:1.5;padding:6px 0;border-top:1px solid var(--gold-border)}' +
  '.rsx-strong-b .sp:first-child{border-top:0}.rsx-strong-b .sp b{color:var(--text);font-size:12.5px}.rsx-strong-b .sp span{color:var(--text-sub)}' +
  '.rsx-strong-b .sp em{font-style:normal;color:var(--gold)}.rsx-strong-b .sp i{font-style:normal;font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;padding:2px 7px;border-radius:999px;border:1px solid var(--gold-border);color:var(--text-faint)}' +
  '.rsx-strong-b .sp.kept i{color:#4ADE80;border-color:rgba(74,222,128,.45)}.rsx-strong-b .sp.add i{color:var(--gold);border-color:var(--gold-border-hover)}' +
  '@media (max-width:720px){.rsx-anal .rsx-anal-g{grid-template-columns:1fr}.rsx-strong-b .sp{grid-template-columns:1fr}}';
  function init(ctx) {
    var T = ctx.T, L = ctx.L, esc = ctx.esc, el = ctx.el, lang = ctx.lang, close = ctx.close, LESSON_RECO = ctx.LESSON_RECO;
    var SITU_RE = ctx.SITU_RE, TASK_RE = ctx.TASK_RE, ACTION_RE = ctx.ACTION_RE, RESULT_RE = ctx.RESULT_RE, LEARN_RE = ctx.LEARN_RE;
    if (!document.getElementById('ropeReportCss')) { var st = document.createElement('style'); st.id = 'ropeReportCss'; st.textContent = CSS; document.head.appendChild(st); }
    function sentencesOf(t) { return String(t || '').replace(/\s+/g, ' ').replace(/([.!?])\s+/g, '$1\n').split(/\n+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.split(/\s+/).length >= 3; }); }
    function qObjOf(s, a) { return (s.qs || []).filter(function (q) { return q.id === a.qid; })[0] || null; }
    function isStory(q, a) { return (q && (q.sig || []).indexOf('star') !== -1) || (a.analysis && a.analysis.profile === 'behavioural'); }
    /* a stronger version of one answer: the member's own sentences, re-ordered and completed */
    function strongerAnswer(a, q) {
      var t = a.text || '', an = a.analysis || {}, out = { kind: '', parts: [], note: '' };
      if (!t || a.special) return null;
      var ss = sentencesOf(t);
      if (isStory(q, a)) {
        var used = {}, pick = function (re) { for (var i = 0; i < ss.length; i++) if (!used[i] && re.test(ss[i])) { used[i] = 1; return ss[i]; } return null; };
        var S0 = pick(SITU_RE), T0 = pick(TASK_RE), A0 = [], R0 = null, L0 = null;
        for (var i = 0; i < ss.length; i++) if (!used[i] && ACTION_RE.test(ss[i]) && A0.length < 2) { used[i] = 1; A0.push(ss[i]); }
        R0 = pick(RESULT_RE) || pick(/\d/); L0 = pick(LEARN_RE);
        if (!A0.length) for (var j = 0; j < ss.length && A0.length < 2; j++) if (!used[j]) { used[j] = 1; A0.push(ss[j].replace(/^(we|kami)\s+/i, function (m) { return /kami/i.test(m) ? 'Saya ' : 'I '; })); }
        out.kind = 'star';
        out.parts = [
          [T('Situation', 'Situasi'), S0, T('One sentence: where, when, and what was at stake.', 'Satu kalimat: di mana, kapan, dan apa taruhannya.')],
          [T('Task', 'Tugas'), T0, T('What you personally were responsible for.', 'Apa yang menjadi tanggung jawabmu sendiri.')],
          [T('Action', 'Tindakan'), A0.length ? A0.join(' ') : null, T('Two or three things you did, each starting with “I”.', 'Dua atau tiga hal yang kamu lakukan, masing-masing diawali “saya”.')],
          [T('Result', 'Hasil'), R0 && /\d/.test(R0) ? R0 : (R0 ? R0 + ' ' + T('[add the number: %, Rp, days, people]', '[tambahkan angkanya: %, Rp, hari, orang]') : null), T('The outcome with a number: a percentage, an amount, time saved or people reached.', 'Hasilnya dengan angka: persentase, nominal, waktu yang dihemat, atau jumlah orang.')],
          [T('Learning', 'Pembelajaran'), L0, T('One line on what you would repeat or do differently.', 'Satu kalimat tentang apa yang akan kamu ulangi atau lakukan berbeda.')]
        ];
        if (an.weCount > an.iCount) out.note = T('Your answer said “we” more than “I”: in the stronger version every action is yours.', 'Jawabanmu lebih sering memakai “kami” daripada “saya”: di versi yang lebih kuat setiap tindakan adalah milikmu.');
        return out;
      }
      if (q && q.look && an.look) {
        out.kind = 'look';
        var first = ss[0] || '';
        var lead = /recommend|my answer|i would|in short|rekomendasi|jawaban saya|saya akan|singkatnya/i.test(first) ? first : null;
        out.parts = [[T('Open', 'Pembuka'), lead, T('Your answer in one sentence, then the reasons.', 'Jawabanmu dalam satu kalimat, lalu alasannya.')]];
        q.look.forEach(function (k) {
          var nm = L(k.n), hitS = null, re; try { re = new RegExp(k.re, 'i'); } catch (e) { re = null; }
          if (re) for (var i = 0; i < ss.length; i++) if (re.test(ss[i])) { hitS = ss[i]; break; }
          out.parts.push([nm, hitS, T('Add one sentence on this.', 'Tambahkan satu kalimat tentang ini.')]);
        });
        if (q.coach) out.note = T('The approach a strong answer takes: ', 'Pendekatan jawaban yang kuat: ') + L(q.coach);
        return out;
      }
      /* motivation, self-knowledge and other open questions: point, reason, proof, link */
      out.kind = 'prep';
      var proof = null; for (var k2 = 2; k2 < ss.length; k2++) if (/\d|when|example|for instance|ketika|contoh|misalnya/i.test(ss[k2])) { proof = ss[k2]; break; }
      out.parts = [
        [T('Point', 'Poin'), ss[0] || null, T('Your answer in one sentence.', 'Jawabanmu dalam satu kalimat.')],
        [T('Reason', 'Alasan'), ss[1] || null, T('Why, specific to this role or company.', 'Mengapa, spesifik untuk peran atau perusahaan ini.')],
        [T('Proof', 'Bukti'), proof, T('One example or fact from your own record.', 'Satu contoh atau fakta dari rekam jejakmu.')],
        [T('Link back', 'Kaitkan kembali'), null, T('Close by tying it to what this role needs.', 'Tutup dengan mengaitkannya pada kebutuhan peran ini.')]
      ];
      if (q && q.coach) out.note = L(q.coach);
      return out;
    }
    function strongerEl(st) {
      var d = document.createElement('details'); d.className = 'rsx-strong';
      var kinds = { star: T('A stronger version, in STAR-L, from your own words', 'Versi yang lebih kuat, dalam STAR-L, dari kata-katamu sendiri'), look: T('A stronger version: everything this question looks for', 'Versi yang lebih kuat: semua yang dicari pertanyaan ini'), prep: T('A stronger version: point, reason, proof, link', 'Versi yang lebih kuat: poin, alasan, bukti, kaitan') };
      d.innerHTML = '<summary>' + esc(kinds[st.kind]) + '</summary>';
      var ol = el('div', 'rsx-strong-b');
      st.parts.forEach(function (p) {
        var row = el('div', 'sp' + (p[1] ? ' kept' : ' add'));
        row.innerHTML = '<b>' + esc(p[0]) + '</b><span>' + (p[1] ? esc(p[1]) : '<em>' + esc(p[2] || '') + '</em>') + '</span><i>' + (p[1] ? T('yours', 'milikmu') : T('add', 'tambahkan')) + '</i>';
        ol.appendChild(row);
      });
      d.appendChild(ol);
      if (st.note) d.appendChild(el('p', 'rsim-note', esc(st.note)));
      return d;
    }
    function analysisCard(s, live, sc) {
      var mains = live.filter(function (a) { return !a.followup && !a.special && !a.warm && a.text; });
      var c = el('div', 'rsim-card rsx-anal');
      c.appendChild(el('div', 'rsim-kick', T('Post-interview analysis', 'Analisis pascawawancara')));
      if (!mains.length) { c.appendChild(el('p', 'rsim-sub', T('Answer at least one question in words (typed or transcribed) to get the analysis.', 'Jawab minimal satu pertanyaan dalam kata-kata (diketik atau ditranskripsi) untuk mendapat analisis.'))); return c; }
      var nOf = function (a) { return s.answers.indexOf(a) + 1; };
      var qn = function (list) { return list.slice(0, 4).map(function (a) { return T('Q', 'P') + nOf(a); }).join(', '); };
      var avg = function (a) { return Math.round((a.analysis.content + a.analysis.structure + a.analysis.comm) / 3); };
      var words = mains.reduce(function (t, a) { return t + (a.analysis.words || 0); }, 0);
      var fillers = mains.reduce(function (t, a) { return t + (a.analysis.fillers || 0); }, 0);
      var voiced = mains.filter(function (a) { return a.analysis.wpm; });
      var wpm = voiced.length ? Math.round(voiced.reduce(function (t, a) { return t + a.analysis.wpm; }, 0) / voiced.length) : null;
      var stories = mains.filter(function (a) { return isStory(qObjOf(s, a), a); });

      /* 1 · what went well */
      var well = [];
      var best = mains.slice().sort(function (x, y) { return avg(y) - avg(x); })[0];
      if (best && avg(best) >= 55) well.push(T('Your strongest answer was ', 'Jawaban terkuatmu adalah ') + T('Q', 'P') + nOf(best) + ' (' + avg(best) + '/100): “' + best.q.slice(0, 90) + (best.q.length > 90 ? '…' : '') + '”.');
      var strongStories = stories.filter(function (a) { return a.analysis.starN >= 3; });
      if (strongStories.length) well.push(T('Complete story arcs (situation, action, result) in ', 'Alur cerita lengkap (situasi, tindakan, hasil) di ') + qn(strongStories) + '.');
      var withNums = mains.filter(function (a) { return a.analysis.digits > 0; });
      if (withNums.length >= Math.ceil(mains.length / 2)) well.push(T('You measured your impact with numbers in ', 'Kamu mengukur dampakmu dengan angka di ') + withNums.length + T(' of ', ' dari ') + mains.length + T(' answers.', ' jawaban.'));
      var owned = stories.filter(function (a) { return a.analysis.iCount > a.analysis.weCount; });
      if (owned.length && owned.length === stories.length) well.push(T('Your stories were told in the first person: your contribution was clear.', 'Kisahmu diceritakan sebagai orang pertama: kontribusimu jelas.'));
      var looked = mains.filter(function (a) { return a.analysis.look && a.analysis.look.ratio >= 0.6; });
      if (looked.length) well.push(T('You covered most of what the interviewer was listening for in ', 'Kamu mencakup sebagian besar yang didengarkan pewawancara di ') + qn(looked) + '.');
      if (!well.length) well.push(T('You completed the session and every answer is now on record: that is the baseline the next round improves on.', 'Kamu menyelesaikan sesi ini dan setiap jawaban kini tercatat: itulah titik awal yang akan diperbaiki di putaran berikutnya.'));

      /* 2 · where answers lost points */
      var gaps = [];
      var longA = mains.filter(function (a) { return a.analysis.words > 320 || a.analysis.trigger === 'rambling'; });
      var fillerRate = words ? fillers / words * 100 : 0;
      if (longA.length) gaps.push(['clarity', T('Clarity', 'Kejelasan'), T('Answers ran long in ', 'Jawaban terlalu panjang di ') + qn(longA) + T('. Lead with the point and cut to about two minutes.', '. Awali dengan intinya dan pangkas menjadi sekitar dua menit.')]);
      if (fillerRate > 3) gaps.push(['clarity', T('Clarity', 'Kejelasan'), T('About ', 'Sekitar ') + Math.round(fillerRate) + T(' filler words per 100 words. Replace them with a one-second pause.', ' kata pengisi per 100 kata. Ganti dengan jeda satu detik.')]);
      var thin = mains.filter(function (a) { return a.analysis.look && a.analysis.look.miss.length && a.analysis.look.ratio < 0.5; });
      thin.slice(0, 3).forEach(function (a) { gaps.push(['relevance', T('Relevance', 'Relevansi'), T('Q', 'P') + nOf(a) + T(' missed: ', ' belum mencakup: ') + a.analysis.look.miss.slice(0, 3).join('; ') + '.']); });
      var shortA = mains.filter(function (a) { return a.analysis.trigger === 'too_short' || a.analysis.words < 40; });
      if (shortA.length) gaps.push(['relevance', T('Relevance', 'Relevansi'), T('Too brief to show evidence in ', 'Terlalu singkat untuk menunjukkan bukti di ') + qn(shortA) + '.']);
      var generic = mains.filter(function (a) { return a.analysis.trigger === 'generic'; });
      if (generic.length) gaps.push(['relevance', T('Relevance', 'Relevansi'), T('Principles without a concrete example in ', 'Prinsip tanpa contoh konkret di ') + qn(generic) + '.']);
      var noArc = stories.filter(function (a) { return a.analysis.starN < 3; });
      if (noArc.length) gaps.push(['structure', T('Structure', 'Struktur'), T('Stories missing part of the arc in ', 'Kisah yang kehilangan sebagian alurnya di ') + qn(noArc) + T('. Use situation, task, action, result.', '. Gunakan situasi, tugas, tindakan, hasil.')]);
      var noRes = stories.filter(function (a) { return !a.analysis.star.r; });
      if (noRes.length) gaps.push(['structure', T('Structure', 'Struktur'), T('No clear ending in ', 'Tidak ada akhir yang jelas di ') + qn(noRes) + T('. Land every story on its result.', '. Daratkan setiap kisah pada hasilnya.')]);
      var noNum = mains.filter(function (a) { var q = qObjOf(s, a); return q && (q.sig || []).indexOf('metric') !== -1 && !a.analysis.digits; });
      if (noNum.length) gaps.push(['evidence', T('Evidence', 'Bukti'), T('Impact without a number in ', 'Dampak tanpa angka di ') + qn(noNum) + '.']);
      var weA = stories.filter(function (a) { return a.analysis.weCount > a.analysis.iCount; });
      if (weA.length) gaps.push(['evidence', T('Evidence', 'Bukti'), T('“We” hid your own part in ', '“Kami” menyembunyikan peranmu di ') + qn(weA) + '.']);

      /* 3 · delivery */
      var deliv = [];
      deliv.push(T('Average length ', 'Panjang rata-rata ') + Math.round(words / mains.length) + T(' words per answer (about 150 to 250 suits most questions).', ' kata per jawaban (sekitar 150 sampai 250 cocok untuk sebagian besar pertanyaan).'));
      if (wpm) deliv.push(T('Speaking pace ', 'Tempo bicara ') + wpm + T(' words a minute', ' kata per menit') + (wpm > 175 ? T(': fast; slow down at the key sentence.', ': cepat; pelankan di kalimat kunci.') : wpm < 110 ? T(': slow; shorter sentences will lift it.', ': lambat; kalimat yang lebih pendek akan menaikkannya.') : T(': a comfortable range.', ': rentang yang nyaman.')));
      deliv.push(T('Filler words ', 'Kata pengisi ') + fillers + (words ? ' (' + String(Math.round(fillerRate * 10) / 10).replace('.', lang() === 'id' ? ',' : '.') + T(' per 100 words)', ' per 100 kata)') : ''));
      var pauses = mains.reduce(function (t, a) { return t + (a.fmt !== 'text' ? (a.analysis.pauses || 0) : 0); }, 0);
      if (voiced.length) deliv.push(T('Long pauses ≈ ', 'Jeda panjang ≈ ') + pauses + (pauses > mains.length * 2 ? T(': plan the first sentence before you speak.', ': rencanakan kalimat pertama sebelum bicara.') : ''));

      /* 4 · opportunities, ranked */
      var dimOf = { clarity: 'communication', relevance: 'content', structure: 'structure', evidence: 'content' };
      var count = {}; gaps.forEach(function (g) { count[g[0]] = (count[g[0]] || 0) + 1; });
      var order = Object.keys(count).sort(function (x, y) { return count[y] - count[x]; });
      var OPP = {
        structure: T('Structure every story the same way: one sentence of situation, your task, two or three actions starting with “I”, the result with a number, one line of learning.', 'Susun setiap kisah dengan cara yang sama: satu kalimat situasi, tugasmu, dua atau tiga tindakan yang diawali “saya”, hasil dengan angka, satu kalimat pembelajaran.'),
        relevance: T('Before answering, name to yourself what the question is really testing, and make sure each element appears once.', 'Sebelum menjawab, sebutkan dalam hati apa yang sebenarnya diuji pertanyaan itu, dan pastikan setiap elemennya muncul sekali.'),
        evidence: T('Prepare five stories with one number each, and say “I” for what you did.', 'Siapkan lima kisah yang masing-masing punya satu angka, dan katakan “saya” untuk yang kamu lakukan.'),
        clarity: T('Answer first, then support it; stop when the point has landed.', 'Jawab dulu, lalu dukung; berhenti saat intinya sudah tersampaikan.')
      };

      var g1 = el('div', 'rsx-anal-g');
      var col = function (title, cls, items) { var b = el('div', 'rsx-anal-c ' + cls); b.appendChild(el('h4', null, esc(title))); var ul = el('ul'); items.forEach(function (x) { ul.appendChild(el('li', null, x)); }); b.appendChild(ul); return b; };
      g1.appendChild(col(T('What you did well', 'Yang sudah baik'), 'ok', well.map(esc)));
      g1.appendChild(col(T('Where answers lost points', 'Di mana jawaban kehilangan poin'), 'gap', gaps.length ? gaps.map(function (g) { return '<b>' + esc(g[1]) + '</b> · ' + esc(g[2]); }) : [esc(T('No recurring gap stood out. Raise the difficulty or pick a harder path next time.', 'Tidak ada kekurangan berulang yang menonjol. Naikkan tingkat kesulitan atau pilih jalur yang lebih sulit berikutnya.'))]));
      c.appendChild(g1);
      var g2 = el('div', 'rsx-anal-g');
      g2.appendChild(col(T('Delivery', 'Penyampaian'), 'del', deliv.map(esc)));
      var opp = el('div', 'rsx-anal-c opp'); opp.appendChild(el('h4', null, esc(T('Your biggest opportunities', 'Peluang terbesarmu'))));
      var ol = el('ol');
      (order.length ? order : ['structure']).slice(0, 3).forEach(function (k) {
        var li = el('li', null, esc(OPP[k]));
        var lr = (LESSON_RECO[dimOf[k]] || LESSON_RECO.structure)[0];
        var b = el('button', 'rsx-lk', T('Lesson ', 'Pelajaran ') + lr[0] + ': ' + esc(L(lr[1])) + ' →'); b.type = 'button';
        b.addEventListener('click', function () { close(); if (window.MT_LMS_PLAYER) window.MT_LMS_PLAYER.open(lr[0]); });
        li.appendChild(b); ol.appendChild(li);
      });
      opp.appendChild(ol); g2.appendChild(opp);
      c.appendChild(g2);
      c.appendChild(el('p', 'rsim-note', esc(T('Each answer’s card under “Answers & feedback” now ends with a stronger version built from your own words.', 'Kartu tiap jawaban di “Jawaban & umpan balik” kini diakhiri versi yang lebih kuat yang disusun dari kata-katamu sendiri.'))));

      /* 5 · optional AI review on the free-tier coach (only when it is open to this member) */
      var ai = el('div', 'rsx-ai');
      c.appendChild(ai);
      var load = function () { return window.MT_COACH && window.MT_COACH.request ? Promise.resolve(window.MT_COACH) : new Promise(function (res) { var sc2 = document.createElement('script'); sc2.src = '../../js/mt-coach.js'; sc2.onload = function () { res(window.MT_COACH || null); }; sc2.onerror = function () { res(null); }; document.head.appendChild(sc2); }); };
      load().then(function (C) { return C && C.statusFor ? C.statusFor('the-rope').then(function (st) { return { C: C, st: st }; }) : null; }).then(function (x) {
        if (!x || !x.st || !x.st.available) return;
        ai.innerHTML = '<b>' + esc(T('AI interview review', 'Ulasan wawancara AI')) + '</b> <span class="rsx-beta">AI</span><p class="rsim-note">' + esc(T('A coach model reads the whole transcript and returns an overall view, the gaps, a verdict and a stronger line for each answer, and next steps. Sometimes wrong: keep only what is true of you.', 'Model pelatih membaca seluruh transkrip dan memberikan pandangan menyeluruh, kekurangan, penilaian dan kalimat yang lebih kuat untuk tiap jawaban, serta langkah berikutnya. Kadang keliru: simpan hanya yang benar tentang dirimu.')) + '</p>';
        var out = el('div', 'rsx-ai-out'), err = el('p', 'rsim-note');
        var btn = el('button', 'rsim-btn ghost', T('Run the AI review →', 'Jalankan ulasan AI →')); btn.type = 'button';
        btn.addEventListener('click', function () {
          btn.disabled = true; err.textContent = T('Reading your interview…', 'Membaca wawancaramu…');
          var tx = mains.map(function (a) { return T('Q', 'P') + nOf(a) + ': ' + a.q + '\n' + T('A: ', 'J: ') + a.text; }).join('\n\n').slice(0, 9000);
          x.C.request('session', { text: tx }).then(function (r) {
            btn.disabled = false; err.textContent = '';
            if (!r.ok) { err.textContent = r.message || T('The review is not available right now.', 'Ulasan sedang tidak tersedia.'); return; }
            var f = r.feedback || {}; out.innerHTML = '';
            if (f.text) { out.appendChild(el('p', null, esc(f.text))); return; }
            if (f.overall) out.appendChild(el('p', 'rsx-ai-ov', esc(f.overall)));
            var lst = function (h, arr, fn) { if (!arr || !arr.length) return; out.appendChild(el('h5', null, esc(h))); var u = el('ul'); arr.forEach(function (v) { u.appendChild(el('li', null, fn(v))); }); out.appendChild(u); };
            lst(T('Strengths', 'Kekuatan'), f.strengths, esc);
            lst(T('Gaps', 'Kekurangan'), f.gaps, function (g) { return '<b>' + esc(g.area || '') + '</b> · ' + esc(g.detail || ''); });
            lst(T('Answer by answer', 'Jawaban demi jawaban'), f.answers, function (v) { return '<b>' + T('Q', 'P') + esc(String(v.n || '')) + ' · ' + esc(v.verdict || '') + '</b> · ' + esc(v.note || '') + (v.better ? '<br><span class="rsx-better">' + esc(T('Stronger: ', 'Lebih kuat: ') + v.better) + '</span>' : ''); });
            lst(T('Next steps', 'Langkah berikutnya'), f.next_steps, esc);
            if (r.note) out.appendChild(el('p', 'rsim-note', esc(r.note)));
          });
        });
        ai.appendChild(btn); ai.appendChild(err); ai.appendChild(out);
      });
      return c;
    }
    return { card: analysisCard, stronger: strongerAnswer, strongerEl: strongerEl };
  }
  window.MT_ROPE_REPORT = { init: init };
})();
