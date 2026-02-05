import type { Request } from "express";
import { randomUUID } from "crypto";
import { getDb } from "@core/db";

/**
 * Log a data "read" to the audit table.
 * Kept separate so we don't disturb your existing create/delete logging.
 */
export async function writeAuditRead(
  req: Request,
  resource: string,
  reason?: string | null,
  resourceId?: string | null,
  details?: any
) {
  const db = getDb();
  const u = (req as any).user || {};
  const id = randomUUID();

  await db.query(
    `
    INSERT INTO app.audit_log
      (id, actor_sub, actor_roles, action, resource, resource_id, reason, details, correlation_id, path)
    VALUES
      ($1, $2,        $3,          $4,     $5,       $6,          $7,     $8,      $9,              $10)
    `,
    [
      id,
      u.sub ?? null,
      Array.isArray(u.roles) ? u.roles : [],
      "read",
      resource,
      resourceId ?? null,
      reason ?? null,
      details ?? null,
      (req as any).correlationId ?? null,
      req.originalUrl ?? null,
    ]
  );
}
