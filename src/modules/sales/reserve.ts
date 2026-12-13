import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { salesOrderItems } from "@/lib/db/schema";
import { reserveStock } from "../movements/service";
import { getSalesOrder, setSalesOrderStatus } from "./orders";

export async function reserveSalesOrder(orgId: string, actorId: string | null, orderId: string) {
  const order = await getSalesOrder(orgId, orderId);
  if (!order) return { error: "Orden no encontrada" as const };
  if (order.order.status !== "draft") return { error: "La orden no está en borrador" as const };
  if (!order.order.warehouseId) return { error: "La orden no tiene almacén de origen" as const };

  for (const item of order.items) {
    const pending = Number(item.quantity) - Number(item.reserved);
    if (pending <= 0) continue;
    const result = await reserveStock(orgId, actorId, {
      productId: item.productId,
      variantId: item.variantId,
      warehouseId: order.order.warehouseId,
      locationId: null,
      lot: "",
      quantity: pending,
    });
    if ("error" in result) return { error: result.error };
    await db.update(salesOrderItems).set({
      reserved: sql`${salesOrderItems.reserved} + ${String(pending)}`,
    }).where(and(eq(salesOrderItems.id, item.id), eq(salesOrderItems.orgId, orgId)));
  }

  const transition = await setSalesOrderStatus(orgId, actorId, orderId, "confirmed");
  if (transition && "error" in transition) return { error: transition.error };
  return { reserved: order.items.length };
}
