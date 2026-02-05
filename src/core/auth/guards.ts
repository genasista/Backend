// import type { Request, Response, NextFunction } from "express";
// import type { AccessLevel } from "./types";
// import { sendError } from "@core/http/respond";

// const rank: Record<AccessLevel, number> = { teacher: 1, school: 2, municipality: 3 };

// export function requireLevelAtLeast(min: AccessLevel) {
//   return (req: Request, res: Response, next: NextFunction) => {
//     const lvl = (req.auth?.level ?? "teacher") as AccessLevel;
//     if (rank[lvl] < rank[min]) {
//       return sendError(req, res, 403, "Forbidden", "Insufficient level");
//     }
//     next();
//   };
// }
