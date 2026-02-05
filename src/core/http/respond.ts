import type { Request, Response } from "express";

export type ErrorCode =
  | "BadRequest"
  | "Unauthorized"
  | "Forbidden"
  | "NotFound"
  | "TooManyRequests"
  | "InternalError";

function withCorrelationHeader(req: Request, res: Response) {
  const cid = (req as any).correlationId ?? "";
  if (!res.headersSent && !(res as any).writableEnded) {
    res.setHeader("x-correlation-id", cid);
  }
  return cid;
}

export function sendOk(req: Request, res: Response, body: unknown, status = 200) {
  const cid = withCorrelationHeader(req, res);
  if ((res as any).writableEnded) return;
  return res.status(status).json(body);
}

export const sendSuccess = sendOk;

export function sendCreated(req: Request, res: Response, body: unknown) {
  return sendOk(req, res, body, 201);
}

export function sendError(
  req: Request,
  res: Response,
  status: number,
  code: ErrorCode,
  message: string
) {
  const cid = withCorrelationHeader(req, res);
  if ((res as any).writableEnded) return;
  return res.status(status).json({ code, message, correlationId: cid });
}

/**
 * Helper to normalize error status codes to ErrorCode enum
 */
export function normalizeErrorCode(status: number): ErrorCode {
  switch (status) {
    case 400: return "BadRequest";
    case 401: return "Unauthorized";
    case 403: return "Forbidden";
    case 404: return "NotFound";
    case 429: return "TooManyRequests";
    default:  return status >= 500 ? "InternalError" : "BadRequest";
  }
}
