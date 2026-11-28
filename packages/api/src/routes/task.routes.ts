import { Router } from "express";
import { z } from "zod";
import { pool } from "../db";
import { authenticate, requireOrg } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import * as tasks from "../services/task.service";

export const taskRouter = Router();
taskRouter.use(authenticate);

taskRouter.get(
  "/orgs/:orgId/projects/:projectId/tasks",
  requireOrg("orgId"),
  async (req, res, next) => {
    try { res.json({ data: await tasks.listTasks(req.params.orgId, req.params.projectId) }); }
    catch (e) { next(e); }
  }
);

const createSchema = z.object({ title: z.string().min(1).max(200), description: z.string().max(4000).optional() });
taskRouter.post(
  "/orgs/:orgId/projects/:projectId/tasks",
  requireOrg("orgId"),
  validateBody(createSchema),
  async (req, res, next) => {
    try {
      const r = await pool.query(
        `INSERT INTO tasks (org_id, project_id, title, description) VALUES ($1,$2,$3,$4) RETURNING *`,
        [req.params.orgId, req.params.projectId, req.body.title, req.body.description ?? null]
      );
      res.status(201).json(r.rows[0]);
    } catch (e) { next(e); }
  }
);

const updateSchema = z.object({
  expectedVersion: z.number().int().positive(),
  status: z.enum(["todo", "in_progress", "review", "done"]),
});
taskRouter.patch(
  "/orgs/:orgId/tasks/:taskId",
  requireOrg("orgId"),
  validateBody(updateSchema),
  async (req, res, next) => {
    try {
      const updated = await tasks.updateTaskStatus({
        orgId: req.params.orgId,
        taskId: req.params.taskId,
        actorId: req.auth!.userId,
        expectedVersion: req.body.expectedVersion,
        newStatus: req.body.status,
        requestId: req.requestId,
      });
      res.json(updated);
    } catch (e) { next(e); }
  }
);

taskRouter.get(
  "/orgs/:orgId/tasks/:taskId/activity",
  requireOrg("orgId"),
  async (req, res, next) => {
    try {
      const r = await pool.query(
        `SELECT a.*, u.full_name AS actor_name FROM task_activity a
         JOIN users u ON u.id=a.actor_id
         WHERE a.task_id=$1 AND a.org_id=$2 ORDER BY a.created_at DESC LIMIT 200`,
        [req.params.taskId, req.params.orgId]
      );
      res.json({ data: r.rows });
    } catch (e) { next(e); }
  }
);