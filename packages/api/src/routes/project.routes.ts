import { Router } from "express";
import { z } from "zod";
import { authenticate, requireOrg, requireRole } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import * as projects from "../services/project.service";
import { recordAudit } from "../services/audit.service";

export const projectRouter = Router();
projectRouter.use(authenticate);

projectRouter.get("/orgs/:orgId/projects", requireOrg("orgId"), async (req, res, next) => {
  try { res.json({ data: await projects.listProjects(req.params.orgId) }); } catch (e) { next(e); }
});

const createSchema = z.object({ name: z.string().min(1).max(200), description: z.string().max(2000).optional() });
projectRouter.post(
  "/orgs/:orgId/projects",
  requireOrg("orgId"),
  requireRole("owner", "pm"),
  validateBody(createSchema),
  async (req, res, next) => {
    try {
      const p = await projects.createProject(req.params.orgId, req.auth!.userId, req.body.name, req.body.description);
      await recordAudit({
        orgId: req.params.orgId, actorId: req.auth!.userId,
        action: "project.created", entity: "project", entityId: p.id, requestId: req.requestId,
      });
      res.status(201).json(p);
    } catch (e) { next(e); }
  }
);

projectRouter.get(
  "/orgs/:orgId/projects/:projectId",
  requireOrg("orgId"),
  async (req, res, next) => {
    try {
      const p = await projects.getProject(req.params.orgId, req.params.projectId);
      const analytics = await projects.projectAnalytics(req.params.orgId, req.params.projectId);
      res.json({ project: p, analytics });
    } catch (e) { next(e); }
  }
);