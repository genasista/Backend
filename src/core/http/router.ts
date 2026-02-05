// src/core/http/router.ts
import { Router } from "express";

import users from "@modules/users/routes";
import courses from "@modules/courses/routes";
import assignments from "@modules/assignments/routes";
import grades from "@modules/grades/routes";
import submissions from "@modules/submissions/routes";
import demo from "@modules/demo/routes";
import connections from "@modules/connections/routes";
import sandboxProof from "./routes/sandboxProof.route";
import sandboxLogs from "./routes/sandboxLogs.route";
import submissionSandbox from "./routes/submissionSandbox.route";
import audit from "@modules/audit/routes";
import usageRoutes from "@modules/usage/routes";
import ai from "@modules/ai/routes";
import exams from "@modules/exams/routes";
import teachingMaterials from "@modules/teaching-materials/routes";
import auth from "@modules/auth/routes";
import schools from "@modules/schools/routes";

const router = Router();
console.log("[ROUTER] Initializing main router...");

router.use("/auth", auth);
console.log("[ROUTER] Mounted /auth");

router.use("/schools", schools);
console.log("[ROUTER] Mounted /schools");

router.use("/users", users);
console.log("[ROUTER] Mounted /users");

router.use("/courses", courses);
console.log("[ROUTER] Mounted /courses");

router.use("/assignments", assignments);
console.log("[ROUTER] Mounted /assignments");

router.use("/grades", grades);
console.log("[ROUTER] Mounted /grades");

router.use("/submissions", submissions);
console.log("[ROUTER] Mounted /submissions");

router.use("/connections", connections);
console.log("[ROUTER] Mounted /connections");

router.use("/exams", exams);
console.log("[ROUTER] Mounted /exams");

router.use("/teaching-materials", teachingMaterials);
console.log("[ROUTER] Mounted /teaching-materials");

// Diagnostic for usage routes
console.log("[ROUTER] usageRoutes check:");
console.log("  - Type:", typeof usageRoutes);
console.log("  - Stack length:", (usageRoutes as any)?.stack?.length);
console.log("  - Routes:");
(usageRoutes as any)?.stack?.forEach((layer: any, i: number) => {
  if (layer.route) {
    const methods = Object.keys(layer.route.methods).join(',').toUpperCase();
    console.log(`    [${i}] ${methods} ${layer.route.path}`);
  }
});

router.use("/usage", usageRoutes);
console.log("[ROUTER] Mounted /usage");

router.use("/audit", audit);
console.log("[ROUTER] Mounted /audit");

router.use("/api/demo", demo);
console.log("[ROUTER] Mounted /api/demo");

router.use("/__sandbox", sandboxProof);
router.use("/__sandbox", sandboxLogs);
router.use("/__sandbox", submissionSandbox);
router.get("/__sandbox/_alive", (_req, res) => res.json({ ok: true }));

console.log("[ROUTER] Main router initialized with", (router as any)?.stack?.length, "items");

router.use("/api/ai", ai);
console.log("[ROUTER] Mounted /api/ai");

export default router;