import { db } from "@/lib/db/client";
import { getRedis } from "@/lib/sse/server";
import { queues } from "@/lib/queue/client";

interface HealthCheckResult {
  status: "healthy" | "degraded" | "unhealthy";
  timestamp: string;
  checks: Record<string, { status: "healthy" | "degraded" | "unhealthy"; latencyMs?: number; message?: string }>;
}

async function checkDatabase(): Promise<{ status: "healthy" | "degraded" | "unhealthy"; latencyMs: number; message?: string }> {
  const start = Date.now();
  try {
    await db.execute("SELECT 1");
    return { status: "healthy", latencyMs: Date.now() - start };
  } catch (error) {
    return { status: "unhealthy", latencyMs: Date.now() - start, message: (error as Error).message };
  }
}

async function checkRedis(): Promise<{ status: "healthy" | "degraded" | "unhealthy"; latencyMs: number; message?: string }> {
  const start = Date.now();
  try {
    const redis = getRedis();
    await redis.ping();
    return { status: "healthy", latencyMs: Date.now() - start };
  } catch (error) {
    return { status: "unhealthy", latencyMs: Date.now() - start, message: (error as Error).message };
  }
}

async function checkQueues(): Promise<{ status: "healthy" | "degraded" | "unhealthy"; latencyMs: number; message?: string }> {
  const start = Date.now();
  try {
    const results = await Promise.all(
      Object.entries(queues).map(async ([name, queue]) => {
        const counts = await queue.getJobCounts("waiting", "active", "completed", "failed", "delayed");
        return { name, counts };
      })
    );
    return { status: "healthy", latencyMs: Date.now() - start, message: `Queues: ${results.map((r) => `${r.name}=${r.counts.waiting}w/${r.counts.active}a/${r.counts.failed}f`).join(", ")}` };
  } catch (error) {
    return { status: "unhealthy", latencyMs: Date.now() - start, message: (error as Error).message };
  }
}

async function checkSSE(): Promise<{ status: "healthy" | "degraded" | "unhealthy"; latencyMs: number; message?: string }> {
  const start = Date.now();
  try {
    return { status: "healthy", latencyMs: Date.now() - start };
  } catch (error) {
    return { status: "unhealthy", latencyMs: Date.now() - start, message: (error as Error).message };
  }
}

export async function runHealthChecks(): Promise<HealthCheckResult> {
  const [db, redis, queuesCheck, sse] = await Promise.all([
    checkDatabase(),
    checkRedis(),
    checkQueues(),
    checkSSE(),
  ]);

  const checks = { database: db, redis, queues: queuesCheck, sse };
  const unhealthy = Object.values(checks).some((c) => c.status === "unhealthy");
  const degraded = Object.values(checks).some((c) => c.status === "degraded");

  return {
    status: unhealthy ? "unhealthy" : degraded ? "degraded" : "healthy",
    timestamp: new Date().toISOString(),
    checks,
  };
}