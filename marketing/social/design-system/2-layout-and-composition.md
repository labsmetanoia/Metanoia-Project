# Layout and composition

## Canvas and grid

| | Value |
|---|---|
| Post and carousel page | 1080 x 1350 (`canvas-post-width`, `canvas-post-height`), 4:5 |
| Reel, story, highlight cover | 1080 x 1920 |
| Side margins | `space-margin-collage` (72px); `space-margin-structured` (64px) |
| Header | Top at `space-header-top` (58px), 48px tall |
| Footer | 102px band; in the Collage family a hairline above it |
| Background grid | `space-grid` (54px) squares, very faint, fading out toward the headline |
| Crop marks | 20px long, 1.5px, `space-crop-inset` (26px) from each corner; Collage family only |
| Safe area for the Instagram grid | The profile grid crops 4:5 to 3:4, trimming `space-grid-crop` (34px) from each side. All type stays inside the margins, so nothing is lost |

Text is left-aligned everywhere. Nothing is centred except the page counter of a Structured footer and the label under a reel cover.

## Collage cover

Top to bottom:

1. **Header.** Lockup left; series label and outlined pill ("NO. 01") right.
2. **Collage**, about half the page, drawn in a 936 x 640 field. Three to five pieces, overlapped and turned between 1 and 4 degrees. One of them is gold. The exhibit sits on a white note.
3. **Label** (optional): "ILUSTRASI" in small capitals.
4. **Headline** in `collage-headline`, two or three lines, the closing phrase in italic gold.
5. **Lede** in `collage-lede`, two lines at most (three on a gold ground).
6. **Footer.** Hairline, "METANOIALABS.NET" left, file code and page counter right, an arrow on every page but the last.

Approved collage arrangements:

| Arrangement | Pieces | Use it for |
|---|---|---|
| Desk | Torn photograph, torn gold, two cut-outs, a label slip, tape | The opening post of the account or a new series |
| Note and photograph | Torn photograph, torn gold behind it, a paper note with the exhibit, a paper clip, an optional hand | Lists, checklists, a scoresheet, a message, a CV page |
| Swap | Torn gold, torn photograph, one slip struck out, an arrow, the new slip, an optional pen hand | A line rewritten; a weak and a strong version |
| Strips | Numbered paper strips, a torn photograph, a paper clip | Three to five parts or steps; made for the `gold` ground |
| Number | Torn photograph, torn gold, one cut-out, then the figure as the headline | One figure worth a post |

## Collage inside pages

- Always on `paper`. The closing page is always `navy`.
- **Point page:** a large gold numeral top-left, a small torn photograph top-right, the headline, one paragraph.
- **List and parts pages:** headline top-left with the small torn photograph beside it (dropped when there are more than four rows), then rows between hairlines: an italic gold numeral or tag, a row title, one line of text.
- **Quote page:** the headline and one paper note held by tape.
- **Closing page:** a small collage top-right (torn gold, a slip naming the lesson, one cut-out), the headline, one line, the gold button with the address.
- Content starts under the header and leaves the space it does not need at the bottom. Do not stretch type to fill a page.

## Structured pages

- Tiles alternate dark, light, dark from the cover. A carousel has an odd number of pages, so it opens and closes dark.
- **Cover:** headline and italic sub at the top; under them the gold disc, a photograph as a card, one cut-out and a small before-and-after card; three chips at the bottom (series, source, address).
- **Before and after:** two header pills, a narrow card with the old line struck through, an arrow, a wide card with the new line in serif.
- **Stack:** up to five cards, each with a gold numeral or tick and a title; or labelled cards for versions of the same line.
- **Closing:** headline, sub, the gold button, one chip, the gold disc with a cut-out.

## Hierarchy

1. The headline, by size and by the gold phrase.
2. The exhibit: the note, slip, card or figure.
3. The lede or row text.
4. Labels, footer and source.

One gold phrase per headline. One exhibit per page. If a page needs two exhibits, it is two pages.

## Fitting copy

- Cover headline: at most about 45 characters; three lines. The build shrinks type that does not fit and stops with a list if a page still overflows. Shorten the copy before accepting small type.
- Nothing a reader must read is smaller than 30px on the 1080px canvas, except labels, the footer, the source line and text inside a miniature note.
