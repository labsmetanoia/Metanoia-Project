# Social kit: Instagram and LinkedIn

The visual system, the first month of posts and the profile assets for Metanoia Labs on Instagram
(Indonesian) and LinkedIn (English). Everything is drawn from the site's own design system and written
from the lessons; nothing here costs anything to make.

| File | What it is |
|---|---|
| `kit.js` | The slide frame and the nine slide layouts (cover, point, list, compare, cards, formula, script, grid, call to action) |
| `content/month-01.js` | Month one: thirteen carousels in two languages, four reels, captions, the weekly rhythm |
| `build.js` | Renders everything into `out/` (not committed) |
| `gallery.js` | Writes `out/index.html`: the whole kit in posting order, each caption ready to copy |
| `profiles.md` | Account names, bios, About text, set-up checklist |

## Build

```
node marketing/social/build.js            # everything
node marketing/social/build.js posts      # carousels only; also: profile, reels
node marketing/social/build.js posts t1-ats
node marketing/social/gallery.js          # then the gallery page
```

Needs Playwright with Chromium. The reels also need `ffmpeg` and `pip install fonttools brotli`. The build
stops with a list if any slide's text does not fit its frame.

## The system

- **Frame, on every slide:** series tag top-left, slide count top-right, the logo lockup bottom-left, the
  site address bottom-right. 1080 × 1350 (4:5), the tallest picture both feeds show in full.
- **Colour:** night navy `#0B1120` to `#050A12`, trail gold `#C9A84C` (bright `#F0D878`, deep `#8B6914`),
  paper `#F5EFE6`, ink `#1B2434`. Covers and closing slides are navy; reading slides are paper.
- **Type:** Playfair Display for headlines, with one emphasised phrase per headline (gold on navy, a gold
  underline on paper); Roboto Condensed for labels; Inter for reading text; Caveat for one handwritten note.
- **Drawn elements:** map contour lines and the dashed trail climbing to a summit ring, as in the lesson
  films. No stock pictures.
- **One idea per post.** The cover is a question or a contrast; the last slide asks for one action.

## Series

| Series | Instagram | LinkedIn | What it is | Source |
|---|---|---|---|---|
| Trail Notes | Catatan Jalur | Trail Notes | How hiring works, said plainly | The Pack, The Rope |
| Before → After | Sebelum → Sesudah | Before → After | One line, rewritten | The Pack |
| The Interview Room | Ruang Wawancara | The Interview Room | One question, one answer structure | The Rope |
| One Minute | Satu Menit | (Instagram only for now) | A lesson film as a reel, subtitles burned in | The lesson films |

## Rhythm

| | Days | Format |
|---|---|---|
| Instagram | Monday Trail Notes · Wednesday Before → After · Friday Interview Room · Sunday One Minute | Carousel of five or six slides; reel |
| LinkedIn | Tuesday Trail Notes · Wednesday Before → After · Thursday Interview Room | Document post (the PDF), with the text in `post.txt` |

Post times in `content/month-01.js` are a starting point, not a finding: after four weeks, move them to
where each account's own insights show the audience is.

## Rules for writing a post

1. Every claim and example comes from a lesson; name it in `source`. No statistic that the lesson itself
   calls poorly sourced, and no invented figure.
2. Indonesian in the lessons' voice: "kamu", everyday words, the glossary in `scripts/i18n/EDITORIAL-ID.md`.
   English in British spelling.
3. A headline has one emphasised phrase, marked `*like this*`.
4. Captions: a hook, two or three short paragraphs, one question or one action, four or five hashtags on
   Instagram and three on LinkedIn.
5. LinkedIn: no link in the post text; put the link in the first comment.

## Adding month two

Copy the shape of a post in `content/month-01.js` into a new `content/month-02.js`, point `build.js` at it,
and build. The 186 lesson films are the reel library: any film id from `prototype/assets/lms/films/` works
in `reels`.
