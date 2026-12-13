# 24 · The Trail: from learning to daily practice

*The Map's habit-building tool. Build note for the December 2026 round.*

---

## 1. Why it exists

The Map teaches well and changes little on its own: a member finishes a lesson knowing more, and a week
later does what they did before. The Personal Audit did not close that gap. It asked for fifteen minutes
of self-assessment and gave back a report of the member's own answers, with nothing to do the next
morning.

The Trail is the answer to "what do I do tomorrow?". It takes one idea from a lesson, makes it small
enough to repeat, hangs it on something the member already does every day, and counts the days it was
kept. The Personal Audit stays, as the Trail's starting point rather than a product of its own.

## 2. How it works

| Step | What the member does | Where |
|---|---|---|
| Baseline | Rates ten habit statements, one or two per module (the Personal Audit) | Baseline tab → the audit |
| Choose | Picks a practice: suggested from the lowest rating, from finished lessons, or from the library of 29 | Practices tab, or the panel at the end of a lesson |
| Design | Sets the cue ("After dinner, before I pick up my phone"), the small version, the days and a reminder time | The designer |
| Practise | Ticks **Done** or **Did the small version** each scheduled day; writes one line on what helped or got in the way | Today tab |
| Review | Once a week: sees the seven days, answers three questions, and decides for each practice to keep, shrink, grow or swap it | Review tab |
| Progress | Reads the counts: times practised, days on the trail, four-week consistency, each practice's stage, twelve weeks of squares, first rating against latest | Progress tab |

The rules are the lessons' own:

- **Three practices at most** (Lesson 2.4: two or three important blocks).
- **The small version counts** (Lesson 5.1: the protocol shrinks, never to zero).
- **Every practice hangs on a cue** (Lesson 2.2: a habit sticks when its cue gets a better routine).
- **A weekly review** (Lesson 1.2: progress you do not measure weekly will quietly stop).
- **Never miss twice**: when the last scheduled day was missed, today's card says so and points at the
  small version.

A practice moves through six stages by repetitions: Trailhead, First steps, Finding the path, Steady
pace, Well-worn trail, Second nature. The thresholds follow the schedule (daily: 7, 21, 45, 66; a few
days a week: 4, 10, 20, 30; weekly: 2, 4, 8, 12). At Second nature the member can mark it as
established, which frees a place for the next practice. The 66 comes from Lally et al. (2010), where
the median time for a daily action to feel automatic was 66 days, with a range of 18 to 254; the tool
quotes that range and calls the stages markers, not promises.

## 3. Where it shows up

- **The Map home**: the card that used to promote the audit now shows today's practices and how many
  are kept, with one button into the tool.
- **Inside every lesson with a practice**: a "Put it into practice" panel after the key takeaways names
  the practice that lesson trains and puts it on the member's trail in one tap. Closing the tool
  returns to the lesson.
- **The Personal Audit**: ten statements instead of six (every module now has one), each day's ratings
  kept so a later rating is shown next to the first, and a hand-off from the report to the Trail.
- **The Compass**: a Trail practice is an entry in the habit tracker The Compass already has, so it
  appears there, counts in its habit figures, and is included in its morning reminder. The Compass
  resources list links to the Trail.
- **A calendar file** per practice: a repeating entry on the scheduled days at the reminder time, built
  in the browser.

## 4. Files

| File | Role |
|---|---|
| `prototype/data/map/trail.js` | The practice library (`window.MT_TRAIL_DATA`): 29 practices, bilingual |
| `prototype/products/the-map/js/map-trail.js` | The tool, on the shared tool shell. Loaded on demand |
| `prototype/products/the-map/js/map-trail-boot.js` | Always loaded, small: launchers, the home card, the lesson panel, the deep link |
| `prototype/products/the-map/trail.css` | Styles for the tool, the home card and the lesson panel |
| `prototype/products/the-map/js/map-audit.js` | The Personal Audit: the baseline |
| `prototype/js/lms-player.js` | Raises `mt:lms-lesson` after the takeaways, so a product can add its own panel |

Launch points: `[data-map-trail="today|practices|review|progress|baseline"]`, the lesson player's
`mt:launch-tool` with `tool: 'trail'`, `window.MT_MAP_TRAIL.open(mode, { practice, lesson })`, and the
address `/products/the-map/?tool=trail[&mode=…][&practice=<key>]`.

### Adding or changing a practice

A data edit in `data/map/trail.js`. Each entry carries the lesson it comes from, the principle in one
sentence, the action, the small version, a suggested cue, the sign that it is working, its default days,
reminder time and length, and the baseline statement it trains (`base`, a key from `HABITS` in
`map-audit.js`, or `null`). Nothing in the tool depends on the number or order of entries. Keep `key`
stable: members' practices refer to it.

## 5. Storage

Everything is written to the browser and mirrored to the account of a signed-in member by
`js/mt-progress.js`, like every other tool.

| Key | Holds |
|---|---|
| `compass_habits` | The practices and their ticks, in the format The Compass habit tracker uses. Trail entries add `src: 'map'`, `key: 'map:<practice>'`, `lesson`, `mins`, and `cue` / `tiny` / `act` only where the member changed the library's wording (otherwise the text follows the page language). A tick is `log['YYYY-MM-DD'] = 2` (done) or `1` (small version); The Compass writes `true`, read as done |
| `mt_map_trail` | `started`, `notes` (one line a day, kept 100 days), `reviews` (26 kept), `done` (practices established or paused, with their ticks so they can be picked up again) |
| `mt_map_audit` | The baseline. `hist` holds one entry per day rated (the first is always kept), `ratedAt` the last rating |

Days are the member's own calendar days. The Compass habit tracker used UTC days; it now uses local
days too, so a tick at six in the morning in Jakarta lands on the right day in both products and in the
morning reminder.

## 6. Honesty positions

- Every figure is a count of the member's own ticks. Nothing is estimated, predicted or compared with
  other people.
- The baseline is self-rated and says so. It is not a psychometric instrument.
- The habit-formation figure is quoted with its range and its source.
- The copy says where the data lives: on the device, and with the account when signed in. The audit's
  earlier wording ("stored only in this browser") was not true for a signed-in member and is corrected.
- No AI is called. Suggestions are rules: lowest baseline rating, then finished lessons, then four
  practices that suit a first week.

## 7. Cost

None. No new service, no new server route, no new table. Reminders reuse the calendar file and the
existing morning push of The Compass.

## 8. Tests

`scripts/qa/member.js` puts a practice on the trail through the deep link, ticks it, reads the home
card, and checks that the practice and `mt_map_trail` reach the account and a second device.

## 9. Not in this round

- A reminder at the practice's own time on the phone. The morning push names the day's practices; a push
  at 22:30 for a 22:30 practice would need a per-minute schedule on the server.
- A mentor's view of a member's trail (today the member copies a text summary).
- Practices for The Pack, The Rope and The Route. The tool and the library format are product-neutral;
  only the library is The Map's.
