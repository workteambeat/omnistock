import { randomBytes } from "node:crypto";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db/client";
import { products, transferItems, transfers, warehouses } from "@/lib/db/schema";
import { logAudit } from "../audit/service";
import { applyMovement } from "../movements/service";
import { notifyTransferCompleted } from "../notifications/service";
import { triggerWebhook, WebhookEvents } from "../webhooks/service";

const itemSchema = z.object({
  productId: z.uuid(),
  variantId: z.uuid().optional(),
  quantity: z.number().positive(),
});

export const transferSchema = z.object({
  number: z.string().min(1).max(64).optional(),
  fromWarehouseId: z.uuid(),
  toWarehouseId: z.uuid(),
  items: z.array(itemSchema).min(1).max(200),
});

const TRANSITIONS: Record<string, string[]> = {
  draft: ["transit", "cancelled"],
  transit: ["received"],
  received: [],
  cancelled: [],
};

export function canTransitionTransfer(from: string, to: string): boolean {
  return TRANSITIONS[from]?.includes(to) ?? false;
}

export async function listTransfers(orgId: string) {
  return db.select().from(transfers).where(eq(transfers.orgId, orgId))
    .orderBy(asc(transfers.createdAt));
}

export async function getTransfer(orgId: string, id: string) {
  const [transfer] = await db.select().from(transfers)
    .where(and(eq(transfers.id, id), eq(transfers.orgId, orgId))).limit(1);
  if (!transfer) return null;
  const items = await db.select().from(transferItems)
    .where(and(eq(transferItems.orgId, orgId), eq(transferItems.transferId, id)));
  return { transfer, items };
}

export async function createTransfer(orgId: string, actorId: string | null, input: z.input<typeof transferSchema>) {
  const parsed = transferSchema.safeParse(input);
  if (!parsed.success) return { error: "Datos inválidos" as const };
  const data = parsed.data;
  if (data.fromWarehouseId === data.toWarehouseId) return { error: "Los almacenes deben ser distintos" as const };

  const validWarehouses = await db.select({ id: warehouses.id }).from(warehouses)
    .where(and(eq(warehouses.orgId, orgId), inArray(warehouses.id, [data.fromWarehouseId, data.toWarehouseId])));
  if (validWarehouses.length !== 2) return { error: "Almacén no encontrado" as const };
  const productIds = [...new Set(data.items.map((item) => item.productId))];
  const validProducts = await db.select({ id: products.id }).from(products)
    .where(and(eq(products.orgId, orgId), inArray(products.id, productIds)));
  if (validProducts.length !== productIds.length) return { error: "Producto no encontrado" as const };

  const number = data.number ?? `TR-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString("hex").toUpperCase()}`;
  const result = await db.transaction(async (tx) => {
    const [transfer] = await tx.insert(transfers).values({
      orgId, number, fromWarehouseId: data.fromWarehouseId, toWarehouseId: data.toWarehouseId,
    }).returning();
    const items = await tx.insert(transferItems).values(data.items.map((item) => ({
      orgId,
      transferId: transfer.id,
      productId: item.productId,
      variantId: item.variantId ?? null,
      quantity: String(item.quantity),
    }))).returning();
    await logAudit(tx, orgId, actorId, "transfer.create", "transfer", transfer.id, null, { transfer, items });

    return { transfer, items };
  });

  // Disparar webhook tras el commit (fuera de la transacción)
  try {
    await triggerWebhook(orgId, WebhookEvents.TRANSFER_CREATED, {
      transferId: result.transfer.id,
      transferNumber: number,
      fromWarehouseId: data.fromWarehouseId,
      toWarehouseId: data.toWarehouseId,
      itemCount: result.items.length,
    });
  } catch (err) {
    console.error("[transfers] webhook dispatch failed:", err);
  }

  return result;
}

async function setStatus(
  orgId: string, actorId: string | null, id: string, to: string,
): Promise<{ error: string } | { ok: true }> {
  const current = await getTransfer(orgId, id);
  if (!current) return { error: "Transferencia no encontrada" };
  if (!canTransitionTransfer(current.transfer.status, to)) {
    return { error: `Transición inválida: ${current.transfer.status} → ${to}` };
  }
  await db.update(transfers).set({ status: to })
    .where(and(eq(transfers.id, id), eq(transfers.orgId, orgId)));
  await logAudit(db, orgId, actorId, "transfer.status", "transfer", id, current.transfer.status, to);
  return { ok: true };
}

export async function sendTransfer(orgId: string, actorId: string | null, id: string) {
  const current = await getTransfer(orgId, id);
  if (!current) return { error: "Transferencia no encontrada" as const };
  if (current.transfer.status !== "draft") return { error: "La transferencia no está en borrador" as const };

  for (const item of current.items) {
    const movement = await applyMovement(orgId, actorId, {
      type: "adjustment_out",
      productId: item.productId,
      variantId: item.variantId ?? undefined,
      warehouseId: current.transfer.fromWarehouseId,
      quantity: Number(item.quantity),
      unitCost: 0,
      referenceType: "transfer",
      referenceId: id,
    });
    if ("error" in movement) return { error: movement.error };
  }
  const status = await setStatus(orgId, actorId, id, "transit");
  return "error" in status ? status : { sent: current.items.length };
}

const receiptSchema = z.object({
  items: z.array(z.object({ itemId: z.uuid(), quantity: z.number().positive() })).min(1).max(200),
});

export async function receiveTransfer(
  orgId: string, actorId: string | null, id: string, input: unknown,
) {
  const parsed = receiptSchema.safeParse(input);
  if (!parsed.success) return { error: "Datos inválidos" as const };
  const current = await getTransfer(orgId, id);
  if (!current) return { error: "Transferencia no encontrada" as const };
  if (current.transfer.status !== "transit") return { error: "La transferencia no está en tránsito" as const };

  for (const received of parsed.data.items) {
    const item = current.items.find((row) => row.id === received.itemId);
    if (!item) return { error: "Línea no encontrada" as const };
    const pending = Number(item.quantity) - Number(item.received);
    if (received.quantity > pending) return { error: "Cantidad superior al pendiente" as const };

    const movement = await applyMovement(orgId, actorId, {
      type: "adjustment_in",
      productId: item.productId,
      variantId: item.variantId ?? undefined,
      warehouseId: current.transfer.toWarehouseId,
      quantity: received.quantity,
      unitCost: 0,
      referenceType: "transfer",
      referenceId: id,
    });
    if ("error" in movement) return { error: movement.error };
    await db.update(transferItems).set({
      received: sql`${transferItems.received} + ${String(received.quantity)}`,
    }).where(and(eq(transferItems.id, item.id), eq(transferItems.orgId, orgId)));
  }

  const updated = await getTransfer(orgId, id);
  const complete = updated?.items.every((item) => Number(item.received) >= Number(item.quantity));
  if (complete) {
    const status = await setStatus(orgId, actorId, id, "received");
    if ("error" in status) return status;

    // Create notification and trigger webhook for completed transfer
    await notifyTransferCompleted(orgId, current.transfer.number);
    await triggerWebhook(orgId, WebhookEvents.TRANSFER_COMPLETED, {
      transferId: id,
      transferNumber: current.transfer.number,
      itemCount: current.items.length,
      receivedAt: new Date().toISOString(),
    });
  }
  return { received: parsed.data.items.length, complete: Boolean(complete) };
}
