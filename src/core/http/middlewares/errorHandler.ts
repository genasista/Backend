import type { ErrorRequestHandler, Request, Response } from "express";
import { sendError, ErrorCode } from "../respond";

function mapStatusToCode(status: number): ErrorCode {
  switch (status) {
    case 400: return "BadRequest";
    case 401: return "Unauthorized";
    case 403: return "Forbidden";
    case 404: return "NotFound";
    case 429: return "TooManyRequests";
    default:  return status >= 500 ? "InternalError" : "BadRequest";
  }
}

// 404 -> run only if nothing else handled it
export function notFoundHandler(req: Request, res: Response) {
  if (res.headersSent || (res as any).writableEnded) return;   // <- guard
  return sendError(req, res, 404, "NotFound", `No route: ${req.method} ${req.originalUrl || req.url}`);
}

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (res.headersSent || (res as any).writableEnded) return;   // <- guard

  const explicit = (err as any)?.statusCode;
  const status =
    typeof explicit === "number"
      ? explicit
      : res.statusCode >= 400
      ? res.statusCode
      : 500;

  const code = mapStatusToCode(status);
  const message = (err as any)?.message || "Unexpected error";

  const correlationId = (req as any).correlationId ?? "";
  console.error(JSON.stringify({
    event: "error",
    method: req.method,
    path: req.originalUrl,
    status,
    code,
    correlationId,
    message,
  }));

  return sendError(req, res, status, code, message);
};



// import type { ErrorRequestHandler, Request, Response, NextFunction } from "express";
// import { sendError, ErrorCode } from "../respond";

// function mapStatusToCode(status: number): ErrorCode {
//   switch (status) {
//     case 400: return "BadRequest";
//     case 401: return "Unauthorized";
//     case 403: return "Forbidden";
//     case 404: return "NotFound";
//     case 429: return "TooManyRequests";
//     default:  return status >= 500 ? "InternalError" : "BadRequest";
//   }
// }

// /**
//  * 404 handler — last non-error middleware.
//  * Guard against being called after a response is already sent.
//  */

// export function notFoundHandler(req: any, res: any) {
//   if (res.headersSent) return; // <-- critical guard
//   return sendError(req, res, 404, "NotFound",
//     `No route: ${req.method} ${req.originalUrl || req.url}`);
// }

// // export function notFoundHandler(req: Request, res: Response, next: NextFunction) {
// //   if (res.headersSent) return next();
// //   // Use originalUrl so queries show up in the 404 message
// //   return sendError(req, res, 404, "NotFound", `No route: ${req.method} ${req.originalUrl}`);
// // }

// /**
//  * Final error handler — last in the chain.
//  * If headers already sent, delegate to Express’ default handler.
//  */
// export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
//   if (res.headersSent) return next(err);

//   const explicit = (err as any)?.statusCode;
//   const status =
//     typeof explicit === "number"
//       ? explicit
//       : res.statusCode >= 400
//       ? res.statusCode
//       : 500;

//   const code = mapStatusToCode(status);
//   const message = (err as any)?.message || "Unexpected error";

//   const correlationId = (req as any).correlationId ?? "";
//   console.error(JSON.stringify({
//     event: "error",
//     method: req.method,
//     path: req.originalUrl,
//     status,
//     code,
//     correlationId,
//     message,
//   }));

//   return sendError(req, res, status, code, message);
// };
