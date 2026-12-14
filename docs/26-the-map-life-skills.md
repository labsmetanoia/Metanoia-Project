# 26 · The Map: life-skills review and the two modules it added

Date: 2026-12-13. A review of The Map's curriculum against a ten-skill "basic skills in life" framework
(communication, time management, problem solving, decision making, self-discipline, financial literacy,
emotional control, adaptability, critical thinking, continuous learning), and the two modules built to
close the gaps it found.

## 1. What was reviewed

Modules 1 to 5 (23 core lessons) and the bonus Module 6 (13 lessons), read lesson by lesson: overview,
objectives, deck, reading sections, exhibits, drills, checks, tools and takeaways. A skill counts as
**covered** when at least one lesson teaches it as its main subject with a method, practice and a check;
**partly covered** when it is taught inside a lesson about something else, or only for one situation;
**missing** when no lesson teaches it.

## 2. Findings

| # | Skill | Before | Where it is taught | What was missing |
|---|---|---|---|---|
| 1 | Communication | Covered | Module 4 (4.1 to 4.4); 5.3 relationships; 5.4 listening and disagreeing | Nothing material |
| 2 | Time management | Covered | 2.4 important and urgent, the weekly preview, the graceful no; 5.7 calendar, focus blocks, weekly review; 1.2 time budget | Following through on the plan (now 7.4) |
| 3 | Problem solving | Covered | Module 3 (3.1 to 3.3) and the case in 3.4 | Nothing material |
| 4 | Decision making | Partly | 3.3 pros and cons, weighted criteria, three checks before committing | Sizing a decision, deciding with incomplete information, ties, recording a decision, judging process and outcome, standing by it |
| 5 | Self-discipline | Partly | 2.2 one habit slide (cue, routine, reward); 5.2 committed action; 5.7 focus blocks; The Trail tool | No lesson on consistency itself: starting, deciding in advance, friction, putting things off, recovering from a miss |
| 6 | Financial literacy | Missing | None | All of it: income, a plan, saving, compounding, debt, scams |
| 7 | Emotional control | Covered | 5.2 (stressor and stress, the cool-down, the six-step flexibility sequence, the ten-second reset, defusion); 5.1 emotional flexibility; 5.4 "when it gets heated" | Nothing material; it is spread over three lessons |
| 8 | Adaptability | Covered | 1.1 adaptability and resilience; 5.5 reactions to change | Nothing material |
| 9 | Critical thinking | Partly | 3.2 hypothesis and analysis plan; 3.3 challenge your thinking; 5.6 CEK-5 for AI output | Evaluating everyday claims and sources; evidence strength; cause and coincidence; the thinker's own biases |
| 10 | Continuous learning | Covered | 1.2 learning intention; 2.2 learning habit; 5.5 the learning loop and public evidence | Nothing material |

Six skills were covered, three partly covered, one missing.

## 3. What was added

Two core modules, seven lessons, about 230 minutes. They were first published as Modules 7 and 8, after the
bonus module. On 13 December 2026 the order changed to the one below, and the bonus module, Virtual Job
Simulations and Career Preparation, moved from 6 to 8 (section 6 describes how saved progress followed).

| Module | Title | Lessons | Was |
|---|---|---|---|
| 6 | Judgement and Self-Discipline | 6.1 to 6.4 | 7 |
| 7 | Money Skills for Your First Income | 7.1 to 7.3 | 8 |
| 8 | Virtual Job Simulations and Career Preparation (bonus, opens in any order) | 8.1 to 8.13 | 6 |

### Module 6 · Judgement and Self-Discipline

| Lesson | Skill it closes | Learning objectives (short) | What the learner leaves with |
|---|---|---|---|
| 6.1 Critical Thinking: Claims, Reasons and Evidence | Critical thinking | Separate claim, reason, evidence and assumption; place evidence on a ladder; offer rival explanations; check a source in two minutes | Three questions for any claim; the two-minute source check |
| 6.2 Thinking Traps: Where Your Own Judgement Slips | Critical thinking | Know when fast judgement fails; recognise six traps by their sentence; use the base rate and the "start today?" test; run a pre-mortem | Six sentences and six questions; a ten-minute pre-mortem |
| 6.3 Decisions You Can Stand By | Decision making | Size a decision by how hard it is to undo; set a decision date; break ties with values and the regret test; record and review by process | A five-line decision record; a script for asking for time |
| 6.4 Self-Discipline: Following Through When You Don't Feel Like It | Self-discipline | Explain why waiting for motivation fails; write an if-then plan and a two-minute start; move friction; restart after a miss | A follow-through plan; the restart rule |

### Module 7 · Money Skills for Your First Income

| Lesson | Skill it closes | Learning objectives (short) | What the learner leaves with |
|---|---|---|---|
| 7.1 Know Your Numbers: Income, Spending and a Plan That Holds | Financial literacy (spend wisely) | Tell gross from take-home pay; record two weeks; build a four-part plan with saving on payday; use three spending tests | A four-part monthly plan; a ten-minute payday routine |
| 7.2 Save First: A Safety Net, Goals and Money That Grows | Financial literacy (save) | Size an emergency fund; match money to time; show what inflation and compounding do; apply four rules before any product | A savings ladder; a five-point check before money goes anywhere |
| 7.3 Borrow Carefully: Debt, Paylater and Scams | Financial literacy (avoid debt) | Work out the total repaid; test a debt with three questions and a ceiling; order repayments; name five signs of a scam | The real price of an offer; debts on one page; the five signs |

Module 7 teaches principles and arithmetic with one worked example (Tari's first job). It names kinds of
product, never a product, carries an "education, not advice" note in 7.2 and 7.3, and marks what is specific
to Indonesia (PPh 21, BPJS, THR, OJK, LPS, SLIK) without quoting rates that change.

## 4. Standards kept

Each new lesson has the same parts as the Module 5 lessons, in both languages:

- a six-slide Read-first deck (plain slides and the composed deck), on the module's photograph
- an original collage film in English and Indonesian with subtitles and a script (`scripts/films/collage`)
- four reading sections with a table or bullets, one exhibit (ladder, flow, timeline or matrix)
- a weak and strong comparison, an "in focus" scenario, three drills with debriefs, common mistakes, a glossary
- four knowledge checks with explanations, a resource kit (cards, worksheets, checklists), takeaways
- one practice in The Trail, so the lesson ends in a daily action

Each module has an assessment in the module bank (12 and 9 questions, each with a worked explanation, and a
written reflection) and its rows on the product page. Indonesian text follows
`prototype/data/lms/EDITORIAL-ID.md`: written as an original, with Indonesian names, rupiah and settings.

## 5. How it is built

| Path | What it is |
|---|---|
| `scripts/lessons/life-skills/6-1.js` … `7-3.js` | One lesson each, in the registry's own shape |
| `scripts/lessons/life-skills/modules.js` | Module titles, overviews, outcomes, photographs |
| `scripts/lessons/life-skills/assess.js` | The two module assessments |
| `scripts/lessons/life-skills/apply.js` | Writes modules 6 and 7 into `prototype/data/lms/the-map.js`, the assessments into `prototype/data/assess/the-map.js`, and one row per film file into the asset licence manifest; replaces them whole each run. It also moves the right answer of each knowledge check to a set position, so it is not always the second option |
| `scripts/lessons/life-skills/page.js` | Writes the syllabus cards, lesson rows, assessment cards, Grades rows and counts into `prototype/products/the-map/index.html` between `life-skills:` markers, where the page places them: after Module 5 and before the bonus Module 8, whose markup is written by hand |
| `scripts/films/collage/specs/the-map-6-*.json`, `the-map-7-*.json` | The seven film scripts |
| `prototype/data/map/trail.js` | Seven new practices (36 in all) |

To change a lesson: edit its file, run `apply.js` (and `page.js` if a title, length or the assessment changed),
then `python3 scripts/build-site.py`. To change a film: edit its spec, run
`node scripts/films/collage/render.js <spec>`, then `apply.js` so the manifest rows carry the new sizes.
Step 21 of `scripts/integrity-check.sh` runs both scripts with `--check` and fails when the registry, the
assessments, the film rows or the page have drifted from this folder.

Elsewhere: `js/lms-player.js` no longer lets the bonus module gate a later core lesson; the Compass and the
portal count eight modules for The Map; the product page, the sign-in page and the status board quote 8
modules and 43 lessons. The page budget for The Map in `scripts/budgets.json` rose from 230 to 245 KB of HTML
and from 1,290 to 1,330 KB of scripts: the page carries two more modules' rows and the assessment bank loads
with it.

## 6. Consequences to know about

- **Certificate.** The certificate of completion asks for every core lesson: 30 now (23 before). Certificates
  already issued stay as they are.
- **Compass.** The Map's share of the learning score is now counted over eight modules, so a member who had
  finished all six sees that share fall from full to six eighths until the new modules are done.
- **Order.** Core lessons open in sequence, Modules 1 to 7: 6.1 opens when 5.8 is done. Module 8, the bonus
  module, opens in any order and does not hold back a later lesson.
- **The new order (13 December 2026).** Saved progress follows the lesson, not the number. A member's lesson
  record and module assessment scores carry a mark, `"_order": 2`, inside the same stored value as the
  numbers; a value without it is in the old order and is read through the new one by the lesson player,
  `js/lms-assign.js`, The Trail and `server/lib/map-order.js` (certificates, the member profile, the admin
  content report). Because the mark travels in the same value, a record and its mark always sync together, and
  a renumbered record is never swapped a second time. Kit ticks and slide and film positions move once, after
  the browser's first sync with the account, behind the flag `mt-lms:the-map:order-2`. A practice on The
  Trail takes its lesson number from the library, so practices adopted under the old numbers point at the
  right lesson. The films of Modules 6 and 7 were rendered again with their new numbers (`map-6-*`, `map-7-*`).
  Links on other pages (The Range tracks, The Personal Audit's direction rule, the early-professional page,
  the Mind Palace) name Module 8 for the simulations.
- **The baseline (Personal Audit)** keeps its ten statements. The new practices are not tied to a baseline
  statement; adding statements would change members' recorded ratings, so that is left as a separate decision.

## 7. Further opportunities, not built

1. **A case assignment for Module 6** in the style of 3.4 and 5.8: one decision under pressure, worked through
   claim, trap, record and follow-through.
2. **A money tool**: the four-part plan and the savings ladder as an interactive worksheet saved with the
   account, like the plan tool in Module 5.
3. **Emotional control as one page**: the skill is covered, but across 5.1, 5.2 and 5.4. A short "start here"
   card on the Module 5 page would make it easier to find.
4. **Estimating time**: how long tasks really take, buffers and deadlines. It is touched in 6.2 (the planning
   trap) and could be a short lesson in Module 2.
5. **Three baseline statements** for evidence, follow-through and money, if the Personal Audit is to cover the
   new modules.
6. **Employment basics for a first job**: reading a contract, probation, notice, basic rights. Close to money
   skills and often asked by fresh graduates; it needs country-specific review before it is written.
