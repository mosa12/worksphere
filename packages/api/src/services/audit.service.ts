import { pool } from "../db";

export async function recordAudit(params: {
  orgId?: string | null;
  actorId?: string | null;
  action: string;
  entity?: string;
  entityId?: string;
  metadata?: any;
  requestId?: string;
}) {
  await pool.query(
    `INSERT INTO audit_events (org_id, actor_id, action, entity, entity_id, metadata, request_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [params.orgId ?? null, params.actorId ?? null, params.action, params.entity ?? null,
     params.entityId ?? null, params.metadata ?? null, params.requestId ?? null]
  );
}