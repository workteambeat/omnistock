import { db } from "@/lib/db/client";
import { webhooks, webhookDeliveries } from "@/lib/db/schema";
import { eq, and, desc, lt, or, isNull } from "drizzle-orm";
import { createHmac } from "crypto";

export interface WebhookPayload {
  event: string;
  orgId: string;
  data: Record<string, unknown>;
  timestamp: string;
}

export interface WebhookConfig {
  id: string;
  orgId: string;
  url: string;
  events: string[];
  secret: string | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface WebhookDelivery {
  id: string;
  orgId: string;
  webhookId: string;
  event: string;
  payload: unknown;
  status: "pending" | "success" | "failed";
  attempt: number;
  maxAttempts: number;
  nextRetryAt: Date | null;
  responseStatus: number | null;
  responseBody: string | null;
  error: string | null;
  createdAt: Date;
  completedAt: Date | null;
}

// Event types
export const WebhookEvents = {
  PRODUCT_CREATED: "product.created",
  PRODUCT_UPDATED: "product.updated",
  PRODUCT_DELETED: "product.deleted",
  STOCK_LOW: "stock.low",
  STOCK_OUT: "stock.out",
  STOCK_MOVEMENT: "stock.movement",
  ORDER_CREATED: "order.created",
  ORDER_CONFIRMED: "order.confirmed",
  ORDER_DISPATCHED: "order.dispatched",
  TRANSFER_CREATED: "transfer.created",
  TRANSFER_COMPLETED: "transfer.completed",
  ALERT_CREATED: "alert.created",
} as const;

export type WebhookEvent = typeof WebhookEvents[keyof typeof WebhookEvents];

function generateSignature(payload: WebhookPayload, secret: string): string {
  return createHmac("sha256", secret).update(JSON.stringify(payload)).digest("hex");
}

function calculateNextRetry(attempt: number): Date {
  // Exponential backoff: 1min, 5min, 15min, 1hr, 6hr
  const delays = [1, 5, 15, 60, 360];
  const delayMinutes = delays[Math.min(attempt, delays.length - 1)];
  return new Date(Date.now() + delayMinutes * 60 * 1000);
}

// Webhook CRUD
export async function listWebhooks(orgId: string): Promise<WebhookConfig[]> {
  return db
    .select()
    .from(webhooks)
    .where(eq(webhooks.orgId, orgId))
    .orderBy(desc(webhooks.createdAt));
}

export async function registerWebhook(config: Omit<WebhookConfig, "id" | "createdAt" | "updatedAt">): Promise<WebhookConfig> {
  const [webhook] = await db
    .insert(webhooks)
    .values({
      orgId: config.orgId,
      url: config.url,
      events: config.events,
      secret: config.secret,
      active: config.active,
    })
    .returning();
  return webhook;
}

export async function getWebhook(orgId: string, id: string): Promise<WebhookConfig | null> {
  const [result] = await db
    .select()
    .from(webhooks)
    .where(and(eq(webhooks.id, id), eq(webhooks.orgId, orgId)));
  return result ?? null;
}

export async function updateWebhook(orgId: string, id: string, data: Partial<Omit<WebhookConfig, "id" | "orgId" | "createdAt">>): Promise<WebhookConfig | null> {
  const [result] = await db
    .update(webhooks)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(webhooks.id, id), eq(webhooks.orgId, orgId)))
    .returning();
  return result ?? null;
}

export async function deleteWebhook(orgId: string, id: string): Promise<boolean> {
  const result = await db
    .delete(webhooks)
    .where(and(eq(webhooks.id, id), eq(webhooks.orgId, orgId)));
  return (result.rowCount ?? 0) > 0;
}

// Trigger webhook - creates delivery records
export async function triggerWebhook(orgId: string, event: string, data: Record<string, unknown>): Promise<void> {
  const orgWebhooks = await db
    .select()
    .from(webhooks)
    .where(and(eq(webhooks.orgId, orgId), eq(webhooks.active, true)));

  const matchingWebhooks = orgWebhooks.filter((w) => w.events.includes(event));
  if (matchingWebhooks.length === 0) return;

  const payload: WebhookPayload = {
    event,
    orgId,
    data,
    timestamp: new Date().toISOString(),
  };

  // Create delivery records
  const deliveries = await db
    .insert(webhookDeliveries)
    .values(
      matchingWebhooks.map((webhook) => ({
        orgId,
        webhookId: webhook.id,
        event,
        payload,
        status: "pending",
        attempt: 0,
        maxAttempts: 5,
        nextRetryAt: new Date(),
      }))
    )
    .returning();

  // Process deliveries asynchronously
  for (const delivery of deliveries) {
    processDelivery(delivery as WebhookDelivery & { status: string }, matchingWebhooks.find((w) => w.id === delivery.webhookId)!);
  }
}

// Process a single delivery with retries
async function processDelivery(
  delivery: WebhookDelivery & { status: string },
  webhook: WebhookConfig
): Promise<void> {
  // Update attempt
  await db
    .update(webhookDeliveries)
    .set({ attempt: delivery.attempt + 1, status: "pending" })
    .where(eq(webhookDeliveries.id, delivery.id));

  try {
    // Construct full payload for signature
    const fullPayload: WebhookPayload = {
      event: delivery.event,
      orgId: delivery.orgId,
      data: delivery.payload as Record<string, unknown>,
      timestamp: delivery.createdAt.toISOString(),
    };

    const response = await fetch(webhook.url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-OmniStock-Event": delivery.event,
        "X-OmniStock-Signature": webhook.secret ? generateSignature(fullPayload, webhook.secret) : "",
        "X-OmniStock-Delivery": delivery.id,
      },
      body: JSON.stringify(delivery.payload),
    });

    const responseBody = await response.text().catch(() => "");

    if (response.ok) {
      await db
        .update(webhookDeliveries)
        .set({
          status: "success",
          responseStatus: response.status,
          responseBody,
          completedAt: new Date(),
        })
        .where(eq(webhookDeliveries.id, delivery.id));
    } else {
      throw new Error(`HTTP ${response.status}: ${responseBody}`);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    const nextAttempt = delivery.attempt + 1;
    const maxAttempts = delivery.maxAttempts;

    if (nextAttempt < maxAttempts) {
      await db
        .update(webhookDeliveries)
        .set({
          status: "pending",
          attempt: nextAttempt,
          nextRetryAt: calculateNextRetry(nextAttempt),
          error: errorMessage,
        })
        .where(eq(webhookDeliveries.id, delivery.id));
    } else {
      await db
        .update(webhookDeliveries)
        .set({
          status: "failed",
          attempt: nextAttempt,
          error: errorMessage,
          completedAt: new Date(),
        })
        .where(eq(webhookDeliveries.id, delivery.id));
    }
  }
}

// Process pending deliveries (for cron job)
export async function processPendingDeliveries(): Promise<number> {
  const pending = await db
    .select()
    .from(webhookDeliveries)
    .where(
      and(
        eq(webhookDeliveries.status, "pending"),
        or(isNull(webhookDeliveries.nextRetryAt), lt(webhookDeliveries.nextRetryAt, new Date()))
      )
    )
    .limit(50);

  let processed = 0;
  for (const delivery of pending) {
    const webhook = await getWebhook(delivery.orgId, delivery.webhookId);
    if (webhook) {
      await processDelivery(delivery as WebhookDelivery & { status: string }, webhook);
      processed++;
    }
  }
  return processed;
}

// Deliver a specific webhook delivery by ID (used by queue worker)
export async function deliverWebhookDelivery(deliveryId: string): Promise<{ statusCode: number; success: boolean }> {
  const [delivery] = await db
    .select()
    .from(webhookDeliveries)
    .where(eq(webhookDeliveries.id, deliveryId))
    .limit(1);

  if (!delivery) {
    throw new Error(`Delivery ${deliveryId} not found`);
  }

  const webhook = await getWebhook(delivery.orgId, delivery.webhookId);
  if (!webhook) {
    throw new Error(`Webhook ${delivery.webhookId} not found`);
  }

  await processDelivery(delivery as WebhookDelivery & { status: string }, webhook);

  const [result] = await db
    .select()
    .from(webhookDeliveries)
    .where(eq(webhookDeliveries.id, deliveryId))
    .limit(1);

  return {
    statusCode: result?.responseStatus ?? 0,
    success: result?.status === "success",
  };
}

// Get delivery history
export async function getDeliveryHistory(orgId: string, webhookId?: string, limit = 100): Promise<WebhookDelivery[]> {
  const conditions = [eq(webhookDeliveries.orgId, orgId)];
  if (webhookId) conditions.push(eq(webhookDeliveries.webhookId, webhookId));

  const results = await db
    .select()
    .from(webhookDeliveries)
    .where(and(...conditions))
    .orderBy(desc(webhookDeliveries.createdAt))
    .limit(limit);

  return results.map((d) => ({ ...d, status: d.status as "pending" | "success" | "failed" }));
}