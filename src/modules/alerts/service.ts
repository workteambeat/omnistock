import { and, desc, eq, gte, isNotNull, isNull, lte, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { alerts, movements, products, stockBalances } from "@/lib/db/schema";
import { logAudit } from "../audit/service";
import { publishEvent } from "@/lib/sse/server";

export type AlertInput = {
  type: "out_of_stock" | "low_stock" | "replenishment" | "expiring" | "expired";
  productId: string;
  warehouseId: string | null;
  message: string;
};

export async function listAlerts(
  orgId: string,
  filters: { type?: string; acknowledged?: boolean } = {},
) {
  return db.select().from(alerts).where(and(
    eq(alerts.orgId, orgId),
    filters.type ? eq(alerts.type, filters.type) : undefined,
    filters.acknowledged === undefined ? undefined : eq(alerts.acknowledged, filters.acknowledged),
  )).orderBy(desc(alerts.createdAt));
}

export async function evaluateAlerts(orgId: string) {
  const existing = await listAlerts(orgId, { acknowledged: false });
  const existingKeys = new Set(existing.map((a) => `${a.type}|${a.productId ?? ""}|${a.warehouseId ?? ""}|${a.message}`));

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const thirtyDaysLater = new Date(today);
  thirtyDaysLater.setDate(thirtyDaysLater.getDate() + 30);
  const thirtyDaysLaterStr = thirtyDaysLater.toISOString().slice(0, 10);

  const newAlerts: Array<{ orgId: string; type: AlertInput["type"]; productId: string; warehouseId: string | null; message: string }> = [];

  // 1. Out of stock (productos sin ningún balance)
  const outOfStock = await db
    .select({
      productId: products.id,
      productName: products.name,
    })
    .from(products)
    .leftJoin(stockBalances, and(
      eq(stockBalances.productId, products.id),
      eq(stockBalances.orgId, orgId),
    ))
    .where(and(
      eq(products.orgId, orgId),
      isNull(stockBalances.id),
    ));

  for (const row of outOfStock) {
    const key = `out_of_stock|${row.productId}||${row.productName}: sin stock`;
    if (!existingKeys.has(key)) {
      existingKeys.add(key);
      newAlerts.push({ orgId, type: "out_of_stock", productId: row.productId, warehouseId: null, message: `${row.productName}: sin stock` });
    }
  }

  // 2. Stock por almacén/lote: out_of_stock, low_stock, replenishment
  const stockAlerts = await db
    .select({
      productId: products.id,
      productName: products.name,
      minStock: products.minStock,
      reorderPoint: products.reorderPoint,
      warehouseId: stockBalances.warehouseId,
      lot: stockBalances.lot,
      quantity: stockBalances.quantity,
      reserved: stockBalances.reserved,
    })
    .from(stockBalances)
    .innerJoin(products, and(
      eq(products.id, stockBalances.productId),
      eq(products.orgId, orgId),
    ))
    .where(and(
      eq(stockBalances.orgId, orgId),
    ));

  for (const row of stockAlerts) {
    const available = Number(row.quantity) - Number(row.reserved);
    const lotSuffix = row.lot ? ` (lote ${row.lot})` : "";

    if (available <= 0) {
      const key = `out_of_stock|${row.productId}|${row.warehouseId}|${row.productName}: sin stock disponible${lotSuffix}`;
      if (!existingKeys.has(key)) {
        existingKeys.add(key);
        newAlerts.push({ orgId, type: "out_of_stock", productId: row.productId, warehouseId: row.warehouseId, message: `${row.productName}: sin stock disponible${lotSuffix}` });
      }
      continue;
    }

    if (Number(row.minStock) > 0 && available < Number(row.minStock)) {
      const key = `low_stock|${row.productId}|${row.warehouseId}|${row.productName}: stock bajo (${available} < ${row.minStock})`;
      if (!existingKeys.has(key)) {
        existingKeys.add(key);
        newAlerts.push({ orgId, type: "low_stock", productId: row.productId, warehouseId: row.warehouseId, message: `${row.productName}: stock bajo (${available} < ${row.minStock})` });
      }
    }

    if (Number(row.reorderPoint) > 0 && available < Number(row.reorderPoint)) {
      const qty = Number(row.reorderPoint) - available;
      const key = `replenishment|${row.productId}|${row.warehouseId}|${row.productName}: reponer ${qty}`;
      if (!existingKeys.has(key)) {
        existingKeys.add(key);
        newAlerts.push({ orgId, type: "replenishment", productId: row.productId, warehouseId: row.warehouseId, message: `${row.productName}: reponer ${qty}` });
      }
    }
  }

  // 3. Expiring/expired: usar SQL para filtrar por fecha (pasados y próximos 30 días) y join con balances
  const expiryAlerts = await db
    .select({
      productId: movements.productId,
      warehouseId: movements.warehouseId,
      lot: movements.lot,
      expiryDate: movements.expiryDate,
      productName: products.name,
    })
    .from(movements)
    .innerJoin(products, and(
      eq(products.id, movements.productId),
      eq(products.orgId, orgId),
    ))
    .where(and(
      eq(movements.orgId, orgId),
      isNotNull(movements.expiryDate),
      lte(movements.expiryDate, thirtyDaysLaterStr),
    ))
    .groupBy(movements.productId, movements.warehouseId, movements.lot, movements.expiryDate, products.name);

  for (const row of expiryAlerts) {
    if (!row.expiryDate) continue;
    const expiry = new Date(`${row.expiryDate}T00:00:00Z`);
    const days = Math.ceil((expiry.getTime() - today.getTime()) / 86_400_000);
    if (days > 30) continue;

    const lot = row.lot ?? "";
    // Verificar que hay stock disponible para ese lote/almacén
    const hasStock = await db.select({ id: stockBalances.id })
      .from(stockBalances)
      .where(and(
        eq(stockBalances.orgId, orgId),
        eq(stockBalances.productId, row.productId),
        eq(stockBalances.warehouseId, row.warehouseId),
        eq(stockBalances.lot, lot),
        sql`${stockBalances.quantity} - ${stockBalances.reserved} > 0`,
      ))
      .limit(1);

    if (hasStock.length === 0) continue;

    const type = days < 0 ? "expired" : "expiring";
    const msg = `${row.productName}: lote ${lot || "sin lote"} ${days < 0 ? "vencido" : "próximo a vencer"} (${row.expiryDate})`;
    const key = `${type}|${row.productId}|${row.warehouseId}|${msg}`;
    if (!existingKeys.has(key)) {
      existingKeys.add(key);
      newAlerts.push({ orgId, type, productId: row.productId, warehouseId: row.warehouseId, message: msg });
    }
  }

  if (newAlerts.length > 0) {
    const inserted = await db.insert(alerts).values(newAlerts).returning({ id: alerts.id, type: alerts.type, productId: alerts.productId, warehouseId: alerts.warehouseId, message: alerts.message });
    for (const alert of inserted) {
      await publishEvent(orgId, 'alerts', 'alert_created', {
        alertId: alert.id,
        type: alert.type,
        productId: alert.productId,
        warehouseId: alert.warehouseId,
        message: alert.message,
      });
      await publishEvent(orgId, 'dashboard', 'dashboard_updated', {});
    }
  }
  return newAlerts;
}

export async function acknowledgeAlert(orgId: string, alertId: string) {
  const [row] = await db.update(alerts).set({ acknowledged: true })
    .where(and(eq(alerts.id, alertId), eq(alerts.orgId, orgId))).returning();
  if (!row) return null;
  await logAudit(db, orgId, null, "alert.acknowledge", "alert", alertId, false, true);
  await publishEvent(orgId, 'alerts', 'alert_acknowledged', { alertId });
  await publishEvent(orgId, 'dashboard', 'dashboard_updated', {});
  return row;
}

export async function countOpenAlerts(orgId: string) {
  return (await listAlerts(orgId, { acknowledged: false })).length;
}

export async function alertsInRange(orgId: string, from: Date, to: Date) {
  return db.select().from(alerts).where(and(
    eq(alerts.orgId, orgId),
    gte(alerts.createdAt, from),
    lte(alerts.createdAt, to),
  ));
}