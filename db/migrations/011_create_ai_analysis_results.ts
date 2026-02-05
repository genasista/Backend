import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.raw(`
    CREATE TABLE IF NOT EXISTS app.ai_analysis_results (
      id UUID PRIMARY KEY,
      submission_id TEXT NOT NULL UNIQUE,
      score INTEGER NOT NULL,
      feedback TEXT NOT NULL,
      suggestions JSONB NOT NULL,
      grading_criteria JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      
      CONSTRAINT fk_submission 
        FOREIGN KEY (submission_id) 
        REFERENCES app.submissions(submission_id) 
        ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_ai_results_submission 
      ON app.ai_analysis_results (submission_id);
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`
    DROP INDEX IF EXISTS idx_ai_results_submission;
    DROP TABLE IF EXISTS app.ai_analysis_results;
  `);
}