// src/modules/usage/controller.ts
import type { Request, Response } from "express";
import { findUsageDaily } from "./service";

function toIsoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

export async function getDaily(req: Request, res: Response) {
  console.log("[USAGE] GET /usage/daily", req.originalUrl);

  // Early exit if response already sent
  if (res.headersSent) {
    console.log("[USAGE] Headers already sent, skipping");
    return;
  }

  try {
    const schoolId = (req.query.schoolId as string | undefined) || undefined;
    const fromQ = (req.query.from as string | undefined) || undefined;
    const toQ   = (req.query.to as string | undefined) || undefined;

    const today = new Date();
    const to   = toQ   ?? toIsoDate(today);
    const from = fromQ ?? toIsoDate(new Date(today.getTime() - 13 * 24 * 3600 * 1000));

    console.log("[USAGE] Fetching usage data:", { schoolId, from, to });
    
    const items = await findUsageDaily({ schoolId: schoolId ?? undefined, from, to });

    console.log("[USAGE] Found", items.length, "items");

    const correlationId = (req as any).correlationId ?? "";
    res.setHeader("x-correlation-id", correlationId);
    
    return res.status(200).json({ items, from, to, schoolId: schoolId ?? null });
    
  } catch (err: any) {
    console.error("[USAGE] Error fetching daily usage:", err?.message || err);
    
    // Check again before sending error
    if (res.headersSent) {
      console.log("[USAGE] Headers already sent, cannot send error");
      return;
    }
    
    const correlationId = (req as any).correlationId ?? "";
    res.setHeader("x-correlation-id", correlationId);
    
    return res.status(500).json({
      code: "InternalError",
      message: err?.message || "Usage fetch failed",
      correlationId,
    });
  }
}