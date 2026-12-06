# The Rope · Interview Specialist — recording kit for real interviewer video

The Interview Specialist can put a real person on the interviewer tile: recorded footage of a human
interviewer, one clip per line, played in sequence with the member's answers in between. Nothing is
animated or synthesised: until a line is recorded, the voice mode reads it over the still portrait,
and the tile always tells the member which mode is running.

This kit is everything needed to film that footage in-house at no cost beyond people's time.

| What | Where |
| --- | --- |
| Every line each interviewer says, per language, with its clip key, file name and priority | `docs/rope-video/scripts/<persona>-<lang>.csv` |
| Regenerate the scripts after questions or paths change | `node scripts/rope/recording-kit.js` (`--check` reports stale files) |
| Turn recordings into web clips and switch the player to them | `node scripts/rope/import-clips.js <folder>` |
| How the player chooses live, recorded or voice | `prototype/js/rope-video.js`, `prototype/data/rope/media.js` |

## 1 · Casting

Three interviewers, matching the three personas the member can choose:

| Persona | Who | Tone |
| --- | --- | --- |
| `hr` · HR Interviewer | A recruiter or HR professional, ideally someone who interviews for a living | Warm but precise |
| `manager` · Hiring Manager | A line manager or team lead | Direct and detailed |
| `exec` · Senior Executive | A senior leader, 40+ | Measured, sceptical, economical |

Each should be comfortable reading both English and Bahasa Indonesia, or cast one person per language.
Business attire as they would wear to interview, plain colours (no fine stripes or logos).

## 2 · Consent (before any filming)

Every person filmed signs a written release that covers: use of their likeness and voice in the
Metanoia Labs product and its marketing, worldwide and without time limit; that the footage is used
as recorded and will **not** be used to train or drive an AI avatar or synthetic voice; their right
to ask for removal later; and whether they are paid. Keep the signed copy outside the repository and
record its date and reference in `prototype/assets/asset-manifest.json` for each imported file
(`model_release` field). Footage of anyone without a signed release must not be imported.

## 3 · Set and camera

- A quiet room with soft furnishings (less echo), an office-like background slightly out of focus.
- Camera at eye level, framed from mid-chest up, 16:9, the interviewer looking **into the lens**
  (that is eye contact for the member). A phone on a tripod in landscape is enough.
- One soft key light at 45°, a window or white wall as fill; no light behind the person.
- A clip-on (lavalier) microphone to the camera or a second phone; check levels before each block.
- 1080p or 720p, 25 or 30 fps. Do not move the camera or the lights between takes: the clips cut
  into each other, so the framing must be identical.

## 4 · Performance

- Read from a teleprompter app placed just under the lens; one line per take.
- Before each line: one second of attentive silence. After it: hold eye contact for one to two
  seconds, a slight nod is fine, then cut. The importer keeps the take as recorded, so trim long
  starts and ends in the camera app or leave them for the importer to keep.
- Speak at a natural interviewing pace, not a presenter's pace. Bridges ("Thank you, that's clear.")
  should sound like a real reaction, not a script.
- **Idle loop** (`idle`): 20 to 30 seconds of the interviewer listening, silent, with natural
  blinking, small nods and a glance at notes. It plays between lines while the member answers.
  Record it once per persona; it is language-free.

## 5 · What to record first

Each CSV is sorted by priority. Priority 1 for one persona and one language is about 6 to 18
minutes of footage (greeting, bridges, warm-up, closing question, farewell and the questions of the
paths that persona fronts by default). Everything is about 35 to 40 minutes per persona and
language. Any line not yet recorded is read by the voice, so the work can be done in stages.

## 6 · Naming and import

Name each file with the `file` column of its row (`greet.mp4`, `q-hr01.mp4`, `bridge-good-1.mp4`;
any video extension is fine) and arrange them as:

```
recordings/
  hr/idle.mov
  hr/en/greet.mov
  hr/en/q-greet.mov
  hr/id/greet.mov
  manager/en/…
```

Then run:

```
node scripts/rope/import-clips.js recordings --dry-run   # check names against the scripts
node scripts/rope/import-clips.js recordings             # transcode and register
```

The importer encodes each take to a web clip (H.264 1280×720, 25 fps, mono AAC, loudness-normalised,
fast start) under `prototype/assets/lms/interviewers/`, which the media workflow publishes to the
media host like the lesson films, and writes the clips block of `prototype/data/rope/media.js`.
Files whose names are not in the scripts are listed and skipped. Add the new files to
`assets/asset-manifest.json` with their release reference, then commit through a pull request.

## 7 · Costs and the alternatives

Filming in-house costs nothing beyond time and, if wanted, a fee for the people filmed. Two paid
alternatives exist and need the owner's approval before any spend: hiring professional actors and a
crew to film this same kit, or a live streaming avatar provider (the player already supports one
behind `functions/api/rope/avatar`, switched off). A streaming avatar is generated video; the brief
for this product asks for real human footage, which this kit provides.
