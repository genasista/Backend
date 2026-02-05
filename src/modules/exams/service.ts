import crypto from "crypto";
import { getDb } from "@core/db";
import { AIService } from "@modules/ai/service";
import type { Exam, ExamQuestion } from "./types";

export class ExamsService {
  private aiService = new AIService();

  async create(data: {
    teacher_id: string;
    title: string;
    topic: string;
    class_id?: string;
    difficulty?: string;
  }): Promise<Exam> {
    const db = getDb();
    const id = crypto.randomUUID();

    const { rows } = await db.query(
      `INSERT INTO app.exams (id, teacher_id, title, topic, class_id, difficulty)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        id,
        data.teacher_id,
        data.title,
        data.topic,
        data.class_id || null,
        data.difficulty || "medium",
      ]
    );

    return rows[0];
  }

  async list(teacherId: string): Promise<Exam[]> {
    const db = getDb();
    const { rows } = await db.query(
      `SELECT * FROM app.exams 
       WHERE teacher_id = $1 
       ORDER BY created_at DESC`,
      [teacherId]
    );
    return rows;
  }

  async getById(id: string): Promise<Exam | null> {
    const db = getDb();
    const { rows } = await db.query(`SELECT * FROM app.exams WHERE id = $1`, [id]);
    return rows[0] || null;
  }

  async update(
    id: string,
    data: Partial<Pick<Exam, "title" | "topic" | "difficulty" | "status">>
  ): Promise<Exam | null> {
    const db = getDb();

    const updates: string[] = [];
    const values: (string | undefined)[] = [];
    let paramIndex = 1;

    if (data.title !== undefined) {
      updates.push(`title = $${paramIndex++}`);
      values.push(data.title);
    }
    if (data.topic !== undefined) {
      updates.push(`topic = $${paramIndex++}`);
      values.push(data.topic);
    }
    if (data.difficulty !== undefined) {
      updates.push(`difficulty = $${paramIndex++}`);
      values.push(data.difficulty);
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
      `UPDATE app.exams SET ${updates.join(", ")} WHERE id = $${paramIndex} RETURNING *`,
      values
    );

    return rows[0] || null;
  }

  async delete(id: string): Promise<boolean> {
    const db = getDb();
    const { rowCount } = await db.query(`DELETE FROM app.exams WHERE id = $1`, [id]);
    return (rowCount ?? 0) > 0;
  }

  async generateQuestions(
    examId: string,
    options: {
      topic: string;
      difficulty: string;
      count: number;
    }
  ): Promise<{ questions: ExamQuestion[]; generationId: string }> {
    // Call AI service
    const aiResult = await this.aiService.generateExamQuestions({
      examId,
      topic: options.topic,
      difficulty: options.difficulty,
      questionCount: options.count,
    });

    // Validate AI response
    if (!aiResult || !Array.isArray(aiResult.questions)) {
      throw new Error("Invalid AI response: missing or invalid questions array");
    }

    if (aiResult.questions.length === 0) {
      throw new Error("AI generated zero questions");
    }

    // Save AI generation record
    const db = getDb();
    const generationId = crypto.randomUUID();
    await db.query(
      `INSERT INTO app.exam_ai_generations 
       (id, exam_id, requested_count, generated_count, topic, difficulty, ai_response)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        generationId,
        examId,
        options.count,
        aiResult.questions.length,
        options.topic,
        options.difficulty,
        JSON.stringify(aiResult),
      ]
    );

    // Save questions to database
    const questions: ExamQuestion[] = [];
    for (let i = 0; i < aiResult.questions.length; i++) {
      const q = aiResult.questions[i];

      // Validate question data
      if (!q.question) {
        console.warn(`[ExamsService] Skipping question ${i + 1}: missing question text`);
        continue;
      }

      const questionId = crypto.randomUUID();

      const { rows } = await db.query(
        `INSERT INTO app.exam_questions 
         (id, exam_id, question_text, question_type, options, correct_answer, explanation, points, order_index)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [
          questionId,
          examId,
          q.question,
          q.type || "multiple_choice",
          q.options ? JSON.stringify(q.options) : null,
          q.correct_answer || null,
          q.explanation || null,
          q.points || 5,
          i + 1,
        ]
      );

      questions.push(rows[0]);
    }

    if (questions.length === 0) {
      throw new Error("Failed to save any questions to database");
    }

    return { questions, generationId };
  }

  async getQuestions(examId: string): Promise<ExamQuestion[]> {
    const db = getDb();
    const { rows } = await db.query(
      `SELECT * FROM app.exam_questions 
       WHERE exam_id = $1 
       ORDER BY order_index ASC`,
      [examId]
    );
    return rows;
  }
}