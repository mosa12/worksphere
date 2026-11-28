import { Request, Response, NextFunction } from "express";
import { logger } from "../utils/logger";

export class HttpError extends Error {
  constructor(public status: number, message: string, public code = "error", public details?: any) {
    super(message);
  }
}

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: { code: "not_found", message: "Route not found" } });
}

export function errorHandler(err: any, req: Request, res: Response, _next: NextFunction) {
  const status = err instanceof HttpError ? err.status : 500;
  const code = err instanceof HttpError ? err.code : "internal_error";
  if (status >= 500) logger.error({ err: err.message, stack: err.stack, rid: req.requestId }, "unhandled");
  res.status(status).json({
    error: {
      code,
      message: status >= 500 ? "Internal server error" : err.message,
      details: err.details,
      requestId: req.requestId,
    },
  });
}