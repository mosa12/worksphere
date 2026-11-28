import { Router } from "express";
import { z } from "zod";
import { pool } from "../db";
import { authenticate, requireOrg, requireRole } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { recordAudit } from "../services/audit.service";

export const orgRouter = Router();
orgRouter.use(authenticate);

orgRouter.get("/orgs", async (req, res, next) => {
  try {
    const r = await pool.query(
      `SELECT o.*, m.role FROM organizations o
       JOIN memberships m ON m.org_id=o.id
       WHERE m.user_id=$1 ORDER BY o.created_at DESC`,
      [req.auth!.userId]
    );
    res.json({ data: r.rows });
  } catch (e) { next(e); }
});

const createOrgSchema = z.object({ name: z.string().min(1), slug: z.string().min(3).regex(/^[a-z0-9-]+$/) });
orgRouter.post("/orgs", validateBody(createOrgSchema), async (req, res, next) => {
  try {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const org = await client.query(
        "INSERT INTO organizations (name, slug) VALUES ($1,$2) RETURNING *",
        [req.body.name, req.body.slug]
      );
      await client.query(
        "INSERT INTO memberships (org_id, user_id, role) VALUES ($1,$2,'owner')",
        [org.rows[0].id, req.auth!.userId]
      );
      await client.query("COMMIT");
      await recordAudit({
        orgId: org.rows[0].id,
        actorId: req.auth!.userId,
        action: "org.created",
        entity: "organization",
        entityId: org.rows[0].id,
        requestId: req.requestId,
      });
      res.status(201).json(org.rows[0]);
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }
  } catch (e) { next(e); }
});

// Invitations (minimal: create user + membership directly)
const inviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(["owner", "pm", "member", "auditor"]),
  password: z.string().min(8),
  fullName: z.string().min(1),
});
orgRouter.post(
  "/orgs/:orgId/invitations",
  requireOrg("orgId"),
  requireRole("owner", "pm"),
  validateBody(inviteSchema),
  async (req, res, next) => {
    try {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const user = await client.query(
          `INSERT INTO users (email, password_hash, full_name)
           VALUES ($1, crypt($2, gen_salt('bf')), $3)
           ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
           RETURNING id, email`,
          [req.body.email, req.body.password, req.body.fullName]
        );
        await client.query(
          `INSERT INTO memberships (org_id, user_id, role)
           VALUES ($1,$2,$3) ON CONFLICT (org_id,user_id) DO UPDATE SET role = EXCLUDED.role`,
          [req.params.orgId, user.rows[0].id, req.body.role]
        );
        await client.query("COMMIT");
        await recordAudit({
          orgId: req.params.orgId,
          actorId: req.auth!.userId,
          action: "member.invited",
          entity: "user",
          entityId: user.rows[0].id,
          requestId: req.requestId,
        });
        res.status(201).json(user.rows[0]);
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      } finally { client.release(); }
    } catch (e) { next(e); }
  }
);

// Audit log view (owner/auditor)
orgRouter.get(
  "/orgs/:orgId/audit-logs",
  requireOrg("orgId"),
  requireRole("owner", "auditor"),
  async (req, res, next) => {
    try {
      const r = await pool.query(
        "SELECT * FROM audit_events WHERE org_id=$1 ORDER BY created_at DESC LIMIT 200",
        [req.params.orgId]
      );
      res.json({ data: r.rows });
    } catch (e) { next(e); }
  }
);