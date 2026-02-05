import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.raw(`
    -- Exams table
    CREATE TABLE IF NOT EXISTS app.exams (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      teacher_id TEXT NOT NULL,
      class_id TEXT,
      title TEXT NOT NULL,
      topic TEXT NOT NULL,
      difficulty TEXT CHECK (difficulty IN ('easy', 'medium', 'hard')),
      status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_exams_teacher ON app.exams (teacher_id);
    CREATE INDEX IF NOT EXISTS idx_exams_class ON app.exams (class_id);
    CREATE INDEX IF NOT EXISTS idx_exams_status ON app.exams (status);

    -- Exam questions table
    CREATE TABLE IF NOT EXISTS app.exam_questions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      exam_id UUID NOT NULL REFERENCES app.exams(id) ON DELETE CASCADE,
      question_text TEXT NOT NULL,
      question_type TEXT CHECK (question_type IN ('multiple_choice', 'short_answer', 'essay', 'true_false')),
      options JSONB, -- For multiple choice: ["A", "B", "C", "D"]
      correct_answer TEXT,
      explanation TEXT,
      points INTEGER DEFAULT 1,
      order_index INTEGER NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_exam_questions_exam ON app.exam_questions (exam_id);
    CREATE INDEX IF NOT EXISTS idx_exam_questions_order ON app.exam_questions (exam_id, order_index);

    -- AI generated questions tracking
    CREATE TABLE IF NOT EXISTS app.exam_ai_generations (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      exam_id UUID NOT NULL REFERENCES app.exams(id) ON DELETE CASCADE,
      requested_count INTEGER NOT NULL,
      generated_count INTEGER NOT NULL,
      topic TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      ai_response JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_exam_ai_gen_exam ON app.exam_ai_generations (exam_id);
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`
    DROP INDEX IF EXISTS idx_exam_ai_gen_exam;
    DROP TABLE IF EXISTS app.exam_ai_generations;
    
    DROP INDEX IF EXISTS idx_exam_questions_order;
    DROP INDEX IF EXISTS idx_exam_questions_exam;
    DROP TABLE IF EXISTS app.exam_questions;
    
    DROP INDEX IF EXISTS idx_exams_status;
    DROP INDEX IF EXISTS idx_exams_class;
    DROP INDEX IF EXISTS idx_exams_teacher;
    DROP TABLE IF EXISTS app.exams;
  `);
}