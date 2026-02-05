import crypto from "crypto";
import { getDb } from "@core/db";
import { AIService } from "@modules/ai/service";
import type { TeachingMaterial, MaterialSection } from "./types";

export class TeachingMaterialsService {
  private aiService = new AIService();

  async create(data: {
    teacher_id: string;
    title: string;
    topic: string;
    material_type: string;
    content?: string;
  }): Promise<TeachingMaterial> {
    const db = getDb();
    const id = crypto.randomUUID();

    const { rows } = await db.query(
      `INSERT INTO app.teaching_materials (id, teacher_id, title, topic, material_type, content, ai_generated)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        id,
        data.teacher_id,
        data.title,
        data.topic,
        data.material_type,
        data.content || null,
        false, // Not AI generated if created manually
      ]
    );

    return rows[0];
  }

  async list(teacherId: string): Promise<TeachingMaterial[]> {
    const db = getDb();
    const { rows } = await db.query(
      `SELECT * FROM app.teaching_materials 
       WHERE teacher_id = $1 
       ORDER BY created_at DESC`,
      [teacherId]
    );
    return rows;
  }

  async getById(id: string): Promise<TeachingMaterial | null> {
    const db = getDb();
    const { rows } = await db.query(
      `SELECT * FROM app.teaching_materials WHERE id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  async update(
    id: string,
    data: Partial<Pick<TeachingMaterial, "title" | "topic" | "material_type" | "content" | "status">>
    ): Promise<TeachingMaterial | null> {
    const db = getDb();

    const updates: string[] = [];
    const values: (string | null | undefined)[] = [];  // ← Ändrad här
    let paramIndex = 1;

    if (data.title !== undefined) {
        updates.push(`title = $${paramIndex++}`);
        values.push(data.title);
    }
    if (data.topic !== undefined) {
        updates.push(`topic = $${paramIndex++}`);
        values.push(data.topic);
    }
    if (data.material_type !== undefined) {
        updates.push(`material_type = $${paramIndex++}`);
        values.push(data.material_type);
    }
    if (data.content !== undefined) {
        updates.push(`content = $${paramIndex++}`);
        values.push(data.content);
    }
    if (data.status !== undefined) {
        updates.push(`status = $${paramIndex++}`);
        values.push(data.status);
    }

    if (updates.length === 0) {
        return this.getById(id);
    }

    updates.push(`updated_at = NOW()`);
    values.push(id);

    const { rows } = await db.query(
        `UPDATE app.teaching_materials SET ${updates.join(", ")} WHERE id = $${paramIndex} RETURNING *`,
        values
    );

    return rows[0] || null;
    }

  async delete(id: string): Promise<boolean> {
    const db = getDb();
    const { rowCount } = await db.query(
      `DELETE FROM app.teaching_materials WHERE id = $1`,
      [id]
    );
    return (rowCount ?? 0) > 0;
  }

  async generate(
    teacherId: string,
    options: {
      topic: string;
      material_type: string;
      target_audience?: string;
    }
  ): Promise<{ material: TeachingMaterial; sections: MaterialSection[]; generationId: string }> {
    // Call AI service
    const aiResult = await this.aiService.generateTeachingMaterial({
      topic: options.topic,
      materialType: options.material_type,
      targetAudience: options.target_audience,
    });

    // Validate AI response
    if (!aiResult || !aiResult.title) {
      throw new Error("Invalid AI response: missing title");
    }

    // Create material record
    const db = getDb();
    const materialId = crypto.randomUUID();

    const { rows: materialRows } = await db.query(
      `INSERT INTO app.teaching_materials 
       (id, teacher_id, title, topic, material_type, content, ai_generated)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        materialId,
        teacherId,
        aiResult.title,
        options.topic,
        options.material_type,
        aiResult.content || null,
        true, // AI generated
      ]
    );

    const material = materialRows[0];

    // Save AI generation record
    const generationId = crypto.randomUUID();
    await db.query(
      `INSERT INTO app.teaching_material_ai_generations 
       (id, material_id, prompt, topic, material_type, ai_response)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        generationId,
        materialId,
        `Generate ${options.material_type} about ${options.topic}`,
        options.topic,
        options.material_type,
        JSON.stringify(aiResult),
      ]
    );

    // Save sections if present
    const sections: MaterialSection[] = [];
    if (aiResult.sections && Array.isArray(aiResult.sections)) {
      for (let i = 0; i < aiResult.sections.length; i++) {
        const section = aiResult.sections[i];
        
        if (!section.title || !section.content) {
          console.warn(`[MaterialsService] Skipping section ${i + 1}: missing title or content`);
          continue;
        }

        const sectionId = crypto.randomUUID();

        const { rows: sectionRows } = await db.query(
          `INSERT INTO app.teaching_material_sections 
           (id, material_id, title, content, duration_minutes, order_index)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING *`,
          [
            sectionId,
            materialId,
            section.title,
            section.content,
            section.duration_minutes || null,
            i + 1,
          ]
        );

        sections.push(sectionRows[0]);
      }
    }

    return { material, sections, generationId };
  }

  async getSections(materialId: string): Promise<MaterialSection[]> {
    const db = getDb();
    const { rows } = await db.query(
      `SELECT * FROM app.teaching_material_sections 
       WHERE material_id = $1 
       ORDER BY order_index ASC`,
      [materialId]
    );
    return rows;
  }
}