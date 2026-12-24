import { randomBytes } from "node:crypto";
import { and, asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db/client";
import { partners, products, purchaseOrderItems, purchaseOrders, warehouses } from "@/lib/db/schema";
import { logAudit } from "../audit/service";
import { notifyOrderCreated } from "../notifications/service";
import { triggerWebhook, WebhookEvents } from "../webhooks/service";

const itemSchema = z.object({
  productId: z.uuid(),
  variantId: z.uuid().optional(),
  quantity: z.number().positive(),
  unitCost: z.number().min(0).default(0),
});

export const purchaseOrderSchema = z.object({
  number: z.string().min(1).max(64).optional(),
  partnerId: z.uuid().optional(),
  warehouseId: z.uuid().optional(),
  items: z.array(itemSchema).min(1).max(200),
});

export type PurchaseOrderInput = z.input<typeof purchaseOrderSchema>;

const TRANSITIONS: Record<string, string[]> = {
  draft: ["ordered", "cancelled"],
  ordered: ["received", "cancelled"],
  received: [],
  cancelled: [],
};

export function canTransitionPurchase(from: string, to: string): boolean {
  return TRANSITIONS[from]?.includes(to) ?? false;
}

export async function listPurchaseOrders(orgId: string) {
  return db.select().from(purchaseOrders).where(eq(purchaseOrders.orgId, orgId))
    .orderBy(asc(purchaseOrders.createdAt));
}

export async function getPurchaseOrder(orgId: string, id: string) {
  const [order] = await db.select().from(purchaseOrders)
    .where(and(eq(purchaseOrders.id, id), eq(purchaseOrders.orgId, orgId))).limit(1);
  if (!order) return null;
  const items = await db.select().from(purchaseOrderItems)
    .where(and(eq(purchaseOrderItems.orgId, orgId), eq(purchaseOrderItems.orderId, id)));
  return { order, items };
}

export async function createPurchaseOrder(orgId: string, actorId: string | null, input: PurchaseOrderInput) {
  const parsed = purchaseOrderSchema.safeParse(input);
  if (!parsed.success) return { error: "Datos inválidos" as const };
  const data = parsed.data;

  if (data.partnerId) {
    const [partner] = await db.select({ id: partners.id }).from(partners)
      .where(and(eq(partners.id, data.partnerId), eq(partners.orgId, orgId), eq(partners.type, "supplier"))).limit(1);
    if (!partner) return { error: "Proveedor no encontrado" as const };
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

  const number = data.number ?? `OC-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString("hex").toUpperCase()}`;
  const result = await db.transaction(async (tx) => {
    const [order] = await tx.insert(purchaseOrders).values({
      orgId, number, partnerId: data.partnerId ?? null, warehouseId: data.warehouseId ?? null,
    }).returning();
    const items = await tx.insert(purchaseOrderItems).values(data.items.map((item) => ({
      orgId,
      orderId: order.id,
      productId: item.productId,
      variantId: item.variantId ?? null,
      quantity: String(item.quantity),
      unitCost: String(item.unitCost),
    }))).returning();
    await logAudit(tx, orgId, actorId, "purchase_order.create", "purchase_order", order.id, null, { order, items });

    return { order, items };
  });

  // Efectos secundarios tras el commit: si fallan no revierten el pedido
  await notifyOrderCreated(orgId, number, "purchase");
  try {
    await triggerWebhook(orgId, WebhookEvents.ORDER_CREATED, {
      orderId: result.order.id,
      orderNumber: number,
      type: "purchase",
      itemCount: result.items.length,
      totalValue: result.items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.unitCost), 0),
    });
  } catch (err) {
    console.error("[purchasing] webhook dispatch failed:", err);
  }

  return result;
}

export async function setPurchaseOrderStatus(
  orgId: string, actorId: string | null, id: string, status: string,
) {
  const current = await getPurchaseOrder(orgId, id);
  if (!current) return null;
  if (!canTransitionPurchase(current.order.status, status)) {
    return { error: `Transición inválida: ${current.order.status} → ${status}` as const };
  }
  const [row] = await db.update(purchaseOrders).set({ status })
    .where(and(eq(purchaseOrders.id, id), eq(purchaseOrders.orgId, orgId))).returning();
  await logAudit(db, orgId, actorId, "purchase_order.status", "purchase_order", id, current.order.status, status);
  return { row };
}
