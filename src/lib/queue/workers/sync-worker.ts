import { Worker, Job } from "bullmq";
import { queues } from "@/lib/queue/client";
import { logger, createRequestLogger } from "@/lib/observability/logger";
import { recordQueueJob, recordBusinessEvent } from "@/lib/observability/metrics";

const worker = new Worker(
  "sync",
  async (job: Job) => {
    const { orgId, entity, action, data } = job.data as {
      orgId: string;
      entity: string;
      action: "create" | "update" | "delete";
      data: unknown;
    };

    const reqLogger = createRequestLogger(job.id ?? `sync-${Date.now()}`, orgId);
    const startTime = Date.now();

    reqLogger.info({ entity, action }, "Processing sync job");

    await job.updateProgress(10);

    try {
      // In a real implementation, this would sync with external systems
      // For now, we'll log and simulate
      await job.updateProgress(50);
      await new Promise((resolve) => setTimeout(resolve, 50));
      await job.updateProgress(100);

      const durationMs = Date.now() - startTime;
      recordQueueJob("sync", "success", durationMs);
      recordBusinessEvent("sync_completed", entity);

      reqLogger.info({ entity, action, durationMs }, "Sync completed");

      return { orgId, entity, action, durationMs };
    } catch (error) {
      const durationMs = Date.now() - startTime;
      recordQueueJob("sync", "failed", durationMs);
      reqLogger.error({ entity, err: (error as Error).message }, "Sync job failed");
      throw error;
    }
  },
  {
    connection: { url: process.env.REDIS_URL || "redis://localhost:6379" },
    concurrency: 2,
    limiter: { max: 10, duration: 1000 },
  }
);

worker.on("completed", (job) => {
  logger.info({ jobId: job.id, entity: job.data.entity }, "Sync job completed");
});

worker.on("failed", (job, err) => {
  logger.error({ jobId: job?.id, err: err.message }, "Sync job failed");
});

export default worker;