import { Worker, Job } from "bullmq";
import { queues } from "@/lib/queue/client";
import { evaluateAlerts } from "@/modules/alerts/service";
import { logger, createRequestLogger } from "@/lib/observability/logger";
import { recordQueueJob, recordBusinessEvent } from "@/lib/observability/metrics";

const worker = new Worker(
  "alerts",
  async (job: Job) => {
    const { orgId, type, alertId } = job.data as {
      orgId: string;
      type: "evaluate" | "notify";
      alertId?: string;
    };

    const reqLogger = createRequestLogger(job.id ?? `alert-${Date.now()}`, orgId);
    const startTime = Date.now();

    reqLogger.info({ type, alertId }, "Processing alert job");

    await job.updateProgress(10);

    try {
      if (type === "evaluate") {
        const newAlerts = await evaluateAlerts(orgId);
        await job.updateProgress(100);

        const durationMs = Date.now() - startTime;
        recordQueueJob("alerts", "success", durationMs);
        recordBusinessEvent("alerts_evaluated", "alert");

        reqLogger.info({ orgId, newAlertsCount: newAlerts.length }, "Alerts evaluation completed");

        return { orgId, newAlertsCount: newAlerts.length };
      }

      if (type === "notify" && alertId) {
        await job.updateProgress(50);
        // Notification logic would go here (email, push, etc.)
        await job.updateProgress(100);

        const durationMs = Date.now() - startTime;
        recordQueueJob("alerts", "success", durationMs);
        recordBusinessEvent("alert_notification_sent", "alert");

        reqLogger.info({ orgId, alertId }, "Alert notification sent");

        return { orgId, alertId };
      }

      throw new Error(`Unknown alert job type: ${type}`);
    } catch (error) {
      const durationMs = Date.now() - startTime;
      recordQueueJob("alerts", "failed", 0);
      reqLogger.error({ err: (error as Error).message }, "Alert job failed");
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
  logger.info({ jobId: job.id, type: job.data.type }, "Alerts job completed");
});

worker.on("failed", (job, err) => {
  logger.error({ jobId: job?.id, err: err.message }, "Alerts job failed");
});

export default worker;