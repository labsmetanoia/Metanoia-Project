/* The on-device AI's real engine, without a browser or a graphics card.
 *
 * Runs the site's own worker (prototype/js/mt-ai-worker.mjs: WebLLM, the vendored model library, the prompts,
 * the reply schema and the guards) in Node, on WebGPU from Dawn (the `webgpu` package) over Mesa's software
 * Vulkan driver. It loads the real model and writes real answers, slowly: about three tokens a second to read
 * and under one to write on four cores, so a CV bullet takes a few minutes and a whole CV against a job
 * description the better part of an hour. It is a manual run for changes to the engine, not part of CI.
 * (Headless Chromium's own software GPU cannot do this: its device is lost before the first token.)
 * One run at a time: each holds about 4 GB of memory.
 *
 * Once per machine:
 *   apt-get install -y mesa-vulkan-drivers libvulkan1          # the software Vulkan driver (lavapipe)
 *   npm install --no-save --no-package-lock webgpu                             # Dawn for Node (BSD-3-Clause)
 *   the weights, about 1 GB per build, as Hugging Face serves them:
 *     <dir>/mlc-ai/Qwen3-1.7B-q4f16_1-MLC/resolve/main/…  and/or  …/Qwen3-1.7B-q4f32_1-MLC/resolve/main/…
 *
 * Run:
 *   MODELS=<dir> node scripts/qa/device-ai-engine.mjs [f16|f32] [working memory, default 6144] [cases.json]
 *   cases.json is [{ name, kind, lang, question, text }]; without it one CV bullet is reviewed.
 *   STOP_MS=20000 presses Stop after that long.  STRICT_GPU=1 keeps the driver's own limits (see below).
 *
 * Mesa's driver binds at most 128 MB per buffer and the model's word table is 149 MB, so by default Dawn's
 * validation is switched off, which lets the model run correctly here. With STRICT_GPU=1 the limit stays and the
 * run shows what a real chip with that limit does: the GPU rejects the table, and the worker reports `gpu`
 * instead of showing a nonsense answer. The page refuses such a chip beforehand (js/mt-ai-local.js, support()).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), SITE = path.resolve(HERE, '../../prototype');
const VENDOR = path.join(SITE, 'assets/vendor/web-llm-0.2.89'), MODELS = process.env.MODELS;
const [build = 'f16', ctxArg = '6144', caseFile] = process.argv.slice(2);
if (!MODELS || !fs.existsSync(MODELS)) { console.error('Set MODELS to the folder that holds mlc-ai/<model>/resolve/main (see the top of this file).'); process.exit(2); }
if (!process.env.VK_ICD_FILENAMES && fs.existsSync('/usr/share/vulkan/icd.d/lvp_icd.json')) process.env.VK_ICD_FILENAMES = '/usr/share/vulkan/icd.d/lvp_icd.json';

/* ── a browser-like world: WebGPU, the Cache API, and fetch answered from the local copies ── */
const { create, globals } = await import('webgpu').catch(() => { console.error('Run "npm install --no-save --no-package-lock webgpu" in the repository first.'); process.exit(2); });
Object.assign(globalThis, globals);
const gpu = create(process.env.STRICT_GPU ? ['backend=vulkan'] : ['backend=vulkan', 'enable-dawn-features=skip_validation']);
Object.defineProperty(globalThis, 'navigator', { value: { gpu, userAgent: 'node-dawn', hardwareConcurrency: os.cpus().length }, configurable: true });
globalThis.self = globalThis; globalThis.window = globalThis; globalThis.location = new URL('http://localhost/js/');
const local = u => {
  u = String(u.url || u);
  let m = /huggingface\.co\/(mlc-ai\/[^/]+)\/resolve\/main\/(.+)$/.exec(u); if (m) return path.join(MODELS, m[1], 'resolve/main', m[2]);
  m = /\/web-llm-0\.2\.89\/([^/?]+)$/.exec(u); if (m) return path.join(VENDOR, m[1]);
  return null;
};
const netFetch = globalThis.fetch;
globalThis.fetch = async (u, o) => {
  const f = local(u); if (!f) return netFetch(u, o);
  if (!fs.existsSync(f)) return new Response('not found', { status: 404 });
  return new Response(fs.readFileSync(f), { status: 200, headers: { 'content-type': f.endsWith('.wasm') ? 'application/wasm' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream' } });
};
const kept = new Map();
const cache = { async match(r) { const u = String(r.url || r); return kept.has(u) ? kept.get(u).clone() : undefined; },
  async add(r) { const u = String(r.url || r), res = await fetch(u); if (!res.ok) throw new TypeError('fetch failed: ' + u); kept.set(u, res); },
  async put(r, res) { kept.set(String(r.url || r), res); }, async delete(r) { return kept.delete(String(r.url || r)); }, async keys() { return [...kept.keys()].map(u => ({ url: u })); } };
globalThis.caches = { async open() { return cache; }, async keys() { return ['webllm/model']; }, async delete() { kept.clear(); return true; }, async has() { return true; } };

/* ── the worker under test: the site's file, with the engine's check for Node switched off (it would otherwise
   take the Node path of its WebAssembly loader) and the two imports pointed at their files ── */
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mt-device-ai-'));
fs.writeFileSync(path.join(tmp, 'web-llm.mjs'), fs.readFileSync(path.join(VENDOR, 'web-llm.mjs'), 'utf8')
  .replaceAll('ENVIRONMENT_IS_NODE=typeof process=="object"&&typeof process.versions=="object"&&typeof process.versions.node=="string";', 'ENVIRONMENT_IS_NODE=false;'));
fs.writeFileSync(path.join(tmp, 'worker.mjs'), fs.readFileSync(path.join(SITE, 'js/mt-ai-worker.mjs'), 'utf8')
  .replace("'../assets/vendor/web-llm-0.2.89/web-llm.mjs'", "'./web-llm.mjs'").replace(/'\.\/coach-core\.mjs(\?v=\d+)?'/, JSON.stringify(pathToFileURL(path.join(SITE, 'js/coach-core.mjs')).href)));
const probe = await gpu.requestAdapter();
if (!probe) { console.error('No Vulkan adapter. Install mesa-vulkan-drivers.'); process.exit(2); }
globalThis.GPUAdapter = probe.constructor;   /* so the worker can watch the device, as it does in a browser */

const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const inbox = []; let wake = null, shown = 0;
self.postMessage = m => {
  if (m.t === 'progress') return;
  if (m.t === 'tokens') { if (m.n === 1 || m.n - shown >= 80) { shown = m.n; log('  written:', m.n); } return; }
  inbox.push(m); if (wake) { const w = wake; wake = null; w(); }
};
const next = () => (inbox.length ? Promise.resolve(inbox.shift()) : new Promise(r => { wake = () => r(inbox.shift()); }));
await import(pathToFileURL(path.join(tmp, 'worker.mjs')).href);

const id = `Qwen3-1.7B-q4${build}_1-MLC`;
const model = { id, url: 'https://huggingface.co/mlc-ai/' + id, lib: `http://localhost/assets/vendor/web-llm-0.2.89/qwen3-1.7b-q4${build}_1_cs1k-webgpu.wasm`, ctx: +ctxArg, chunk: +(process.env.READ_STEP || 0) };
const cases = caseFile ? JSON.parse(fs.readFileSync(caseFile, 'utf8')) : [{ name: 'cv-bullet', kind: 'cv', lang: 'en', question: '', text: 'Responsible for the weekly on-time delivery report for 42 retail customers using SQL and Excel' }];
let bad = 0;
log('adapter:', (probe.info && probe.info.description) || 'unknown', '| loading', id, 'with a working memory of', model.ctx);
self.onmessage({ data: { t: 'load', model } });
let m = await next(); log('load →', m.t, m.code || '', m.message || '', m.gpu || '');
if (m.t !== 'ready') bad++;
else for (const x of cases) {
  const t0 = Date.now(); log(x.name, '(' + x.kind + ', ' + x.lang + '): asked');
  self.onmessage({ data: { t: 'run', rid: 1, kind: x.kind, lang: x.lang, question: x.question || '', text: x.text } });
  if (process.env.STOP_MS) setTimeout(() => { log('  Stop pressed'); self.onmessage({ data: { t: 'stop' } }); }, +process.env.STOP_MS);
  m = await next(); const secs = ((Date.now() - t0) / 1000).toFixed(0) + ' s';
  if (m.t === 'done') log(x.name, '→ answered in', secs, m.feedback.text ? '(plain text)' : '(structured)', m.trimmed ? '(input shortened)' : '', m.cut ? '(reply reached its length limit; the complete part was kept)' : '');
  else { bad++; log(x.name, '→', m.code, 'after', secs, '|', m.message); }
  console.log(JSON.stringify(m.feedback || m, null, 1));
}
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(bad ? 1 : 0);
