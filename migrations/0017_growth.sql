-- 0017: tagged links and referral codes (server/lib/growth.js; docs/25-growth.md).
--
-- A tagged link is any page address with ?src=<tag> (for example /career-map-assessment?src=ig-ats-reel).
-- The browser keeps the tag for 30 days and sends it with its events; an account takes the tag it arrived
-- with, and an order takes the tag in the browser when it was made. The admin page then shows visits,
-- assessments, accounts and paid orders per tag. A tag is a campaign label, never a person.
--
-- referrals       one code per member, made the first time the member asks for it
-- referral_uses   one row per new member who joined with a code; the free week it gave is linked, so it can
--                 be withdrawn. user_id is unique: a member can be invited once.
--
-- Safe to run on a live database: three nullable columns and two new tables.

ALTER TABLE events ADD COLUMN src TEXT;
ALTER TABLE users  ADD COLUMN src TEXT;
ALTER TABLE orders ADD COLUMN src TEXT;
CREATE INDEX IF NOT EXISTS events_src_ts ON events(src, ts) WHERE src IS NOT NULL;

CREATE TABLE IF NOT EXISTS referrals (
  id          TEXT PRIMARY KEY,
  code        TEXT NOT NULL UNIQUE,               -- eight characters, compared without dashes, upper case
  user_id     TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS referral_uses (
  id              TEXT PRIMARY KEY,
  referral_id     TEXT NOT NULL REFERENCES referrals(id) ON DELETE CASCADE,
  user_id         TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  entitlement_id  TEXT,
  created_at      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS referral_uses_ref ON referral_uses(referral_id);
