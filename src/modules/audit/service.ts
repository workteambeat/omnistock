import type { Database } from "@/lib/db/client";
import { db } from "@/lib/db/client";
import { auditLogs } from "@/lib/db/schema";

type Tx = Pick<Database, "insert">;

export async function logAudit(
  tx: Tx,
  orgId: string,
  actorId: string | null,
  action: string,
  entity: string,
  entityId: string | null,
  before: unknown,
  after: unknown,
): Promise<void> {
  await tx.insert(auditLogs).values({
    orgId,
    actorId,
    action,
    entity,
    entityId,
    before: (before ?? null) as never,
    after: (after ?? null) as never,
  });
}

export async function getAuditLogs(
  orgId: string,
  filters: { entity?: string; entityId?: string; from?: string; to?: string; limit?: number } = {},
) {
  const { and, eq, gte, lte } = await import("drizzle-orm");
  return db.select().from(auditLogs).where(and(
    eq(auditLogs.orgId, orgId),
    filters.entity ? eq(auditLogs.entity, filters.entity) : undefined,
    filters.entityId ? eq(auditLogs.entityId, filters.entityId) : undefined,
    filters.from ? gte(auditLogs.createdAt, new Date(filters.from)) : undefined,
    filters.to ? lte(auditLogs.createdAt, new Date(filters.to)) : undefined,
  )).orderBy(auditLogs.createdAt).limit(filters.limit ?? 100);
}
