import { Router } from "express";
import { requireAuth, requireAdmin, requireLevelAtLeast } from "@core/http/middlewares/auth";
import * as ctrl from "./controller";

const r = Router();

// READS: allow any authenticated user (so teacher can list + logs include claims)
r.get("/", requireAuth, ctrl.list);

// WRITES: require BOTH admin role AND level >= school (defense-in-depth)
// - municipality admin: ✅
// - school admin:       ✅
// - teacher:            ❌ (403)
r.post("/", requireAuth, requireAdmin, requireLevelAtLeast("school"), ctrl.create);
r.delete("/:id", requireAuth, requireAdmin, requireLevelAtLeast("school"), ctrl.remove);

// Audit viewer (keep strict admin if you like)
r.get("/__audit", requireAuth, requireAdmin, ctrl.listAudit);

r.get("/__ping", (_req, res) => res.json({ ok: true }));

export default r;
