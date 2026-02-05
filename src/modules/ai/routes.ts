/**
 * AI routes
 * POST /api/ai/analyze - Analyze submission
 * GET /api/ai/health - Check Python API health
 */

import { Router } from "express";
import * as ctrl from "./controller";

const router = Router();

router.post("/analyze", ctrl.analyze);
router.get("/health", ctrl.health);

export default router;