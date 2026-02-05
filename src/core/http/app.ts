import express from "express";
import { correlation } from "./middlewares/correlation";
import { dataMode } from "./middlewares/dataMode";
import { corsMiddleware } from "./middlewares/cors";
import { apiKeyMiddleware } from "./middlewares/apiKey";
import { rateLimitMiddleware } from "./middlewares/rateLimit";
import { notFoundHandler, errorHandler } from "./middlewares/errorHandler";
import router from "./router";
import { healthRouter } from "./routes/health";
import { mountDocs } from "@core/docs";
import { requestLogger } from "./middlewares/logger";
import { multerErrors } from "./middlewares/multerErrors";
import { requireAuth, requireAdmin } from "./middlewares/auth";
import adminRouter from "@modules/admin/routes";
import { devIssuerRouter } from "@core/auth/devIssuer";
import { readyRouter } from "./routes/ready";
import { sandboxMarker } from "./middlewares/sandboxMarker";
import { installFetchGuard } from "./fetchGuard";
import { usageLogMiddleware } from "./middlewares/usageLog";
import realtimeRouter from "./routes/realtime";

export function buildApp() {
  const app = express();

  // 1) Core plumbing
  app.use(express.json({ limit: "2mb" }));
  app.use(correlation());
  app.use(requestLogger);
  app.use(dataMode());
  app.use(sandboxMarker());
  installFetchGuard();
  app.use(corsMiddleware);

  // 2) Public endpoints (no auth)
  app.use(readyRouter);
  app.use(healthRouter);
  mountDocs(app);

  // 3) Dev issuer endpoints
  if ((process.env.DEMO_MODE || "false").toLowerCase() === "true") {
    app.use(devIssuerRouter());
  }

  // 4) Gateway layer
  app.use(apiKeyMiddleware);
  app.use(rateLimitMiddleware);
  app.use(usageLogMiddleware);  
 
  // 5) Feature routers - MOUNT ONCE!
  console.log("[APP] Mounting main router...");
  console.log("[APP] Router has", (router as any)?.stack?.length, "middleware/routes");
  app.use(router);
  console.log("[APP] Main router mounted");

  // 6) Realtime (SSE) — mount at top-level path /realtime
  app.use("/realtime", realtimeRouter);

  // 7) Admin endpoints
  app.use("/api/admin", requireAuth, requireAdmin, adminRouter);

  // 8) Error handlers - MUST BE LAST
  app.use(multerErrors);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}