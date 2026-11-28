import jwt from "jsonwebtoken";
import crypto from "crypto";
import { config } from "../config";

export type AccessClaims = { sub: string; orgId?: string; role?: string; admin?: boolean };

export const signAccess = (c: AccessClaims) =>
  jwt.sign(c, config.jwtAccessSecret, { expiresIn: config.accessTtlSec });

export const verifyAccess = (t: string) => jwt.verify(t, config.jwtAccessSecret) as AccessClaims;

export const signRefresh = (userId: string) =>
  jwt.sign({ sub: userId, jti: crypto.randomUUID() }, config.jwtRefreshSecret, { expiresIn: config.refreshTtlSec });

export const verifyRefresh = (t: string) =>
  jwt.verify(t, config.jwtRefreshSecret) as { sub: string; jti: string };

export const hashToken = (t: string) => crypto.createHash("sha256").update(t).digest("hex");