import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.raw(`
    -- Teaching materials table
    CREATE TABLE IF NOT EXISTS app.teaching_materials (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      teacher_id TEXT NOT NULL,
      title TEXT NOT NULL,
      topic TEXT NOT NULL,
      material_type TEXT CHECK (material_type IN ('lesson_plan', 'worksheet', 'presentation', 'study_guide', 'activity')),
      content TEXT,
      ai_generated BOOLEAN DEFAULT false,
      status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_materials_teacher ON app.teaching_materials (teacher_id);
    CREATE INDEX IF NOT EXISTS idx_materials_type ON app.teaching_materials (material_type);
    CREATE INDEX IF NOT EXISTS idx_materials_status ON app.teaching_materials (status);

    -- Sections for structured materials
    CREATE TABLE IF NOT EXISTS app.teaching_material_sections (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      material_id UUID NOT NULL REFERENCES app.teaching_materials(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      duration_minutes INTEGER,
      order_index INTEGER NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_material_sections_material ON app.teaching_material_sections (material_id);
    CREATE INDEX IF NOT EXISTS idx_material_sections_order ON app.teaching_material_sections (material_id, order_index);

    -- AI generation tracking
    CREATE TABLE IF NOT EXISTS app.teaching_material_ai_generations (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      material_id UUID NOT NULL REFERENCES app.teaching_materials(id) ON DELETE CASCADE,
      prompt TEXT NOT NULL,
      topic TEXT NOT NULL,
      material_type TEXT NOT NULL,
      ai_response JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_material_ai_gen_material ON app.teaching_material_ai_generations (material_id);
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`
    DROP INDEX IF EXISTS idx_material_ai_gen_material;
    DROP TABLE IF EXISTS app.teaching_material_ai_generations;
    
    DROP INDEX IF EXISTS idx_material_sections_order;
    DROP INDEX IF EXISTS idx_material_sections_material;
    DROP TABLE IF EXISTS app.teaching_material_sections;
    
    DROP INDEX IF EXISTS idx_materials_status;
    DROP INDEX IF EXISTS idx_materials_type;
    DROP INDEX IF EXISTS idx_materials_teacher;
    DROP TABLE IF EXISTS app.teaching_materials;
  `);
}