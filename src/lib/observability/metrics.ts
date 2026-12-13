import { Registry, Counter, Histogram, Gauge, collectDefaultMetrics } from "prom-client";

export const register = new Registry();

collectDefaultMetrics({ register, prefix: "omnistock_" });

export const httpRequestsTotal = new Counter({
  name: "omnistock_http_requests_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "path", "status_code"],
  registers: [register],
});

export const httpRequestDuration = new Histogram({
  name: "omnistock_http_request_duration_seconds",
  help: "HTTP request duration in seconds",
  labelNames: ["method", "path"],
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [register],
});

export const dbQueryDuration = new Histogram({
  name: "omnistock_db_query_duration_seconds",
  help: "Database query duration in seconds",
  labelNames: ["operation", "table"],
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1],
  registers: [register],
});

export const dbQueryErrors = new Counter({
  name: "omnistock_db_query_errors_total",
  help: "Total number of database query errors",
  labelNames: ["operation", "table", "error_type"],
  registers: [register],
});

export const activeUsers = new Gauge({
  name: "omnistock_active_users",
  help: "Number of currently active users",
  labelNames: ["org_id"],
  registers: [register],
});

export const queueJobsTotal = new Counter({
  name: "omnistock_queue_jobs_total",
  help: "Total number of queue jobs processed",
  labelNames: ["queue", "status"],
  registers: [register],
});

export const queueJobDuration = new Histogram({
  name: "omnistock_queue_job_duration_seconds",
  help: "Queue job processing duration in seconds",
  labelNames: ["queue"],
  buckets: [1, 5, 10, 30, 60, 120, 300, 600],
  registers: [register],
});

export const sseConnections = new Gauge({
  name: "omnistock_sse_connections",
  help: "Number of active SSE connections",
  labelNames: ["org_id"],
  registers: [register],
});

export const cacheHits = new Counter({
  name: "omnistock_cache_hits_total",
  help: "Total number of cache hits",
  labelNames: ["cache_type"],
  registers: [register],
});

export const cacheMisses = new Counter({
  name: "omnistock_cache_misses_total",
  help: "Total number of cache misses",
  labelNames: ["cache_type"],
  registers: [register],
});

export const reportGenerationDuration = new Histogram({
  name: "omnistock_report_generation_duration_seconds",
  help: "Report generation duration in seconds",
  labelNames: ["report_type", "format"],
  buckets: [1, 5, 10, 30, 60, 120, 300],
  registers: [register],
});

export const businessEvents = new Counter({
  name: "omnistock_business_events_total",
  help: "Total number of business events",
  labelNames: ["event_type", "entity"],
  registers: [register],
});

export function recordHttpRequest(method: string, path: string, statusCode: number, durationMs: number) {
  httpRequestsTotal.inc({ method, path, status_code: String(statusCode) });
  httpRequestDuration.observe({ method, path }, durationMs / 1000);
}

export function recordDbQuery(operation: string, table: string, durationMs: number, error?: Error) {
  dbQueryDuration.observe({ operation, table }, durationMs / 1000);
  if (error) {
    dbQueryErrors.inc({ operation, table, error_type: error.name });
  }
}

export function recordQueueJob(queue: string, status: "success" | "failed", durationMs: number) {
  queueJobsTotal.inc({ queue, status });
  queueJobDuration.observe({ queue }, durationMs / 1000);
}

export function recordBusinessEvent(eventType: string, entity: string) {
  businessEvents.inc({ event_type: eventType, entity });
}

export async function getMetrics(): Promise<string> {
  return register.metrics();
}

export async function getContentType(): Promise<string> {
  return register.contentType;
}