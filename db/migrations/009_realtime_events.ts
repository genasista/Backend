import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.raw(`
    CREATE TABLE IF NOT EXISTS app.realtime_events (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      ts TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      correlation_id TEXT,
      data JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_realtime_events_ts ON app.realtime_events (ts DESC);
    CREATE INDEX IF NOT EXISTS idx_realtime_events_type ON app.realtime_events (type);
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`
    DROP INDEX IF EXISTS idx_realtime_events_type;
    DROP INDEX IF EXISTS idx_realtime_events_ts;
    DROP TABLE IF EXISTS app.realtime_events;
  `);
}