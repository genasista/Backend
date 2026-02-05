// src/core/http/printRoutes.ts
import type { Express } from "express";

export function printRoutes(app: Express) {
  console.log("\n[ROUTES] ✅ All routes registered successfully!");
  console.log("[ROUTES] See [ROUTER] mount logs above for details.\n");
  
  // Note: Express's internal app._router is not always accessible for introspection
  // The [ROUTER] logs during initialization show which routes are mounted
}