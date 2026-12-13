import { Worker, Job } from "bullmq";
import { queues } from "@/lib/queue/client";
import { logger, createRequestLogger } from "@/lib/observability/logger";
import { recordQueueJob, recordBusinessEvent } from "@/lib/observability/metrics";

const worker = new Worker(
  "emails",
  async (job: Job) => {
    const { to, subject, html, attachments } = job.data as {
      to: string;
      subject: string;
      html: string;
      attachments?: Array<{ filename: string; content: Buffer }>;
    };

    const reqLogger = createRequestLogger(job.id ?? `email-${Date.now()}`);
    const startTime = Date.now();

    reqLogger.info({ to, subject }, "Processing email job");

    await job.updateProgress(10);

    try {
      // In a real implementation, this would use nodemailer or similar
      // For now, we'll log and simulate sending
      await job.updateProgress(50);

      // Simulate email sending
      await new Promise((resolve) => setTimeout(resolve, 100));

      await job.updateProgress(100);

      const durationMs = Date.now() - startTime;
      recordQueueJob("emails", "success", durationMs);
      recordBusinessEvent("email_sent", "email");

      reqLogger.info({ to, subject, durationMs }, "Email sent successfully");

      return { to, subject, durationMs };
    } catch (error) {
      const durationMs = Date.now() - startTime;
      recordQueueJob("emails", "failed", durationMs);
      reqLogger.error({ to, err: (error as Error).message }, "Email sending failed");
      throw error;
    }
  },
  {
    connection: { url: process.env.REDIS_URL || "redis://localhost:6379" },
    concurrency: 3,
    limiter: { max: 30, duration: 60000 },
  }
);

worker.on("completed", (job) => {
  logger.info({ jobId: job.id, to: job.data.to }, "Email job completed");
});

worker.on("failed", (job, err) => {
  logger.error({ jobId: job?.id, err: err.message }, "Email job failed");
});

export default worker;