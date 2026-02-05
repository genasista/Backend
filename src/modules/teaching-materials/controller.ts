import type { Request, Response } from "express";
import { sendOk, sendCreated, sendError } from "@core/http/respond";
import { TeachingMaterialsService } from "./service";
import { getDb } from "@core/db";
import crypto from "crypto";

const service = new TeachingMaterialsService();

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
      "teaching_materials",
      resourceId,
      `teaching_materials:${action}`,
      details ? JSON.stringify(details) : null,
      (req as any).correlationId ?? null,
      req.originalUrl ?? null,
    ]
  );
}

export async function create(req: Request, res: Response) {
  const { title, topic, material_type, content } = req.body ?? {};
  const user = (req as any).user ?? {};
  const teacher_id = user?.sub || "unknown";

  if (!title || !topic || !material_type) {
    return sendError(
      req,
      res,
      400,
      "BadRequest",
      "Missing required fields: title, topic, material_type"
    );
  }

  const material = await service.create({
    teacher_id,
    title,
    topic,
    material_type,
    content,
  });

  await writeAuditLog(req, "create", material.id, { title, topic, material_type });
  return sendCreated(req, res, material);
}

export async function list(req: Request, res: Response) {
  const user = (req as any).user ?? {};
  const teacher_id = user?.sub || "unknown";

  const materials = await service.list(teacher_id);
  return sendOk(req, res, { materials });
}

export async function get(req: Request, res: Response) {
  const { id } = req.params;

  if (!id) {
    return sendError(req, res, 400, "BadRequest", "Missing material id");
  }

  const material = await service.getById(id);

  if (!material) {
    return sendError(req, res, 404, "NotFound", "Material not found");
  }

  return sendOk(req, res, material);
}

export async function update(req: Request, res: Response) {
  const { id } = req.params;
  const { title, topic, material_type, content, status } = req.body ?? {};

  if (!id) {
    return sendError(req, res, 400, "BadRequest", "Missing material id");
  }

  const material = await service.update(id, { title, topic, material_type, content, status });

  if (!material) {
    return sendError(req, res, 404, "NotFound", "Material not found");
  }

  await writeAuditLog(req, "update", id, { title, topic, material_type, content, status });
  return sendOk(req, res, material);
}

export async function remove(req: Request, res: Response) {
  const { id } = req.params;

  if (!id) {
    return sendError(req, res, 400, "BadRequest", "Missing material id");
  }

  const deleted = await service.delete(id);

  if (!deleted) {
    return sendError(req, res, 404, "NotFound", "Material not found");
  }

  await writeAuditLog(req, "delete", id);
  return sendOk(req, res, { ok: true });
}

export async function generate(req: Request, res: Response) {
  const { topic, material_type, target_audience } = req.body ?? {};
  const user = (req as any).user ?? {};
  const teacher_id = user?.sub || "unknown";

  if (!topic || !material_type) {
    return sendError(
      req,
      res,
      400,
      "BadRequest",
      "Missing required fields: topic, material_type"
    );
  }

  const result = await service.generate(teacher_id, {
    topic,
    material_type,
    target_audience,
  });

  await writeAuditLog(req, "generate", result.material.id, {
    topic,
    material_type,
    target_audience,
    sections_count: result.sections.length,
  });

  return sendOk(req, res, result);
}

export async function getSections(req: Request, res: Response) {
  const { id: materialId } = req.params;

  if (!materialId) {
    return sendError(req, res, 400, "BadRequest", "Missing material id");
  }

  const sections = await service.getSections(materialId);
  return sendOk(req, res, { sections });
}