/* Adds the life-skills modules (7 and 8) to The Map's product page: the syllabus cards, the lesson rows on the
   Modules tab, the assessment cards, the rows of the Grades tab, and the counts the page quotes. The page's own scripts (js/lms-player.js,
   js/lms-assign.js) then keep the states of these rows in step with the member's progress, as for modules 1 to 6.

     node scripts/lessons/life-skills/page.js          writes
     node scripts/lessons/life-skills/page.js --check  exits 1 if the page is not up to date

   Idempotent: each inserted block sits between <!-- life-skills:<name> --> markers and is replaced whole. */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const PAGE = path.join(ROOT, 'prototype/products/the-map/index.html');
const check = process.argv.includes('--check');
const MODULES = require('./modules.js'), BANK = require('./assess.js');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const bi = (tag, cls, t, extra) => `<${tag}${cls ? ` class="${cls}"` : ''}${extra || ''} data-en="${esc(t.en)}" data-id="${esc(t.id)}">${esc(t.en)}</${tag}>`;
const p = (en, id) => ({ en, id });
const two = n => String(n).padStart(2, '0');
const LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="5.5" y="10" width="13" height="10" rx="2"/><path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10"/></svg>';

/* what the page says about each module beyond the registry: the syllabus paragraph, the assessment's title and summary */
const COPY = {
  7: { prev: 5, short: p('Judgement and Self-Discipline', 'Penilaian dan Disiplin Diri'),
    desc: p('Good careers are built on good calls, kept. This module trains four skills that most people are expected to have and few are ever taught: testing a claim before you repeat it, catching the traps in your own thinking, making a decision you can stand by, and following through on the days you do not feel like it. You will leave with a two-minute source check, a ten-minute pre-mortem, a five-line decision record and a plan for your next hard Tuesday.',
      'Karier yang baik dibangun dari keputusan yang baik, lalu ditepati. Modul ini melatih empat keterampilan yang diharapkan dimiliki semua orang tetapi jarang diajarkan: menguji sebuah klaim sebelum meneruskannya, mengenali jebakan dalam pikiranmu sendiri, mengambil keputusan yang bisa kamu pertanggungjawabkan, dan tetap mengerjakannya pada hari ketika kamu sedang tidak ingin. Kamu akan membawa pulang cara memeriksa sumber dalam dua menit, pra-mortem sepuluh menit, catatan keputusan lima baris, dan rencana untuk hari Selasa yang berat berikutnya.'),
    asgTitle: p('Judgement and Self-Discipline: Claims, Traps, Decisions and Follow-Through', 'Penilaian dan Disiplin Diri: Klaim, Jebakan, Keputusan, dan Komitmen'),
    asgDesc: p('Twelve questions across the four lessons: claim, reason, evidence and assumption, the evidence ladder and the source check; the six thinking traps, the base rate and the pre-mortem; sizing a decision, the regret test and the decision record; the if-then plan, friction and the restart rule. Then a written page that puts all four to work on your own choices.',
      'Dua belas soal dari keempat pelajaran: klaim, alasan, bukti, dan asumsi, tangga bukti dan periksa sumber; enam jebakan berpikir, angka rata-rata, dan pra-mortem; menakar keputusan, uji penyesalan, dan catatan keputusan; rencana “kalau-maka”, hambatan, dan aturan kembali. Setelah itu, satu halaman tertulis yang menerapkan keempatnya pada pilihanmu sendiri.') },
  8: { prev: 7, short: p('Money Skills', 'Mengelola Uang'),
    desc: p('A first salary is the first time most people manage real money, and nobody shows them how. This module covers the three things that decide whether income turns into security: knowing where it goes and giving it a plan, building a safety net and letting savings grow, and borrowing only when you know the real price. It teaches principles and arithmetic with one worked example, Tari’s first job. It is education, not personal financial advice.',
      'Gaji pertama adalah saat pertama kebanyakan orang mengelola uang sungguhan, dan tidak ada yang mengajari caranya. Modul ini membahas tiga hal yang menentukan apakah penghasilan berubah menjadi rasa aman: mengetahui ke mana uang pergi dan menyusun rencananya, membangun dana darurat dan mengembangkan tabungan, serta berutang hanya kalau tahu harga sebenarnya. Modul ini mengajarkan prinsip dan hitungan dengan satu contoh, yaitu pekerjaan pertama Tari. Sifatnya edukasi, bukan nasihat keuangan pribadi.'),
    asgTitle: p('Money Skills: Plan, Save, Borrow Carefully', 'Mengelola Uang: Rencanakan, Menabung, Berutang dengan Hati-Hati'),
    asgDesc: p('Nine questions across the three lessons: take-home pay, the four-part plan and saving on payday; the emergency fund, money matched to time, inflation and compounding; the total repaid, the ceiling on instalments and the signs of a scam. Then a written page with your own plan, your savings ladder and one borrowing decision worked through.',
      'Sembilan soal dari ketiga pelajaran: gaji bersih, rencana empat bagian, dan menabung pada hari gajian; dana darurat, uang yang dicocokkan dengan waktu, inflasi dan bunga berbunga; total yang dibayar, batas atas cicilan, dan tanda-tanda penipuan. Setelah itu, satu halaman tertulis berisi rencanamu sendiri, tangga tabunganmu, dan satu keputusan berutang yang kamu hitung.') }
};
const TYPE = p('Slides + Film + Exercise', 'Slide + Film + Latihan');

const mods = MODULES.map(m => {
  const lessons = m.lessons.map(f => require('./' + f));
  const mins = lessons.reduce((s, l) => s + parseInt(l.dur.en, 10), 0);
  return { num: m.num, meta: m.meta, lessons, mins, copy: COPY[m.num], bank: BANK[String(m.num)] };
});

const syl = mods.map(m => `    <div class="syl-card reveal">
      <div class="syl-num" aria-hidden="true">${two(m.num)}</div>
      <div class="syl-body">
        ${bi('span', 'gold-pill', p('Module ' + two(m.num), 'Modul ' + two(m.num)))}
        ${bi('h3', '', m.meta.title)}
        ${bi('p', 'syl-desc', m.copy.desc)}
      <div class="syl-foot">
          ${bi('span', 'syl-meta', p(m.lessons.length + ' lessons', m.lessons.length + ' pelajaran'))}
          ${bi('span', 'syl-meta', p('~' + m.mins + ' min', '~' + m.mins + ' mnt'))}
          ${bi('span', 'module-status locked', p('Locked', 'Terkunci'))}
          ${bi('button', 'btn-disabled', p('Locked: complete Module ' + m.copy.prev + ' first', 'Terkunci: selesaikan dulu Modul ' + m.copy.prev), ' disabled')}
        </div>
      </div>
    </div>`).join('\n');

const acc = mods.map(m => `    <div class="module-accordion" data-module="${m.num}" aria-expanded="false">
      <button class="module-header" aria-expanded="false" aria-controls="mbody-${m.num}">
        <div class="module-header-left">
          ${bi('span', 'module-number', p('Module ' + m.num, 'Modul ' + m.num))}
          <span class="module-chevron" aria-hidden="true">▾</span>
          ${bi('span', 'module-name', m.meta.title)}
        </div>
        <div class="module-header-right">
          ${bi('span', 'module-meta', p(m.lessons.length + ' lessons · ~' + m.mins + ' min', m.lessons.length + ' pelajaran · ~' + m.mins + ' mnt'))}
          ${bi('span', 'module-status locked', p('Locked', 'Terkunci'))}
        </div>
      </button>
      <div class="module-body" id="mbody-${m.num}">
${m.lessons.map(l => `        <div class="lesson-card" data-status="locked">
          <div class="lesson-icon">${LOCK}</div>
          <div class="lesson-info">
            <span class="lesson-number">${l.n}</span>
            ${bi('span', 'lesson-name', l.title)}
          </div>
          <div class="lesson-meta">
            ${bi('span', 'lesson-type', TYPE)}
            ${bi('span', 'lesson-duration', l.dur)}
          </div>
          <div class="lesson-action"><span class="lock-ic" aria-hidden="true">${LOCK}</span></div>
        </div>`).join('\n')}
      </div>
    </div>`).join('\n');

const asg = mods.map(m => `    <article class="assignment-card reveal" data-module="${m.num}" data-status="locked" data-num="${two(m.num)}">
      <div class="asg-art" style="--art:url('${m.meta.hero}');--pos:${m.meta.heroPos}"><span class="asg-num">${two(m.num)}</span></div>
      <div class="asg-body">
        <div class="assignment-header">
          ${bi('span', 'gold-pill', p('Module ' + two(m.num) + ' · ' + m.copy.short.en, 'Modul ' + two(m.num) + ' · ' + m.copy.short.id))}
          ${bi('span', 'assignment-status locked', p('Locked: complete Module ' + m.num + ' first', 'Terkunci: selesaikan dulu Modul ' + m.num))}
        </div>
        ${bi('h3', 'assignment-title', m.copy.asgTitle)}
        ${bi('p', 'assignment-desc', m.copy.asgDesc)}
        <ul class="asg-covers">
${m.bank.blueprint.map(b => `          <li><b>${b.lesson}</b>${bi('span', '', p(b.h.en + ': ' + b.sub.en.replace(/\.$/, '').replace(/^./, c => c.toLowerCase()), b.h.id + ': ' + b.sub.id.replace(/\.$/, '').replace(/^./, c => c.toLowerCase())))}</li>`).join('\n')}
        </ul>
        <div class="assignment-meta asg-chips" data-asg-chips>
          ${bi('span', '', p(m.bank.mcq.length + ' questions', m.bank.mcq.length + ' soal'))}
          ${bi('span', '', p('Written reflection', 'Refleksi tertulis'))}
          ${bi('span', '', p('≈ ' + m.bank.minutes + ' min', '≈ ' + m.bank.minutes + ' mnt'))}
          ${bi('span', '', p('100 pts', '100 poin'))}
        </div>
        <div class="assignment-footer">
          ${bi('button', 'btn-disabled', p('Locked', 'Terkunci'), ' disabled')}
          ${bi('button', 'asg-link', p('Review the lessons', 'Tinjau pelajarannya'), ` data-goto-module="${m.num}"`)}
        </div>
      </div>
    </article>`).join('\n');

/* the Grades tab: one row per assessment above the total, and one cell in the completion strip */
const grades = mods.map(m => `      <div class="grade-row">
        <span class="gr-num">${two(m.num)}</span>
        ${bi('span', 'gr-name', m.copy.asgTitle)}
        ${bi('span', 'gr-mod', p('Module ' + m.num, 'Modul ' + m.num))}
        ${bi('span', 'grade-status locked', p('Locked', 'Terkunci'))}
        <span class="gr-grade"> </span>
        <span class="gr-max">100</span>
      </div>`).join('\n');
const cells = mods.map(m => `        <div class="comp-cell"><span class="comp-dot" data-module="${m.num}"></span><span class="comp-lbl">M${m.num}</span>${bi('span', 'comp-status', p('Not Started', 'Belum Dimulai'))}</div>`).join('\n');

let html = fs.readFileSync(PAGE, 'utf8');
const before = html;
const block = (name, body) => `    <!-- life-skills:${name} -->\n${body}\n    <!-- /life-skills:${name} -->\n`;
const strip = name => { html = html.replace(new RegExp(`    <!-- life-skills:${name} -->[\\s\\S]*?<!-- /life-skills:${name} -->\\n`), ''); };
function insertBefore(anchor, name, body) {
  strip(name);
  const i = html.indexOf(anchor);
  if (i < 0 || html.indexOf(anchor, i + 1) >= 0) throw new Error('anchor not found once: ' + name);
  html = html.slice(0, i) + block(name, body) + html.slice(i);
}
/* the syllabus cards sit in .syl-track, which closes right before the Modules tab; the lesson lists close right before
   the Assignments tab; the assessment cards end at the "no assessments in this state" line */
insertBefore('    </div>\n    </section>\n\n    <!-- ─── TAB: MODULES ─── -->', 'syllabus', syl);
insertBefore('    </section>\n\n    <!-- ─── TAB: ASSIGNMENTS ─── -->', 'modules', acc);
insertBefore('      <p class="filter-empty"', 'assessments', asg);
insertBefore('        <div class="grade-row grade-total">', 'grades', grades);
insertBefore('      </div>\n    </section>\n  </main>', 'cells', cells);

/* the counts the page quotes; the registry is the source */
global.window = {}; require(path.join(ROOT, 'prototype/data/lms/the-map.js'));
const reg = global.window.MT_LMS['the-map'];
const all = reg.modules.filter(m => !mods.some(x => x.num === m.num)).concat(mods.map(m => ({ num: m.num, lessons: m.lessons }))).sort((a, b) => a.num - b.num);
const nMods = all.length, nLessons = all.reduce((s, m) => s + m.lessons.length, 0);
const hours = Math.round(all.reduce((s, m) => s + m.lessons.reduce((t, l) => t + parseInt(l.dur.en, 10), 0), 0) / 60);
const swap = (re, to) => { if (!re.test(html)) throw new Error('count not found: ' + re); html = html.replace(re, to); };
swap(/data-en="\d+ modules · Self-paced · Complete at your own speed" data-id="\d+ modul · Belajar mandiri · Selesaikan sesuai kecepatanmu sendiri">\d+ modules · Self-paced/,
  `data-en="${nMods} modules · Self-paced · Complete at your own speed" data-id="${nMods} modul · Belajar mandiri · Selesaikan sesuai kecepatanmu sendiri">${nMods} modules · Self-paced`);
swap(/<b>\d+<\/b><span data-en="Modules" data-id="Modul">Modules<\/span><\/span><span class="tb-stat"><b>\d+<\/b><span data-en="Lessons" data-id="Pelajaran">Lessons<\/span><\/span><span class="tb-stat"><b>~\d+<\/b><span data-en="Hours" data-id="Jam">Hours<\/span><\/span><span class="tb-stat"><b>\d+<\/b>/,
  `<b>${nMods}</b><span data-en="Modules" data-id="Modul">Modules</span></span><span class="tb-stat"><b>${nLessons}</b><span data-en="Lessons" data-id="Pelajaran">Lessons</span></span><span class="tb-stat"><b>~${hours}</b><span data-en="Hours" data-id="Jam">Hours</span></span><span class="tb-stat"><b>${nMods}</b>`);
swap(/<p class="tab-sub" data-en="\d+ modules · \d+ lessons · [^"]*" data-id="[^"]*">[^<]*<\/p>\n(\s*)<div class="tb-stats"><span class="tb-stat"><b>\d+<\/b><span data-en="Modules" data-id="Modul">Modules<\/span><\/span><span class="tb-stat"><b>\d+<\/b><span data-en="Lessons" data-id="Pelajaran">Lessons<\/span><\/span><span class="tb-stat"><b>1→\d+<\/b>/,
  (_, sp) => `<p class="tab-sub" data-en="${nMods} modules · ${nLessons} lessons · Modules 1 to 5, 7 and 8 in sequence; Module 6 opens any time" data-id="${nMods} modul · ${nLessons} pelajaran · Modul 1 sampai 5, 7, dan 8 berurutan; Modul 6 bisa dibuka kapan saja">${nMods} modules · ${nLessons} lessons · Modules 1 to 5, 7 and 8 in sequence; Module 6 opens any time</p>\n${sp}<div class="tb-stats"><span class="tb-stat"><b>${nMods}</b><span data-en="Modules" data-id="Modul">Modules</span></span><span class="tb-stat"><b>${nLessons}</b><span data-en="Lessons" data-id="Pelajaran">Lessons</span></span><span class="tb-stat"><b>1→${nMods}</b>`);
swap(/data-en="0 of \d+ modules complete" data-id="0 dari \d+ modul selesai">0 of \d+ modules complete/, `data-en="0 of ${nMods} modules complete" data-id="0 dari ${nMods} modul selesai">0 of ${nMods} modules complete`);
swap(/<b>\d+ points across \d+ assessments\.<\/b>/g, `<b>${nMods * 100} points across ${nMods} assessments.</b>`);
swap(/&lt;b&gt;\d+ poin dari \d+ asesmen\.&lt;\/b&gt;/g, `&lt;b&gt;${nMods * 100} poin dari ${nMods} asesmen.&lt;/b&gt;`);
/* the Assessments and Grades tabs, and the pass prompt, count the assessments too */
const WORD = { en: ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'], id: ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh'] };
const wEn = WORD.en[nMods], wId = WORD.id[nMods];
swap(/<b>\d+<\/b><span data-en="Assessments" data-id="Asesmen">Assessments<\/span>/, `<b>${nMods}</b><span data-en="Assessments" data-id="Asesmen">Assessments</span>`);
swap(/<b>\d+<\/b><span data-en="Points" data-id="Poin">Points<\/span>/, `<b>${nMods * 100}</b><span data-en="Points" data-id="Poin">Points</span>`);
swap(/Your best score on each of the [a-z]+ module assessments/g, `Your best score on each of the ${wEn.toLowerCase()} module assessments`);
swap(/<span class="den">\d+<\/span>/, `<span class="den">${nMods * 100}</span>`);
swap(/(<span class="gr-grade">0<\/span>\n\s*<span class="gr-max">)\d+(<\/span>)/, `$1${nMods * 100}$2`);
swap(/[A-Z][a-z]+ learning modules, [a-z]+ module assessments, The Trail/g, `${wEn} learning modules, ${wEn.toLowerCase()} module assessments, The Trail`);
swap(/[A-Z][a-z]+ modul pembelajaran, [a-z]+ asesmen modul, The Trail/, `${wId} modul pembelajaran, ${wId.toLowerCase()} asesmen modul, The Trail`);

console.log(`product page ${html === before ? 'up to date' : check ? 'OUT OF DATE' : 'written'} · ${nMods} modules · ${nLessons} lessons · ~${hours} hours`);
if (html !== before) { if (check) process.exit(1); fs.writeFileSync(PAGE, html); }
