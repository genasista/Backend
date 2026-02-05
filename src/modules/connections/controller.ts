import type { Request, Response } from "express";
import { sendOk, sendCreated, sendError } from "@core/http/respond";
import { ConnectionsService } from "./service";
import crypto from "crypto";
import { writeAuditRead } from "@core/audit/log";

// --- UPDATED: include "reason" + "path"
async function writeAuditLog(
  req: Request,
  action: string,
  resourceId: string | null,
  details?: any,
  reason?: string | null
) {
  const { getDb } = await import("@core/db");
  const db = getDb();
  const id = crypto.randomUUID();
  const user = (req as any).user ?? {};

  await db.query(
    `INSERT INTO app.audit_log
       (id, actor_sub, actor_roles, action, resource, resource_id, reason, details, correlation_id, path)
     VALUES
       ($1,$2,$3::text[],$4,$5,$6,$7,$8,$9,$10)`,
    [
      id,
      user?.sub ?? null,
      Array.isArray(user?.roles) ? user.roles : [],
      action,
      "connections",
      resourceId,
      reason ?? `admin:connections:${action}`,
      details ? JSON.stringify(details) : null,
      (req as any).correlationId ?? null,
      req.originalUrl ?? null,
    ]
  );
  return id;
}

const svc = new ConnectionsService();

export async function list(req: Request, res: Response) {
  try {
    const items = await svc.list();
    // SCRUM-20: log a data read (kept in core helper)
    await writeAuditRead(req, "connections", "ui:control-center:list");
    return sendOk(req, res, { items });
  } catch (err: any) {
    return sendError(req, res, 500, "InternalError", err?.message || "List failed");
  }
}

export async function create(req: Request, res: Response) {
  try {
    const body = req.body ?? {};
    const name = (body.name ?? "").trim();
    const enabled = typeof body.enabled === "boolean" ? body.enabled : true;
    const config = (typeof body.config === "object" && body.config !== null) ? body.config : {};

    if (!name) {
      return sendError(req, res, 400, "BadRequest", "name is required");
    }

    const row = await svc.create({ name, enabled, config });
    await writeAuditLog(req, "create", row.id, { name, enabled }); // reason defaulted
    return sendCreated(req, res, row);
  } catch (err: any) {
    const msg = String(err?.message ?? "");
    if ((err?.code === "23505") || msg.includes("duplicate key")) {
      return sendError(req, res, 409, "BadRequest", "A connection with this name already exists");
    }
    return sendError(req, res, 500, "InternalError", err?.message || "Create failed");
  }
}

export async function remove(req: Request, res: Response) {
  try {
    const id = String(req.params.id || "");
    if (!id) {
      return sendError(req, res, 400, "BadRequest", "id param is required");
    }
    const ok = await svc.remove(id);
    if (!ok) {
      return sendError(req, res, 404, "NotFound", "Connection not found");
    }
    await writeAuditLog(req, "delete", id); // reason defaulted
    return sendOk(req, res, { ok: true });
  } catch (err: any) {
    return sendError(req, res, 500, "InternalError", err?.message || "Delete failed");
  }
}

export async function listAudit(req: Request, res: Response) {
try {
  const { getDb } = await import("@core/db");
  const db = getDb();
  const { rows } = await db.query(
    `SELECT id, actor_sub, actor_roles, action, resource, resource_id,
            reason, details, correlation_id, path, created_at
      FROM app.audit_log
      WHERE resource = 'connections'
      ORDER BY created_at DESC
      LIMIT 50`
  );
  return sendOk(req, res, { items: rows });
} catch (err: any) {
  return sendError(req, res, 500, "InternalError", err?.message || "Audit read failed");
}
}

