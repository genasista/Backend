import type { Request, Response } from "express";
import { sendOk, sendError } from "@core/http/respond";
import { getDb } from "@core/db";

/**
 * GET /audit
 * Filters: ?user=&action=&resource=&correlationId=&limit=
 * Returns newest first with a sane default/maximum limit.
 */
export async function list(req: Request, res: Response) {
  try {
    const db = getDb();

    const user          = (req.query.user as string | undefined) || undefined;
    const action        = (req.query.action as string | undefined) || undefined;
    const resource      = (req.query.resource as string | undefined) || undefined;
    const correlationId = (req.query.correlationId as string | undefined) || undefined;

    const rawLimit = Number(req.query.limit ?? 100);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 500) : 100;

    const where: string[] = [];
    const params: any[] = [];

    const add = (sql: string, val: any) => {
      params.push(val);
      where.push(sql.replace("?", `$${params.length}`));
    };

    if (user)          add("actor_sub = ?", user);
    if (action)        add("action = ?", action);
    if (resource)      add("resource = ?", resource);
    if (correlationId) add("correlation_id = ?", correlationId);

    const sql = `
      SELECT id,
             actor_sub,
             actor_roles,
             action,
             resource,
             resource_id,
             reason,
             details,
             correlation_id,
             path,
             created_at
      FROM app.audit_log
      ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
      ORDER BY created_at DESC
      LIMIT ${limit}
    `;

    const { rows } = await db.query(sql, params);
    return sendOk(req, res, { items: rows });
  } catch (err: any) {
    return sendError(req, res, 500, "InternalError", err?.message || "Audit search failed");
  }
}
