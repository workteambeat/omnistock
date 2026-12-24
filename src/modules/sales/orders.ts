import { randomBytes } from "node:crypto";
import { and, asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db/client";
import { partners, products, salesOrderItems, salesOrders, warehouses } from "@/lib/db/schema";
import { logAudit } from "../audit/service";
import { notifyOrderCreated } from "../notifications/service";
import { triggerWebhook, WebhookEvents } from "../webhooks/service";

const itemSchema = z.object({
  productId: z.uuid(),
  variantId: z.uuid().optional(),
  quantity: z.number().positive(),
  unitPrice: z.number().min(0).default(0),
});

export const salesOrderSchema = z.object({
  number: z.string().min(1).max(64).optional(),
  partnerId: z.uuid().optional(),
  warehouseId: z.uuid().optional(),
  items: z.array(itemSchema).min(1).max(200),
});

export type SalesOrderInput = z.input<typeof salesOrderSchema>;

const TRANSITIONS: Record<string, string[]> = {
  draft: ["confirmed", "cancelled"],
  confirmed: ["dispatched", "cancelled"],
  dispatched: [],
  cancelled: [],
};

export function canTransitionSales(from: string, to: string): boolean {
  return TRANSITIONS[from]?.includes(to) ?? false;
}

export async function listSalesOrders(orgId: string) {
  return db.select().from(salesOrders).where(eq(salesOrders.orgId, orgId))
    .orderBy(asc(salesOrders.createdAt));
}

export async function getSalesOrder(orgId: string, id: string) {
  const [order] = await db.select().from(salesOrders)
    .where(and(eq(salesOrders.id, id), eq(salesOrders.orgId, orgId))).limit(1);
  if (!order) return null;
  const items = await db.select().from(salesOrderItems)
    .where(and(eq(salesOrderItems.orgId, orgId), eq(salesOrderItems.orderId, id)));
  return { order, items };
}

export async function createSalesOrder(orgId: string, actorId: string | null, input: SalesOrderInput) {
  const parsed = salesOrderSchema.safeParse(input);
  if (!parsed.success) return { error: "Datos inválidos" as const };
  const data = parsed.data;

  if (data.partnerId) {
    const [partner] = await db.select({ id: partners.id }).from(partners)
      .where(and(eq(partners.id, data.partnerId), eq(partners.orgId, orgId), eq(partners.type, "customer"))).limit(1);
    if (!partner) return { error: "Cliente no encontrado" as const };
  }
  if (data.warehouseId) {
    const [warehouse] = await db.select({ id: warehouses.id }).from(warehouses)
      .where(and(eq(warehouses.id, data.warehouseId), eq(warehouses.orgId, orgId))).limit(1);
    if (!warehouse) return { error: "Almacén no encontrado" as const };
  }
  const productIds = [...new Set(data.items.map((item) => item.productId))];
  const validProducts = await db.select({ id: products.id }).from(products)
    .where(and(eq(products.orgId, orgId), inArray(products.id, productIds)));
  if (validProducts.length !== productIds.length) return { error: "Producto no encontrado" as const };

  const number = data.number ?? `PV-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString("hex").toUpperCase()}`;
  const result = await db.transaction(async (tx) => {
    const [order] = await tx.insert(salesOrders).values({
      orgId, number, partnerId: data.partnerId ?? null, warehouseId: data.warehouseId ?? null,
    }).returning();
    const items = await tx.insert(salesOrderItems).values(data.items.map((item) => ({
      orgId,
      orderId: order.id,
      productId: item.productId,
      variantId: item.variantId ?? null,
      quantity: String(item.quantity),
      unitPrice: String(item.unitPrice),
    }))).returning();
    await logAudit(tx, orgId, actorId, "sales_order.create", "sales_order", order.id, null, { order, items });

    return { order, items };
  });

  // Efectos secundarios tras el commit: si fallan no revierten el pedido
  await notifyOrderCreated(orgId, number, "sale");
  try {
    await triggerWebhook(orgId, WebhookEvents.ORDER_CREATED, {
      orderId: result.order.id,
      orderNumber: number,
      type: "sale",
      itemCount: result.items.length,
      totalValue: result.items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.unitPrice), 0),
    });
  } catch (err) {
    console.error("[sales] webhook dispatch failed:", err);
  }

  return result;
}

export async function setSalesOrderStatus(
  orgId: string, actorId: string | null, id: string, status: string,
) {
  const current = await getSalesOrder(orgId, id);
  if (!current) return null;
  if (!canTransitionSales(current.order.status, status)) {
    return { error: `Transición inválida: ${current.order.status} → ${status}` as const };
  }
  const [row] = await db.update(salesOrders).set({ status })
    .where(and(eq(salesOrders.id, id), eq(salesOrders.orgId, orgId))).returning();
  await logAudit(db, orgId, actorId, "sales_order.status", "sales_order", id, current.order.status, status);
  return { row };
}
