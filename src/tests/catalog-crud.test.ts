import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { organizations } from "@/lib/db/schema";
import {
  commitImport,
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  previewImport,
  updateProduct,
} from "@/modules/catalog/service";

async function createOrg(): Promise<string> {
  const [org] = await db.insert(organizations).values({ name: `Org ${randomUUID()}` }).returning();
  return org.id;
}

function input(sku: string) {
  return {
    sku,
    name: "Producto de prueba",
    unit: "unit",
    cost: 1,
    price: 2,
    taxRate: 0,
    status: "active" as const,
    trackLot: false,
    trackSerial: false,
    trackExpiry: false,
    minStock: 0,
    maxStock: 0,
    reorderPoint: 0,
  };
}

describe("servicio de catálogo", () => {
  it("crea, lista, actualiza y elimina productos delimitados por organización", async () => {
    const orgId = await createOrg();
    const otherOrgId = await createOrg();
    const sku = `SKU-${randomUUID().slice(0, 8)}`;

    const created = await createProduct(orgId, null, input(sku));
    expect("row" in created).toBe(true);
    if (!("row" in created)) return;
    expect(created.row.sku).toBe(sku);
    const duplicate = await createProduct(orgId, null, input(sku));
    expect("error" in duplicate && duplicate.error).toBe("SKU duplicado");
    await createProduct(otherOrgId, null, input(`OTRO-${sku}`));

    const listed = await listProducts(orgId, { search: "Producto de prueba" });
    expect(listed.total).toBe(1);
    expect(listed.rows.every((row) => row.orgId === orgId)).toBe(true);

    const updated = await updateProduct(orgId, null, created.row.id, { trackLot: true, price: 12 });
    expect(updated?.trackLot).toBe(true);
    expect((await getProduct(orgId, created.row.id))?.trackLot).toBe(true);
    expect((await getProduct(otherOrgId, created.row.id))?.trackLot).toBeUndefined();
    expect((await getProduct(orgId, created.row.id))?.price).toBe("12.0000");

    expect(await deleteProduct(orgId, null, created.row.id)).toEqual({ archived: false });
    expect(await getProduct(orgId, created.row.id)).toBeNull();
  });

  it("aplica una importación válida en una transacción", async () => {
    const orgId = await createOrg();
    const sku = `CSV-${randomUUID().slice(0, 8)}`;
    const rows = previewImport(`sku,name,cost,price,min_stock,reorder_point\n${sku},Importado,3,4,1,2\n`);
    const result = await commitImport(orgId, null, rows);
    expect(result).toEqual({ inserted: 1 });
    expect((await listProducts(orgId, { search: "Importado" })).total).toBe(1);
  });
});
