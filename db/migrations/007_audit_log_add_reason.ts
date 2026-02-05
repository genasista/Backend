import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.raw(`
    -- SCRUM-20: add explicit "reason" (why) and "path" for traceability
    ALTER TABLE app.audit_log
      ADD COLUMN IF NOT EXISTS reason TEXT,
      ADD COLUMN IF NOT EXISTS path   TEXT;

    -- Helpful indexes for filters and common queries
    CREATE INDEX IF NOT EXISTS idx_audit_user      ON app.audit_log (actor_sub, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_audit_action    ON app.audit_log (action, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_audit_resource  ON app.audit_log (resource, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_audit_corr      ON app.audit_log (correlation_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_audit_reason    ON app.audit_log (reason, created_at DESC);
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`
    -- Drop only objects created by this migration
    DROP INDEX IF EXISTS idx_audit_reason;
    DROP INDEX IF EXISTS idx_audit_corr;
    DROP INDEX IF EXISTS idx_audit_user;
    DROP INDEX IF EXISTS idx_audit_action;
    -- (We leave idx_audit_resource and idx_audit_created from 006 in place)

    ALTER TABLE app.audit_log
      DROP COLUMN IF EXISTS path,
      DROP COLUMN IF EXISTS reason;
  `);
}