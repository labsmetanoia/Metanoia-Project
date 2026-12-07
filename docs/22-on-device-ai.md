# 22 · On-device AI (pilot, December 2026)

The AI features run in the member's own browser, with an open model, at no cost to Metanoia Labs or the member.
No API key, no account to bill and no usage fee, now or later. The Cloudflare AI coach (docs/21, N-01) stays
closed to members.

## What it does, and where

All seven AI features use it, through the one coach layer (`js/mt-coach.js`). The Map and The Compass have no AI
feature, and neither do the public pages.

| Product | Feature | Kind | Where the member finds it | What the model is given |
|---|---|---|---|---|
| The Pack | ATS deep review | `ats` | ATS Check → report → "Run the AI deep review" (`products/the-pack/js/pack-ats.js`) | the CV and the job description |
| The Pack, The Rope | CV bullet review | `cv` | the coach window: "AI coach (beta)" at the foot of the member portal | one bullet |
| The Rope | Interview answer review | `interview` | Interview Specialist → debrief → "AI coach" row under each answer; also the coach window | the question and one answer |
| The Rope | Whole practice interview review | `session` | Interview Specialist → report → AI review (`products/the-rope/js/rope-report.js`) | the questions and the transcribed answers |
| The Route | 90-day plan review | `plan` | 90-Day Plan → "Review my plan" (`products/the-route/js/route-plan.js`) | the plan |
| The Route | Win Log shaping (STAR, CV bullet) | `win` | Win Log → shape a note | one note |
| The Route | Ask AI | `ask` | 90-Day Plan and Win Log → "Ask the coach" | the question, with the plan or the log as context |

Each tool asks `MT_COACH.statusFor(product)`. When the server says the on-device AI is open to this visitor
(`GET /api/coach?product=…` → `device: true`), the request goes to `js/mt-ai-local.js`, which runs it in a Web
Worker on this device; the page draws the reply exactly as it would draw the cloud coach's. A visitor it is not
open to sees no AI button at all, or a line saying it is not open yet.

The rule-based results (ATS match, rubric scores, Compass points) are always shown and never depend on the AI.

## How it works

- **Engine:** WebLLM 0.2.89 (Apache-2.0), served from this site at `assets/vendor/web-llm-0.2.89/`, runs in a Web
  Worker (`js/mt-ai-worker.mjs`) on the device's graphics chip through WebGPU.
- **Model:** Qwen3 1.7B (Apache-2.0), quantised to 4 bits (about 984 MB). Chips with 16-bit shaders get the q4f16
  build, the rest the q4f32 build. The compiled model libraries are served from this site; only the weights come
  from Hugging Face (`huggingface.co/mlc-ai/…`), once per device, after the member agrees.
- **Prompts:** the same instructions and reply checks as the cloud coach (`js/coach-core.mjs`, also imported by
  `server/lib/coach.js`). On the device a JSON schema keeps the small model to the reply shape: every text field
  and list has a limit, so a reply cannot run on. If a reply still reaches its length limit, the part that was
  complete is kept and the member is told the last points may be missing.
- **Working memory:** 6,144 tokens, enough for a two-page CV and a job description with the longest reply. Long
  documents are shortened to fit, by a count of tokens that errs on the high side (a text dense with figures
  costs twice as many tokens as prose), and the member is told when that happened. A graphics chip that cannot
  hold 6,144 gets 4,096 from then on, with shorter texts and replies.
- **Reading in short steps:** the model library reads a long text 1,024 tokens at a time. The worker lowers that
  to 256, so one step never keeps a modest graphics chip busy for long (see "What went wrong on 7 December").
- **Two builds:** chips with 16-bit shaders use the q4f16 build. If its replies cannot be read twice in a row on
  a device, that device moves to the q4f32 build (one more download) and stays on it.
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

## When something goes wrong

The page never shows a nonsense answer and never waits for ever. The worker watches the graphics chip itself,
because the engine reports a lost chip or a rejected command only to the browser console.

| What happened | Code | What the page does | What the member reads |
|---|---|---|---|
| No WebGPU, or it is switched off | `nogpu` | nothing is downloaded | which browsers can run it |
| Too little memory, or a chip that cannot bind 149 MB | `small` | nothing is downloaded | this device cannot run it |
| The download was interrupted or the storage is full | `network`, `storage` | the part already fetched is kept | check the connection, or free space |
| The chip ran out of memory or was reset ("device lost") | `memory` | restarts the engine with the smaller working memory and asks again by itself, once; the device keeps that setting | only if the second go fails too |
| The chip was lost while nothing was running (sleep, a driver update) | `lost` | restarts the engine and asks again by itself | only if that fails too |
| The chip rejected a command | `gpu` | the answer is discarded | the chip cannot run the model; update browser and driver |
| No word for 5 minutes, or a pause of 2 minutes mid-answer; a load from the device's copy silent for 4 minutes | `stalled` | the engine is restarted | try again; shorter is faster |
| The reply could not be read | `failed` | a fresh engine and one more go by itself; twice on the 16-bit build moves the device to the 32-bit build (`build`) | only if the second go fails too |
| The text does not fit even when shortened | `long` | the engine is kept | shorten the text |
| A second request while one is being written | `busy` | the first one continues | wait, or press Stop |

After every failure except `long`, `busy` and a refused text, the worker is ended, so "try again" always starts
from a clean engine (the model itself stays in the browser's cache; a restart takes seconds).

**The technical reason is kept.** Every failure is written to the browser console (`[Metanoia on-device AI] …`)
with the engine's own message, a one-line description of the graphics chip (vendor, family, binding and buffer
limits, 16-bit support) and the working memory in use; `MT_LOCAL_AI.last` holds the same. While the switch is at
"Admins only", the message on the page also ends with that reason in square brackets, and the trial form on the
admin page always shows it. Members never see it.

## Who sees it

Admin page → Learning & Coach → AI coach → **On-device AI (free)**:

- **Off:** nobody.
- **Admins only (pilot):** the default. Signed-in admins see the AI features in every product.
- **Every member:** every signed-in member whose access covers the product gets six of the seven features. The
  ATS deep review stays with admins in every setting (see "Quality on a full-length CV"): a member sees the
  rule-based ATS reading and a line saying the AI review is not open to members yet. The list of features kept
  for admins is `DEVICE_ADMIN_KINDS` in `server/lib/coach.js`; the server sends it to the page as
  `device_closed`, and emptying it opens the ATS deep review with the rest. If the cloud coach is ever opened to
  members, it answers a feature the device keeps closed.

Every change is in the audit trail (`coach.device`). `DEVICE_AI_ENABLED = "false"` in the environment switches it
off everywhere without a database change.

The trial form on the same panel runs any of the seven kinds on the admin's own device ("Run on this device"),
in English or Indonesian, with samples for the interview, CV, Ask AI, plan and win kinds.

## Limits to accept

- **Devices:** needs WebGPU: Chrome or Edge on a computer, Chrome on Android 12+ with a recent Qualcomm or ARM chip,
  Safari 26 on iPhone, iPad and Mac, Firefox 141+ on Windows. A device that cannot run it says so plainly; nothing
  else on the page changes. Phones reporting less than 4 GB of memory are told it will not run, and so is a
  graphics chip that cannot bind 149 MB in one block (the model's word table), before anything is downloaded.
- **Graphics memory:** the 16-bit build needs about 2.0 GB at the smaller working memory (WebLLM's figure) and
  about 2.3 GB at the larger one; the 32-bit build about 2.6 GB and 3.1 GB. On a laptop without a separate
  graphics card this comes out of the computer's own memory.
- **Download:** about 1 GB once per device and browser. The consent dialog recommends Wi-Fi and warns on mobile data.
- **Speed:** a short review takes a few seconds. A whole CV against a job description means reading about 2,000
  tokens and writing up to 2,200: a few minutes on a laptop without a separate graphics card, or on a phone. A
  bar shows "reading", then the tokens written, and has a Stop button.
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

## Quality on a full-length CV (7 December)

The engine runs above were also the first time the 4-bit device build reviewed a full-length CV (3,400
characters, against a 2,400-character job description). Its ATS deep review was the weakest of the seven
features, and not good enough for members as it stands:

- First run: one requirement, marked "missing" although the CV shows it; ten "missing keywords", nine of which
  are in the CV; one "rewrite" that was the CV's own line, unchanged.
- Second run, after the changes below: three requirements, all wrong. It said the degree was missing and that
  the CV "does not list a graduation date" and "does not mention relevant experience", next to a CV that reads
  "Bachelor of Industrial Engineering, expected July 2026" and lists two supply chain internships. Its summary
  called a well-matched CV "somewhat relevant".
- The same request at 8-bit precision on the CPU gave six requirements with correct evidence and a fair summary,
  with weak "issues". So the fault is the 4-bit model on a long text, not the prompt or the page.

What was changed: a keyword the CV already contains is removed from "missing keywords"; a "rewrite" that is the
CV's own text is dropped; evidence that is not in the CV is removed (it already was); the reply must hold at
least three requirements. Rules cannot repair the model's judgement.

**Consequence.** The ATS deep review is kept for admins whatever the switch says (8 December), so the switch can
go to "Every member" for the other six. Read the ATS review critically in the pilot. Of the other six, five work
on short texts and were judged usable on the CPU (below). The whole practice interview review also reads a long
text and has not been judged on a full-length transcript with the device build: watch it first once members
have it. Ways forward for the ATS review beyond keeping it with admins, in order of effort: show only what can
be checked by rule; ask the model about one requirement at a time with the CV lines that mention it, which
suits a small model; or offer the larger Qwen3 4B to devices that can hold it (about 2.3 GB to download, 3.4 GB
of graphics memory). The rule-based ATS reading above it on the page does not depend on any of this.

## What went wrong on 7 December

The first run on a real device (an ATS deep review on the owner's computer, after the model had downloaded) ended
with "The on-device AI could not answer this time. Try again, or try a shorter text."

**That sentence was the catch-all.** Every error the worker did not recognise was shown as it, and the engine's
own message was thrown away. So the page gave no reason, and the reason on that computer was not recorded
anywhere. This is the first defect, and it is why the cause below is established by testing, not read from the
device.

**What testing showed.** The real engine was run outside a browser on a software graphics chip
(`scripts/qa/device-ai-engine.mjs`), which headless Chromium cannot do:

- The engine, the 16-bit build (never run before the pilot: headless Chromium only offers the 32-bit one), the
  prompts, the schema and the reply parsing work. A CV bullet review came back complete and structured. A full
  ATS review of a 3,400-character CV against a 2,400-character job description was read in full and answered
  as the schema asks: complete, structured, not cut off, about 450 tokens long. On the software chip that
  took 23 minutes (9 to read, 15 to write); it says nothing about the speed of a real chip.
- The text was not too long, whatever the old message suggested: that request is 1,651 tokens and the longest
  reply 2,200, inside the 6,144 the model was given. Only a text dense with figures could overflow, and such a
  text is now measured and shortened.
- So the failure belongs to the graphics chip of the device. Six defects were found on that path:

| # | Defect | Effect on a real device | Now |
|---|---|---|---|
| 1 | Unrecognised errors became one sentence and their reason was discarded | no diagnosis possible | the reason is kept, logged, and shown to admins during the pilot |
| 2 | A lost graphics chip was not noticed: the engine only writes it to the console | the page waited for ever (reproduced in headless Chromium), or showed the catch-all when the engine failed later; "Try again" reused the dead engine and could not succeed until the page was reloaded | the worker watches the chip, fails at once, the engine is restarted, and the request is repeated once by itself |
| 3 | A long text was read in steps of 1,024 tokens | one step is seconds of unbroken work for a modest chip, which the operating system can answer by resetting it. Only the long reviews (ATS, whole interview) have such steps; the short ones never did | steps of 256, same answer (verified) |
| 4 | The device check accepted chips that bind 128 MB; the model's word table is 149 MB | the chip rejects the table and the model writes nonsense (reproduced) | refused before the download; a rejected command discards the answer |
| 5 | One working memory (6,144 tokens), no fallback | a chip short of about 2.3 GB fails on every request | falls back to 4,096 and keeps it |
| 6 | A reply that reached its length limit was shown as raw JSON; a shortened text was not mentioned | confusing output | the complete part is kept; the member is told in both cases |

**Most likely on that computer:** defects 2 and 3 together. The ATS deep review was the feature tried, and it is
the one with the long reading steps and the highest memory use; a short review may well have worked. This stays
an inference until the pilot is repeated: the page now says what happened.

**Why the first tests missed it.** They never wrote an answer on a graphics chip (headless Chromium loses its
software one before the first token), measured quality on the CPU with a 500-character CV, and never ran the
16-bit build. The software-chip run above closes the first and third gap; the pilot on real hardware is still
the only test of real chips, which is what "Admins only" is for.

## Tests

- `scripts/qa/api.js`: the switch, the member and guest gates, the pilot marker, the feature kept for admins, the
  audit row.
- `scripts/qa/device-ai.js` (also part of `journeys.js`, so it runs in CI): with a simulated engine, every row of
  "When something goes wrong" in a real browser page, the reply repair at every cut point, and the fitting of
  long texts.
- `scripts/qa/device-ai-engine.mjs` (manual): the site's own worker and the real model in Node, on WebGPU from
  Dawn over Mesa's software Vulkan driver. Slow (a full ATS review takes the better part of an hour) but real:
  it writes answers, and with `STRICT_GPU=1` it shows a chip with a 128 MB binding limit being caught.
- In headless Chromium with its software WebGPU (SwiftShader), through the site's Content-Security-Policy: the
  device check, the consent dialog, the download of real Qwen3 weights, the model load and the writing indicator
  all ran. Its GPU device is lost before the first token, which is what the engine run above replaces; answer
  quality was measured with llama.cpp (above). Real graphics chips are tested by the pilot itself.
- The product pages with a stand-in engine (Route Ask AI and plan review, the coach dialog), in both languages:
  requests go to the on-device engine, the privacy line and "Runs on this device" show, no page errors.
- The XGrammar build inside WebLLM compiles all seven schemas, accepts valid replies and rejects over-long ones.
