# 23 · Quality checkpoint (6 December 2026)

A review of the work of 6 December across the products: the lesson films, the learning content and the product
changes (The Compass in particular). Every check below was run on the development branch after the fixes listed
here; the results are the final ones.

## What was checked

### Films

| Check | Scope | Result |
|---|---|---|
| Files, encoding, sound, subtitles, posters, scripts, registry entry (`scripts/films/audit.js`, new) | 186 films in two languages: 139 lesson films, 30 module films, 17 Map originals | 0 issues |
| Film pages build in both languages (`scripts/films/lesson/check.js`) | 139 lesson film pages | 0 problems |
| The picture: text off the frame, in the subtitle band, over other text (`scripts/films/lesson/frame-check.js`, new) | 169 lesson and module film pages, every beat, two languages | 5 defects found and fixed |
| Narration reads each subtitle as it appears | Films in The Map, The Pack, The Rope, The Route, and the Compass card; English and Indonesian | passes |

Each film is H.264 at 1280 x 720 with AAC sound, 35 to 200 seconds, with the same number of subtitle lines in both
languages, no line overlapping the next, and none running past the end of the film.

### Learning content

| Check | Scope | Result |
|---|---|---|
| Integrity gates (`scripts/integrity-check.sh`) | whole site | passes |
| Text sweep: empty or missing Indonesian, unbalanced tags, leftovers, text cut short | 212 lessons, 52,574 bilingual texts | 66 defects found and fixed |
| Slide emphasis present in both languages | 1,086 composed slides | 0 missing (30 were) |
| Slides fit their frame | 1,341 slides of The Pack, The Rope and The Route; Indonesian on laptop and phone, English on phone | 0 problems |
| Every lesson opened in the player: broken pictures, sideways overflow, stray text, script errors | 212 lessons, two languages, phone width | 0 findings |
| Indonesian editorial checks (`scripts/i18n/check.js`, `decklint.js`) | four registries, deck sources | no defect; 19 intended tag differences |

### Products

| Check | Result |
|---|---|
| API (`scripts/qa/api.js`) | 321 of 321 |
| Paid membership (`billing.js`) | 100 of 100 |
| Member journey (`member.js`) | 130 of 130 |
| Public journeys and lesson journeys (`journeys.js` A and B) | 31 of 31, 15 of 15 |
| Every public page, three screen sizes, two languages (`crawl.js`, strict) | 153 pages, 0 unexpected |
| Compass scoring from an empty account, with evidence, and the tracker write-back | passes, same figures as at delivery |
| Overlap and overflow at phone width: every Compass tab, the other products, their tools, the portal | 1 defect found and fixed |
| Every tool opened with sample data and with nothing saved (44 screens each) | 2 defects found and fixed |
| First use of the Route instruments: type, add, save | 18 of 18 after the fix |
| On-device AI: device check, consent, download and load of the production model through the site's engine files and Content-Security-Policy | loads in 28 s, no errors |
| Syntax of every shipped script | 135 files, 0 errors |

## Defects found and fixed

1. **The Route, 90-day plan (serious, also on the live site).** A member with nothing saved got a blank screen:
   the screen prepared an empty plan in memory, and every later read expected a stored one.
2. **Lesson films.** Five Indonesian films had a reply bubble running off the right edge of the frame. Bubbles
   never wrapped; a reply over about 72 letters is now set on two lines. 25 film renders redone.
3. **Slide decks, emphasis.** 30 "before and after" slides in The Rope and The Route had lost their gold phrase in
   Indonesian, because the engine looked for an arrow the Indonesian titles no longer use.
4. **Slide decks, meaning.** 36 Indonesian texts were cut after their first sentence: the weak half of a weak and
   strong comparison without the strong half, or the first clause of a drill.
5. **The Compass, naming.** One Compass Point had two names ("Application Strength" in The Compass, "Profile
   Strength" on certificates, the Career Map, the portal and profiles). It is "Profile Strength" everywhere.
6. **The Compass, help.** The Help Centre, Settings and one landing page still described the old scoring (five
   points, seed scores). They describe the six evidence-based points.
7. **The Compass on phones.** The Navigator strip on Bearing let its status badge cover its text.
8. **The Compass in light mode.** The active menu icon was white on white.
9. **The Compass, Motivation.** Three quotes carried a stray ".," or ".;".
10. **The Route, journey bar.** It counted The Rope as nine modules; The Rope has eleven.
11. **The Pack, Application Studio.** Its background pointed at an image that does not exist.

Items 1, 8, 10 and 11 are older than this day's work and were found by the wider checks.

## Left open, on purpose

- **On-device AI on a real graphics chip.** Loading is verified; writing an answer cannot be run without a GPU.
  The admin pilot is the first real run (docs/22).
- **Lessons without a film.** By design: The Pack 10.x and 11.x point to The Rope. Not yet made: 19 lessons of The
  Map (assignments, the interactive lessons of Module 5, Module 6).
- **Earlier-version Map decks and recorded-talk subtitles in Indonesian.** Reviewed: natural, in the house voice;
  the recorded talks address the viewer as "Anda", which is usual for subtitles. Optional polish, not a defect.

## After the checkpoint

- **Merged and deployed** on 6 December (pull request 544); defect 1 is fixed on the live site.
- **Subtitles in the browser's own full screen (7 December).** The Compass film card draws its subtitles on the
  page, and the browser's full screen shows the film alone, so they disappeared there. The same lines now also go
  to the film as a text track that is on only while the film itself is full screen. The lesson film player does
  the same for the iPhone, which can put only the film, not the player, in full screen. Tested in Chromium in both
  languages; the iPhone path is tested by its events only, not on a phone.
