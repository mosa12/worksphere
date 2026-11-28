import { pool, withTransaction } from "../db";
import { HttpError } from "../middleware/errorHandler";
import { recordAudit } from "./audit.service";
import { enqueueNotification } from "../jobs/queue";

export async function listTasks(orgId: string, projectId: string) {
  const r = await pool.query(
    "SELECT * FROM tasks WHERE org_id=$1 AND project_id=$2 ORDER BY created_at DESC LIMIT 500",
    [orgId, projectId]
  );
  return r.rows;
}

/**
 * Optimistic concurrency: the client MUST send the version it read.
 * UPDATE only succeeds if version matches, guaranteeing no silent overwrite.
 * The activity row is inserted inside the same transaction as the task update,
 * so history and state change together (atomicity).
 */
export async function updateTaskStatus(params: {
  orgId: string;
  taskId: string;
  actorId: string;
  expectedVersion: number;
  newStatus: "todo" | "in_progress" | "review" | "done";
  requestId?: string;
}) {
  return withTransaction(async (c) => {
    const cur = await c.query(
      "SELECT id, status, version, project_id FROM tasks WHERE id=$1 AND org_id=$2 FOR UPDATE",
      [params.taskId, params.orgId]
    );
    if (!cur.rowCount) throw new HttpError(404, "Task not found", "not_found");
    const task = cur.rows[0];
    if (task.version !== params.expectedVersion) {
      throw new HttpError(
        409,
        "Task was modified by someone else. Reload and retry.",
        "conflict",
        { currentVersion: task.version }
      );
    }
    if (task.status === params.newStatus) {
      // idempotent no-op
      return { task: { ...task, status: task.status, version: task.version }, changed: false };
    }
    const upd = await c.query(
      `UPDATE tasks SET status=$1, version=version+1, updated_at=now()
       WHERE id=$2 AND version=$3 RETURNING *`,
      [params.newStatus, params.taskId, params.expectedVersion]
    );
    if (upd.rowCount === 0) throw new HttpError(409, "Conflict", "conflict");

    await c.query(
      `INSERT INTO task_activity (org_id, task_id, actor_id, event_type, from_status, to_status, metadata)
       VALUES ($1,$2,$3,'status_changed',$4,$5,$6)`,
      [params.orgId, params.taskId, params.actorId, task.status, params.newStatus,
       JSON.stringify({ version: upd.rows[0].version })]
    );
    return { task: upd.rows[0], changed: true };
  }).then(async (result) => {
    if (result.changed) {
      await recordAudit({
        orgId: params.orgId,
        actorId: params.actorId,
        action: "task.status_changed",
        entity: "task",
        entityId: params.taskId,
        requestId: params.requestId,
      });
      // Idempotent notification: keyed by activity identity
      await enqueueNotification({
        orgId: params.orgId,
        taskId: params.taskId,
        actorId: params.actorId,
        newStatus: params.newStatus,
        version: result.task.version,
      });
    }
    return result.task;
  });
}