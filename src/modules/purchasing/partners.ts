import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { partners } from "@/lib/db/schema";
import { logAudit } from "../audit/service";

export type PartnerType = "supplier" | "customer";
export type PartnerInput = { type: PartnerType; name: string; email?: string; phone?: string };

export async function listPartners(orgId: string, type?: PartnerType) {
  return db.select().from(partners).where(and(
    eq(partners.orgId, orgId),
    type ? eq(partners.type, type) : undefined,
  )).orderBy(asc(partners.name));
}

export async function createPartner(orgId: string, actorId: string | null, input: PartnerInput) {
  return db.transaction(async (tx) => {
    const [row] = await tx.insert(partners).values({ orgId, ...input }).returning();
    await logAudit(tx, orgId, actorId, "partner.create", "partner", row.id, null, row);
    return { row };
  });
}

export async function updatePartner(
  orgId: string, actorId: string | null, id: string, patch: Partial<PartnerInput>,
) {
  const [current] = await db.select().from(partners)
    .where(and(eq(partners.id, id), eq(partners.orgId, orgId))).limit(1);
  if (!current) return null;
  const [row] = await db.update(partners).set(patch)
    .where(and(eq(partners.id, id), eq(partners.orgId, orgId))).returning();
  await logAudit(db, orgId, actorId, "partner.update", "partner", id, current, row);
  return { row };
}

export async function deletePartner(orgId: string, actorId: string | null, id: string) {
  const [current] = await db.select().from(partners)
    .where(and(eq(partners.id, id), eq(partners.orgId, orgId))).limit(1);
  if (!current) return null;
  await db.transaction(async (tx) => {
    await tx.delete(partners).where(and(eq(partners.id, id), eq(partners.orgId, orgId)));
    await logAudit(tx, orgId, actorId, "partner.delete", "partner", id, current, null);
  });
  return { deleted: true as const };
}
