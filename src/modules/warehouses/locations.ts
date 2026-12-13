import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { locations, stockBalances } from "@/lib/db/schema";
import { logAudit } from "../audit/service";
import { getWarehouse } from "./warehouses";

export type LocationInput = { warehouseId: string; name: string; code: string; parentId?: string };

function duplicateCode(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && (error as { code?: string }).code === "23505";
}

export async function listLocations(orgId: string, warehouseId?: string) {
  return db.select().from(locations)
    .where(and(eq(locations.orgId, orgId), warehouseId ? eq(locations.warehouseId, warehouseId) : undefined))
    .orderBy(asc(locations.name));
}

export async function getLocation(orgId: string, id: string) {
  const rows = await db.select().from(locations)
    .where(and(eq(locations.id, id), eq(locations.orgId, orgId))).limit(1);
  return rows[0] ?? null;
}

async function wouldCycle(orgId: string, id: string, parentId: string): Promise<boolean> {
  const seen = new Set<string>();
  let cursor: string | undefined = parentId;
  while (cursor) {
    if (cursor === id || seen.has(cursor)) return true;
    seen.add(cursor);
    const rows = await db.select({ parentId: locations.parentId }).from(locations)
      .where(and(eq(locations.id, cursor), eq(locations.orgId, orgId))).limit(1);
    cursor = rows[0]?.parentId ?? undefined;
  }
  return false;
}

export async function createLocation(orgId: string, actorId: string | null, input: LocationInput) {
  const warehouse = await getWarehouse(orgId, input.warehouseId);
  if (!warehouse) return { error: "Almacén no encontrado" as const };
  if (input.parentId) {
    const parent = await getLocation(orgId, input.parentId);
    if (!parent || parent.warehouseId !== input.warehouseId) {
      return { error: "La ubicación padre debe pertenecer al mismo almacén" as const };
    }
  }
  try {
    return await db.transaction(async (tx) => {
      const [row] = await tx.insert(locations).values({
        orgId, warehouseId: input.warehouseId, name: input.name,
        code: input.code, parentId: input.parentId ?? null,
      }).returning();
      await logAudit(tx, orgId, actorId, "location.create", "location", row.id, null, row);
      return { row };
    });
  } catch (error) {
    if (duplicateCode(error)) return { error: "Código duplicado" as const };
    throw error;
  }
}

export async function updateLocation(
  orgId: string, actorId: string | null, id: string, patch: Partial<LocationInput>,
) {
  const current = await getLocation(orgId, id);
  if (!current) return null;
  const warehouseId = patch.warehouseId ?? current.warehouseId;
  if (!await getWarehouse(orgId, warehouseId)) return { error: "Almacén no encontrado" as const };
  if (patch.parentId) {
    const parent = await getLocation(orgId, patch.parentId);
    if (!parent || parent.warehouseId !== warehouseId || await wouldCycle(orgId, id, patch.parentId)) {
      return { error: "Relación de ubicaciones inválida" as const };
    }
  }
  const [row] = await db.update(locations).set({
    name: patch.name ?? current.name,
    code: patch.code ?? current.code,
    warehouseId,
    parentId: patch.parentId === undefined ? current.parentId : patch.parentId,
  }).where(and(eq(locations.id, id), eq(locations.orgId, orgId))).returning();
  await logAudit(db, orgId, actorId, "location.update", "location", id, current, row);
  return { row };
}

export async function deleteLocation(orgId: string, actorId: string | null, id: string) {
  const current = await getLocation(orgId, id);
  if (!current) return null;
  const children = await db.select({ id: locations.id }).from(locations)
    .where(and(eq(locations.orgId, orgId), eq(locations.parentId, id))).limit(1);
  const stock = await db.select({ id: stockBalances.id }).from(stockBalances)
    .where(and(eq(stockBalances.orgId, orgId), eq(stockBalances.locationId, id))).limit(1);
  if (children.length > 0 || stock.length > 0) {
    return { error: "La ubicación tiene hijos o saldos asociados" as const };
  }
  await db.transaction(async (tx) => {
    await tx.delete(locations).where(and(eq(locations.id, id), eq(locations.orgId, orgId)));
    await logAudit(tx, orgId, actorId, "location.delete", "location", id, current, null);
  });
  return { deleted: true as const };
}
