This is the standard for everything Metanoia Labs publishes on LinkedIn and Instagram: posts, carousels, reels, the LinkedIn banner and the profile picture. Build every new piece from the tokens, components and references here. Where a new piece needs something this system does not show, extend the nearest component and keep its tokens; do not start a new style.

The seven sections after this page set the rules in full: visual identity, layout and composition, typography, colour, graphic elements, content formats, and brand consistency.

## The idea

Metanoia Labs prepares students, graduates and early professionals for the job market: how a CV is read, how an interview answer is scored, how a role is filled. The social presence shows that preparation on the desk: a CV with a line struck out, a scoresheet, a ranked list, a route up the mountain, a hand with a pen. The website is the expedition at full scale; social is the same brand at working distance, with more contrast, larger type and one gold accent.

Three rules hold in every piece:

1. **One idea per post.** The headline states something a reader can repeat. A topic ("CV tips") is not a headline.
2. **One accent.** `gold` marks the single thing the reader should take away: one phrase, one sheet, one figure. Everything else is `navy`, `paper`, `sheet` or a grey.
3. **One family per post.** A post or carousel is either Collage or Structured from the first page to the last.

## Two layout families

| | Collage family | Structured family |
|---|---|---|
| Use it for | Covers, announcements, a single number, carousels that introduce an idea, reels | Explanations: before and after, lists, comparisons, anything a reader studies |
| Composition | Collage on top, headline below it | Headline on top, cards and tables under it |
| Headline | `collage-headline`: Playfair Display 500, large and tight; the closing phrase in italic gold | `structured-headline`: Playfair Display 700; the key phrase in gold on dark, in a gold box on light |
| Grounds | `paper`, `navy`, `gold`, flat with print grain | Dark tile (`navy` with a gold glow) and light tile (`sheet` to `paper-deep`), alternating page by page |
| Corners | `radius-none`: sheets are torn or square | `radius-card`, `radius-pill`, `radius-cta` |
| Header | Lockup left; series label and outlined pill right | Series lockup left ("METANOIA \| BEFORE → AFTER"); issue pill right |
| Footer | Hairline, site address left, file code and page right, crop marks in the corners | Small lockup left, page counter centre, source right |

Choose by content, not by taste. A claim with a picture is Collage. Parts the reader compares or counts are Structured. In the current plan Start here, Trail Notes, The Interview Room and One Minute are Collage; Before → After is Structured.

## What makes it Metanoia Labs

Metanoia Labs and Metanoia Advisory share one approach: paper collage, monochrome pictures, a serif headline, one gold. They are told apart by four things, and these do not change:

- **Navy, not black.** The dark ground is `navy`, the colour of the website's night sky.
- **Trail gold, not yellow.** `gold` is the muted gold of the logo and the site, never a bright yellow.
- **The glyph and the lockup.** The mountain glyph, "METANOIA" in spaced capitals, a gold divider, "LABS".
- **The expedition.** Mountains, trails, the compass, climbers, a pack: the pictures of the five products. Hands, paper and pens show the work.

## Baseline references

The designs under `assets/References/` are the approved baseline. Match new work to them side by side before it is published:

- Collage family: the five-page "Start here" carousel; Trail Notes covers No. 01 to 03 and the number cover No. 04; The Interview Room covers No. 01 to 03 and the number cover No. 04; an inside list page, an inside parts page and a closing page.
- Structured family: the five-page Before → After No. 01, and the three-versions page of No. 04.
- Reel cover, LinkedIn banner, and the Instagram grid after four weeks.

## Where the working files are

The posts are made by code in the Metanoia Labs repository, under `marketing/social/`: `kit.js` (frame and page layouts), `art.js` (collages), `art/` (pictures), `content/` (the posts), `build.js` (rendering). The components and tokens here describe what that code draws; change both together.
