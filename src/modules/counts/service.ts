import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db/client";
import { countLines, countSessions, stockBalances, warehouses } from "@/lib/db/schema";
import { logAudit } from "../audit/service";
import { applyMovement } from "../movements/service";

const sessionSchema = z.object({
  warehouseId: z.uuid(),
  productIds: z.array(z.uuid()).min(1).max(200).optional(),
});

export async function listCountSessions(orgId: string) {
  return db.select().from(countSessions).where(eq(countSessions.orgId, orgId))
    .orderBy(countSessions.createdAt);
}

export async function getCountSession(orgId: string, id: string) {
  const [session] = await db.select().from(countSessions)
    .where(and(eq(countSessions.id, id), eq(countSessions.orgId, orgId))).limit(1);
  if (!session) return null;
  const lines = await db.select().from(countLines)
    .where(and(eq(countLines.orgId, orgId), eq(countLines.sessionId, id)));
  return { session, lines };
}

export async function createCountSession(orgId: string, actorId: string | null, input: unknown) {
  const parsed = sessionSchema.safeParse(input);
  if (!parsed.success) return { error: "Datos inválidos" as const };
  const [warehouse] = await db.select({ id: warehouses.id }).from(warehouses)
    .where(and(eq(warehouses.id, parsed.data.warehouseId), eq(warehouses.orgId, orgId))).limit(1);
  if (!warehouse) return { error: "Almacén no encontrado" as const };

  const balances = await db.select().from(stockBalances).where(and(
    eq(stockBalances.orgId, orgId),
    eq(stockBalances.warehouseId, parsed.data.warehouseId),
    parsed.data.productIds ? inArray(stockBalances.productId, parsed.data.productIds) : undefined,
  ));

  return db.transaction(async (tx) => {
    const [session] = await tx.insert(countSessions).values({
      orgId, warehouseId: parsed.data.warehouseId,
    }).returning();
    const lines = await tx.insert(countLines).values(balances.map((balance) => ({
      orgId,
      sessionId: session.id,
      productId: balance.productId,
      variantId: balance.variantId,
      locationId: balance.locationId,
      lot: balance.lot,
      expected: balance.quantity,
    }))).returning();
    await logAudit(tx, orgId, actorId, "count_session.create", "count_session", session.id, null, { session, lines });
    return { session, lines };
  });
}

export async function recordCount(
  orgId: string, actorId: string | null, sessionId: string, lineId: string, counted: number,
) {
  const parsed = z.number().min(0).safeParse(counted);
  if (!parsed.success) return { error: "Cantidad inválida" as const };
  const current = await getCountSession(orgId, sessionId);
  if (!current) return { error: "Sesión no encontrada" as const };
  if (current.session.status !== "open") return { error: "La sesión está cerrada" as const };
  const line = current.lines.find((row) => row.id === lineId);
  if (!line) return { error: "Línea no encontrada" as const };

  const [updated] = await db.update(countLines).set({ counted: String(parsed.data) })
    .where(and(eq(countLines.id, lineId), eq(countLines.orgId, orgId))).returning();
  await logAudit(db, orgId, actorId, "count_line.record", "count_line", lineId, line.counted, updated.counted);
  return { line: updated };
}

export async function approveCount(orgId: string, actorId: string | null, sessionId: string) {
  const current = await getCountSession(orgId, sessionId);
  if (!current) return { error: "Sesión no encontrada" as const };
  if (current.session.status !== "open") return { error: "La sesión está cerrada" as const };

  let adjustments = 0;
  for (const line of current.lines) {
    const difference = Number(line.counted) - Number(line.expected);
    if (difference === 0) continue;
    const movement = await applyMovement(orgId, actorId, {
      type: difference > 0 ? "adjustment_in" : "adjustment_out",
      productId: line.productId,
      variantId: line.variantId ?? undefined,
      warehouseId: current.session.warehouseId,
      locationId: line.locationId ?? undefined,
      lot: line.lot ?? undefined,
      quantity: Math.abs(difference),
      unitCost: 0,
      referenceType: "count_session",
      referenceId: sessionId,
    });
    if ("error" in movement) return { error: movement.error };
    adjustments += 1;
  }

  const [session] = await db.update(countSessions).set({
    status: "closed",
    approvedAt: new Date(),
  }).where(and(eq(countSessions.id, sessionId), eq(countSessions.orgId, orgId))).returning();
  await logAudit(db, orgId, actorId, "count_session.approve", "count_session", sessionId, "open", "closed");
  return { session, adjustments };
}
