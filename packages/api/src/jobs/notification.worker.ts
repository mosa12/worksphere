import { Worker } from "bullmq";
import { redis } from "../redis";
import { pool } from "../db";
import { logger } from "../utils/logger";

/**
 * Idempotent worker: uses processed_webhooks table as dedupe ledger
 * (generalizable event ledger). If the same job runs again (worker restart,
 * retry after crash), we skip side effects.
 */
const worker = new Worker(
  "notifications",
  async (job) => {
    const { taskId, version, newStatus } = job.data as any;
    const eventId = `notif:${taskId}:v${version}`;
    const inserted = await pool.query(
      "INSERT INTO processed_webhooks (event_id) VALUES ($1) ON CONFLICT DO NOTHING RETURNING event_id",
      [eventId]
    );
    if (inserted.rowCount === 0) {
      logger.info({ eventId }, "duplicate notification skipped");
      return;
    }
    // Simulated email/push send (swap for real provider in Assessment 08)
    logger.info({ eventId, taskId, newStatus }, "notification sent");
  },
  { connection: redis, concurrency: 5 }
);

worker.on("failed", (job, err) => {
  logger.error({ jobId: job?.id, err: err.message, attempts: job?.attemptsMade }, "notification failed");
});

process.on("SIGTERM", async () => {
  await worker.close();
  process.exit(0);
});

logger.info("notification worker started");