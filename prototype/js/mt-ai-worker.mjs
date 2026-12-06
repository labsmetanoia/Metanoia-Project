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
 *                { t: 'run', rid, kind, lang, question, text } → { t: 'tokens', rid, n }* then { t: 'done', rid, feedback, trimmed, ms } | { t: 'error', rid, code, message }
 *                { t: 'stop' }                               stops the answer being written
 *                { t: 'remove', model }                      → { t: 'removed' }   deletes the model from this browser
 * `model` is { id, url, lib, ctx }, chosen by js/mt-ai-local.js for this device.
 */
import { MLCEngine, hasModelInCache, deleteModelAllInfoInCache } from '../assets/vendor/web-llm-0.2.89/web-llm.mjs';
import { messages, parseFeedback, validate, schemaFor, fitForDevice, DEVICE_TOKENS } from './coach-core.mjs';

let engine = null, loaded = null, busy = false;

const appConfig = m => ({
  cacheBackend: 'cache',
  model_list: [{ model: m.url, model_id: m.id, model_lib: new URL(m.lib, self.location.href).href, overrides: { context_window_size: m.ctx } }]
});

/* an error from WebGPU or the download, sorted into what the page can say about it */
function codeOf(e) {
  const s = String((e && (e.message || e.name)) || e || '');
  if (/webgpu|navigator\.gpu|adapter|shader-f16|feature/i.test(s) && !/lost/i.test(s)) return 'nogpu';
  if (/out of memory|OOM|allocation|too large|maxStorageBuffer|maxBufferSize|device was lost|DeviceLost|lost/i.test(s)) return 'memory';
  if (/fetch|network|Failed to fetch|NetworkError|QuotaExceeded|storage|cache/i.test(s)) return /Quota/i.test(s) ? 'storage' : 'network';
  return 'failed';
}
const fail = (e, rid) => self.postMessage({ t: 'error', rid, code: codeOf(e), message: String((e && e.message) || e).slice(0, 300) });

async function load(m) {
  if (loaded === m.id && engine) return self.postMessage({ t: 'ready', ms: 0 });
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
    loaded = m.id;
    self.postMessage({ t: 'ready', ms: Date.now() - t0 });
  } catch (e) { loaded = null; fail(e); }
}

async function run(x) {
  if (!engine || !loaded) return fail(new Error('the model is not loaded'), x.rid);
  if (busy) return fail(new Error('busy'), x.rid);
  const v = validate(x.kind, x.question, x.text);
  if (v.error) return self.postMessage({ t: 'error', rid: x.rid, code: 'invalid', field: v.field, message: v.error });
  const f = fitForDevice(x.kind, v.question, v.text), t0 = Date.now();
  busy = true;
  try {
    const stream = await engine.chat.completions.create({
      messages: messages(x.kind, x.lang === 'id' ? 'id' : 'en', f.question, f.text),
      max_tokens: DEVICE_TOKENS[x.kind] || 600,
      temperature: 0.3,
      response_format: { type: 'json_object', schema: JSON.stringify(schemaFor(x.kind)) },
      extra_body: { enable_thinking: false },
      stream: true
    });
    let out = '', n = 0, last = 0;
    for await (const chunk of stream) {
      const d = chunk.choices && chunk.choices[0] && chunk.choices[0].delta && chunk.choices[0].delta.content;
      if (d) { out += d; n++; }
      if (n - last >= 8) { last = n; self.postMessage({ t: 'tokens', rid: x.rid, n }); }
    }
    const feedback = parseFeedback(x.kind, out, x.kind === 'cv' ? f.text : (f.question || '') + '\n' + f.text);
    if (!feedback) throw new Error('empty reply');
    self.postMessage({ t: 'done', rid: x.rid, feedback, trimmed: !!f.trimmed, ms: Date.now() - t0 });
  } catch (e) { fail(e, x.rid); }
  busy = false;
}

self.onmessage = async ev => {
  const m = ev.data || {};
  if (m.t === 'cached') return self.postMessage({ t: 'cached', yes: await hasModelInCache(m.model.id, appConfig(m.model)).catch(() => false) });
  if (m.t === 'load') return load(m.model);
  if (m.t === 'run') return run(m);
  if (m.t === 'stop') { if (engine) try { engine.interruptGenerate(); } catch (e) { /* nothing to stop */ } return; }
  if (m.t === 'remove') {
    try { if (engine) { await engine.unload(); loaded = null; } } catch (e) { /* already unloaded */ }
    try { await deleteModelAllInfoInCache(m.model.id, appConfig(m.model)); } catch (e) { /* nothing cached */ }
    return self.postMessage({ t: 'removed' });
  }
};
