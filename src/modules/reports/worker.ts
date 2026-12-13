import { Worker, Job } from "bullmq";
import { queues } from "@/lib/queue/client";
import { generateStockReportPdf, generateKardexReportPdf, generateDashboardReportPdf, StockReportData, KardexReportData, DashboardReportData } from "./pdf-generator";
import { generateAlertsReportPdf } from "./alerts-pdf";
import { generateStockReportXlsx, generateKardexReportXlsx, generateDashboardReportXlsx, generateAlertsReportXlsx } from "./xlsx-generator";
import { getStockReportData, getKardexReportData, getDashboardReportData, getAlertsReportData } from "./service";
import { publishEvent } from "@/lib/sse/server";
import { logger, createRequestLogger } from "@/lib/observability/logger";
import { recordQueueJob, recordBusinessEvent } from "@/lib/observability/metrics";

const worker = new Worker(
  "reports",
  async (job: Job) => {
    const { orgId, type, format, filters } = job.data as {
      orgId: string;
      type: "stock" | "kardex" | "dashboard" | "alerts" | "abc";
      format: "pdf" | "xlsx";
      filters: Record<string, unknown>;
    };

    const reqLogger = createRequestLogger(job.id ?? `job-${Date.now()}`, orgId);
    const startTime = Date.now();

    reqLogger.info({ type, format, filters }, "Starting report generation");

    await job.updateProgress(10);

    try {
      let buffer: Buffer;
      let filename: string;
      let mimeType: string;

      switch (type) {
        case "stock": {
          const data = await getStockReportData(orgId, filters);
          await job.updateProgress(30);

          if (format === "pdf") {
            const blob = await generateStockReportPdf(data);
            buffer = Buffer.from(await blob.arrayBuffer());
            filename = `existencias-${orgId}-${Date.now()}.pdf`;
            mimeType = "application/pdf";
          } else {
            buffer = await generateStockReportXlsx(data);
            filename = `existencias-${orgId}-${Date.now()}.xlsx`;
            mimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
          }
          break;
        }

        case "kardex": {
          const { productId } = filters as { productId: string };
          const data = await getKardexReportData(orgId, productId);
          await job.updateProgress(30);

          if (format === "pdf") {
            const blob = await generateKardexReportPdf(data);
            buffer = Buffer.from(await blob.arrayBuffer());
            filename = `kardex-${productId}-${Date.now()}.pdf`;
            mimeType = "application/pdf";
          } else {
            buffer = await generateKardexReportXlsx(data);
            filename = `kardex-${productId}-${Date.now()}.xlsx`;
            mimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
          }
          break;
        }

        case "dashboard": {
          const data = await getDashboardReportData(orgId);
          await job.updateProgress(30);

          if (format === "pdf") {
            const blob = await generateDashboardReportPdf(data);
            buffer = Buffer.from(await blob.arrayBuffer());
            filename = `dashboard-${orgId}-${Date.now()}.pdf`;
            mimeType = "application/pdf";
          } else {
            buffer = await generateDashboardReportXlsx(data);
            filename = `dashboard-${orgId}-${Date.now()}.xlsx`;
            mimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
          }
          break;
        }

        case "alerts": {
          const data = await getAlertsReportData(orgId, filters);
          await job.updateProgress(30);

          if (format === "pdf") {
            const blob = await generateAlertsReportPdf(data);
            buffer = Buffer.from(await blob.arrayBuffer());
            filename = `alertas-${orgId}-${Date.now()}.pdf`;
            mimeType = "application/pdf";
          } else {
            buffer = await generateAlertsReportXlsx(data);
            filename = `alertas-${orgId}-${Date.now()}.xlsx`;
            mimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
          }
          break;
        }

        default:
          throw new Error(`Tipo de reporte desconocido: ${type}`);
      }

      await job.updateProgress(80);

      const filePath = `/tmp/${filename}`;
      const fs = await import("fs/promises");
      await fs.writeFile(filePath, buffer);

      await job.updateProgress(100);

      await publishEvent(orgId, "dashboard", "report_ready", {
        type,
        format,
        filename,
        downloadUrl: `/api/reports/download/${filename}`,
      });

      const durationMs = Date.now() - startTime;
      recordQueueJob("reports", "success", durationMs);
      recordBusinessEvent("report_generated", type);

      reqLogger.info({ filename, size: buffer.length, durationMs }, "Report generated successfully");

      return { filename, path: filePath, mimeType, size: buffer.length };
    } catch (error) {
      const durationMs = Date.now() - startTime;
      recordQueueJob("reports", "failed", durationMs);
      reqLogger.error({ err: (error as Error).message, type, format }, "Report generation failed");
      await job.updateProgress(100);
      throw error;
    }
  },
  {
    connection: { url: process.env.REDIS_URL || "redis://localhost:6379" },
    concurrency: 2,
    limiter: { max: 5, duration: 60000 },
  }
);

worker.on("completed", (job) => {
  logger.info({ jobId: job.id, type: job.data.type }, "Report job completed");
});

worker.on("failed", (job, err) => {
  logger.error({ jobId: job?.id, err: err.message }, "Report job failed");
  if (job?.data) {
    publishEvent(job.data.orgId, "dashboard", "report_failed", {
      type: job.data.type,
      format: job.data.format,
      error: err.message,
    }).catch(console.error);
  }
});

export default worker;