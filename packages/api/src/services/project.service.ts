import { pool, withTransaction } from "../db";
import { HttpError } from "../middleware/errorHandler";

export async function listProjects(orgId: string) {
  const r = await pool.query(
    "SELECT * FROM projects WHERE org_id=$1 ORDER BY created_at DESC LIMIT 200",
    [orgId]
  );
  return r.rows;
}

export async function createProject(
  orgId: string,
  userId: string,
  name: string,
  description?: string
) {
  const r = await pool.query(
    "INSERT INTO projects (org_id, name, description, created_by) VALUES ($1,$2,$3,$4) RETURNING *",
    [orgId, name, description ?? null, userId]
  );
  return r.rows[0];
}

export async function getProject(orgId: string, projectId: string) {
  const r = await pool.query(
    "SELECT * FROM projects WHERE id=$1 AND org_id=$2",
    [projectId, orgId]
  );
  if (!r.rowCount) throw new HttpError(404, "Project not found", "not_found");
  return r.rows[0];
}

/**
 * Bounded call to FastAPI analytics.
 * Uses timeout + retry-safe idempotent GET only.
 */
export async function projectAnalytics(orgId: string, projectId: string) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3000);
  try {
    const res = await fetch(
      `${process.env.ANALYTICS_URL || "http://localhost:8000"}/analytics/project/${projectId}?org_id=${orgId}`,
      {
        headers: {
          Authorization: `Bearer ${process.env.ANALYTICS_TOKEN || "dev-analytics-token"}`,
        },
        signal: ctrl.signal,
      }
    );
    if (!res.ok) return { available: false };
    return await res.json();
  } catch {
    return { available: false };
  } finally {
    clearTimeout(timer);
  }
}