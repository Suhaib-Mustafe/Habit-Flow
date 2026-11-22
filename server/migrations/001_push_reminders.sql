ALTER TABLE habits
  ADD COLUMN reminder_enabled BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE habits
SET reminder_enabled = reminder_time IS NOT NULL;

CREATE TABLE push_subscriptions AS
SELECT id AS user_id FROM users WHERE false;

ALTER TABLE push_subscriptions
  ALTER COLUMN user_id SET NOT NULL,
  ADD COLUMN endpoint TEXT NOT NULL,
  ADD COLUMN p256dh TEXT NOT NULL,
  ADD COLUMN auth TEXT NOT NULL,
  ADD COLUMN created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD CONSTRAINT push_subscriptions_user_fk
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  ADD CONSTRAINT push_subscriptions_endpoint_unique UNIQUE (endpoint);

CREATE INDEX push_subscriptions_user_id_idx ON push_subscriptions(user_id);

CREATE TABLE reminder_deliveries AS
SELECT id AS habit_id, CURRENT_DATE AS reminder_date FROM habits WHERE false;

ALTER TABLE reminder_deliveries
  ALTER COLUMN habit_id SET NOT NULL,
  ALTER COLUMN reminder_date SET NOT NULL,
  ADD COLUMN sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD CONSTRAINT reminder_deliveries_pkey PRIMARY KEY (habit_id, reminder_date),
  ADD CONSTRAINT reminder_deliveries_habit_fk
    FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE;
