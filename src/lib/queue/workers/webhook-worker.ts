import { Worker, Job } from "bullmq";
import { queues } from "@/lib/queue/client";
import { deliverWebhookDelivery } from "@/modules/webhooks/service";
import { logger, createRequestLogger } from "@/lib/observability/logger";
import { recordQueueJob, recordBusinessEvent } from "@/lib/observability/metrics";

const worker = new Worker(
  "webhooks",
  async (job: Job) => {
    const { deliveryId } = job.data as {
      deliveryId: string;
    };

    const reqLogger = createRequestLogger(job.id ?? `webhook-${Date.now()}`);
    const startTime = Date.now();

    reqLogger.info({ deliveryId }, "Processing webhook delivery");

    await job.updateProgress(10);

    try {
      const result = await deliverWebhookDelivery(deliveryId);

      await job.updateProgress(100);

      const durationMs = Date.now() - startTime;
      recordQueueJob("webhooks", "success", durationMs);
      recordBusinessEvent("webhook_delivered", "webhook");

      reqLogger.info({ deliveryId, statusCode: result.statusCode, durationMs }, "Webhook delivered successfully");

      return { deliveryId, statusCode: result.statusCode, durationMs };
    } catch (error) {
      const durationMs = Date.now() - startTime;
      recordQueueJob("webhooks", "failed", durationMs);
      reqLogger.error({ deliveryId, err: (error as Error).message }, "Webhook delivery failed");
      throw error;
    }
  },
  {
    connection: { url: process.env.REDIS_URL || "redis://localhost:6379" },
    concurrency: 5,
    limiter: { max: 20, duration: 1000 },
  }
);

worker.on("completed", (job) => {
  logger.info({ jobId: job.id, deliveryId: job.data.deliveryId }, "Webhook job completed");
});

worker.on("failed", (job, err) => {
  logger.error({ jobId: job?.id, err: err.message }, "Webhook job failed");
  if (job?.data) {
    recordQueueJob("webhooks", "failed", 0);
  }
});

export default worker;