import { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";
import { HttpError } from "./errorHandler";

export const validateBody = (schema: ZodSchema) => (req: Request, _res: Response, next: NextFunction) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return next(new HttpError(400, "Validation failed", "validation_error", parsed.error.flatten()));
  }
  req.body = parsed.data;
  next();
};