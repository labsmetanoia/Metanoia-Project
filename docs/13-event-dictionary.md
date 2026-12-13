# 13 · Event dictionary

First-party product events accepted by `POST /api/events` and sent through `MT.track(name, props)` (`prototype/js/mt-events.js`). Names are `area.object.action`, lower-case, underscores inside parts. Unknown names are accepted by the API but excluded from aggregates until they are listed here.

**Never put a name, e-mail, free text or identifier in `props`.** The subject is already a keyed hash; props describe the product state, not the person.

| Event | Required props | Optional props | Emitted by |
|---|---|---|---|
| `assessment.career_map.assessment_started` | — | — | Career Map |
| `assessment.career_map.question_answered` | `question`, `answer` (index) | — | Career Map |
| `assessment.career_map.section_completed` | `section` | — | Career Map |
| `assessment.career_map.assessment_completed` | `total_score`, `band` | `direction`, `status`, five dimension scores | Career Map |
| `assessment.career_map.submitted` | `scores` `{ total, band, dims[5] }` | `target_fn`, `status` | Career Map (also written to `assessments`) |
| `assessment.career_map.report_viewed` | — | — | Career Map |
| `assessment.career_map.pdf_downloaded` | — | — | Career Map |
| `assessment.career_map.result_shared` | `platform` | — | Career Map |
| `assessment.career_map.email_submitted` | `has_linkedin` | — | Career Map |
| `assessment.career_map.account_cta_clicked` | `placement` | — | Career Map |
| `lms.lesson.opened` | `pillar` (product slug), `lesson`, `module` | `sample` (1 for a guest on the sample lesson) | LMS player (`js/lms-player.js`), once each time a lesson is shown |
| `lms.lesson.completed` | `pillar`, `lesson` | `sample` | LMS player, when the member marks a lesson complete |
| `lms.module.completed` | `pillar`, `module` | — | not emitted; module completion is derived from lesson completion |
| `lms.check.answered` | `pillar`, `lesson`, `q` (question number in the lesson, from 1), `correct` | `sample` | LMS player, on each answer to a knowledge-check question. Reports use a member's first answer per question |
| `lms.sample.join_clicked` | `pillar` | `sample` | sample lesson (`js/lms-extras.js`): a click on "Create a free account" in the sample bar or its dialog |
| `lms.sample.converted` | `pillar` | — | LMS player: the first lesson a signed-in member opens in a browser that read a sample lesson before. Reported once |
| `rope.simulation.started` | `persona`, `mode` | — | The Rope (to wire) |
| `rope.simulation.finished` | `persona`, `mode`, `questions`, `minutes` | `score` | The Rope (to wire) |
| `range.company.viewed` | `id` (company slug) | `industry`, `geo` | The Range (to wire) |
| `range.role.viewed` | `id` (opportunity id) | `fn`, `industry` | The Range (to wire) |
| `auth.account.registered` | `audience` | — | server-side (future) |
| `site.script.error` | `msg` (≤300), `src` (script path), `line`, `col`, `stack` (≤600, origin stripped), `vw` | — | every page (`mt-errors.js`): an uncaught error or unhandled rejection; at most five per page view, each message once; not sent when analytics is declined. Read in the admin page under Script errors and counted in the owner's weekly summary |
| `site.page.viewed` | `lang`, `referrer` (hostname or `direct`) | — | every page, once per load (`mt-events.js`; the page path is already on the event) |
| `lead.form.submitted` | `kind` (`mentor`, `enterprise`, `newsletter`, `waitlist`, `results`) | — | the form's success path, after the server stored the lead |

Link tags: when the visitor arrived by a tagged link (`?src=<tag>`, docs/25-growth.md), every batch carries `src` and the server stores it in `events.src`. A tag names a link, never a person, and is neither kept nor sent when analytics is declined.

Batching: up to 50 events per request; the client flushes every 4 s, on 20 queued events, and on page hide via `sendBeacon`. Do-Not-Track and `localStorage mt-consent-analytics = "0"` disable both first-party events and the Cloudflare Web Analytics beacon (`data/analytics.js` `cfToken`). `js/mob-footer.js` loads `data/analytics.js` and `js/mt-events.js` on every page once it is idle.

Retention: raw events 13 months (deleted by `workers/aggregate`); aggregates indefinitely (`agg_daily`, k ≥ 20).
