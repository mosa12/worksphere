import { Queue, Worker, QueueEvents } from "bullmq";
import { redis } from "../redis";
import { logger } from "../utils/logger";

export const notificationQueue = new Queue("notifications", { connection: redis });

export type NotificationJob = {
  orgId: string;
  taskId: string;
  actorId: string;
  newStatus: string;
  version: number;
};

/**
 * Idempotent enqueue: job id derived from (taskId, version) so retries
 * or duplicate calls from the same transaction collapse into one job.
 */
export async function enqueueNotification(payload: NotificationJob) {
  const jobId = `notif-${payload.taskId}-v${payload.version}`;
  await notificationQueue.add("task-notification", payload, {
    jobId,
    attempts: 5,
    backoff: { type: "exponential", delay: 1000 },
    removeOnComplete: 1000,
    removeOnFail: false,
  });
  logger.info({ jobId }, "notification enqueued");
}