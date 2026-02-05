import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.raw(`
    -- Ensure table exists (no-op if it already does)
    CREATE TABLE IF NOT EXISTS app.usage_daily (
      day        DATE        NOT NULL,
      school_id  TEXT        NOT NULL DEFAULT 'unknown',
      requests   INTEGER     NOT NULL DEFAULT 0,
      PRIMARY KEY (day, school_id)
    );

    -- Backfill + enforce constraints
    UPDATE app.usage_daily SET school_id = 'unknown' WHERE school_id IS NULL;
    ALTER TABLE app.usage_daily ALTER COLUMN school_id SET DEFAULT 'unknown';
    ALTER TABLE app.usage_daily ALTER COLUMN school_id SET NOT NULL;

    -- Indexes
    CREATE INDEX IF NOT EXISTS idx_usage_daily_day ON app.usage_daily (day);
    CREATE INDEX IF NOT EXISTS idx_usage_daily_school_day ON app.usage_daily (school_id, day);

    -- Optional: if you won’t use raw request logging anymore, drop it here
    -- DROP TABLE IF EXISTS app.request_log;
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`
    DROP INDEX IF EXISTS idx_usage_daily_school_day;
    DROP INDEX IF EXISTS idx_usage_daily_day;
    DROP TABLE IF EXISTS app.usage_daily;

    -- Optional: recreate request_log if you dropped it in up()
    -- CREATE TABLE app.request_log (...);
  `);
}
