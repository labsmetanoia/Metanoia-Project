/**
 * Metanoia Labs: the on-device AI engine (a module Web Worker, started by js/mt-ai-local.js).
 *
 * Runs an open model (Qwen3 1.7B, Apache-2.0) in the member's browser with WebLLM (Apache-2.0) on the
 * graphics chip, through WebGPU. Nothing the member writes leaves the device and there is nothing to pay
 * for: the model weights are downloaded once from Hugging Face into the browser's cache, and the model
 * library and engine are served from this site (assets/vendor/web-llm-0.2.89).
 *
 * The prompts, the reply shape and the parsing are the same as the server coach's (js/coach-core.mjs).
 *
 * Messages in:   { t: 'cached', model }                     → { t: 'cached', yes }
 *                { t: 'load', model }                        → { t: 'progress', p, phase, text }* then { t: 'ready', ms } | { t: 'error', code, message }
 *                { t: 'run', rid, kind, lang, question, text } → { t: 'tokens', rid, n }* then { t: 'done', rid, feedback, trimmed, cut, ms } | { t: 'error', rid, code, message }
 *                { t: 'stop' }                               stops the answer being written
 *                { t: 'remove', model }                      → { t: 'removed' }   deletes the model from this browser
 * `model` is { id, url, lib, ctx }, chosen by js/mt-ai-local.js for this device. Every error carries `message`, the
 * technical reason, and `gpu`, a one-line description of the graphics chip, for the people running the pilot.
 */
import { MLCEngine, hasModelInCache, deleteModelAllInfoInCache } from '../assets/vendor/web-llm-0.2.89/web-llm.mjs';
/* `?v=`: this file and coach-core change together. The number is raised with either, here and where the page starts
   the worker (js/mt-ai-local.js), so a browser never pairs a new one with a copy of the other it still holds. */
import { messages, parseFeedback, validate, schemaFor, fitForDevice, deviceTokens } from './coach-core.mjs?v=2';

let engine = null, loaded = null, ctx = 0, busy = false, current = null, stopped = false;

/* ── the graphics chip, watched ──
   WebLLM reports a lost device or a rejected GPU command only to the console, and then either never answers or
   answers with nonsense. The device is watched here instead, so the page hears about it at once. */
let gpuInfo = '', gpuFault = null;
function watch(adapter, device) {
  try {
    const i = adapter.info || {}, l = device.limits || {};
    gpuInfo = [i.vendor, i.architecture, i.device].filter(Boolean).join(' ') + ' · bind ' + Math.round((l.maxStorageBufferBindingSize || 0) / 1048576) + ' MB · buffer ' + Math.round((l.maxBufferSize || 0) / 1048576) + ' MB' + (device.features && device.features.has('shader-f16') ? ' · f16' : '');
  } catch (e) { /* the description is optional */ }
  gpuFault = null;
  const fault = (code, why) => {
    if (gpuFault) return;
    gpuFault = { code, why: String(why || '').slice(0, 300) };
    /* an answer in progress cannot be trusted or may never come: end it now */
    if (current != null) { const rid = current; current = null; self.postMessage({ t: 'error', rid, code, message: gpuFault.why, gpu: gpuInfo }); }
  };
  device.lost.then(info => { if (info && info.reason === 'destroyed') return; fault('memory', 'GPU device lost: ' + ((info && info.message) || 'no reason given')); });
  device.addEventListener('uncapturederror', ev => { const m = (ev.error && ev.error.message) || 'GPU error'; fault(/out of memory|OutOfMemory/i.test(m) || (ev.error && ev.error.constructor && ev.error.constructor.name === 'GPUOutOfMemoryError') ? 'memory' : 'gpu', m); });
}
if (typeof GPUAdapter !== 'undefined' && GPUAdapter.prototype.requestDevice) {
  const request = GPUAdapter.prototype.requestDevice;
  GPUAdapter.prototype.requestDevice = function (...a) { const adapter = this; return request.apply(this, a).then(d => { watch(adapter, d); return d; }); };
}

/* The model library reads a long text 1,024 tokens at a time. On a modest graphics chip one such step can keep the
   chip busy for seconds, which the operating system may take for a hang and answer by resetting the chip (the
   device is "lost"); it also needs the most memory at once. Reading in smaller steps gives the same answer with
   short steps and a lower peak. This reaches into the engine pinned at assets/vendor/web-llm-0.2.89; if a later
   engine is laid out differently, nothing is changed. */
const READ_STEP = 256;
function gentle(id, step) {
  try {
    const pipe = engine && engine.loadedModelIdToPipeline && engine.loadedModelIdToPipeline.get(id);
    const n = step > 0 ? step : READ_STEP;
    if (pipe && typeof pipe.prefillChunkSize === 'number' && pipe.prefillChunkSize > n) pipe.prefillChunkSize = n;
  } catch (e) { /* the engine's own step stays */ }
}

const appConfig = m => ({
  cacheBackend: 'cache',
  model_list: [{ model: m.url, model_id: m.id, model_lib: new URL(m.lib, self.location.href).href, overrides: { context_window_size: m.ctx } }]
});

/* an error from WebGPU, the engine or the download, sorted into what the page can say about it */
function codeOf(e) {
  const s = String((e && e.name) || '') + ' ' + String((e && e.message) || e || '');
  if (/ContextWindowSizeExceeded|context window/i.test(s)) return 'long';
  if (/out of memory|OOM|allocation|too large|maxStorageBuffer|maxBufferSize|Binding size|device (was )?lost|DeviceLost|\blost\b|dispose|destroyed|not loaded/i.test(s)) return 'memory';
  if (/webgpu|navigator\.gpu|adapter|shader-f16|feature/i.test(s)) return 'nogpu';
  if (/QuotaExceeded/i.test(s)) return 'storage';
  if (/fetch|network|NetworkError|storage|cache/i.test(s)) return 'network';
  return 'failed';
}
const fail = (e, rid, code) => self.postMessage({ t: 'error', rid, code: (typeof code === 'string' && code) || codeOf(e), message: (((e && e.name) && e.name !== 'Error' ? e.name + ': ' : '') + String((e && e.message) || e)).slice(0, 400), gpu: gpuInfo });

async function load(m) {
  if (loaded === m.id && ctx === m.ctx && engine && !gpuFault) return self.postMessage({ t: 'ready', ms: 0 });
  const t0 = Date.now();
  try {
    const cached = await hasModelInCache(m.id, appConfig(m)).catch(() => false);
    engine = engine || new MLCEngine({ appConfig: appConfig(m), logLevel: 'WARN' });
    engine.setAppConfig(appConfig(m));
    engine.setInitProgressCallback(r => {
      /* the download is reported as "Fetching param cache[i/n]: …"; after it the model is compiled for this chip */
      const fetching = /fetch|download|param cache\[/i.test(r.text || '') && r.progress < 1;
      self.postMessage({ t: 'progress', p: r.progress || 0, phase: cached ? 'prepare' : fetching ? 'download' : 'prepare', text: String(r.text || '').slice(0, 160) });
    });
    await engine.reload(m.id, { context_window_size: m.ctx });
    if (gpuFault) throw Object.assign(new Error(gpuFault.why), { code: gpuFault.code });
    gentle(m.id, m.chunk);
    loaded = m.id; ctx = m.ctx;
    self.postMessage({ t: 'ready', ms: Date.now() - t0, gpu: gpuInfo });
  } catch (e) { loaded = null; fail(e, undefined, e && e.code); }
}

/* one answer from the model; `tick` hears how many pieces have been written */
async function write(x, f, tick) {
  const stream = await engine.chat.completions.create({
    messages: messages(x.kind, x.lang === 'id' ? 'id' : 'en', f.question, f.text),
    max_tokens: deviceTokens(x.kind, ctx),
    temperature: 0.3,
    response_format: { type: 'json_object', schema: JSON.stringify(schemaFor(x.kind)) },
    extra_body: { enable_thinking: false },
    stream: true
  });
  let out = '', n = 0, last = 0, fin = null;
  for await (const chunk of stream) {
    const c = chunk.choices && chunk.choices[0], d = c && c.delta && c.delta.content;
    if (d) { out += d; n++; }
    if (c && c.finish_reason) fin = c.finish_reason;
    if (n === 1 || n - last >= 8) { last = n; tick(n); }
  }
  return { out, fin };
}

async function run(x) {
  if (!engine || !loaded) return fail(new Error('the model was not loaded before the request'), x.rid, 'failed');
  if (busy) return fail(new Error('the previous answer is still being written'), x.rid, 'busy');
  /* the chip was lost while nothing was running (a driver restart, the computer asleep): the page starts afresh */
  if (gpuFault) return fail(new Error('before the request: ' + gpuFault.why), x.rid, 'lost');
  const v = validate(x.kind, x.question, x.text);
  if (v.error) return self.postMessage({ t: 'error', rid: x.rid, code: 'invalid', field: v.field, message: v.error });
  let f = fitForDevice(x.kind, v.question, v.text, ctx);
  if (!f.fits) return fail(new Error('the text does not fit the model on this device'), x.rid, 'long');
  const t0 = Date.now(), mine = () => current === x.rid;
  busy = true; current = x.rid; stopped = false;
  try {
    let feedback = null, w = null, why = '';
    /* a second go only when the model found the text longer than estimated: then with half of it */
    for (let go = 0; go < 2 && !w && !stopped && mine(); go++) {
      try { w = await write(x, f, n => { if (mine()) self.postMessage({ t: 'tokens', rid: x.rid, n }); }); }
      catch (e) {
        if (codeOf(e) !== 'long' || go) throw e;
        const half = s => String(s || '').slice(0, Math.max(300, Math.floor(String(s || '').length / 2)));
        f = fitForDevice(x.kind, half(f.question), half(f.text), ctx); f.trimmed = true;
      }
    }
    if (gpuFault) throw Object.assign(new Error(gpuFault.why), { code: gpuFault.code });
    if (w) {
      feedback = parseFeedback(x.kind, w.out, f.text, f.question);
      if (!feedback) why = 'unreadable reply (' + (w.fin || 'no finish reason') + ', ' + w.out.length + ' characters): ' + JSON.stringify(w.out.slice(0, 120));
    }
    if (!mine()) { busy = false; return; }   /* a GPU fault already answered for this request */
    if (!feedback) throw new Error(stopped ? 'stopped' : why || 'empty reply');
    current = null;
    self.postMessage({ t: 'done', rid: x.rid, feedback, trimmed: !!f.trimmed, cut: !!(w && w.fin === 'length'), ms: Date.now() - t0, gpu: gpuInfo });
  } catch (e) { if (mine()) { current = null; fail(e, x.rid, e && e.code); } }
  busy = false;
}

self.onmessage = async ev => {
  const m = ev.data || {};
  if (m.t === 'cached') return self.postMessage({ t: 'cached', yes: await hasModelInCache(m.model.id, appConfig(m.model)).catch(() => false) });
  if (m.t === 'load') return load(m.model);
  if (m.t === 'run') return run(m);
  if (m.t === 'stop') { stopped = true; if (engine) try { engine.interruptGenerate(); } catch (e) { /* nothing to stop */ } return; }
  if (m.t === 'remove') {
    try { if (engine) { await engine.unload(); loaded = null; } } catch (e) { /* already unloaded */ }
    try { await deleteModelAllInfoInCache(m.model.id, appConfig(m.model)); } catch (e) { /* nothing cached */ }
    return self.postMessage({ t: 'removed' });
  }
};
