import { Router } from "express";
import { requireAuth, requireAdmin } from "@core/http/middlewares/auth";
import * as ctrl from "./controller";

const r = Router();

// Health probe so we can confirm the mount quickly
r.get("/__ping", (_req, res) => res.json({ ok: true }));

// GET /audit
r.get("/", requireAuth, requireAdmin, ctrl.list);

export default r;
