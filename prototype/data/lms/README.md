# Metanoia LMS — Content Layer

This directory is the **single source of truth for all learning content**.
The player (`js/lms-player.js` + `css/lms.css` + `css/lms-exhibit.css`) renders whatever these
registries declare, so replacing placeholder material never requires
touching the UI.

## Files

| File | Product | Codename |
|------|---------|----------|
| `the-map.js` | The Map | Project Aladdin |
| `the-pack.js` | The Pack | Project Maverick |
| `the-rope.js` | The Rope | Project Nexus |
| `the-route.js` | The Route | Project Horizon |

Each file assigns `window.MT_LMS['<slug>']` with:

```
{
  product, codename,
  media: { video, poster, art, visual, captions: { en, id } },
  modules: [
    { num, title{en,id}, overview{en,id}, outcome{en,id},
      lessons: [
        { n: "1.1", title{en,id}, kind, dur{en,id}, placeholder: true,
          overview, objectives[], takeaways[], check{},
          … kind-specific fields … } ] } ]
}
```

## How the registries reach the browser

The files in this directory are the authored source and stay whole. The build
(`scripts/build-site.py`, `split_registries`) writes `<slug>/index.js`, the
same registry with every lesson reduced to its light fields (`n`, `title`,
`dur`, `kind`, `placeholder`, hero fields, `pointer`, anything under 240
bytes) and a `__stub` flag, plus `<slug>/lessons/<n>.json` with the full
lesson. The product pages load the index; the player fetches a lesson when
it opens, prefetches its neighbours when idle, and still works with a full
registry loaded directly (no `__lazy` marker). Both outputs are gitignored.

## Lesson kinds and their fields

- **video** — plays `media.video` with `media.poster` and EN/ID subtitle
  tracks (`media.captions`). Extra field: `videoNotes[]`.
- **reading** — `sections[]` rendered as progressive-disclosure expanders.
- **interactive** — `sections[]` plus `steps[]` (observe → decide → reflect
  with a click-to-reveal debrief).
- **slides** — `slides[]` rendered as a keyboard/touch-navigable deck with
  counter and progress bar.
- **visual** — `media.visual` rendered with clickable `hotspots[]`
  (`x`/`y` are percentages on the image).
- **assignment** — a `caseStudy{}` block (below) after the brief's slide
  `material`; "Mark complete" stays gated until the case is submitted.
- **pointer** — the material is trained in another product; the lesson
  carries `pointer: { productName, module, title{en,id}, text{en,id},
  lessons:[{n, title{en,id}}], href, cta{en,id} }` and no body of its own.
  The player renders one card; opening the link marks the lesson done so
  the sequence continues (The Pack modules 10 and 11 point at The Rope).

Every lesson may carry a `check{}` knowledge check and `takeaways[]`.

### Case assignment (`caseStudy{}`)

An interactive, consulting-style case (3.4 Case Assignment — Problem
Solving does: the Hustleton City traffic problem). The registry owns the
brief, the guidance, the prompts and the rubric keywords; the player owns
the mechanics — a four-stop stepper (define → structure → prioritise →
review & submit), a SMART checklist, a visual issue-tree builder, a 2×2
impact/feasibility matrix, a rule-based framework check, autosaved drafts
and a locked submission.

```
caseStudy: {
  key, kicker{en,id}, title{en,id}, lead{en,id}, practice:[pair,…], goal{en,id},
  brief: { quote:{text,who}, email:{from,to,date,subject,paragraphs[],asks[],closing[]},
           facts:[{icon,k,v,hot?}], chart:{title,unit,years[],series:[{key,label,sub,vals[]}],takeaways[],note},
           modes:{title,intro,rows[],cols:[{icon,name,cells[],tone}]} },   // folder tabs
  steps: [
    { id:'define', title, short, guide, questions:[
        { id:'q1', type:'statement', title, help, stem{en,id}, placeholder, example?, min },
        { id:'q2', type:'smart', title, help, items:[{k,name,ask,hint}], reflect? } ] },
    { id:'structure', title, short, guide, stem{en,id},
      issues:[{ id:'q3'|'q4'|'q5', letter:'A'|'B'|'C', title, placeholder }], subLabel, subPlaceholder,
      mece:{ id:'q6', title, help, overlap:{ask,yes,fixed,note}, gap:{ask,yes,fixed,note} } },
    { id:'prioritise', title, short, guide,
      matrix:{ id:'q7', title, ask, help, axes:{x,y,lo,hi}, quadrants:{hh,hl,lh,ll}, quadNotes? },
      review:{ id:'q8', title, ask, help, confirm, changed, rationale, placeholder, min } } ],
  submit: { title, short, lead, button, confirmTitle, confirmBody, confirmYes, confirmNo,
            doneTitle, doneBody, copy, copied, reset, resetConfirm, local },
  review: { measure[], time[], action[], stakeholder[], solution[], dimensions:[{name,words[]}] }
}
```

`review` feeds the framework check: keyword lists (EN and ID) for the
SMART signals on Q1, and `dimensions` for the gap signal on the tree. The
check flags signals — a missing target figure, two issues sharing most of
their wording, an untouched dimension, more than two cards top-right — and
is labelled rule-based, not a grade. Answers live in
`localStorage['mt-lms-case:<slug>:<lesson>']` as
`{ a:{q1…q8}, step, submitted:{at,id} }`; nothing is uploaded. Submitting
locks the answers, unlocks "Mark complete", and offers a copy of the
submission as text.

### Enrichment blocks (`insights{}`, `resources{}`, `journey{}`)

Three optional blocks used across The Pack, The Rope and The Route:

- **insights** — `{ title?, lead?, items:[{h, body, tag?}] }` renders a
  "Field insights" grid (numbered "Insight 01…") after the reading
  sections: practitioner observations that frame the lesson.
- **resources** — `{ title?, lead?, items:[{kind, title, desc, body:[pair,…]}] }`
  renders a "Resource kit" before the knowledge check. `kind` is one of
  `template`, `checklist`, `script`, `prompt`, `worksheet`, `guide`. Each
  item expands to its lines with **Copy text** and **Save as .txt**; a
  `checklist` renders tick boxes whose state persists per member in
  `localStorage['mt-lms-kit:<slug>']`. Nothing leaves the device.
- **journey** — `{ before:{label,desc}, now:{label,desc}, next:{label,desc, lesson?|href?|tool?,mode?, cta?} }`
  renders "Where this sits in your journey" after the takeaways: the step
  before, this module, and the next move. `next.lesson` opens that lesson
  in the player (respecting sequential unlock), `next.href` links to
  another product, `next.tool` dispatches `mt:launch-tool`.

`mistakes` (`{ items:[{h, fix}] }`) is present on every lesson of the
three courses.

### YouTube film (`youtube{}`)

`youtube: { id, kicker{en,id}, title{en,id}, intro{en,id} }` renders a
YouTube video in the lesson player's skin, after the reading blocks and
before the knowledge check (1.3 Foundational Mindset does). A block may
instead carry `videos: [{ id, title?, captions?, dur? }, …]` to play
several videos under one lead-in, each with its own full player and a
"Video N of M" label, the earlier ones handing off to the next (2.1's
second film section does). Set
`youtubePlacement: "after-material"` (or `"after-material:N"`) to play it
straight after the slide material instead, before the lesson's diagrams
and reading blocks; with an array of decks, `"after-material:N"` plays it
after the Nth deck. `youtube` may also be an array of blocks, each with
its own `placement` (2.1 How Your Lens Shapes Your Results runs
Self-Leadership Foundations → film → The Root of Effectiveness → films →
Stages of Maturity → film).
The deck's end card then points at the film, and the film's at the
slides, film or lesson that follow. A poster
facade means nothing from YouTube loads until the member presses play;
the embed then runs with its own controls off and the player's controls
drive the IFrame API (play, scrub, ±10 s, mute, fullscreen, keyboard).
Subtitles come from three sources, in order of preference for the chosen
language: the block's own `captions: { en, id }` VTT files, drawn by the
player exactly like the lesson videos and independent of YouTube; a
caption track the YouTube video has in that language; or YouTube's
automatic translation of any track the video has. The CC menu marks a
language only when none of the three exist, follows the site language,
and remembers the member's choice.

### Slide material (`material{}`)

Any lesson can carry a designed slide deck, shown as a PowerPoint-style
player in the same skin as the intro video player and placed immediately
after the videos' closing takeaways (`videosOutro`):

```
material: {
  kicker{en,id}, title{en,id}, intro{en,id},
  base: "../../assets/lms/<product>/slides/<deck>-",
  slides: [ { title{en,id}, text{en,id} }, … ]
}
```

Intro videos (`videos[]`, with `videosIntro` and `videosOutro`) lead the
lesson by default. Set `videosPlacement: "after-material"` to play them
after the slide material instead, as reinforcement before the knowledge
check; the kicker and the hand-off card
adjust to the placement. `material` may also be an array of decks, and
`videosPlacement: "after-material:N"` places the videos after the Nth
deck, so a lesson can run deck → videos → deck before its reading
sections. Each deck keeps its own seen state and position.

`videosPlacement: "opening"` puts the videos ahead of everything, the
Read-first deck included. The Pack, The Rope and The Route use it for the
module film at the top of the first lesson of each module (written by
`scripts/films/module/wire.py`; see `scripts/films/README.md`).

A `slides` lesson may carry `material{}` instead of the text `slides[]`;
the text deck is only rendered when `slides[]` is present.

The player derives every image from `base`: `base + lang + '-NN.jpg'`
(1600 px), `-NN-960.jpg` (phones) and `-NN-320.jpg` (thumbnails), so a
deck needs one set of files per language, numbered from `01`. The deck
follows the site language live — switching EN/ID swaps the whole image
set — and `text` is the slide's own words, shown in the "Slide text"
panel and used as the image's alt text.
All strings are bilingual `{en, id}` pairs; the player follows the site's
`mtLang` preference and re-renders on switch.

## Replacing placeholder content

1. Edit the lesson entry in the relevant registry file — text, sections,
   slides, hotspots, checks.
2. For video: point `media.video` (or a per-lesson `video` override you
   add) at the new file, update `media.poster`, and replace the caption
   VTTs in `assets/lms/`.
3. Set `placeholder: false` on the lesson — the placeholder notice
   disappears automatically.

Nothing else needs to change: navigation, progress, completion, locking,
bilingual rendering and responsive behaviour all live in the player.

## Video & slide hosting (zero-cost path)

Placeholder videos reuse MP4s already committed to this repository, so the
prototype costs nothing to serve on GitHub Pages. For production-scale
video, swap `media.video` to any URL — the player does not care where the
file lives. Free-tier options that preserve the "replace the URL, keep the
UI" contract include Cloudflare Stream's free allowance, Bunny Stream's
minimal tier, or unlisted embeds as an interim step.

## Access control — honest status

The current gate (session flag checked by the product pages, sequential
unlock in the player) is **client-side prototype logic, not a security
layer**. On a static host, every asset in this repository is ultimately
fetchable by URL. The architecture is prepared for real authorization:
because all content is resolved through these registries, moving to signed
URLs or an authenticated content endpoint later only means changing the
`media.*` values (or serving these registry files from behind auth) — the
player and page structure stay as they are. Until that backend exists, do
not treat repository-hosted material as protected.

## Progress model

`localStorage['mt-lms:<slug>'] = { "1.1": true, … }` — per-product lesson
completion. The player derives module completion, course percentage, the
sidebar/hero progress bars, and sequential unlocking from this map.
`?demo=true` unlocks everything without recording progress server-side
(there is no server yet).

## Read-first decks and the product themes

A Read-first deck (`readFirst.compose`) is drawn by the player on a 1600 x 900 canvas from the
deck's words. The Pack, The Rope and The Route write their decks with `scripts/<product>-decks/
compose.js` (engine: `scripts/decks/engine.js`), which is idempotent: run it again after editing
a lesson and the registry comes out the same.

With `extend: true` the engine continues each deck with the lesson's own practice material, so a
deck runs idea → worked example → mistakes and fixes → drills → synthesis:

| Added slide | Layout | Drawn from |
|---|---|---|
| Worked example | `example` | the first `compare[]` entry that fits (weak, strong, and the first sentences of `why`) |
| Common mistakes | `fixes` | `mistakes.items[]` (`h` → `fix`) |
| Practice | `flow` or `grid` | the names of the drills in `steps[]`, with the first sentence of each |

The added slides live only inside `compose` (`slides` beyond `readFirst.slides.length`, each with
its own `h`), with one extra storyline line and a `compose.kicker` that carries the new count.
Edit the lesson's `compare`, `mistakes` or `steps` and run the composer; do not edit them in
`compose`.

Each product draws the same canvas in its own look, from a stylesheet loaded after `lms.css` on
that product's page only:

| Product | Stylesheet | Look |
|---|---|---|
| The Map | `css/map-paper.css` | paper and ink |
| The Pack | `css/pack-kit.css` | a kit sheet: drafting grid, navy ink, cobalt, a yellow tab |
| The Rope | `css/rope-room.css` | the room at night: warm black, tungsten light, amber |
| The Route | `css/route-ascent.css` | the ascent at first light: dawn sky, contour lines, slate and copper |

A theme only re-skins; the markup and the fit pass (`scFit`: `.tight`, then `.tighter`, when a
slide's words do not fit) are shared. A new layout needs its base rules in `lms.css` and, where
the look differs, a few lines in each theme.

## Exhibits, reading sections and the two themes

`css/lms-exhibit.css` holds the design of every exhibit (`diagram`, types `flow`, `ladder`,
`timeline`, `ring`, `quad`, `pair`, `bars`) and of the numbered reading sections that follow it.
Colours are tokens (`--x-*`) set once for the dark theme and once for the light theme on `.lmsp`,
so a new component should use the tokens instead of writing its own theme rule. The same file
ends with the light-theme and dark-theme readability rules.

A lesson opens in the light theme unless the visitor has chosen a theme with a theme button
(the saved `mt-theme` key). The page behind the lesson gets its own theme back when the lesson
closes. `css/product-light.css` carries the light-theme corrections for the product pages.

An exhibit headline is split automatically: "Exhibit 1: The recovery loop: fifteen minutes…"
becomes the kicker "Exhibit 1", the headline, and the second clause in gold italics. Items that
carry their own numbering ("0 · Arguable?", "II · Building") are not numbered again.

## Pictures in The Pack, The Rope and The Route

A photograph appears in a lesson only when the slide, card or section it sits on is about what the
photograph shows. `scripts/decks/images.json` describes each photograph literally (`shows`) and lists
the words that name it (`t`); a card's own label and text must name it, a slide photograph must be
named in the slide title, and each scene appears once per deck. Brand imagery (mountains, doors,
dice, arrows: `mood`) never illustrates lesson content. Everything else is drawn by
`scripts/spots/build.js` with the lesson films' drawing kit, in the product's paper and ink: one
drawing per card, three joined by a route beside a slide, a strip across a section or a module cover.

| Step | Command |
|---|---|
| Compose the decks (pictures included) | `node scripts/{pack,rope,route}-decks/compose.js` |
| Section pictures and module heroes | `node scripts/spots/sections.js` |
| Licence rows for the drawings | `node scripts/spots/manifest.js` |
| Check (integrity step 20) | `node scripts/spots/check.js` |

Module covers (a photograph of the module's subject, or the icons of a drawn cover) are set in
`scripts/spots/covers.js`.
