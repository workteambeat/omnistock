import { db } from "@/lib/db/client";
import { organizations } from "@/lib/db/schema";
import { evaluateAlerts } from "../alerts/service";
import { createNotification } from "../notifications/service";

export interface JobResult {
  jobId: string;
  orgId: string;
  success: boolean;
  alertsCreated: number;
  notificationsCreated: number;
  error?: string;
  duration: number;
}

export async function evaluateAlertsForAllOrgs(): Promise<JobResult[]> {
  const results: JobResult[] = [];

  // Get all active organizations
  const orgs = await db.select({ id: organizations.id, name: organizations.name }).from(organizations);

  for (const org of orgs) {
    const jobId = crypto.randomUUID();
    const orgStartTime = Date.now();

    try {
      // Evaluate alerts for this org
      const alerts = await evaluateAlerts(org.id);

      // Create notifications for critical alerts
      let notificationsCreated = 0;
      for (const alert of alerts) {
        if (alert.type === "out_of_stock" || alert.type === "expired") {
          await createNotification({
            orgId: org.id,
            type: alert.type === "out_of_stock" ? "alert" : "warning",
            title: alert.type === "out_of_stock" ? "Sin stock" : "Producto vencido",
            message: alert.message,
            href: "/alerts",
          });
          notificationsCreated++;
        }
      }

      results.push({
        jobId,
        orgId: org.id,
        success: true,
        alertsCreated: alerts.length,
        notificationsCreated,
        duration: Date.now() - orgStartTime,
      });
    } catch (error) {
      results.push({
        jobId,
        orgId: org.id,
        success: false,
        alertsCreated: 0,
        notificationsCreated: 0,
        error: error instanceof Error ? error.message : "Unknown error",
        duration: Date.now() - orgStartTime,
      });
    }
  }

  return results;
}

export async function evaluateAlertsForOrg(orgId: string): Promise<JobResult> {
  const jobId = crypto.randomUUID();
  const startTime = Date.now();

  try {
    const alerts = await evaluateAlerts(orgId);

    let notificationsCreated = 0;
    for (const alert of alerts) {
      if (alert.type === "out_of_stock" || alert.type === "expired") {
        await createNotification({
          orgId,
          type: alert.type === "out_of_stock" ? "alert" : "warning",
          title: alert.type === "out_of_stock" ? "Sin stock" : "Producto vencido",
          message: alert.message,
          href: "/alerts",
        });
        notificationsCreated++;
      }
    }

    return {
      jobId,
      orgId,
      success: true,
      alertsCreated: alerts.length,
      notificationsCreated,
      duration: Date.now() - startTime,
    };
  } catch (error) {
    return {
      jobId,
      orgId,
      success: false,
      alertsCreated: 0,
      notificationsCreated: 0,
      error: error instanceof Error ? error.message : "Unknown error",
      duration: Date.now() - startTime,
    };
  }
}

// Simple in-memory job scheduler (in production, use a proper job queue like BullMQ)
let schedulerInterval: NodeJS.Timeout | null = null;

export function startAlertScheduler(intervalMs: number = 300000) { // Default: 5 minutes
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
  }

  schedulerInterval = setInterval(async () => {
    console.log("[AlertScheduler] Running alert evaluation...");
    const results = await evaluateAlertsForAllOrgs();
    const successCount = results.filter((r) => r.success).length;
    const totalAlerts = results.reduce((sum, r) => sum + r.alertsCreated, 0);
    console.log(`[AlertScheduler] Completed: ${successCount}/${results.length} orgs, ${totalAlerts} alerts created`);
  }, intervalMs);

  console.log(`[AlertScheduler] Started with interval ${intervalMs}ms`);
}

export function stopAlertScheduler() {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
    console.log("[AlertScheduler] Stopped");
  }
}