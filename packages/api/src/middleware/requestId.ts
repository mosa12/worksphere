import { Request, Response, NextFunction } from "express";
import { v4 as uuid } from "uuid";

declare global {
  namespace Express {
    interface Request {
      requestId: string;
    }
  }
}

export function requestId(req: Request, _res: Response, next: NextFunction) {
  req.requestId = (req.header("x-request-id") || uuid()) as string;
  next();
}