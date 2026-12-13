import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { movements, stockBalances } from "@/lib/db/schema";

export type BatchSelection = {
  lot: string;
  expiryDate: string | null;
  available: number;
  take: number;
};

export async function selectBatches(
  orgId: string,
  input: { productId: string; warehouseId: string; quantity: number; strategy?: "fefo" | "fifo" },
): Promise<BatchSelection[] | { error: string }> {
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) return { error: "Cantidad inválida" };
  const expiryRows = await db.select({
    lot: movements.lot,
    expiryDate: movements.expiryDate,
    createdAt: movements.createdAt,
  }).from(movements).where(and(
    eq(movements.orgId, orgId),
    eq(movements.productId, input.productId),
    eq(movements.warehouseId, input.warehouseId),
    inArray(movements.type, ["purchase", "adjustment_in", "customer_return", "production"]),
  ));
  const expiryByLot = new Map<string, { date: string | null; createdAt: Date }>();
  for (const row of expiryRows) {
    const lot = row.lot ?? "";
    const current = expiryByLot.get(lot);
    if (!current || row.createdAt > current.createdAt) {
      expiryByLot.set(lot, { date: row.expiryDate ?? null, createdAt: row.createdAt });
    }
  }

  const balances = await db.select().from(stockBalances).where(and(
    eq(stockBalances.orgId, orgId),
    eq(stockBalances.productId, input.productId),
    eq(stockBalances.warehouseId, input.warehouseId),
  ));
  const available = balances
    .map((row) => ({
      lot: row.lot,
      available: Number(row.quantity) - Number(row.reserved),
      expiry: expiryByLot.get(row.lot)?.date ?? null,
      updated: row.updatedAt,
    }))
    .filter((row) => row.available > 0);

  available.sort((a, b) => {
    if ((input.strategy ?? "fefo") === "fifo") return a.updated.getTime() - b.updated.getTime();
    if (a.expiry && b.expiry && a.expiry !== b.expiry) return a.expiry.localeCompare(b.expiry);
    if (a.expiry && !b.expiry) return -1;
    if (!a.expiry && b.expiry) return 1;
    return a.updated.getTime() - b.updated.getTime();
  });

  let remaining = input.quantity;
  const selection: BatchSelection[] = [];
  for (const batch of available) {
    if (remaining <= 0) break;
    const take = Math.min(batch.available, remaining);
    selection.push({ lot: batch.lot, expiryDate: batch.expiry, available: batch.available, take });
    remaining -= take;
  }
  if (remaining > 0) return { error: "Stock disponible insuficiente" };
  return selection;
}
