/**
 * Express Request augmentation (ambient module).
 *
 * Adds project-specific fields to `express-serve-static-core`'s Request:
 * - correlationId: set by our correlation middleware; echoed to responses.
 * - user:          populated by JWT auth (`requireAuth`).
 * - dataMode:      "sandbox" | "live", set by dataMode middleware.
 *
 * Because this is in `typeRoots`, any file importing `express` will see these.
 */

import "express-serve-static-core";

type AccessLevel = "municipality" | "school" | "teacher";

declare module "express-serve-static-core" {
  interface Request {
    correlationId?: string;
    user?: {
      sub?: string;
      roles: string[];
      // SCRUM-19 additions (all optional so existing code keeps working)
      level?: AccessLevel;
      orgId?: string | null;
      schoolId?: string | null;
    };
    dataMode?: "sandbox" | "live";
  }
}
