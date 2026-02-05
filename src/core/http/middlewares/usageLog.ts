import type { Request, Response, NextFunction } from "express";
import { getDb } from "@core/db";

// Optionally skip endpoints we don't want to count
const SKIP: RegExp[] = [
  /^\/health$/, /^\/ready$/, // don´t count health checks
  /^\/docs/, /^\/openapi\.json$/, /^\/swagger/, // don´t count docs
  /^\/__sandbox/, // don´t count the API sandbox
  /^\/usage/,     // don't count the analytics API itself
  /^\/realtime/,  // don't count the realtime API itself
];

function shouldSkip(path: string, method: string) {
  if (method === "OPTIONS") return true;       // ignore CORS preflight
  return SKIP.some(rx => rx.test(path));
}

function safeDecodeJwt(token: string): any | null {
  try {
    const [, payload] = token.split(".");
    if (!payload) return null;
    const json = Buffer.from(payload.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
    return JSON.parse(json);
  } catch { return null; }
}

export async function usageLogMiddleware(req: Request, _res: Response, next: NextFunction) {
  // CRITICAL FIX: Check skip BEFORE try block, and DON'T use finally
  if (shouldSkip(req.path, req.method)) {
    return next();  // Early return, next() called once
  }

  try {
    // Try to extract schoolId (prefer req.user; fallback to JWT claims)
    let schoolId: string | null = null;
    const u: any = (req as any).user || null;

    if (u?.schoolId) {
      schoolId = String(u.schoolId);
    } else {
      const auth = req.headers.authorization || "";
      const m = auth.match(/^Bearer\s+(.+)$/i);
      if (m) {
        const claims = safeDecodeJwt(m[1]);
        if (claims?.schoolId) schoolId = String(claims.schoolId);
      }
    }

    const daySql = "((now() AT TIME ZONE 'Europe/Stockholm')::date)";
    const db = getDb();
    // Increment today's bucket
    await db.query(
      `
      INSERT INTO app.usage_daily (day, school_id, requests)
      VALUES (${daySql}, $1, 1)
      ON CONFLICT (day, school_id)
      DO UPDATE SET requests = app.usage_daily.requests + 1
      `,
      [schoolId ?? "unknown"],
    );
  } catch (err) {
    // Swallow logging errors; never block the request path
    console.error("[usageLog] Error logging usage:", err);
  }
  
  // Call next() only once, outside the try/catch
  next();
}
