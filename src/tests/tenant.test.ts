import { and, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { organizations, products } from "@/lib/db/schema";

describe("aislamiento multi-tenant", () => {
  it("las consultas filtradas por organización no devuelven filas de otra", async () => {
    const orgA = (await db.insert(organizations).values({ name: `Test A ${crypto.randomUUID()}` }).returning())[0];
    const orgB = (await db.insert(organizations).values({ name: `Test B ${crypto.randomUUID()}` }).returning())[0];

    const productA = (await db.insert(products).values({ orgId: orgA.id, sku: `A-${crypto.randomUUID()}`, name: "Solo A" }).returning())[0];
    const productB = (await db.insert(products).values({ orgId: orgB.id, sku: `B-${crypto.randomUUID()}`, name: "Solo B" }).returning())[0];

    const seenByA = await db.select().from(products).where(eq(products.orgId, orgA.id));
    const seenByB = await db.select().from(products).where(and(eq(products.orgId, orgB.id), eq(products.id, productA.id)));

    expect(seenByA.map((p) => p.id)).toContain(productA.id);
    expect(seenByA.map((p) => p.id)).not.toContain(productB.id);
    expect(seenByB).toHaveLength(0);
  });
});
