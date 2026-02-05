import type { Request, Response } from "express";
import { sendOk, sendCreated, sendError } from "@core/http/respond";
import { ExamsService } from "./service";
import { getDb } from "@core/db";
import crypto from "crypto";

const service = new ExamsService();

async function writeAuditLog(
  req: Request,
  action: string,
  resourceId: string | null,
  details?: unknown
) {
  const db = getDb();
  const id = crypto.randomUUID();
  const user = (req as any).user ?? {};

  await db.query(
    `INSERT INTO app.audit_log
       (id, actor_sub, actor_roles, action, resource, resource_id, reason, details, correlation_id, path)
     VALUES ($1,$2,$3::text[],$4,$5,$6,$7,$8,$9,$10)`,
    [
      id,
      user?.sub ?? null,
      Array.isArray(user?.roles) ? user.roles : [],
      action,
      "exams",
      resourceId,
      `exams:${action}`,
      details ? JSON.stringify(details) : null,
      (req as any).correlationId ?? null,
      req.originalUrl ?? null,
    ]
  );
}

export async function create(req: Request, res: Response) {
  const { title, topic, class_id, difficulty } = req.body ?? {};
  const user = (req as any).user ?? {};
  const teacher_id = user?.sub || "unknown";

  if (!title || !topic) {
    return sendError(req, res, 400, "BadRequest", "Missing required fields: title, topic");
  }

  const exam = await service.create({
    teacher_id,
    title,
    topic,
    class_id,
    difficulty,
  });

  await writeAuditLog(req, "create", exam.id, { title, topic });
  return sendCreated(req, res, exam);
}

export async function list(req: Request, res: Response) {
  const user = (req as any).user ?? {};
  const teacher_id = user?.sub || "unknown";

  const exams = await service.list(teacher_id);
  return sendOk(req, res, { exams });
}

export async function get(req: Request, res: Response) {
  const { id } = req.params;

  if (!id) {
    return sendError(req, res, 400, "BadRequest", "Missing exam id");
  }

  const exam = await service.getById(id);

  if (!exam) {
    return sendError(req, res, 404, "NotFound", "Exam not found");
  }

  return sendOk(req, res, exam);
}

export async function update(req: Request, res: Response) {
  const { id } = req.params;
  const { title, topic, difficulty, status } = req.body ?? {};

  if (!id) {
    return sendError(req, res, 400, "BadRequest", "Missing exam id");
  }

  const exam = await service.update(id, { title, topic, difficulty, status });

  if (!exam) {
    return sendError(req, res, 404, "NotFound", "Exam not found");
  }

  await writeAuditLog(req, "update", id, { title, topic, difficulty, status });
  return sendOk(req, res, exam);
}

export async function remove(req: Request, res: Response) {
  const { id } = req.params;

  if (!id) {
    return sendError(req, res, 400, "BadRequest", "Missing exam id");
  }

  const deleted = await service.delete(id);

  if (!deleted) {
    return sendError(req, res, 404, "NotFound", "Exam not found");
  }

  await writeAuditLog(req, "delete", id);
  return sendOk(req, res, { ok: true });
}

export async function generateQuestions(req: Request, res: Response) {
  const { id: examId } = req.params;
  const { topic, difficulty, count } = req.body ?? {};

  if (!examId) {
    return sendError(req, res, 400, "BadRequest", "Missing exam id");
  }

  if (!topic || !difficulty || !count) {
    return sendError(
      req,
      res,
      400,
      "BadRequest",
      "Missing required fields: topic, difficulty, count"
    );
  }

  const exam = await service.getById(examId);
  if (!exam) {
    return sendError(req, res, 404, "NotFound", "Exam not found");
  }

  const result = await service.generateQuestions(examId, {
    topic,
    difficulty,
    count: parseInt(count),
  });

  await writeAuditLog(req, "generate_questions", examId, {
    topic,
    difficulty,
    count,
    generated: result.questions.length,
  });

  return sendOk(req, res, result);
}

export async function getQuestions(req: Request, res: Response) {
  const { id: examId } = req.params;

  if (!examId) {
    return sendError(req, res, 400, "BadRequest", "Missing exam id");
  }

  const questions = await service.getQuestions(examId);
  return sendOk(req, res, { questions });
}