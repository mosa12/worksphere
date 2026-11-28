import { pool } from "../db";
import { hashPassword, verifyPassword } from "../utils/password";
import { signAccess, signRefresh, verifyRefresh, hashToken } from "../utils/jwt";
import { config } from "../config";
import { HttpError } from "../middleware/errorHandler";

export async function register(email: string, password: string, fullName: string) {
  const exists = await pool.query("SELECT 1 FROM users WHERE email=$1", [email]);
  if (exists.rowCount) throw new HttpError(409, "Email already registered", "duplicate");
  const hash = await hashPassword(password);
  const r = await pool.query(
    "INSERT INTO users (email, password_hash, full_name) VALUES ($1,$2,$3) RETURNING id, email, full_name",
    [email, hash, fullName]
  );
  return r.rows[0];
}

export async function login(email: string, password: string) {
  const r = await pool.query("SELECT * FROM users WHERE email=$1", [email]);
  if (!r.rowCount) throw new HttpError(401, "Invalid credentials", "unauthorized");
  const user = r.rows[0];
  if (!(await verifyPassword(password, user.password_hash))) {
    throw new HttpError(401, "Invalid credentials", "unauthorized");
  }
  const access = signAccess({ sub: user.id, admin: user.is_platform_admin });
  const refresh = signRefresh(user.id);
  await pool.query(
    "INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1,$2, now() + interval '7 days')",
    [user.id, hashToken(refresh)]
  );
  return { access, refresh, user: { id: user.id, email: user.email, fullName: user.full_name } };
}

export async function refresh(token: string) {
  let payload;
  try { payload = verifyRefresh(token); } catch { throw new HttpError(401, "Invalid refresh", "unauthorized"); }
  const hashed = hashToken(token);
  const r = await pool.query(
    "SELECT * FROM refresh_tokens WHERE token_hash=$1 AND revoked_at IS NULL AND expires_at > now()",
    [hashed]
  );
  if (!r.rowCount) throw new HttpError(401, "Refresh revoked", "unauthorized");
  // rotation
  await pool.query("UPDATE refresh_tokens SET revoked_at=now() WHERE id=$1", [r.rows[0].id]);
  const user = await pool.query("SELECT id, is_platform_admin FROM users WHERE id=$1", [payload.sub]);
  const access = signAccess({ sub: payload.sub, admin: user.rows[0].is_platform_admin });
  const newRefresh = signRefresh(payload.sub);
  await pool.query(
    "INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1,$2, now() + interval '7 days')",
    [payload.sub, hashToken(newRefresh)]
  );
  return { access, refresh: newRefresh };
}

export async function logout(token: string) {
  await pool.query("UPDATE refresh_tokens SET revoked_at=now() WHERE token_hash=$1", [hashToken(token)]);
}