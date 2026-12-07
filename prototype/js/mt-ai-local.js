/* Metanoia Labs: the on-device AI (pilot).
 *
 * Runs the AI coach's reviews in the member's own browser with a small open model (Qwen3 1.7B) through
 * WebLLM and WebGPU, in a Web Worker (js/mt-ai-worker.mjs). It costs nothing to run, needs no account or key,
 * and the member's text never leaves the device. The first use downloads the model (about 1 GB) once, after
 * the member agrees; the browser keeps it, so later reviews start in seconds and work offline.
 *
 *   MT_LOCAL_AI.support() → Promise<{ ok, code?, model? }>          can this device run it (WebGPU, memory)
 *   MT_LOCAL_AI.run(kind, { question, text, detail? }) → Promise<{ ok, feedback, trimmed } | { ok: false, code, message, detail }>
 *                                                                    asks to download on first use, shows progress,
 *                                                                    then a small "writing" bar with a Stop button
 *   MT_LOCAL_AI.cached() → Promise<boolean>                          is the model already on this device
 *   MT_LOCAL_AI.remove() → Promise                                   deletes the model from this browser
 *   MT_LOCAL_AI.MODEL                                                the model this device would use
 *   MT_LOCAL_AI.last                                                 the last failure: { code, detail, gpu, at }
 *
 * Used by js/mt-coach.js when the owner has opened the on-device AI to this visitor (the admin page decides:
 * off, admins only, or every member). Nothing here is drawn until a member asks for a review.
 */
(function () {
  'use strict';
  if (window.MT_LOCAL_AI) return;
  var isId = function () { return (document.documentElement.lang || 'en').toLowerCase().indexOf('id') === 0; };
  var T = function (en, id) { return isId() ? id : en; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  /* paths from this script's own address, so the site works under a sub-path too */
  var BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : new URL('/js/', location.href).href;
  var VENDOR = new URL('../assets/vendor/web-llm-0.2.89/', BASE).href;
  /* two builds of the same model: q4f16 for graphics chips with 16-bit shaders, q4f32 for the rest */
  /* `bind` is the largest single block the model hands the graphics chip, in MB (its word table: 151,936 words of
     1,024 bytes): a chip that cannot bind that much runs the model wrongly, so it is not offered there. */
  var MODELS = {
    f16: { id: 'Qwen3-1.7B-q4f16_1-MLC', url: 'https://huggingface.co/mlc-ai/Qwen3-1.7B-q4f16_1-MLC', lib: VENDOR + 'qwen3-1.7b-q4f16_1_cs1k-webgpu.wasm', ctx: 6144, mb: 984, bind: 149, name: 'Qwen3 1.7B' },
    f32: { id: 'Qwen3-1.7B-q4f32_1-MLC', url: 'https://huggingface.co/mlc-ai/Qwen3-1.7B-q4f32_1-MLC', lib: VENDOR + 'qwen3-1.7b-q4f32_1_cs1k-webgpu.wasm', ctx: 6144, mb: 984, bind: 149, name: 'Qwen3 1.7B' }
  };
  /* The model's working memory in tokens. The larger one reads a whole CV and job description; if the graphics
     chip cannot hold it, the smaller one is used from then on (remembered on this device) and long texts are
     shortened to fit. */
  var CTX = [6144, 4096], CTX_KEY = 'mt-ai-ctx';
  var ctxNow = function () { var v = 0; try { v = parseInt(localStorage.getItem(CTX_KEY), 10); } catch (e) {} return CTX.indexOf(v) >= 0 ? v : CTX[0]; };
  var ctxDown = function () { var i = CTX.indexOf(ctxNow()); if (i < 0 || i >= CTX.length - 1) return false; try { localStorage.setItem(CTX_KEY, String(CTX[i + 1])); } catch (e) { return false; } return ctxNow() === CTX[i + 1]; };
  /* Some graphics chips compute the 16-bit build wrongly and the reply cannot be read. Such a device moves to the
     32-bit build (the same model; a second download) and stays on it. */
  var BUILD_KEY = 'mt-ai-build';
  var build32 = function () { try { return localStorage.getItem(BUILD_KEY) === 'f32'; } catch (e) { return false; } };
  var withCtx = function (m) { var o = {}; for (var k in m) o[k] = m[k]; if (!override()) o.ctx = ctxNow(); return o; };
  /* the QA runs point this at a local copy of the weights; members never set it */
  var override = function () { try { return window.MT_AI_MODEL_OVERRIDE || null; } catch (e) { return null; } };

  var worker = null, state = 'idle', model = null, waiting = {}, rid = 0, onProgress = null, readyP = null, sup = null, lastFail = null;

  var MSG = {
    nogpu: ['This browser or device cannot run the on-device AI. It needs WebGPU: a recent Chrome or Edge on a computer, Chrome on a recent Android phone, or Safari 26 on an iPhone, iPad or Mac. Everything else on this page still works.',
      'Browser atau perangkat ini belum bisa menjalankan AI di perangkat. Fitur ini butuh WebGPU: Chrome atau Edge terbaru di komputer, Chrome di ponsel Android yang cukup baru, atau Safari 26 di iPhone, iPad, atau Mac. Fitur lain di halaman ini tetap berjalan.'],
    memory: ['The graphics chip of this device stopped the AI model: it ran out of graphics memory or was reset while working. Close other tabs and apps and try again. On a phone with less than 4 GB of memory it may not run at all.',
      'Chip grafis perangkat ini menghentikan model AI: memori grafisnya habis atau chipnya dimulai ulang saat bekerja. Tutup tab dan aplikasi lain, lalu coba lagi. Di ponsel dengan memori di bawah 4 GB, fitur ini mungkin tidak bisa berjalan.'],
    small: ['This device does not have enough memory to run the on-device AI (it needs about 4 GB, and a graphics chip that can hold the model). Everything else on this page still works.',
      'Memori perangkat ini tidak cukup untuk menjalankan AI di perangkat (butuh sekitar 4 GB dan chip grafis yang mampu memuat modelnya). Fitur lain di halaman ini tetap berjalan.'],
    build: ['The fast build of the AI model does not work properly on this graphics chip. Ask again to use the compatible build instead: it is one more download of about 1 GB, and the first build has been removed.',
      'Versi cepat model AI tidak berjalan dengan benar di chip grafis ini. Minta lagi untuk memakai versi yang kompatibel: perlu satu kali unduhan lagi sekitar 1 GB, dan versi pertama sudah dihapus.'],
    gpu: ['The graphics chip of this device rejected part of the AI model, so its answer could not be trusted and was not shown. Updating the browser and the graphics driver may help. Everything else on this page still works.',
      'Chip grafis perangkat ini menolak sebagian model AI, sehingga jawabannya tidak bisa diandalkan dan tidak ditampilkan. Memperbarui browser dan driver grafis mungkin membantu. Fitur lain di halaman ini tetap berjalan.'],
    long: ['This text is too long for the AI on this device. Shorten it and try again.',
      'Teks ini terlalu panjang untuk AI di perangkat ini. Persingkat lalu coba lagi.'],
    busy: ['The AI is still writing the previous answer. Wait for it to finish, or press Stop first.',
      'AI masih menulis jawaban sebelumnya. Tunggu sampai selesai, atau tekan Berhenti dulu.'],
    stalled: ['The AI stopped responding on this device, so it was restarted. Try again; a shorter text is faster.',
      'AI berhenti merespons di perangkat ini, jadi sudah dimulai ulang. Coba lagi; teks yang lebih pendek lebih cepat.'],
    network: ['The model download was interrupted. Check your connection and try again: the part already downloaded is kept.',
      'Unduhan model terputus. Periksa koneksimu lalu coba lagi: bagian yang sudah terunduh tetap tersimpan.'],
    storage: ['There is not enough free storage on this device for the model (about 1 GB). Free some space and try again.',
      'Ruang penyimpanan di perangkat ini tidak cukup untuk model (sekitar 1 GB). Kosongkan sedikit ruang lalu coba lagi.'],
    declined: ['No problem. The AI stays off on this device until you choose to download it.',
      'Tidak apa-apa. AI tetap nonaktif di perangkat ini sampai kamu memilih mengunduhnya.'],
    cancelled: ['The download was stopped. The part already downloaded is kept for next time.',
      'Unduhan dihentikan. Bagian yang sudah terunduh tetap tersimpan untuk lain kali.'],
    stopped: ['Stopped. Ask again whenever you like.', 'Dihentikan. Silakan minta lagi kapan saja.'],
    invalid: ['That text is too short or too long for one review.', 'Teks itu terlalu pendek atau terlalu panjang untuk satu ulasan.'],
    failed: ['The on-device AI could not answer this time, even after a second attempt. It has been restarted: try again.', 'AI di perangkat belum bisa menjawab kali ini, bahkan setelah percobaan kedua. AI sudah dimulai ulang: silakan coba lagi.']
  };
  var msg = function (code) { var m = MSG[code] || MSG.failed; return T(m[0], m[1]); };
  /* a failure, with its technical reason kept: in the console, in MT_LOCAL_AI.last, and (for the people running the
     pilot, who ask for it with `detail`) after the message itself */
  function failure(code, m, wantDetail) {
    var detail = String((m && m.message) || '').slice(0, 400), gpu = String((m && m.gpu) || '');
    lastFail = { code: code, detail: detail, gpu: gpu, ctx: ctxNow(), at: Date.now() };
    if (code !== 'declined' && code !== 'cancelled' && code !== 'stopped') try { console.warn('[Metanoia on-device AI] ' + code + (detail ? ': ' + detail : '') + (gpu ? ' | ' + gpu : '') + ' | memory ' + ctxNow()); } catch (e) {}
    var text = msg(code);
    if (wantDetail && (detail || gpu) && code !== 'declined' && code !== 'cancelled' && code !== 'stopped') text += ' [' + code + (detail ? ': ' + detail : '') + (gpu ? ' | ' + gpu : '') + ' | ' + ctxNow() + ']';
    return { ok: false, code: code, field: m && m.field, message: text, detail: detail, gpu: gpu };
  }

  /* ── can this device run it ── */
  function support() {
    if (sup) return sup;
    sup = (function () {
      if (!window.isSecureContext || !navigator.gpu || typeof Worker === 'undefined') return Promise.resolve({ ok: false, code: 'nogpu' });
      if (navigator.deviceMemory && navigator.deviceMemory < 4) return Promise.resolve({ ok: false, code: 'small' });
      return navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }).then(function (a) {
        if (!a) return { ok: false, code: 'nogpu' };
        var m = override() || (a.features && a.features.has('shader-f16') && !build32() ? MODELS.f16 : MODELS.f32);
        /* the model's largest block must fit one binding; WebLLM's own minimum for a buffer is 256 MB */
        var lim = a.limits || {};
        if ((lim.maxStorageBufferBindingSize && lim.maxStorageBufferBindingSize < m.bind * 1024 * 1024) || (lim.maxBufferSize && lim.maxBufferSize < 256 * 1024 * 1024)) return { ok: false, code: 'small', message: 'storage binding limit ' + Math.round((lim.maxStorageBufferBindingSize || 0) / 1048576) + ' MB, the model needs ' + m.bind + ' MB' };
        model = m;
        return { ok: true, model: m };
      }, function () { return { ok: false, code: 'nogpu' }; });
    })();
    return sup;
  }

  /* ── the worker ── */
  function boot() {
    if (worker) return worker;
    worker = new Worker(BASE + 'mt-ai-worker.mjs?v=2', { type: 'module' });   /* the same number as the import inside it */
    worker.onmessage = function (ev) {
      var m = ev.data || {};
      if (m.t === 'progress') { if (onProgress) onProgress(m); return; }
      if (m.t === 'tokens') { if (waiting[m.rid] && waiting[m.rid].tick) waiting[m.rid].tick(m.n); return; }
      var key = m.rid != null ? m.rid : m.t === 'ready' || (m.t === 'error' && m.rid == null) ? 'load' : m.t;
      var w = waiting[key]; if (!w) return;
      delete waiting[key]; w.done(m);
    };
    worker.onerror = function (e) {
      var ks = Object.keys(waiting); ks.forEach(function (k) { var w = waiting[k]; delete waiting[k]; w.done({ t: 'error', code: 'failed', message: String(e && e.message || 'worker error') }); });
      reset();
    };
    return worker;
  }
  function reset() { if (worker) try { worker.terminate(); } catch (e) {} worker = null; state = 'idle'; readyP = null; }
  function ask(key, msgObj) { return new Promise(function (res) { waiting[key] = { done: res }; boot().postMessage(msgObj); }); }

  function cached() {
    return support().then(function (s) { return s.ok ? ask('cached', { t: 'cached', model: s.model }).then(function (m) { return !!m.yes; }) : false; });
  }

  /* ── the dialogs ── */
  var CSS = '' +
    '.mtl-veil{position:fixed;inset:0;z-index:100080;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(3,6,12,.74)}' +
    '.mtl{width:100%;max-width:500px;max-height:calc(100dvh - 32px);overflow:auto;border-radius:16px;border:1px solid rgba(201,168,76,.4);background:#0B111B;color:#fff;padding:22px;font-size:14px;line-height:1.5;text-align:left;box-sizing:border-box}' +
    '[data-theme="light"] .mtl{background:#fff;color:#1B2434}' +
    '.mtl h2{margin:0 0 6px;font-size:20px;line-height:1.25;letter-spacing:0;text-transform:none}' +
    '.mtl p{margin:0 0 12px;color:rgba(255,255,255,.78)}[data-theme="light"] .mtl p{color:rgba(27,36,52,.78)}' +
    '.mtl ul{margin:0 0 14px;padding-left:18px}.mtl li{margin:3px 0}' +
    '.mtl-warn{padding:10px 12px;border-radius:10px;background:rgba(255,155,138,.12);border:1px solid rgba(255,155,138,.4)}' +
    '.mtl-row{display:flex;flex-wrap:wrap;gap:10px;margin-top:6px}' +
    '.mtl-row button{min-height:44px;padding:0 18px;border-radius:999px;font:600 14px/1 inherit;cursor:pointer;border:1px solid #C9A84C}' +
    '.mtl-go{background:#C9A84C;color:#14100A}.mtl-no{background:transparent;color:inherit;border-color:rgba(255,255,255,.3)!important}[data-theme="light"] .mtl-no{border-color:rgba(27,36,52,.3)!important}' +
    '.mtl-bar{height:8px;border-radius:999px;background:rgba(255,255,255,.12);overflow:hidden;margin:6px 0 8px}[data-theme="light"] .mtl-bar{background:rgba(27,36,52,.12)}' +
    '.mtl-bar i{display:block;height:100%;width:0;background:#C9A84C;transition:width .3s}' +
    '.mtl-fine{font-size:12px;opacity:.75;margin:12px 0 0!important}' +
    '.mtl-pill{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:100075;display:flex;align-items:center;gap:12px;max-width:calc(100vw - 32px);box-sizing:border-box;padding:10px 12px 10px 16px;border-radius:999px;background:#0B111B;color:#fff;border:1px solid rgba(201,168,76,.5);box-shadow:0 10px 30px rgba(0,0,0,.35);font-size:13.5px}' +
    '[data-theme="light"] .mtl-pill{background:#fff;color:#1B2434}' +
    '.mtl-pill b{font-weight:600}.mtl-dot{width:8px;height:8px;border-radius:50%;background:#C9A84C;animation:mtlp 1.2s infinite}@keyframes mtlp{50%{opacity:.25}}' +
    '.mtl-pill button{min-height:34px;padding:0 12px;border-radius:999px;border:1px solid rgba(201,168,76,.6);background:transparent;color:inherit;font:600 12.5px/1 inherit;cursor:pointer}' +
    '.mtl button:focus-visible,.mtl-pill button:focus-visible{outline:2px solid #C9A84C;outline-offset:2px}' +
    '@media (prefers-reduced-motion:reduce){.mtl-dot{animation:none}.mtl-bar i{transition:none}}@media print{.mtl-veil,.mtl-pill{display:none!important}}';
  function css() { if (document.getElementById('mtlCss')) return; var st = document.createElement('style'); st.id = 'mtlCss'; st.textContent = CSS; document.head.appendChild(st); }

  function dialog(html) {
    css();
    var v = document.createElement('div'); v.className = 'mtl-veil';
    v.innerHTML = '<div class="mtl" role="dialog" aria-modal="true" aria-labelledby="mtlT">' + html + '</div>';
    document.body.appendChild(v);
    var last = document.activeElement;
    return { el: v, close: function () { if (v.parentNode) v.parentNode.removeChild(v); if (last && last.focus) try { last.focus(); } catch (e) {} } };
  }

  function onMobileData() { var c = navigator.connection; return !!(c && (c.type === 'cellular' || c.saveData)); }

  function consent(m) {
    return new Promise(function (res) {
      var d = dialog(
        '<h2 id="mtlT">' + esc(T('Download the AI to this device?', 'Unduh AI ke perangkat ini?')) + '</h2>' +
        '<p>' + esc(T('This review is written by a small AI model that runs inside your browser, free of charge.', 'Ulasan ini ditulis oleh model AI kecil yang berjalan di dalam browsermu, tanpa biaya.')) + '</p>' +
        '<ul>' +
        '<li>' + esc(T('One download of about ' + Math.round(m.mb / 100) / 10 + ' GB, kept on this device. Later reviews start in seconds and work offline.', 'Satu kali unduh sekitar ' + String(Math.round(m.mb / 100) / 10).replace('.', ',') + ' GB, disimpan di perangkat ini. Ulasan berikutnya mulai dalam hitungan detik dan bisa tanpa internet.')) + '</li>' +
        '<li>' + esc(T('Your text never leaves this device.', 'Teksmu tidak pernah keluar dari perangkat ini.')) + '</li>' +
        '<li>' + esc(T('A short review takes a few seconds. A long one, such as a whole CV against a job description, can take a few minutes on a laptop without a separate graphics card or on a phone.', 'Ulasan singkat butuh beberapa detik. Ulasan panjang, misalnya satu CV utuh dibandingkan dengan deskripsi pekerjaan, bisa butuh beberapa menit di laptop tanpa kartu grafis terpisah atau di ponsel.')) + '</li>' +
        '</ul>' +
        (onMobileData() ? '<p class="mtl-warn">' + esc(T('You seem to be on mobile data. Wi-Fi is recommended for a download this size.', 'Sepertinya kamu memakai data seluler. Untuk unduhan sebesar ini, sebaiknya pakai Wi-Fi.')) + '</p>' : '') +
        '<div class="mtl-row"><button type="button" class="mtl-go">' + esc(T('Download (about ' + Math.round(m.mb / 100) / 10 + ' GB)', 'Unduh (sekitar ' + String(Math.round(m.mb / 100) / 10).replace('.', ',') + ' GB)')) + '</button><button type="button" class="mtl-no">' + esc(T('Not now', 'Nanti saja')) + '</button></div>' +
        '<p class="mtl-fine">' + esc(T('Model: ' + m.name + ' (Apache-2.0), downloaded from Hugging Face and run by WebLLM. Answers are AI-generated and can be wrong. You can remove the model at any time from the AI coach window.', 'Model: ' + m.name + ' (Apache-2.0), diunduh dari Hugging Face dan dijalankan oleh WebLLM. Jawabannya dibuat AI dan bisa keliru. Kamu bisa menghapus model ini kapan saja dari jendela pelatih AI.')) + '</p>');
      var done = function (yes) { d.close(); res(yes); };
      d.el.querySelector('.mtl-go').addEventListener('click', function () { done(true); });
      d.el.querySelector('.mtl-no').addEventListener('click', function () { done(false); });
      d.el.addEventListener('keydown', function (e) { if (e.key === 'Escape') done(false); });
      setTimeout(function () { d.el.querySelector('.mtl-go').focus(); }, 30);
    });
  }

  function progressDialog(m, download) {
    var d = dialog(
      '<h2 id="mtlT">' + esc(download ? T('Downloading the AI model', 'Mengunduh model AI') : T('Starting the AI', 'Menyiapkan AI')) + '</h2>' +
      '<div class="mtl-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>' +
      '<p class="mtl-st" aria-live="polite">' + esc(T('Starting…', 'Memulai…')) + '</p>' +
      '<p class="mtl-fine">' + esc(download ? T('You can keep reading while it downloads; keep this tab open.', 'Kamu boleh lanjut membaca selama unduhan berjalan; biarkan tab ini terbuka.') : T('Loading the model onto your graphics chip. This takes a few seconds.', 'Memuat model ke chip grafismu. Ini butuh beberapa detik.')) + '</p>' +
      '<div class="mtl-row"><button type="button" class="mtl-no">' + esc(T('Cancel', 'Batalkan')) + '</button></div>');
    var bar = d.el.querySelector('.mtl-bar'), st = d.el.querySelector('.mtl-st');
    return {
      d: d,
      set: function (p) {
        var pct = Math.max(0, Math.min(100, Math.round((p.p || 0) * 100)));
        bar.firstChild.style.width = pct + '%'; bar.setAttribute('aria-valuenow', String(pct));
        st.textContent = p.phase === 'download'
          ? T(pct + '% · ' + Math.round(m.mb * pct / 100) + ' of ' + m.mb + ' MB', pct + '% · ' + Math.round(m.mb * pct / 100) + ' dari ' + m.mb + ' MB')
          : T('Preparing the model on this device… ' + pct + '%', 'Menyiapkan model di perangkat ini… ' + pct + '%');
      },
      onCancel: function (fn) { d.el.querySelector('.mtl-no').addEventListener('click', fn); }
    };
  }

  /* ── load once per page: consent on first download, a progress dialog, then ready ── */
  function ensure() {
    if (state === 'ready') return Promise.resolve({ ok: true });
    if (readyP) return readyP;
    readyP = support().then(function (s) {
      if (!s.ok) return { ok: false, code: s.code, message: s.message };
      var m = withCtx(s.model);
      return cached().then(function (has) { return has ? true : consent(s.model); }).then(function (go) {
        if (!go) return { ok: false, code: 'declined' };
        return cached().then(function (has) {
          var pd = progressDialog(s.model, !has), cancelled = false;
          /* a load from this device's own copy that reports nothing for a long while (a lost graphics chip) is ended, not
             left on screen; a download is left alone, since one file can take minutes on a slow connection */
          var quiet = 0, giveUp = null, arm = function () { clearTimeout(quiet); if (has) quiet = setTimeout(function () { if (giveUp) giveUp(); }, WAIT_LOAD); };
          onProgress = function (p) { pd.set(p); arm(); };
          return new Promise(function (res) {
            giveUp = function () { if (cancelled) return; cancelled = true; delete waiting.load; reset(); res({ ok: false, code: 'stalled', message: 'no progress while loading for ' + Math.round(WAIT_LOAD / 1000) + ' s' }); };
            pd.onCancel(function () { cancelled = true; reset(); res({ ok: false, code: 'cancelled' }); });
            arm();
            ask('load', { t: 'load', model: m }).then(function (r) {
              if (cancelled) return;
              res(r.t === 'ready' ? { ok: true } : { ok: false, code: r.code || 'failed', message: r.message, gpu: r.gpu });
            });
          }).then(function (r) { clearTimeout(quiet); onProgress = null; pd.d.close(); return r; });
        });
      });
    }).then(function (r) {
      if (r.ok) state = 'ready'; else readyP = null;
      if (!r.ok && r.code !== 'declined' && r.code !== 'cancelled') reset();
      return r;
    });
    return readyP;
  }

  /* the small bar shown while the model reads the text and writes the answer, with a Stop button */
  function pill() {
    css();
    var p = document.createElement('div'); p.className = 'mtl-pill'; p.setAttribute('role', 'status');
    p.innerHTML = '<span class="mtl-dot" aria-hidden="true"></span><span><b>' + esc(T('The AI is reading your text on this device', 'AI sedang membaca teksmu di perangkat ini')) + '</b> <span class="mtl-n"></span></span><button type="button">' + esc(T('Stop', 'Berhenti')) + '</button>';
    document.body.appendChild(p);
    return { el: p, n: function (n) { p.querySelector('b').textContent = T('The AI is writing on this device', 'AI sedang menulis di perangkat ini'); p.querySelector('.mtl-n').textContent = '· ' + T(n + ' tokens', n + ' token'); }, close: function () { if (p.parentNode) p.parentNode.removeChild(p); } };
  }

  /* how long the model may stay silent before it is taken to have stalled: reading a long text on a slow chip
     takes a while before the first word; after that the words come steadily */
  var WAIT_FIRST = 300000, WAIT_NEXT = 120000, WAIT_LOAD = 240000;
  try { if (window.MT_AI_WAITS) { WAIT_FIRST = window.MT_AI_WAITS[0]; WAIT_NEXT = window.MT_AI_WAITS[1]; WAIT_LOAD = window.MT_AI_WAITS[2] || WAIT_LOAD; } } catch (e) { /* the QA runs shorten the waits; members never set this */ }

  /* one attempt: load if needed, ask, and watch that the answer keeps coming */
  function attempt(kind, payload) {
    return ensure().then(function (r) {
      if (!r.ok) return failure(r.code, r, payload.detail);
      var id = ++rid, pl = pill(), stopped = false, timer = 0, settle = null;
      var arm = function (ms) { clearTimeout(timer); timer = setTimeout(function () { if (waiting[id]) { delete waiting[id]; settle({ t: 'error', code: 'stalled', message: 'no output for ' + Math.round(ms / 1000) + ' s' }); } }, ms); };
      pl.el.querySelector('button').addEventListener('click', function () { stopped = true; if (worker) worker.postMessage({ t: 'stop' }); arm(15000); });
      return new Promise(function (res) {
        settle = res;
        waiting[id] = { done: res, tick: function (n) { pl.n(n); if (!stopped) arm(WAIT_NEXT); } };
        arm(WAIT_FIRST);
        boot().postMessage({ t: 'run', rid: id, kind: kind, lang: payload.lang === 'id' || payload.lang === 'en' ? payload.lang : isId() ? 'id' : 'en', question: payload.question || '', text: payload.text || '' });
      }).then(function (m) {
        clearTimeout(timer); pl.close();
        if (stopped) { if (m.t !== 'done') reset(); return failure('stopped', null); }
        if (m.t === 'done') return { ok: true, feedback: m.feedback, trimmed: !!m.trimmed, cut: !!m.cut, ms: m.ms, engine: 'device' };
        var code = m.code || 'failed';
        /* after anything but a refusal of the text itself the engine is started afresh, so the next try is a clean one */
        if (code !== 'invalid' && code !== 'busy' && code !== 'long') reset();
        return failure(code, m, payload.detail);
      });
    });
  }

  function run(kind, payload) {
    payload = payload || {};
    return attempt(kind, payload).then(function (r) {
      if (r.ok) return r;
      /* one more go by itself: after an unexplained failure, with a fresh engine; after the graphics chip gave up,
         with the smaller working memory, which this device then keeps */
      if (r.code === 'failed' || r.code === 'lost' || (r.code === 'memory' && !override() && ctxDown())) { reset(); return attempt(kind, payload).then(function (r2) { return r2.ok ? r2 : otherBuild(r2, payload); }); }
      return r;
    });
  }
  /* twice a reply that cannot be read, on the 16-bit build: this device changes to the 32-bit build */
  function otherBuild(r, payload) {
    if (r.code !== 'failed' || !/^unreadable reply/.test(r.detail || '') || override() || !model || model !== MODELS.f16) return r;
    try { localStorage.setItem(BUILD_KEY, 'f32'); } catch (e) { return r; }
    var old = MODELS.f16;
    /* the first build is deleted to free its gigabyte; if the engine does not confirm in time, the change still happens */
    var gone = new Promise(function (res) { ask('removed', { t: 'remove', model: old }).then(res); setTimeout(res, 8000); });
    return gone.then(function () { delete waiting.removed; reset(); sup = null; model = null; return failure('build', { message: r.detail, gpu: r.gpu }, payload.detail); });
  }

  function remove() {
    return support().then(function (s) {
      if (!s.ok) return false;
      var gone = new Promise(function (res) { ask('removed', { t: 'remove', model: s.model }).then(res); setTimeout(res, 20000); });
      return gone.then(function () { delete waiting.removed; reset(); try { localStorage.removeItem(CTX_KEY); } catch (e) {} return true; });
    });
  }

  window.MT_LOCAL_AI = { support: support, run: run, cached: cached, remove: remove, message: msg, get MODEL() { return model || MODELS.f16; }, get last() { return lastFail; } };
})();
