-- 0015: paid membership (server/lib/billing.js; docs/14 "Paid membership").
--
-- orders          one row per checkout: who, which pass, how much, and what became of it. The id is also the
--                 order id given to the payment provider. When a payment is confirmed the pass it bought is
--                 written to `entitlements` (source order:<id>) and linked here, so a refund can withdraw
--                 exactly that pass. user_id has no cascade: when an account is deleted the row stays for
--                 the books with user_id set to NULL (amount and dates only, no personal data).
-- payment_events  every notification the provider sent and every status the site read back, as received.
--                 The audit trail for "why is this order paid", and for a dispute.
--
-- Prices, the checkout switch and the launch date are one row in site_settings (key 'billing', migration 0009).
-- Safe to run on a live database: both tables are new.

CREATE TABLE IF NOT EXISTS orders (
  id              TEXT PRIMARY KEY,
  user_id         TEXT,
  plan_id         TEXT NOT NULL,                  -- all-30 | the-map-90 | …
  product         TEXT NOT NULL,                  -- all | the-map | the-pack | the-rope | the-route | the-compass
  days            INTEGER NOT NULL,
  amount          INTEGER NOT NULL,               -- whole rupiah
  currency        TEXT NOT NULL DEFAULT 'IDR',
  status          TEXT NOT NULL DEFAULT 'pending', -- pending | paid | expired | failed | refunded
  provider        TEXT NOT NULL,                  -- midtrans | manual
  provider_ref    TEXT,                           -- the provider's transaction id
  method          TEXT,                           -- qris | gopay | bank_transfer | …
  pay_url         TEXT,                           -- the provider's payment page for this order
  entitlement_id  TEXT,
  note            TEXT,
  created_at      TEXT NOT NULL,
  expires_at      TEXT NOT NULL,                  -- end of the payment window
  paid_at         TEXT,
  updated_at      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS orders_user ON orders(user_id, created_at);
CREATE INDEX IF NOT EXISTS orders_status ON orders(status, created_at);

CREATE TABLE IF NOT EXISTS payment_events (
  id          TEXT PRIMARY KEY,
  order_id    TEXT NOT NULL,
  provider    TEXT NOT NULL,
  kind        TEXT NOT NULL,                      -- notification | status | manual | fake
  status      TEXT,                               -- the provider's transaction status, as sent
  verified    INTEGER NOT NULL DEFAULT 0,         -- 1 = the signature matched (notifications) or the site asked the provider itself
  body        TEXT,
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS payment_events_order ON payment_events(order_id, created_at);
