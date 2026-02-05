import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.raw(`
    -- Add new status values for AI workflow
    ALTER TYPE app.submission_status ADD VALUE IF NOT EXISTS 'ai_analyzed';
    ALTER TYPE app.submission_status ADD VALUE IF NOT EXISTS 'pending_approval';
    ALTER TYPE app.submission_status ADD VALUE IF NOT EXISTS 'approved';
    ALTER TYPE app.submission_status ADD VALUE IF NOT EXISTS 'rejected';
  `);
};

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`SELECT 1;`);
};