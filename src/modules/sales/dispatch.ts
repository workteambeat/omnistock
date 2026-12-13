import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { salesOrderItems } from "@/lib/db/schema";
import { applyMovement } from "../movements/service";
import { getSalesOrder, setSalesOrderStatus } from "./orders";

export async function dispatchSalesOrder(orgId: string, actorId: string | null, orderId: string) {
  const order = await getSalesOrder(orgId, orderId);
  if (!order) return { error: "Orden no encontrada" as const };
  if (order.order.status !== "confirmed") return { error: "La orden no está confirmada" as const };
  if (!order.order.warehouseId) return { error: "La orden no tiene almacén de origen" as const };

  for (const item of order.items) {
    const pending = Number(item.quantity) - Number(item.dispatched);
    if (pending <= 0) continue;
    const movement = await applyMovement(orgId, actorId, {
      type: "sale",
      productId: item.productId,
      variantId: item.variantId ?? undefined,
      warehouseId: order.order.warehouseId,
      quantity: pending,
      unitCost: 0,
      referenceType: "sales_order",
      referenceId: orderId,
      releaseReservation: true,
    });
    if ("error" in movement) return { error: movement.error };
    await db.update(salesOrderItems).set({
      dispatched: sql`${salesOrderItems.dispatched} + ${String(pending)}`,
      reserved: "0",
    }).where(and(eq(salesOrderItems.id, item.id), eq(salesOrderItems.orgId, orgId)));
  }

  const transition = await setSalesOrderStatus(orgId, actorId, orderId, "dispatched");
  if (transition && "error" in transition) return { error: transition.error };
  return { dispatched: order.items.length };
}
