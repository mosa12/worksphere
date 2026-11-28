import { Request, Response, NextFunction } from "express";
import { verifyAccess } from "../utils/jwt";
import { HttpError } from "./errorHandler";
import { pool } from "../db";

declare global {
  namespace Express {
    interface Request {
      auth?: { userId: string; orgId?: string; role?: string; isAdmin: boolean };
    }
  }
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.header("authorization") || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) throw new HttpError(401, "Missing token", "unauthorized");
    const c = verifyAccess(token);
    req.auth = { userId: c.sub, orgId: c.orgId, role: c.role, isAdmin: !!c.admin };
    next();
  } catch (e) {
    next(new HttpError(401, "Invalid or expired token", "unauthorized"));
  }
}

/**
 * Tenant guard: verifies the caller is a member of the requested org.
 * Also rehydrates the role from DB (never trust role from token for writes).
 */
export function requireOrg(paramName = "orgId") {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (!req.auth) throw new HttpError(401, "Unauthenticated", "unauthorized");
      const orgId = req.params[paramName] || req.header("x-org-id");
      if (!orgId) throw new HttpError(400, "Organization required", "missing_org");
      const r = await pool.query(
        "SELECT role FROM memberships WHERE org_id=$1 AND user_id=$2",
        [orgId, req.auth.userId]
      );
      if (r.rowCount === 0 && !req.auth.isAdmin) {
        throw new HttpError(403, "Forbidden", "forbidden");
      }
      req.auth.orgId = orgId;
      req.auth.role = r.rows[0]?.role ?? (req.auth.isAdmin ? "owner" : undefined);
      next();
    } catch (e) {
      next(e);
    }
  };
}

export function requireRole(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth?.role || (!roles.includes(req.auth.role) && !req.auth.isAdmin)) {
      return next(new HttpError(403, "Insufficient role", "forbidden"));
    }
    next();
  };
}