import type { Request, Response, NextFunction } from "express";

/**
 * Simple request logger.
 *
 * - Logs method, path, status, correlationId, and server-side duration in ms.
 * - For GET requests, also logs user context (sub, roles, level, orgId, schoolId) if present.
 * - Uses the `finish` event to capture the final status code.
 * - Emits a single JSON line per request (easy to parse/ship).
 *
 * Tip: Place this after your correlationId and auth middlewares to populate those fields.
 */
export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const t0 = Date.now();

  res.on("finish", () => {
    const base = {
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      correlationId: (req as any).correlationId,
      durationMs: Date.now() - t0,
    };

    if (req.method === "GET") {
      const u = (req as any).user || {};
      console.log(
        JSON.stringify({
          ...base,
          userSub: u.sub,
          userRoles: u.roles,
          userLevel: u.level,
          orgId: u.orgId,
          schoolId: u.schoolId,
        })
      );
    } else {
      console.log(JSON.stringify(base));
    }
  });

  next();
}
