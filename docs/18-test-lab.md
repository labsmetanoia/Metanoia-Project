# 18 · The Pack · Test Lab: Module 7, Module 12 and the practice bank

Prepared 21 October 2026. This note records what the Test Lab is, where every number in it comes from, what is original and what is generated, and what still needs external validation before anyone treats a figure in it as current. It is the verification register the development brief asked for; read it before changing a threshold, a count or a key.

## 0 · In one paragraph

The Pack now trains the screening-test gate in two places. **Module 7 · Psychometric & Aptitude Test Practice** grew from six to eight lessons (new 7.4 Figural and Spatial Reasoning, new 7.6 Classic Psikotes; the old 7.4, 7.5 and 7.6 became 7.5, 7.7 and 7.8). **Module 12 · Also available · Recruitment Test Lab: TPA, BUMN & SKD CPNS** is a nineteen-lesson bonus module in three tracks (A · TPA 12.1 to 12.6, B · BUMN 12.7 to 12.10, C · SKD CPNS 12.11 to 12.18) with a capstone (12.19). Both run their practice in the **Test Lab**, which replaced the Screening Gym's Drills tab: an original bank of 813 tiered practice items with drills, timed sets, section practice, full-length practice forms (TPA-60, BUMN-T1, SKD-110 CAT), a Kraepelin trainer, an AKHLAK consistency mirror, an error log, a weakness map, a recommendation rule that shows its reason, and a study plan. Nothing in it is an official examination question and nothing in it claims to predict a real score, rank or cut-off.

## 1 · Where things live

| What | Path |
|---|---|
| Versioned config (counts, timing, scoring, thresholds, notices) | `scripts/testlab/config.js` → `prototype/data/pack/testlab/config.json` |
| Hand-authored item sources | `scripts/testlab/bank/{verbal,twk,tkp,akhlak,english,cerita,analitik}.js` |
| Seeded generators | `scripts/testlab/gen/{numerik,penalaran,figural,util}.js` |
| Build and validator | `scripts/testlab/build.js` (writes the JSON tree and the page bundle) |
| Built bank (JSON tree, one file per sub-type) | `prototype/data/pack/testlab/{tpa,skd,bumn}/<family>/<subtype>.json` + `index.json` + `README.md` |
| Page bundle | `prototype/data/pack/testlab.js` (`window.MT_TESTLAB`) |
| Lab engine | `prototype/products/the-pack/js/pack-testlab-core.js` (sets, scoring, reports, storage) and `pack-testlab.js` (screens) |
| Host shell | `prototype/products/the-pack/js/pack-gym.js` (Test Lab · ATS Check · Tracker), `prototype/js/tool-shell.js`, `.tl-*` styles in `prototype/css/tool-shell.css` |
| Lesson content sources | `scripts/testlab/content/{m07,m12a,m12b,m12c1,m12c2,m12c3,m12d}.js`, applied by `apply.js`; assessments by `assess.js`; host page by `page.js` |
| Decks | `scripts/pack-decks/decks/m07.txt`, `m12.txt`, composed by `scripts/pack-decks/compose.js` |
| Learner storage | `localStorage` keys `tl_attempts`, `tl_mocks`, `tl_errorlog`, `tl_plan`, `tl_kraepelin`, `tl_mirror`, `tl_weakness`, `tl_sets`, `tl_formation`; the old `mt_pack_gym` attempts are imported once as legacy rows |
| Progress migration | `migratePack7()` in `prototype/js/lms-player.js` moves completed 7.4/7.5/7.6 to 7.5/7.7/7.8 once per browser |

Rebuild order after a content change: `node scripts/testlab/build.js` → (if lessons changed) `git checkout prototype/data/lms/the-pack.js && node scripts/testlab/content/apply.js && node scripts/pack-decks/compose.js` → `python3 scripts/build-site.py` → `bash scripts/integrity-check.sh`.

## 2 · The bank: what is original, what is generated

Every item carries `label` ("Metanoia practice item. Not an official item or a leak from any examination." / "Soal latihan Metanoia. Bukan soal resmi atau bocoran ujian mana pun."), `status: "draft"`, `review_by`, `sources_consulted` and, for ranked items, `key_notice`. Five commercial preparation files were read for **taxonomy, methods, trap patterns and formats only**; none of their questions, passages, options or explanations was reproduced, and the validator rejects duplicate stems and em dashes.

| Family (bank) | Items | How made | Sub-types |
|---|---|---|---|
| Verbal (tpa) | 100 | hand-authored | sinonim 30, antonim 30, analogi 30, wacana 10 (two original passages) |
| Numerik (tpa) | 213 | seeded generators + hand-authored story and table items | deret_angka, deret_huruf, aritmetika, pq (P vs Q), soal_cerita, tabel_grafik |
| Penalaran (tpa) | 119 | seeded generators + eight hand-authored analytic sets | silogisme, kondisional, ingkaran, analitis |
| Figural (tpa) | 119 | seeded generator; figures are parameter tuples rendered to SVG on the client | deret_gambar, analogi_gambar, beda_gambar, matriks, spasial |
| TWK (skd) | 110 | hand-authored | pancasila, uud, nkri, bti, nasionalisme, integritas, bela_negara, anti_radikalisme, bahasa |
| TKP (skd) | 90 | hand-authored, ranked 5 to 1 | pelayanan_publik 18, jejaring_kerja 14, sosial_budaya 14, tik 12, profesionalisme 16, anti_radikalisme 16: twice the section blueprint (9, 7, 7, 6, 8, 8), so two full sections share no item |
| AKHLAK (bumn) | 36 | hand-authored, ranked 5 to 1, plus six mirror pairs | six per value |
| English (bumn) | 26 | hand-authored | structure 14, reading 12 (two original passages) |
| **Total** | **813** | | |

Generated items are deterministic (seeded) so a rebuild reproduces the same bank; the generators over-sample and de-duplicate on stem, passage and figures. Each item has `difficulty` 1 to 3, `time_target_s`, `skill_tags`, `trap_tags`, `track_map` and a structured explanation (`pola`, `langkah`, `jebakan`, `cepat`, optional `alt`, `tag`, optional `verify`).

**Source errors deliberately not inherited** (from the brief's Part 13): invalid syllogisms keyed as valid and nonsense morphology items (File 2); pre-amendment constitutional doctrine and "soal asli" framing (File 4); wrong statute citations for state defence (File 5). The Lab's bela negara items cite UUD 1945 Pasal 27(3) and Pasal 30, UU 3/2002 and UU 23/2019. Syllogism items include forms whose only correct answer is "no certain conclusion can be drawn".

## 3 · The config and the [Verify] register

Every count, duration, point value and threshold the Lab uses sits in `config.json` with `version: 2026.12`, `verified_on: 2026-12-22` and `verified_by: "Metanoia content team (desk check of the sources named below; not an official confirmation)"`. The Lab shows these values in its Config panel with the source line and the mandatory notice: *"Format, item counts, timing, scoring and thresholds change every cycle. Always check the official announcement."* Items that need external validation are listed here, most consequential first.

| # | Value in config | Source as recorded | Status | What validation looks like |
|---|---|---|---|---|
| V1 | SKD: 110 items / 100 min; TWK 30, TIU 35, TKP 45; points TWK/TIU 5 per correct, TKP 1 to 5; max 150/175/225 = 550 | Item counts per section: the 2026 announcement of KKP. Duration, points and maxima: carried from the 2024 cycle and the BKN CAT format; the 2026 documents read do not restate them | **Counts read for 2026 (22 Dec 2026); duration and points still to verify** | Read the current year's KepmenPAN-RB on nilai ambang batas and the BKN CAT announcement; update `skd.*` and `verified_on`, bump `version` |
| V2 | SKD thresholds: kebutuhan umum 65/80/166 (total 311); penyandang disabilitas and putra/putri Papua total 286 with TIU 60. The cumlaude and Kalimantan types of 2024 are removed: no 2026 document read names them | KepmenPAN-RB No. 674 Tahun 2026 as quoted in the 2026 announcements of BPK and KKP; the decree text itself was not read | **Read for 2026 (22 Dec 2026) from agency announcements**; an agency may open other types | Same as V1; add or remove formations as the Kepmen names them |
| V3 | SKD:SKB weighting 40:60; invitation multiple ×3; tie-break TKP → TIU → TWK | Weighting and multiple: the 2026 announcements of BPS, Mahkamah Agung and Kementan. Tie-break: carried from PermenPAN-RB No. 6 Tahun 2024 | **Weighting and multiple read for 2026; tie-break still to verify** | Same as V1 |
| V4 | BUMN joint recruitment stages; TKD 60 items / 45 min; AKHLAK 30 / 25; English 20 / 20; learning agility | FHCI announcement for the latest RBB cycle; SE-7/MBU/07/2020 (AKHLAK) | **Verify each cycle**; counts vary by cycle and vendor | Read the FHCI announcement and candidate guide for the cycle the member is sitting; the "timed set 40 / 30" and "BUMN-T1" are Metanoia practice formats and say so |
| V5 | TPA-60 (60 items / 45 min; verbal 20, numerik 20, penalaran 12, figural 8) | Metanoia practice format | Not an external claim | None needed; the Lab labels it a Metanoia format and names no institution's test |
| V6 | TKP keys and the 5 to 1 ladder per dimension | Metanoia reasoning keys ("Kunci penalaran Metanoia"); BKN does not publish TKP keys | **Three-reviewer panel pending** (`review_panel` says so on every ranked item) | Two further reviewers score each TKP and AKHLAK ladder blind; keep items with full agreement, rewrite the rest |
| V7 | AKHLAK keys and mirror pairs | Kementerian BUMN AKHLAK guidance; FHCI publishes no key | **Three-reviewer panel pending** | As V6 |
| V8 | TWK legal bases in explanations (UU 12/2011, UU 3/2002, UU 23/2019, UU 5/2018, UU 20/2023, Perpres 7/2021 RAN PE, Tap MPR, UUD 1945 amendments) | Statutes as named in each explanation | Two items carry an explicit `verify` note (integritas: UU 20/2023 implementing regulations; anti_radikalisme: RAN PE successor instrument) | Confirm each citation against the consolidated text on peraturan.go.id or JDIH; check for later amendments |
| V9 | Bahasa Indonesia items under EYD V (2022) | Kepmendikbudristek 0424/I/BS.00.01/2022 (EYD V) | **Verify** edge rules (hyphenation, loan words) against the current PUEBI/EYD edition | Language editor pass |
| V10 | Kraepelin trainer: 30 s × 20 intervals; Pauli described, not simulated | Classic psikotes conventions; instrument names given for orientation only | Not an external claim | The lesson says the Lab does not reproduce copyrighted instruments |
| V11 | CAT pacing (72 s per TIU item, skip at 1.5× target) and weakness bands (red < 50 %, amber < 75 %) | Metanoia coaching rules | Not an external claim | None; labelled as Metanoia rules |

Nothing else in the Lab is presented as a fact about an institution. The three practice forms carry the mandatory wording: *"A Metanoia practice form in a format resembling SKD/TKD; not an imitation of any institution's interface or brand."*

## 4 · Modes, scoring and the recommendation rule

| Mode | What it does | Feedback |
|---|---|---|
| Diagnostic (mixed 40) | Ten items from each TPA family; draws the first weakness map | End-of-set report |
| Drill (sub-type, adaptive) | Serves by tier: up after two right, down after two wrong, up to 20 items | Instant: key, pattern, steps, trap, shortcut, learner tag (knew / gap / time) |
| Timed set (family, figural 12, TKD 40, English 20) | Fixed set, countdown, grid, flag | End of set |
| Section (TWK 30 / TIU 35 / TKP 45) | One SKD section at its configured time | End of section with SKD points |
| Practice form (TPA-60, BUMN-T1 with a three-minute break between TKD and AKHLAK) | Full-length under time | Report with per-section accuracy, completion, pace and cause split |
| SKD-110 CAT and the untimed walkthrough | 110 items, 100 min, grid, flag, review-and-submit, auto-submit at zero | Report against the thresholds of the formation the member selects |
| "4 or 5?" drill (TKP, AKHLAK) | Only the two best options are shown; trains the second-best habit | Instant |
| Kraepelin trainer | Adjacent-digit sums, 30 s intervals, consistency = (max − min) ÷ mean, slope | Per-interval bars |
| AKHLAK mirror | Six paired statements; flags inconsistent self-descriptions | Instant |
| Focus loop | Re-serves the member's own misses | Instant |

Scoring is rule-based: TWK/TIU five points per correct and zero otherwise, TKP and AKHLAK the option weight 1 to 5, everything else one point. The report splits every miss into a cause (knowledge, pace, judgement-second-best, judgement-trap) from accuracy, time versus target and the weight chosen. The recommendation rule reads the weakness map: no attempts → diagnostic; a red sub-type → its drill; amber with slow pace → a timed set; all green → the next form in the member's track. It prints the reason next to the set it proposes.

## 5 · Lessons and assessments

Module 7 (eight lessons, ~395 min) keeps its original seven sections per lesson and adds a router section in 7.1, extra drills in 7.2 and 7.3, the two new lessons, the AKHLAK/BerAKHLAK section in 7.5, CAT pacing and the guessing rule in 7.7, and a Module 12 track choice in the 7.8 case; every lesson launches a Lab preset. Module 12 (nineteen lessons, ~995 min) follows Understand → Learn → Practise → Review → Improve inside each lesson and across each track; 12.19 is a full case study (Raka's ten-week campaign) in the same format as the other Pack cases. The module assessment bank gained four items for Module 7 (now 16, ~18 min) and a new key 12 (30 items, ~30 min, TPA 10 / BUMN 8 / SKD 12, plus a written reflection). Decks: Module 7 has eight decks (two new), Module 12 nineteen; all 214 Pack slides are authored, none derived.

## 6 · QA rules for the Lab

- Run `node scripts/testlab/build.js` after any bank change; it fails on duplicate ids or stems, wrong option counts, answers out of range, weight sets that are not a permutation of 1 to 5, missing `pola`/`langkah`, figural items without assets and any em dash.
- Never add an item without the practice label; never describe an item as official, "asli", leaked or endorsed; never name an institution's interface as the thing being imitated.
- A ranked key (TKP, AKHLAK) ships as draft until two further reviewers agree; `review_panel` stays on the item until then.
- Change a number only in `config.js`, with the source and a new `verified_on`; the Lab, the lessons and the reports read it from there.
- Before each recruitment cycle, work through V1 to V4 and V8 above and bump `version`.
- The Playwright suite in the session scratchpad (`tl_test.js`) covers: clean load, promo counters, Lab home, instant-feedback drill, timed figural, SKD-110 submit and threshold report, BUMN-T1 part 1, Kraepelin, mirror, plan, error log, config, all 27 lessons with their tool panel, the 7.4 launch into the Lab, the `?tool=testlab` deep link in Indonesian and phone width (390 px) without horizontal overflow.

## 9 · Tracks, new content and full explanations (December 2026)

The Lab now opens on a **catalogue of tracks** (`prototype/products/the-pack/js/pack-testlab-plus.js`, loaded when the Lab opens; the dashboard above is one click away as "Progress & tools"). Nineteen tracks in seven categories: CPNS (SKD full simulation, TWK, TIU, TKP, SKB), management trainee (Personality, Work Interest and Work Culture Discovery; verbal, numerical, logical and abstract reasoning; industry packs for banking, FMCG, conglomerates, energy & automotive, technology), internship, central-bank graduate programmes (PCPM), financial-regulator graduate programmes (PCAM, formerly PCS), BUMN joint recruitment and psychotests. Each track page says what the assessment is publicly described as containing, with the format notice, and starts each part with the existing engine.

**New content** (`prototype/data/pack/testlab-plus.js`, checked by `scripts/testlab/check-plus.js`, which is part of the integrity check): 50 items (30 industry: 20 data interpretation on fictional exhibits, 10 situational judgement; 8 central banking; 6 financial regulation; 6 SKB primer) and three self-discovery inventories (30 + 30 + 24 statements, Likert 1 to 5, reversed statements for a consistency reading). Every option of every new item has its own reason. The checker recomputes all 19 sums from the exhibit figures.

**Full explanations for every item**: why the key is right, why the chosen option is wrong, the method and the concept. For new items the reasons are authored; for the 813 bank items they are derived from the ranking ladder (TKP, AKHLAK), from the numbers (off by one, decimal place, sign, a value from the stem, a different series pattern) and from the item's trap tags, with a concept note per sub-type.

**Past questions.** The brief asked for previous-year questions "where available and appropriately sourced". Official and past papers are not published for reuse and leaked papers are neither lawful nor reliable, so none are included; the Lab says so on its home screen.

| # | Value | Status | What validation looks like |
|---|---|---|---|
| V12 | PCPM and PCAM stage descriptions on the track pages | Publicly reported stages, worded as "publicly described as"; **verify each cycle** | Read the institution's recruitment announcement |
| V13 | Facts in the knowledge sets (QRIS 2019; LPS deposit guarantee; OJK under UU 21/2011 and UU 4/2023; LAPS SJK; UU 25/2009; UU 20/2023; BerAKHLAK; Perpres 95/2018; UU 20/2001 Pasal 12B/12C; UU 27/2022) | Each item carries a `verify` note | Check each against the official site or JDIH |
| V14 | Inventory scales and interpretations | Metanoia self-discovery inventories, labelled as not validated psychometric tests | None as an external claim; a psychologist's review is welcome before any wider claim |

## 10 · The CPNS 2026 cycle, a second TKP set and fresh-first drawing (22 December 2026)

**What was read.** A shared reference folder of 342 files ("CPNS Source Kit"), a third-party compilation. It holds two different kinds of material, and they were treated differently:

- **Official 2026 documents**: the BKN schedule letter No. 7758/B-KS.04.01/SD/K/2026 of 24 November 2026, and the selection announcements of 24 central agencies, which quote KepmenPAN-RB No. 674 Tahun 2026. These are the source of the settings and dates below.
- **Commercial e-books, scanned books and question sets from other publishers.** Read for the range of topics and situations only, under the rule in section 2. No question, passage, option, key or explanation from them is in the bank. Most of them predate the 2021 format (the TKP books use the older aspect list); the Lab keeps the current six TKP dimensions.

**Settings (`scripts/testlab/config.js`, version 2026.12).** V1 to V3 above record what was read and what is still carried from 2024. The report's selector is now "Requirement type" with three entries (general, disabilities, Papua); a stored choice that no longer exists falls back to general. Twenty-two sentences in the Module 12 lessons and decks that quoted the 2024 decree, cumlaude or Kalimantan were changed in `prototype/data/lms/the-pack.js`, which is the source of truth for lesson text; the older authoring files under `scripts/testlab/content/` and `scripts/pack-decks/decks/m12.txt` were given the same wording so they cannot bring the 2024 values back.

**The cycle object.** `config.cycle` holds the cycle id, the SKD test window (2 to 21 February 2027), eleven dated stages from registration to final results, three rules worth knowing (score reuse from 2024 under conditions, the 40:60 weighting, the ×3 invitation), four official links and the source line. Everything on the screen below is read from it, so the next cycle is a config edit.

**The CPNS 2026 screen** (`paintCycle` in `pack-testlab.js`; opened from a card on the Lab home, the classic dashboard tile, or `?tool=testlab&mode=cycle`):

- a countdown to the test window, with one button that sets it as the member's exam date (no reminder e-mail is switched on);
- **Build my plan**: a dated plan from today to the first test day, written into the existing plan tracker (`tl_plan`, sessions tagged `gen: "cpns-2026"`). It starts with a diagnostic, runs drills until the first full week, alternates build and timed weeks, and ends with two full simulations, a focus session and a no-timer walkthrough in the last week. Rebuilding replaces only the generated sessions that are not done; sessions the member added stay;
- the pass marks per requirement type, the format, the rules, the source and what was not checked;
- the timeline, with the current and next stage marked and past stages dimmed;
- the official links (SSCASN, the help desk, the BKN CAT simulation, BKN).

When the cycle's last date has passed the card and the tile disappear by themselves.

**Second TKP set.** 36 new ranked scenarios (`PP2`, `JK2`, `SB2`, `TIK2`, `PR2`, `AR2` in `scripts/testlab/bank/tkp.js`), written by the content team on situations the first set does not cover: a service outside the office's remit, a dead queue system, a request to be served first, priority service, backdating a document, an outside AI service and citizens' data, an unknown participant in an online meeting, a paid speaking invitation from an applicant, "tidying" figures, a conflict of interest on a panel, a neighbourhood refusing a family, hate speech in a community group, and others. They ship as "Kunci penalaran Metanoia" drafts under V6 like the first set.

**Fresh-first drawing.** `sample()` in `pack-testlab-core.js` now draws items the member has never answered before it reaches back to answered ones (oldest first), while keeping the difficulty round-robin. With 90 TKP items a second full SKD form shares no TKP item with the first; the same rule gives every drill and timed set better coverage of the bank.

**Not built, on purpose.** Registration guidance (registration closed on 21 December 2026) and an SKB-by-agency reference. The agency announcements do describe each agency's SKB (CAT only, or CAT plus other tests), which becomes useful after the SKD results of 1 to 7 March 2027; it is recorded as a later item rather than built now.

| # | Value | Status | What validation looks like |
|---|---|---|---|
| V15 | The eleven dates in `config.cycle.dates` | Read from the BKN schedule letter of 24 November 2026; **BKN may change the schedule**, and each agency sets its own session dates | Re-read the BKN and agency announcements when a stage opens; edit `config.cycle` |
| V16 | SKD duration (100 minutes), points per item, section maxima and tie-break | Carried from the 2024 cycle; not restated in the 2026 documents read | Read the text of KepmenPAN-RB No. 674 Tahun 2026 and the current BKN CAT regulation |
| V17 | Score reuse from 2024 | Read from the announcements of KKP and BIN; the conditions differ in detail by agency | The member reads the announcement of the agency they applied to; the screen says so |
