# Colour system

## Primary palette

| Token | Value | Role |
|---|---|---|
| `navy` | #0B1120 | The dark ground, and all text on `paper`, `sheet` and `gold` |
| `paper` | #F5EFE6 | The light ground, and text on `navy` |
| `gold` | #C9A84C | The one accent: torn sheets, tape, ticks, the button, the disc, the gold ground |
| `sheet` | #FCFAF5 | Paper notes, slips, strips and tags |

## Secondary palette

| Token | Value | Role |
|---|---|---|
| `gold-lit` | #E8C766 | Gold type on `navy`: the italic phrase, figures, numerals |
| `gold-deep` | #8B6914 | Gold type on `paper` and `sheet`: the italic phrase, numerals, note labels |
| `gold-bright` | #F0D878 | The lit side of the disc; chip text on dark tiles |
| `gold-rim` | #EFE3B8 | The torn edge showing around a gold sheet |
| `ink` | #1B2434 | Text on notes and slips |
| `text-lede` | #4C5667 | Lede, body and row text on `paper` |
| `text-on-navy` | #B4BDCB | Lede and body on `navy` |
| `label` | #5F6979 | Footer, labels and crop marks on `paper` |
| `label-on-navy` | #9AA6B8 | The same on `navy` |
| `note-label` | #7C8696 | Small capitals on a note; struck-out lines |
| `bar-context` | #B9BEC8 | Bars that are not the lead bar |
| `rust` | #B5603F | One use only: the dashed line "a busy recruiter may stop here" |

Hairlines are `line` on light grounds and `line-on-navy` on dark.

## Combinations

| Ground | Headline | Gold phrase | Lede | Collage gold | Notes |
|---|---|---|---|---|---|
| `paper` | `navy` | `gold-deep` | `text-lede` | `gold` sheet with `gold-rim` | `sheet` |
| `navy` | `paper` | `gold-lit` | `text-on-navy` | `gold` sheet with `gold-rim` | `sheet` |
| `gold` | `navy` | `on-gold-accent` | `on-gold-muted` | none: the ground is the gold | `sheet` strips; tape in `navy` |

Structured tiles: the dark tile is `navy` with a soft `gold` glow from the top-right corner; the light tile runs from `sheet` through `paper` to `paper-deep` with the same glow. Cards use `card-fill-dark` and `card-line-dark`, or `card-fill-light` and `card-line-light`.

## Application rules

- Grounds are `paper`, `navy` and `gold` only. No photograph as a full background, no other colours.
- `gold` appears once as the accent in each frame. A `gold` ground counts as the accent: nothing else on it is gold.
- Never set `gold` itself as text on `paper` or `sheet` (2.0:1). Use `gold-deep`.
- Never set body copy in any gold.
- Photographs and cut-outs are black and white. Do not tint them navy or gold.
- In a chart or a ranked list the lead row is `gold` and every other row is `bar-context`.
- Shadows are neutral navy at the strengths of the shadow tokens. No coloured shadows except the glow under the disc and the button.

## Feed rhythm

- Alternate light and dark from post to post.
- Use a `gold` ground at most once in six posts.
- Reels are always `navy`.

## Contrast

| Pair | Ratio | Use |
|---|---|---|
| `paper` on `navy` | 16.5:1 | Any size |
| `gold-lit` on `navy` | 11.5:1 | Any size |
| `text-on-navy` on `navy` | 9.9:1 | Any size |
| `navy` on `gold` | 8.2:1 | Any size |
| `text-lede` on `paper` | 6.5:1 | Any size |
| `label` on `paper` | 4.9:1 | Labels and footers |
| `gold-deep` on `paper` | 4.4:1 | Display sizes only (24px and up) |
| `note-label` on `sheet` | 3.5:1 | Small capitals on notes and struck-out lines only; never copy a reader must read |
| `on-gold-accent` on `gold` | 2.2:1 | The italic closing phrase of a gold cover only. It is below 3:1: the phrase must also be readable from the rest of the headline. For a headline that depends on that phrase, use a `paper` or `navy` ground |

Do not rely on gold alone to carry meaning: a lead row is also ticked or labelled.
