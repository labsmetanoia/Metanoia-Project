# 27 · The site as AI assistants read it

Students increasingly ask an AI assistant for career advice instead of a search engine. An assistant that
cannot read a page cannot cite it. This layer gives assistants and answer engines a plain-text copy of
every public page that is worth citing, a map of those copies, and a short statement of what the copies
may be used for. It adds nothing a visitor sees.

| File | What it is |
|---|---|
| `/llms.txt` | A map of the public pages: the fact sheet, the products, every Mind Palace piece, The Range |
| `/llms-full.txt`, `/llms-full.id.txt` | The fact sheet and every Mind Palace piece in one file, in English and in Indonesian |
| `/ai.txt` | What an assistant may do with the public pages, and what is out of scope |
| `/ai-info.md`, `/ai-info.id.md` | The fact sheet: what Metanoia Labs is and is not, what is free and paid, how to cite it |
| `/mind-palace/<slug>.md`, `.id.md` | One Mind Palace piece. `/mind-palace/index.md` lists them all |
| `/products/the-map/range/<slug>.md`, `.id.md` | One company in The Range. `/products/the-map/range/index.md` lists them by industry |

The home page also carries structured data (an `Organization` and a `WebSite`), and each Mind Palace piece
and company page names its markdown copy with a `<link rel="alternate" type="text/markdown">`.

## How it is made

`scripts/lib/aifiles.py`, called by `scripts/build-site.py`. Every file is a build output (git-ignored) made
from the same registries as the HTML pages, so a copy cannot say something its page does not. Counts of
lessons, pieces and companies are computed at build time.

## Rules the copies keep

- **Public pages only.** Lessons, quizzes and member data are never read. The policy file lists the
  private paths as out of scope, in step with `robots.txt`.
- **No prices and no payment methods.** An admin can change both, so the fact sheet points to `/pricing`.
- **The Range keeps its labels.** A hiring process is marked as documented (from a cited source) or as
  typical for the sector (our reading), exactly as on the page, and every company copy ends with the
  trademark notice.
- **Editorial punctuation applies** (`docs/16-editorial-punctuation.md`).

`scripts/check-aifiles.py` (gate 22 of `scripts/integrity-check.sh`) fails the build if a root file is
missing, an address in the map does not exist, a piece or a company lacks either language, or a copy
carries a price, a payment method, an em dash or a private address.

## What it does not decide

`robots.txt` already lets every crawler read the public pages, and this layer leaves that as it is. It
takes no position on whether the public pages may be used to train models. To refuse training crawlers,
name them in `robots.txt` with the same `Disallow` lines; the copies and the map keep working for
assistants that fetch a page to answer a question.

## Changing the fact sheet

Edit `fact_sheet()` in `scripts/lib/aifiles.py`, in both languages, then run the build and the gate.
State only what a page on the site already states.
