import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.raw(`CREATE SCHEMA IF NOT EXISTS app;`);

  // Connections table (mock connector instances)
  await knex.raw(`
    CREATE TABLE IF NOT EXISTS app.connections (
      id            TEXT PRIMARY KEY,
      name          TEXT        NOT NULL UNIQUE,
      enabled       BOOLEAN     NOT NULL DEFAULT TRUE,
      last_seen     TIMESTAMPTZ,
      config        JSONB       NOT NULL DEFAULT '{}'::jsonb,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    -- updated_at trigger
    CREATE OR REPLACE FUNCTION app.set_updated_at()
    RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      NEW.updated_at := now();
      RETURN NEW;
    END$$;

    DROP TRIGGER IF EXISTS trg_connections_updated_at ON app.connections;
    CREATE TRIGGER trg_connections_updated_at
    BEFORE UPDATE ON app.connections
    FOR EACH ROW EXECUTE FUNCTION app.set_updated_at();

    CREATE INDEX IF NOT EXISTS idx_connections_enabled ON app.connections (enabled);
    CREATE INDEX IF NOT EXISTS idx_connections_seen ON app.connections (last_seen DESC);
  `);

  // Audit log for admin actions
  await knex.raw(`
    CREATE TABLE IF NOT EXISTS app.audit_log (
      id             TEXT PRIMARY KEY,
      actor_sub      TEXT,
      actor_roles    TEXT[],
      action         TEXT        NOT NULL,
      resource       TEXT        NOT NULL,
      resource_id    TEXT,
      details        JSONB,
      correlation_id TEXT,
      created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_audit_created ON app.audit_log (created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_audit_resource ON app.audit_log (resource, created_at DESC);
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`DROP TABLE IF EXISTS app.audit_log;`);
  await knex.raw(`DROP TABLE IF EXISTS app.connections;`);
}
