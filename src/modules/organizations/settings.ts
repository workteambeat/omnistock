import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { organizations } from "@/lib/db/schema";
import { logAudit } from "../audit/service";

export async function getStockSettings(orgId: string): Promise<{ allowNegativeStock: boolean }> {
  const rows = await db.select({ allowNegativeStock: organizations.allowNegativeStock })
    .from(organizations).where(eq(organizations.id, orgId)).limit(1);
  return { allowNegativeStock: rows[0]?.allowNegativeStock ?? false };
}

export async function setStockSettings(
  orgId: string, actorId: string | null, allowNegativeStock: boolean,
): Promise<{ allowNegativeStock: boolean }> {
  const before = await getStockSettings(orgId);
  const [row] = await db.update(organizations)
    .set({ allowNegativeStock })
    .where(eq(organizations.id, orgId))
    .returning({ allowNegativeStock: organizations.allowNegativeStock });
  await logAudit(db, orgId, actorId, "organization.settings.update", "organization", orgId, before, row);
  return row;
}
