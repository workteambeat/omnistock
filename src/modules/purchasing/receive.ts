import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db/client";
import { purchaseOrderItems } from "@/lib/db/schema";
import { applyMovement } from "../movements/service";
import { getPurchaseOrder, setPurchaseOrderStatus } from "./orders";

const receiptSchema = z.object({
  items: z.array(z.object({
    itemId: z.uuid(),
    quantity: z.number().positive(),
  })).min(1).max(200),
});

export async function receivePurchaseOrder(
  orgId: string, actorId: string | null, orderId: string, input: unknown,
) {
  const parsed = receiptSchema.safeParse(input);
  if (!parsed.success) return { error: "Datos inválidos" as const };
  const order = await getPurchaseOrder(orgId, orderId);
  if (!order) return { error: "Orden no encontrada" as const };
  if (order.order.status !== "ordered") return { error: "La orden no está lista para recibir" as const };
  if (!order.order.warehouseId) return { error: "La orden no tiene almacén destino" as const };

  for (const received of parsed.data.items) {
    const item = order.items.find((row) => row.id === received.itemId);
    if (!item) return { error: "Línea no encontrada" as const };
    const pending = Number(item.quantity) - Number(item.received);
    if (received.quantity > pending) return { error: "Cantidad recibida superior al pendiente" as const };

    const movement = await applyMovement(orgId, actorId, {
      type: "purchase",
      productId: item.productId,
      variantId: item.variantId ?? undefined,
      warehouseId: order.order.warehouseId,
      quantity: received.quantity,
      unitCost: Number(item.unitCost),
      referenceType: "purchase_order",
      referenceId: orderId,
    });
    if ("error" in movement) return { error: movement.error };

    await db.update(purchaseOrderItems).set({
      received: sql`${purchaseOrderItems.received} + ${String(received.quantity)}`,
    }).where(and(eq(purchaseOrderItems.id, item.id), eq(purchaseOrderItems.orgId, orgId)));
  }

  const updated = await getPurchaseOrder(orgId, orderId);
  const complete = updated?.items.every((item) => Number(item.received) >= Number(item.quantity));
  if (complete) await setPurchaseOrderStatus(orgId, actorId, orderId, "received");
  return { received: parsed.data.items.length, complete: Boolean(complete) };
}
