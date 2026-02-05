import { getDb } from "@core/db";

export type AuditRow = {
  id: string;
  actor_sub: string | null;
  actor_roles: string[] | null;
  action: string;
  resource: string;
  resource_id: string | null;
  reason: string | null;
  correlation_id: string | null;
  path: string | null;
  details: any | null;
  created_at: string;
};

export async function findAudit(opts: {
  user?: string | null;
  action?: string | null;
  resource?: string | null;
  correlationId?: string | null;
  limit?: number;
}) {
  const db = getDb();
  const where: string[] = [];
  const params: any[] = [];
  const p = (v: any) => (params.push(v), `$${params.length}`);

  if (opts.user)         where.push(`actor_sub = ${p(opts.user)}`);
  if (opts.action)       where.push(`action = ${p(opts.action)}`);
  if (opts.resource)     where.push(`resource = ${p(opts.resource)}`);
  if (opts.correlationId)where.push(`correlation_id = ${p(opts.correlationId)}`);

  const sql = `
    SELECT id, actor_sub, actor_roles, action, resource, resource_id, reason,
           correlation_id, path, details, created_at
    FROM app.audit_log
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY created_at DESC
    LIMIT ${Number.isFinite(opts.limit) ? Number(opts.limit) : 50}
  `;

  const { rows } = await db.query(sql, params);
  return rows as AuditRow[];
}
