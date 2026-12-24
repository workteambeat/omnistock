import { and, asc, desc, eq, gte, isNull, lt, lte, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  locations, movements, organizations, productVariants, products, stockBalances, warehouses,
} from "@/lib/db/schema";
import { logAudit } from "../audit/service";
import { isInbound, isOutbound, type MovementInput } from "./schema";
import { invalidateOrgCache } from "../metrics/service";
import { triggerWebhook, WebhookEvents } from "../webhooks/service";
import { notifyStockLow, notifyStockOut } from "../notifications/service";
import { publishEvent } from "@/lib/sse/server";

export class StockError extends Error {}

type InternalInput = MovementInput & { releaseReservation?: boolean };
type BalanceKey = {
  productId: string;
  variantId: string | null;
  warehouseId: string;
  locationId: string | null;
  lot: string;
};

function keyOf(input: InternalInput): BalanceKey {
  return {
    productId: input.productId,
    variantId: input.variantId ?? null,
    warehouseId: input.warehouseId,
    locationId: input.locationId ?? null,
    lot: input.lot ?? "",
  };
}

function keyFilter(orgId: string, key: BalanceKey) {
  return and(
    eq(stockBalances.orgId, orgId),
    eq(stockBalances.productId, key.productId),
    key.variantId ? eq(stockBalances.variantId, key.variantId) : isNull(stockBalances.variantId),
    eq(stockBalances.warehouseId, key.warehouseId),
    key.locationId ? eq(stockBalances.locationId, key.locationId) : isNull(stockBalances.locationId),
    eq(stockBalances.lot, key.lot),
  );
}

export async function applyMovement(
  orgId: string,
  actorId: string | null,
  input: InternalInput,
): Promise<{ row: typeof movements.$inferSelect } | { error: string }> {
  const quantity = Number(input.quantity);
  const cost = Number(input.unitCost);
  const key = keyOf(input);

  try {
    const result = await db.transaction(async (tx) => {
      const [org] = await tx.select({ allowNegativeStock: organizations.allowNegativeStock })
        .from(organizations).where(eq(organizations.id, orgId)).limit(1);
      if (!org) throw new StockError("Organización no encontrada");

      const [product] = await tx.select().from(products)
        .where(and(eq(products.id, key.productId), eq(products.orgId, orgId))).limit(1);
      if (!product) throw new StockError("Producto no encontrado");

      const [warehouse] = await tx.select({ id: warehouses.id }).from(warehouses)
        .where(and(eq(warehouses.id, key.warehouseId), eq(warehouses.orgId, orgId))).limit(1);
      if (!warehouse) throw new StockError("Almacén no encontrado");

      if (key.variantId) {
        const [variant] = await tx.select({ id: productVariants.id }).from(productVariants)
          .where(and(
            eq(productVariants.id, key.variantId),
            eq(productVariants.orgId, orgId),
            eq(productVariants.productId, key.productId),
          )).limit(1);
        if (!variant) throw new StockError("Variante no encontrada");
      }
      if (key.locationId) {
        const [location] = await tx.select({ id: locations.id }).from(locations)
          .where(and(
            eq(locations.id, key.locationId),
            eq(locations.orgId, orgId),
            eq(locations.warehouseId, key.warehouseId),
          )).limit(1);
        if (!location) throw new StockError("Ubicación no encontrada");
      }
      if (product.trackLot && !input.lot) throw new StockError("El producto requiere lote");
      if (product.trackSerial && !input.serialNumber) throw new StockError("El producto requiere número de serie");
      if (product.trackExpiry && !input.expiryDate) throw new StockError("El producto requiere fecha de vencimiento");

      const [current] = await tx.select({ avgCost: stockBalances.avgCost, quantity: stockBalances.quantity }).from(stockBalances)
        .where(keyFilter(orgId, key)).limit(1);
      const storedCost = cost > 0 ? cost : Number(current?.avgCost ?? product.cost ?? 0);

      if (isInbound(input.type)) {
        const [existing] = await tx.select().from(stockBalances).where(keyFilter(orgId, key)).limit(1);
        if (existing) {
          const oldQuantity = Number(existing.quantity);
          const newQuantity = oldQuantity + quantity;
          const newAvg = (Number(existing.avgCost) * oldQuantity + cost * quantity) / newQuantity;
          await tx.update(stockBalances).set({
            quantity: String(newQuantity),
            avgCost: String(newAvg),
            updatedAt: new Date(),
          }).where(eq(stockBalances.id, existing.id));
        } else {
          await tx.insert(stockBalances).values({
            orgId, ...key, quantity: String(quantity), reserved: "0", avgCost: String(cost),
          });
        }
      } else if (isOutbound(input.type)) {
        const updated = await tx.update(stockBalances).set({
          quantity: sql`${stockBalances.quantity} - ${String(quantity)}::numeric`,
          ...(input.releaseReservation
            ? { reserved: sql`greatest(0::numeric, ${stockBalances.reserved} - ${String(quantity)}::numeric)` }
            : {}),
          updatedAt: new Date(),
        }).where(and(
          keyFilter(orgId, key),
          org.allowNegativeStock ? undefined : gte(stockBalances.quantity, String(quantity)),
        )).returning({ id: stockBalances.id });

        if (updated.length === 0 && org.allowNegativeStock) {
          const exists = await tx.select({ id: stockBalances.id }).from(stockBalances)
            .where(keyFilter(orgId, key)).limit(1);
          if (exists.length === 0) {
            await tx.insert(stockBalances).values({
              orgId, ...key, quantity: String(-quantity), reserved: "0", avgCost: String(storedCost),
            });
          } else {
            throw new StockError("No se pudo descontar el stock");
          }
        }
        if (updated.length === 0 && !org.allowNegativeStock) throw new StockError("Stock insuficiente");
      } else {
        throw new StockError("Tipo de movimiento inválido");
      }

      const [row] = await tx.insert(movements).values({
        orgId,
        type: input.type,
        productId: key.productId,
        variantId: key.variantId,
        warehouseId: key.warehouseId,
        locationId: key.locationId,
        quantity: String(quantity),
        unitCost: String(storedCost),
        lot: input.lot ?? null,
        serialNumber: input.serialNumber ?? null,
        expiryDate: input.expiryDate ?? null,
        referenceType: input.referenceType ?? null,
        referenceId: input.referenceId ?? null,
        note: input.note ?? null,
        createdBy: actorId,
      }).returning();

      await logAudit(tx, orgId, actorId, "movement.create", "movement", row.id, null, {
        type: input.type, productId: key.productId, warehouseId: key.warehouseId, quantity,
      });

      return {
        row,
        productName: product.name,
        productMinStock: Number(product.minStock),
        previousStock: Number(current?.quantity ?? 0),
      };
    });

    // Efectos secundarios tras el commit: si fallan no revierten el movimiento
    const { row, productName, productMinStock, previousStock } = result;
    const newStock = isInbound(input.type) ? previousStock + quantity : previousStock - quantity;
    try {
      await invalidateOrgCache(orgId);

      // Webhook for stock movement
      await triggerWebhook(orgId, WebhookEvents.STOCK_MOVEMENT, {
        movementId: row.id,
        type: input.type,
        productId: key.productId,
        warehouseId: key.warehouseId,
        quantity,
        previousStock,
        newStock,
      });

      // SSE events for real-time updates
      await publishEvent(orgId, 'movements', 'movement_created', {
        movementId: row.id,
        type: input.type,
        productId: key.productId,
        warehouseId: key.warehouseId,
        quantity,
      });
      await publishEvent(orgId, 'stock', 'stock_updated', {
        productId: key.productId,
        warehouseId: key.warehouseId,
        newStock,
        change: isInbound(input.type) ? quantity : -quantity,
      });
      await publishEvent(orgId, 'dashboard', 'dashboard_updated', {});

      // Check stock levels and create notifications
      if (newStock <= 0 && isOutbound(input.type)) {
        await notifyStockOut(orgId, productName);
      } else if (productMinStock > 0 && newStock < productMinStock && isOutbound(input.type)) {
        await notifyStockLow(orgId, productName, newStock, productMinStock);
      }
    } catch (sideEffectError) {
      console.error("[movements] post-commit side effects failed:", sideEffectError);
    }

    return { row };
  } catch (error) {
    if (error instanceof StockError) return { error: error.message };
    throw error;
  }
}

type ReservationInput = Omit<BalanceKey, "lot"> & { lot?: string; quantity: number };

export async function reserveStock(
  orgId: string, actorId: string | null, input: ReservationInput,
): Promise<{ ok: true } | { error: string }> {
  try {
    return await db.transaction(async (tx) => {
      const [org] = await tx.select({ allowNegativeStock: organizations.allowNegativeStock })
        .from(organizations).where(eq(organizations.id, orgId)).limit(1);
      const key = { ...input, lot: input.lot ?? "" };
      const updated = await tx.update(stockBalances).set({
        reserved: sql`${stockBalances.reserved} + ${String(input.quantity)}::numeric`,
      }).where(and(
        keyFilter(orgId, key),
        org?.allowNegativeStock ? undefined : sql`${stockBalances.quantity} - ${stockBalances.reserved} >= ${String(input.quantity)}::numeric`,
      )).returning({ id: stockBalances.id });
      if (updated.length === 0) throw new StockError("Stock disponible insuficiente");
      await logAudit(tx, orgId, actorId, "stock.reserve", "stock_balance", key.productId, null, input);
      await invalidateOrgCache(orgId);
      return { ok: true as const };
    });
  } catch (error) {
    if (error instanceof StockError) return { error: error.message };
    throw error;
  }
}

export async function releaseReservation(
  orgId: string, actorId: string | null, input: ReservationInput,
): Promise<{ ok: true } | { error: string }> {
  const key = { ...input, lot: input.lot ?? "" };
  await db.update(stockBalances).set({
    reserved: sql`greatest(0, ${stockBalances.reserved} - ${String(input.quantity)})`,
  }).where(keyFilter(orgId, key));
  await logAudit(db, orgId, actorId, "stock.release", "stock_balance", key.productId, null, input);
  await invalidateOrgCache(orgId);
  return { ok: true };
}

const movementColumns = {
  id: movements.id,
  orgId: movements.orgId,
  type: movements.type,
  productId: movements.productId,
  variantId: movements.variantId,
  warehouseId: movements.warehouseId,
  locationId: movements.locationId,
  quantity: movements.quantity,
  unitCost: movements.unitCost,
  lot: movements.lot,
  serialNumber: movements.serialNumber,
  expiryDate: movements.expiryDate,
  referenceType: movements.referenceType,
  referenceId: movements.referenceId,
  note: movements.note,
  createdBy: movements.createdBy,
  createdAt: movements.createdAt,
} as const;

export async function getMovements(
  orgId: string,
  filters: {
    productId?: string;
    warehouseId?: string;
    from?: string;
    to?: string;
    page?: number;
    pageSize?: number;
    cursor?: string; // ISO timestamp para cursor pagination
  } = {},
) {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 20));
  const where = and(
    eq(movements.orgId, orgId),
    filters.productId ? eq(movements.productId, filters.productId) : undefined,
    filters.warehouseId ? eq(movements.warehouseId, filters.warehouseId) : undefined,
    filters.from ? gte(movements.createdAt, new Date(filters.from)) : undefined,
    filters.to ? lte(movements.createdAt, new Date(filters.to)) : undefined,
    filters.cursor ? lt(movements.createdAt, new Date(filters.cursor)) : undefined,
  );
  const [total] = await db.select({ value: sql<number>`count(*)::int` }).from(movements).where(where);
  const rows = await db.select(movementColumns).from(movements).where(where)
    .orderBy(desc(movements.createdAt))
    .limit(pageSize);
  const nextCursor = rows.length === pageSize ? rows[rows.length - 1].createdAt.toISOString() : null;
  return { rows, total: total?.value ?? 0, page, pageSize, nextCursor };
}

export async function recentMovements(orgId: string, limit = 10) {
  return db.select(movementColumns).from(movements).where(eq(movements.orgId, orgId))
    .orderBy(desc(movements.createdAt)).limit(limit);
}

export { asc };
