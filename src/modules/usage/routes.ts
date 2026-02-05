import { Router } from "express";
import { requireAuth, requireAdmin } from "@core/http/middlewares/auth";
import * as ctrl from "./controller";

const r = Router();

// Health check endpoints (no auth required)
r.get("/__ping", (_req, res) => res.json({ ok: true }));
r.get("/daily/_smoke", (_req, res) => res.json({ ok: true, got: _req.query }));

// IMPORTANT: Put the main endpoint BEFORE the parameterized version
// Main endpoint: GET /usage/daily?schoolId=...&from=...&to=...
r.get("/daily", ctrl.getDaily);
// r.get("/daily", requireAuth, requireAdmin, ctrl.getDaily);

// Optional pretty variant: /usage/daily/:schoolId/:from/:to
// This MUST come after /daily or it will match first
r.get("/daily/:schoolId/:from/:to", requireAuth, requireAdmin, (req, res) => {
  // normalize to the same controller by populating req.query
  (req.query as any).schoolId = req.params.schoolId;
  (req.query as any).from     = req.params.from;
  (req.query as any).to       = req.params.to;
  return ctrl.getDaily(req, res);
});

export default r;