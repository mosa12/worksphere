import { Router } from "express";
import crypto from "crypto";
import { pool } from "../db";
import { config } from "../config";
import { logger } from "../utils/logger";

export const webhookRouter = Router();

/**
 * External webhook receiver (e.g., email provider delivery events).
 * - Verifies HMAC signature over raw body
 * - Deduplicates events by event_id (idempotent)
 */
webhookRouter.post("/webhooks/email", async (req, res) => {
  const sig = req.header("x-signature") || "";
  const raw = JSON.stringify(req.body);
  const expected = crypto.createHmac("sha256", config.webhookSecret).update(raw).digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: { code: "unauthorized", message: "bad signature" } });
  }
  const eventId = req.body?.eventId;
  if (!eventId) return res.status(400).json({ error: { code: "bad_request", message: "eventId required" } });
  const inserted = await pool.query(
    "INSERT INTO processed_webhooks (event_id) VALUES ($1) ON CONFLICT DO NOTHING RETURNING event_id",
    [`webhook:${eventId}`]
  );
  if (inserted.rowCount === 0) return res.json({ status: "duplicate_ignored" });
  logger.info({ eventId }, "webhook processed");
  res.json({ status: "ok" });
});