# 25 · Tagged links, invitations and follow-ups

Five changes that make the platform sellable link by link (2026-12-13). They cost nothing to run: no new
service, no third-party script, one database migration (`migrations/0017_growth.sql`).

| Change | Where |
|---|---|
| Tagged links: visits, assessments, accounts and paid orders per link | `js/mt-events.js`, `functions/api/events.js`, `functions/api/growth/`, `server/lib/growth.js`, admin page › Tagged links |
| Pricing: the price per day, the saving, who is paid, the refund, what happens when a pass ends | `pricing.html` (`#livePasses`, `#passFacts`), `purchases.html` (order summary) |
| After payment: the first ten minutes, on the page and in the receipt | `purchases.html` (`first10`), `server/lib/billing.js` (`receipt`) |
| Follow-ups for people who finished the Career Map without a pass | `server/lib/lifecycle.js` (steps `lesson`, `offer`), `server/lib/mail.js`, admin page › Member e-mails |
| Invitations: a member's link gives a new member a free week | `server/lib/growth.js`, `purchases.html` (`#invite`), `register.html` (`#refNote`) |

## Tagged links

Add `?src=<tag>` to any page address, for example `/career-map-assessment?src=ig-ats-reel`. `utm_source`
(joined with `utm_campaign`) is read the same way. A tag is cleaned to lower-case letters, digits, `-` and
`_`, at most 40 characters. It names a link, never a person.

- **Browser** (`js/mt-events.js`): the tag is kept in `localStorage` (`mt-src`) for 30 days; a later tagged
  link replaces it. It is sent as `src` with every batch of events. Nothing is kept or sent when the visitor
  has Do-Not-Track on or declined analytics.
- **Events**: `events.src` holds the tag of the batch. Before migration 0017 the rows are written without it.
- **Account** (first touch): once the visitor is signed in, the browser calls `POST /api/growth/arrive { src }`
  once. The account keeps the tag only if it has none and is less than 7 days old (`users.src`).
- **Order** (last touch): the pay button sends `src` with `POST /api/billing/checkout`; the order keeps it
  (`orders.src`).
- **Report**: `GET /api/admin/sources?days=30` → per tag: visitors, Career Map starts and completions
  (distinct browsers), accounts, paid orders and revenue, plus one row for everything untagged. The admin
  page shows it under **Tagged links**, with a builder that makes the link for a page and a tag. The same
  call returns `second_week` (of the members who joined in the window that ended a week ago, how many were
  still using a product a week after joining) and `referrals`.
- The portal now loads `js/mt-events.js` like every other page, because it is the first page after sign-up:
  that is where the tag and an invitation are handed over.

The member's export shows the tag as `user.arrived_by`.

## Invitations

Every member with a confirmed address has one code (`referrals`, eight characters, shown as `XXXX-XXXX`).
The link is `/register?ref=XXXX-XXXX`; the Membership page shows it with a copy button and the number of
friends who joined, and the receipt e-mail carries it.

- A new member who arrives with a code gets **7 days of all access**, once. The browser keeps the code for
  14 days (`mt-ref`) and hands it over with `POST /api/growth/arrive { ref }` on the first page after sign-up.
- The week opens **when the new member's own address is confirmed**. If it is not yet, the invitation is
  recorded (`referral_uses` with no entitlement) and `completeReferral` opens it wherever an address becomes
  confirmed: the verification link, a password reset, a sign-in link.
- Rules: a new account only (its first 14 days), never the member's own code, one invitation per account, at
  most 25 friends per member, members only (not mentors or admins). The answers are listed above
  `claimReferral` in `server/lib/growth.js`.
- The week is an ordinary entitlement: plan `member`, product `all`, source `referral:<id>`. It ends by
  itself, sends no "pass ending" reminder, and is not counted as a paying member.
- Account deletion removes the member's code and the rows under it; a friend's week that already opened stays.

There is no reward for the inviter. Adding one (for example extra days when the friend buys) is a business
decision and a small change in `applyStatus`.

## Follow-ups after the Career Map

Two more messages in the daily run (`runLifecycle`), after the existing weakest-dimension mail:

| Step | When | To whom | Says |
|---|---|---|---|
| `lesson` | 5 to 8 days after the result | results with marketing consent, not unsubscribed, no paid pass and no sponsor | the free first lesson of the product for the weakest dimension (`?sample=1&src=mail-lesson`) |
| `offer` | 9 to 13 days after the result | the same people, while passes are on sale | the all-access pass for 90 days, its price and price per day, QRIS, no renewal, the 14-day refund (`/pricing?src=mail-offer`) |

- **Off by default.** The owner reads both messages in the admin page (Member e-mails) and turns them on
  there; `POST /api/admin/lifecycle/followup { on }`, stored in `site_settings` (`followup`), audited.
- Same rules as every lifecycle message: once per result, the shared daily cap, the one-click stop link.
  The newest result of an address speaks for it.
- The offer quotes the pass from the billing settings (`all-90`, else the first all-access pass on sale), so
  a price change in the admin page changes the mail.

## The price, and what a buyer wants to know

- `pricing.html`: under each price in the live table, "about Rp 2.767 a day" and, for the longer passes, the
  saving against the 30-day pass. Below the table, four facts: who is paid, the refund, what happens when a
  pass ends, where to ask.
- `purchases.html`: the same per-day figure on each pass and in the order summary; beside the pay button,
  the 14-day refund and who is paid.
- The site names the business as "Metanoia Labs", as the Terms do. A registered company name is not written
  anywhere on the site yet; when there is one, add it to the "Who you pay" fact and the Terms.

## After payment

- `purchases.html?order=<id>`, once paid: "Your first ten minutes" (three steps), a button to the product
  that was bought (the portal for all access) and "Invite a friend".
- The receipt e-mail carries the same three steps, the refund terms and the member's invitation link.

## Tests

`scripts/qa/growth.js` (50 checks, in `e2e.yml`): the tag on events, accounts and orders; the report; the
invitation in every answer, including the week that opens when the confirmation link is used; the export;
the follow-up switch, timing, consent and the buyer who is left alone.
