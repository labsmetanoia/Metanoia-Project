# 22 · On-device AI (pilot, December 2026)

The AI features run in the member's own browser, with an open model, at no cost to Metanoia Labs or the member.
No API key, no account to bill and no usage fee, now or later. The Cloudflare AI coach (docs/21, N-01) stays
closed to members.

## What it does

All seven AI features use it, through the one coach layer (`js/mt-coach.js`):

| Feature | Kind | Where |
|---|---|---|
| Ask AI about the 90-day plan or Win Log | `ask` | The Route, 90-Day Plan and Win Log |
| 90-day plan review | `plan` | The Route |
| Win Log shaping (STAR, CV bullet) | `win` | The Route |
| ATS deep review (CV against a job) | `ats` | The Pack, ATS Check |
| CV bullet review | `cv` | The coach window |
| Interview answer review | `interview` | The Rope, report "AI coach" rows |
| Whole practice interview review | `session` | The Rope, interview report |

The rule-based results (ATS match, rubric scores, Compass points) are always shown and never depend on the AI.

## How it works

- **Engine:** WebLLM 0.2.89 (Apache-2.0), served from this site at `assets/vendor/web-llm-0.2.89/`, runs in a Web
  Worker (`js/mt-ai-worker.mjs`) on the device's graphics chip through WebGPU.
- **Model:** Qwen3 1.7B (Apache-2.0), quantised to 4 bits (about 984 MB). Chips with 16-bit shaders get the q4f16
  build, the rest the q4f32 build. The compiled model libraries are served from this site; only the weights come
  from Hugging Face (`huggingface.co/mlc-ai/…`), once per device, after the member agrees.
- **Prompts:** the same instructions and reply checks as the cloud coach (`js/coach-core.mjs`, also imported by
  `server/lib/coach.js`). On the device a JSON schema keeps the small model to the reply shape: every text field
  and list has a limit, so a reply cannot run on until it is cut off. Very long documents (an ATS review above
  about 7,000 characters of CV) are shortened to fit the model's memory (6,144 tokens).
- **Guards that do not trust the model** (both engines): a figure in a suggested rewrite that the member never
  wrote becomes `[number]`; an ATS rewrite is dropped when it borrows terms or tools from the job description that
  the CV does not show, or when most of its words are new; requirement evidence must be found in the CV and the
  status must agree with it; the CV checks that can be measured (a number, the length, a weak opening such as
  "Responsible for") are measured, not asked.
- **Privacy:** the member's text never leaves the device. The server only answers whether the feature is open to
  this visitor (`GET /api/coach` → `device: true`).
- **Storage:** the browser keeps the model in its cache (`webllm/…`), so later reviews start in seconds and work
  offline. The service worker leaves these caches alone on a deploy. A member can remove the model from the coach
  window.

## Who sees it

Admin page → Learning & Coach → AI coach → **On-device AI (free)**:

- **Off:** nobody.
- **Admins only (pilot):** the default. Signed-in admins see the AI features in every product.
- **Every member:** every signed-in member whose access covers the product.

Every change is in the audit trail (`coach.device`). `DEVICE_AI_ENABLED = "false"` in the environment switches it
off everywhere without a database change.

The trial form on the same panel runs any of the seven kinds on the admin's own device ("Run on this device"),
in English or Indonesian, with samples for the interview, CV, Ask AI, plan and win kinds.

## Limits to accept

- **Devices:** needs WebGPU: Chrome or Edge on a computer, Chrome on Android 12+ with a recent Qualcomm or ARM chip,
  Safari 26 on iPhone, iPad and Mac, Firefox 141+ on Windows. A device that cannot run it says so plainly; nothing
  else on the page changes. Phones reporting less than 4 GB of memory are told it will not run.
- **Download:** about 1 GB once per device and browser. The consent dialog recommends Wi-Fi and warns on mobile data.
- **Speed:** from a few seconds on a laptop to about a minute on a phone. A bar shows progress and has a Stop button.
- **Quality:** a 1.7B model writes less well than large cloud models. Replies are kept to short, structured
  fields, and the page says they are AI-generated and can be wrong. Judge both languages in the pilot before
  opening it to members.

## Dependencies and future cost

- WebLLM and the model libraries are copies in this repository: they keep working whatever happens upstream.
- The weights are served free by Hugging Face. If that ever stopped, the feature would stop with a plain
  message; nothing would be billed. Mirroring the weights here is not possible on Cloudflare Pages (25 MiB per
  file), and R2 storage needs a payment method, so Hugging Face stays the source.
- Upgrading: add a new versioned `assets/vendor/web-llm-x.y.z/` folder and update the paths in `js/mt-ai-worker.mjs`
  and `js/mt-ai-local.js`.

## Quality, measured before the pilot

The same model (Qwen3 1.7B) was run on the CPU with llama.cpp against the exact on-device prompts and schemas,
for all seven kinds in English and Indonesian (14 cases), three rounds, changing the prompts and guards between
rounds. What it showed:

- **Good:** Ask AI, the Win Log (STAR shaping) and the practice-interview review give useful, specific replies in
  both languages. The plan review finds real gaps and writes a sharper objective.
- **Fixed by the schema limits:** in the first round Ask AI ran on into a list of 30+ steps until the reply was
  cut off. With the limits every reply ends cleanly.
- **Fixed by the guards:** the model invented figures ("increasing engagement by 20%", "50%") and, in the ATS
  review, suggested CV wording that claimed duties from the job description the member never did. These now
  become `[number]` or are dropped.
- **Fixed by repeating the language at the end of the request:** Indonesian replies came back partly in English in
  the first rounds; in the final round all seven Indonesian replies were wholly in Indonesian.
- **Weaker, to judge in the pilot:** the interview-answer and CV-bullet reviews are generic in places, a CV rewrite
  can stay close to the original, and the ATS summary can misjudge the single biggest fix. A larger model (Qwen3 4B, about 2.3 GB to download and 3.4 GB of
  graphics memory) writes better but suits only stronger laptops; it can be added as an option if the pilot shows
  the need.

## Tests

- `scripts/qa/api.js`: the switch, the member and guest gates, the audit row.
- In headless Chromium with software WebGPU (SwiftShader), through the site's Content-Security-Policy: the device
  check, the consent dialog, the download of real Qwen3 weights, the model load and the writing indicator all ran.
  Writing the answer itself needs a real graphics chip: on SwiftShader the GPU device is lost before the first
  token, so generation was measured with llama.cpp instead (above). The first real-device run is the pilot itself.
- The product pages with a stand-in engine (Route Ask AI and plan review, the coach dialog), in both languages:
  requests go to the on-device engine, the privacy line and "Runs on this device" show, no page errors.
- The XGrammar build inside WebLLM compiles all seven schemas, accepts valid replies and rejects over-long ones.
