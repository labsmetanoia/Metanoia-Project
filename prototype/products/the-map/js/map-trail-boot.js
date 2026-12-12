/**
 * THE MAP · THE TRAIL: the part the page always loads.
 * ----------------------------------------------------
 * Small on purpose. It keeps three things alive without the tool itself:
 *   1. launchers: [data-map-trail="today|practices|review|progress|baseline"], the lesson player's
 *      mt:launch-tool event (tool:'trail'), and the deep link ?tool=trail[&mode=…][&practice=…];
 *   2. the home card: today's practices and how many are kept, read from the browser;
 *   3. the "Put it into practice" panel at the end of a lesson (the player raises mt:lms-lesson), which
 *      lists the practice that lesson trains and puts it on the member's trail in one tap.
 * The tool (js/map-trail.js) and the practice library (data/map/trail.js) are fetched the first time
 * either is needed, so the product page does not pay for them on load.
 */
(function () {
  'use strict';
  if (window.MT_MAP_TRAIL) return;
  var HB = 'compass_habits', DATA_SRC = '../../data/map/trail.js', TOOL_SRC = 'js/map-trail.js';
  var loading = {}, panels = [];

  function lang() { try { return localStorage.getItem('mtLang') === 'id' ? 'id' : 'en'; } catch (e) { return 'en'; } }
  function T(en, id) { return lang() === 'id' ? id : en; }
  function tx(v) { return v == null ? '' : (typeof v === 'object' ? (v[lang()] || v.en || '') : String(v)); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dk(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function mine() { try { var v = JSON.parse(localStorage.getItem(HB) || '[]'); return (Array.isArray(v) ? v : []).filter(function (h) { return h && h.src === 'map'; }); } catch (e) { return []; } }
  function dueOn(h, d) { var k = dk(d); return (!h.created || h.created <= k) && (h.days || []).indexOf(d.getDay()) > -1; }
  function run(h) {
    var n = 0, d = new Date();
    for (var i = 0; i < 400; i++, d.setDate(d.getDate() - 1)) {
      var k = dk(d);
      if (h.created && k < h.created) break;
      if (!dueOn(h, d)) continue;
      if (h.log && h.log[k]) n++; else if (i === 0) continue; else break;
    }
    return n;
  }

  /* ─── on-demand loading ─── */
  function script(src) {
    if (loading[src]) return loading[src];
    loading[src] = new Promise(function (ok, bad) {
      var s = document.createElement('script'); s.src = src;
      s.onload = function () { ok(); }; s.onerror = function () { delete loading[src]; bad(new Error('load ' + src)); };
      document.head.appendChild(s);
    });
    return loading[src];
  }
  function data() { return window.MT_TRAIL_DATA ? Promise.resolve(window.MT_TRAIL_DATA) : script(DATA_SRC).then(function () { return window.MT_TRAIL_DATA; }); }
  function tool() { return data().then(function () { return window.MT_MAP_TRAIL_TOOL ? null : script(TOOL_SRC); }).then(function () { return window.MT_MAP_TRAIL_TOOL; }); }

  function open(mode, opts) {
    return tool().then(function (t) { if (t) t.open(mode, opts); }).catch(function () {
      var n = document.querySelector('[data-trail-status]');
      if (n) n.textContent = T('The Trail could not be loaded. Check your connection and try again.', 'The Trail tidak bisa dimuat. Periksa koneksimu lalu coba lagi.');
    });
  }

  /* ─── home card ─── */
  function status() {
    var hs = mine(), now = new Date(), k = dk(now);
    var due = hs.filter(function (h) { return dueOn(h, now); }), kept = due.filter(function (h) { return h.log && h.log[k]; });
    var best = 0; hs.forEach(function (h) { best = Math.max(best, run(h)); });
    return { n: hs.length, due: due, kept: kept.length, best: best, day: k };
  }
  function syncHome() {
    var line = document.querySelector('[data-trail-status]'), chips = document.querySelector('[data-trail-today]'), cta = document.querySelector('[data-trail-cta]');
    if (!line) return;
    var s = status();
    if (!s.n) {
      line.textContent = T('No practice on your trail yet. Choosing the first one takes a minute.', 'Belum ada latihan di jalurmu. Memilih yang pertama hanya butuh semenit.');
      if (chips) { chips.hidden = true; chips.innerHTML = ''; }
      if (cta) cta.textContent = T('Start my trail →', 'Mulai jalurku →');
      return;
    }
    if (cta) cta.textContent = T('Open today’s practice →', 'Buka latihan hari ini →');
    line.textContent = (s.due.length
      ? T('Today: ' + s.kept + ' of ' + s.due.length + ' kept', 'Hari ini: ' + s.kept + ' dari ' + s.due.length + ' dijalankan')
      : T('Nothing scheduled today', 'Tidak ada jadwal hari ini')) + ' · ' + T('longest current run: ' + s.best, 'beruntun terpanjang saat ini: ' + s.best);
    if (chips) {
      chips.innerHTML = '';
      s.due.forEach(function (h) {
        var done = h.log && h.log[s.day];
        chips.appendChild(el('span', 'tr-home-chip' + (done ? ' on' : ''), '<i>' + (done ? '✓' : '') + '</i>' + esc(tx(h.name))));
      });
      chips.hidden = !s.due.length;
    }
  }

  /* ─── the panel inside a lesson ─── */
  function fillPanel(p) {
    var D = window.MT_TRAIL_DATA; if (!D || !p.box.isConnected) return;
    var list = D.practices.filter(function (x) { return x.lesson === p.lesson; });
    if (!list.length) { p.box.remove(); return; }
    var have = {}; mine().forEach(function (h) { have[h.key] = 1; });
    p.box.hidden = false;
    p.body.innerHTML = '';
    list.forEach(function (x) {
      var on = have['map:' + x.key], row = el('div', 'lt-row' + (on ? ' on' : ''));
      var t = el('div', 'lt-t');
      t.appendChild(el('b', null, esc(tx(x.name)) + ' <span>' + esc(x.mins + ' ' + T('min', 'mnt')) + '</span>'));
      t.appendChild(el('p', null, esc(tx(x.act))));
      t.appendChild(el('p', 'lt-tiny', '<i>' + esc(T('Small version', 'Versi kecil')) + '</i> ' + esc(tx(x.tiny))));
      row.appendChild(t);
      var b = el('button', 'lms-complete lt-go', esc(on ? T('On your trail: open today', 'Ada di jalurmu: buka hari ini') : T('Add to my trail →', 'Tambah ke jalurku →'))); b.type = 'button';
      b.addEventListener('click', function () {
        var back = document.querySelector('.lmsp.open .lmsp-back'); if (back) back.click();
        open(on ? 'today' : 'practices', { practice: x.key, lesson: p.lesson });
      });
      row.appendChild(b);
      p.body.appendChild(row);
    });
  }
  document.addEventListener('mt:lms-lesson', function (e) {
    var d = e.detail || {};
    if (d.slug !== 'the-map' || !d.lesson || !d.host) return;
    var box = el('div', 'lms-panel lms-trail'); box.hidden = true;
    box.appendChild(el('h3', null, esc(T('Put it into practice', 'Jadikan latihan'))));
    box.appendChild(el('p', 'lt-lead', esc(T('Reading this lesson changed what you know. Repeating one small action changes what you do. This is the practice this lesson trains.', 'Membaca pelajaran ini mengubah yang kamu tahu. Mengulang satu tindakan kecil mengubah yang kamu lakukan. Inilah latihan yang dilatih pelajaran ini.'))));
    var body = el('div', 'lt-list'); box.appendChild(body);
    d.host.appendChild(box);
    panels = panels.filter(function (p) { return p.box.isConnected; });
    var p = { box: box, body: body, lesson: String(d.lesson.n) };
    panels.push(p);
    data().then(function () { fillPanel(p); }).catch(function () { box.remove(); });
  });

  /* ─── launchers ─── */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-map-trail]');
    if (!b) return;
    e.preventDefault();
    open(b.getAttribute('data-map-trail') || 'today');
  });
  document.addEventListener('mt:launch-tool', function (e) {
    var d = e.detail || {};
    if (d.tool !== 'trail') return;
    var back = document.querySelector('.lmsp.open .lmsp-back'); if (back) back.click();
    open(d.mode === 'home' ? 'today' : d.mode, { practice: d.practice, lesson: d.lesson });
  });
  document.addEventListener('mt:trail-change', function () { syncHome(); panels.forEach(fillPanel); });
  window.addEventListener('mt:progress', function (e) { if (e.detail && e.detail.type === 'applied') { syncHome(); panels.forEach(fillPanel); } });
  document.querySelectorAll('.ctl button, button[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () { setTimeout(function () { syncHome(); panels.forEach(fillPanel); }, 60); });
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncHome); else syncHome();

  window.MT_MAP_TRAIL = { open: open, status: status, sync: syncHome };

  /* deep link from The Compass and from reminders: ?tool=trail[&mode=…][&practice=…] */
  (function () {
    try {
      var q = new URLSearchParams(location.search);
      if (q.get('tool') !== 'trail') return;
      var go = function () { setTimeout(function () { open(q.get('mode') || 'today', { practice: q.get('practice') || undefined }); }, 80); };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
    } catch (e) {}
  })();
})();
