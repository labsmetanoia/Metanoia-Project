# Social kit: Instagram and LinkedIn

The visual system, the first month of posts and the profile assets for Metanoia Labs on Instagram
(Indonesian) and LinkedIn (English). Everything is drawn from the site's own design system and written
from the lessons; nothing here costs anything to make.

| File | What it is |
|---|---|
| `kit.js` | The slide frame, the two looks (night and paper) and the nine slide layouts (cover, point, list, compare, cards, formula, script, grid, closing) |
| `art.js` | The exhibits: the picture each cover carries (ranked list, CV rewrite, 60-second clock, CV page, search result, steps, scoresheet, phone message, route, gauge, salary ranges, the mountain) and the closing collages |
| `art/` | The collage pieces, cut from the site's own photographs and artwork, and `prep.py`, which makes them |
| `content/month-01.js` | Month one: thirteen carousels in two languages, four reels, captions, the weekly rhythm |
| `build.js` | Renders everything into `out/` (not committed) |
| `gallery.js` | Writes `out/index.html`: the whole kit in posting order, each caption ready to copy |
| `profiles.md` | Account names, bios, About text, set-up checklist |

## Build

```
node marketing/social/build.js            # everything
node marketing/social/build.js posts      # carousels only; also: profile, reels, preview
node marketing/social/build.js posts t1-ats
node marketing/social/gallery.js          # then the gallery page
```

Needs Playwright with Chromium. The reels also need `ffmpeg` and `pip install fonttools brotli`. The build
stops with a list if any slide's text does not fit its frame.

## The system

The benchmark was a finance publisher whose every post is a chart or a collage under a short headline.
What was kept from it: a picture first, one idea per post, a fixed frame, named series, light and dark
posts alternating in the grid. What is Metanoia's own: the palette, the serif headlines, the map and
mountain language, and exhibits about hiring rather than markets.

- **A picture first.** The cover is a headline of two or three lines, one line under it, and an exhibit
  that fills the rest: a chart, a mock-up of the thing the lesson is about, or a collage. The slides after
  it are cards, tables and timelines, not paragraphs.
- **Two looks, alternating by post** (`look` in the content file): *night* (navy, gold, a faint map grid)
  and *paper* (warm paper, navy ink, gold). The closing slide is always night.
- **Frame, on every slide:** the series mark top-left (glyph, Metanoia | series name), slide count
  top-right, the site address bottom-left, the source lesson bottom-right. 1080 × 1350 (4:5).
- **Colour:** night navy `#0B1120`, trail gold `#C9A84C` (bright `#F0D878`, deep `#8B6914`), paper
  `#F5EFE6`, ink `#1B2434`. Two supporting colours appear only inside exhibits: steel blue `#4A62A0` and
  rust `#B5603F` (for "too much" and for a struck-out line).
- **Type:** Playfair Display for headlines, with one phrase in gold italic (`*like this*`); Roboto
  Condensed for labels and the italic line under a headline; Inter for text; Caveat for a note by hand.
- **Collage:** hands, the compass, the climbers and the mountain, from `art/`. Photographs are cool
  monochrome on a gold disc; the gold artwork keeps its colour. No faces, no outside stock.
- **Ornaments, used sparingly:** a dot field, five tally bars, four chevrons, a thin gold ring.
- **One idea per post.** The cover is a question or a contrast; the last slide asks for one action.

### Exhibits

An exhibit is drawn in a 936 × 720 box and scaled into the space under the headline. Its wording comes
from the content file (`art: { type, … }` on the cover), so it works in both languages. When an exhibit
shows made-up rows or bars to explain a mechanism, set `illus: true` and the slide's source line says
"Illustration". A new kind of exhibit is one function in `art.js` plus its styles.

### Collage pieces

`art/prep.py` turns cut-outs into the small WebP files in `art/`. The cut-outs themselves were made once
with the open-source `rembg` tool (`pip install rembg onnxruntime`, model `u2net`) from photographs in
`prototype/assets/`. Those photographs are listed in `prototype/assets/asset-manifest.json`; their
licence records there are still to be completed, as for the site itself.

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
3. A cover headline fits in three lines (about 60 characters) and has one emphasised phrase, marked
   `*like this*`. The exhibit says the rest.
4. Captions: a hook, two or three short paragraphs, one question or one action, four or five hashtags on
   Instagram and three on LinkedIn.
5. LinkedIn: no link in the post text; put the link in the first comment.

## Adding month two

Copy the shape of a post in `content/month-01.js` into a new `content/month-02.js`, point `build.js` at it,
and build. The 186 lesson films are the reel library: any film id from `prototype/assets/lms/films/` works
in `reels`.
