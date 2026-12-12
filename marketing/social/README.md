# Social kit: Instagram and LinkedIn

The first month of posts, the profile assets and the design system for Metanoia Labs on Instagram
(Indonesian) and LinkedIn (English). Everything is made from the site's own pictures, type and palette;
nothing here costs anything to make.

**The rules are the Metanoia Labs Social Design System**, in `design-system/` (the brand book and its
seven sections) and published as a browsable reference with tokens, components and the approved
reference pages. Read `design-system/README.md` first. This folder is its implementation.

| File | What it is |
|---|---|
| `design-system/` | The brand book: `README.md` and seven sections (visual identity, layout, typography, colour, graphic elements, content formats, brand consistency); `blobs.json` names the pictures uploaded to the published system |
| `kit.js` | The frame and page layouts of both families (Collage and Structured) |
| `art.js` | The collage: torn photographs and gold, notes, slips, tape, cut-outs, and the cover arrangements |
| `art/` | The pictures in grainy black and white, and `prep.py`, which makes them from the site's photographs |
| `content/month-01.js` | Month one: thirteen carousels in two languages, four reels, captions, the weekly rhythm |
| `build.js` | Renders everything into `out/` (not committed) |
| `gallery.js` | Writes `out/index.html`: the whole kit in posting order, each caption ready to copy |
| `system.js` | Writes the files of the published design system into `out/_ds/sys/` |
| `profiles.md` | Account names, bios, About text, set-up checklist |

## Build

```
node marketing/social/build.js            # everything
node marketing/social/build.js posts      # carousels only; also: profile, reels, preview
node marketing/social/build.js posts t1-ats
node marketing/social/gallery.js          # then the gallery page
node marketing/social/system.js           # the design system's files
```

Needs Playwright with Chromium. The reels also need `ffmpeg` and `pip install fonttools brotli`. The build
stops with a list if any page's text does not fit.

Output: Instagram pages as JPEG, LinkedIn documents as PDF made from the same pictures, reels as MP4 with
a JPEG cover, profile assets, and a preview of the Instagram grid.

## Writing a post

1. Give it a series, the next number, and a family: Collage for a claim with a picture or a single
   figure, Structured (`family: 'structured'`) for parts the reader compares.
2. Give it a `ground` (paper, night or gold, following the rhythm of the feed), a `photo` and the object
   on its closing page (`end`).
3. The cover's `art` names a collage arrangement (`desk`, `noteshot`, `swap`, `strips`, `number`) and the
   words on its note. Mark an exhibit with made-up rows `illus: true`.
4. A headline is three lines at most, with its closing phrase marked `*like this*`.
5. Every claim and example comes from a lesson, named in `source`. Indonesian in the lessons' voice
   (`scripts/i18n/EDITORIAL-ID.md`); English in British spelling.
6. Run the ten checks at the end of `design-system/7-brand-consistency.md`.

## Pictures

`art/prep.py` turns site photographs into grainy black-and-white WebP files, and cut-outs into the same
with a clean edge. The cut-outs themselves were made once with the open-source `rembg` tool
(`pip install rembg onnxruntime`, model `u2net`). All sources are in `prototype/assets/` and listed in
`prototype/assets/asset-manifest.json`; their licence records there are still to be completed, as for the
site itself. No identifiable faces are used.
