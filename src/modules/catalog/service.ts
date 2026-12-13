import { and, asc, count, desc, eq, ilike, inArray, or } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  categories, customFieldDefs, customFieldValues, movements, productKits, products, productVariants,
} from "@/lib/db/schema";
import { productSchema } from "@/lib/validation";
import { logAudit } from "../audit/service";
import { invalidateOrgCache } from "../metrics/service";

type ProductInput = ReturnType<typeof productSchema.parse>;

export async function listProducts(
  orgId: string,
  options: { page?: number; pageSize?: number; search?: string; categoryId?: string } = {},
) {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, options.pageSize ?? 20));
  const filter = and(
    eq(products.orgId, orgId),
    options.search ? ilike(products.name, `%${options.search}%`) : undefined,
    options.categoryId ? eq(products.categoryId, options.categoryId) : undefined,
  );
  const [total] = await db.select({ value: count() }).from(products).where(filter);
  const rows = await db
    .select()
    .from(products)
    .where(filter)
    .orderBy(asc(products.name))
    .limit(pageSize)
    .offset((page - 1) * pageSize);
  return { rows, total: total?.value ?? 0, page, pageSize };
}

export async function createProduct(orgId: string, actorId: string | null, input: ProductInput) {
  const duplicate = await db
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.orgId, orgId), eq(products.sku, input.sku)))
    .limit(1);
  if (duplicate.length > 0) return { error: "SKU duplicado" as const };

  return db.transaction(async (tx) => {
    const [row] = await tx.insert(products).values({
      orgId,
      sku: input.sku,
      name: input.name,
      description: input.description ?? null,
      categoryId: input.categoryId ?? null,
      brand: input.brand ?? null,
      unit: input.unit,
      barcode: input.barcode ?? null,
      cost: String(input.cost),
      price: String(input.price),
      taxRate: String(input.taxRate),
      status: input.status,
      trackLot: input.trackLot,
      trackSerial: input.trackSerial,
      trackExpiry: input.trackExpiry,
      minStock: String(input.minStock),
      maxStock: String(input.maxStock),
      reorderPoint: String(input.reorderPoint),
    }).returning();
    await logAudit(tx, orgId, actorId, "product.create", "product", row.id, null, row);
    return { row };
  });
}

export async function updateProduct(orgId: string, actorId: string | null, id: string, patch: Partial<ProductInput>) {
  const current = (await db.select().from(products).where(and(eq(products.id, id), eq(products.orgId, orgId))).limit(1))[0];
  if (!current) return null;
  const values: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    values[key] = typeof value === "number" ? String(value) : value;
  }
  return db.transaction(async (tx) => {
    const [row] = await tx.update(products).set(values).where(eq(products.id, id)).returning();
    await logAudit(tx, orgId, actorId, "product.update", "product", id, current, row);
    return row;
  });
}

export async function getProduct(orgId: string, id: string) {
  const rows = await db.select().from(products).where(and(eq(products.id, id), eq(products.orgId, orgId))).limit(1);
  return rows[0] ?? null;
}

export async function getProductByBarcode(orgId: string, barcode: string) {
  const rows = await db.select().from(products).where(
    and(
      eq(products.orgId, orgId),
      or(
        eq(products.barcode, barcode),
        eq(products.sku, barcode)
      )
    )
  ).limit(1);
  return rows[0] ?? null;
}

export async function deleteProduct(orgId: string, actorId: string | null, id: string) {
  const current = (await db.select().from(products).where(and(eq(products.id, id), eq(products.orgId, orgId))).limit(1))[0];
  if (!current) return null;
  const used = await db.select({ id: movements.id }).from(movements).where(eq(movements.productId, id)).limit(1);
  if (used.length > 0) {
    await db.update(products).set({ status: "discontinued" }).where(eq(products.id, id));
    return { archived: true };
  }
  await db.transaction(async (tx) => {
    await tx.delete(products).where(eq(products.id, id));
    await logAudit(tx, orgId, actorId, "product.delete", "product", id, current, null);
  });
  return { archived: false };
}

export async function listCategories(orgId: string) {
  return db.select().from(categories).where(eq(categories.orgId, orgId)).orderBy(asc(categories.name));
}

export async function createCategory(orgId: string, name: string, parentId?: string) {
  const [row] = await db.insert(categories).values({ orgId, name, parentId: parentId ?? null }).returning();
  return row;
}

export async function createVariant(orgId: string, productId: string, sku: string, name: string, attributes: Record<string, string>) {
  const [row] = await db.insert(productVariants).values({ orgId, productId, sku, name, attributes }).returning();
  return row;
}

export async function listVariants(orgId: string, productId: string) {
  return db.select().from(productVariants).where(and(eq(productVariants.orgId, orgId), eq(productVariants.productId, productId)));
}

export async function addKitComponent(orgId: string, kitId: string, componentId: string, quantity: number) {
  const [row] = await db.insert(productKits).values({ orgId, kitId, componentId, quantity: String(quantity) }).returning();
  return row;
}

export async function listKitComponents(orgId: string, kitId: string) {
  return db.select().from(productKits).where(and(eq(productKits.orgId, orgId), eq(productKits.kitId, kitId)));
}

export async function createCustomField(orgId: string, entity: string, name: string, type: string, options: string[]) {
  const [row] = await db.insert(customFieldDefs).values({ orgId, entity, name, type, options }).returning();
  return row;
}

export async function listCustomFields(orgId: string, entity = "product") {
  return db.select().from(customFieldDefs).where(and(eq(customFieldDefs.orgId, orgId), eq(customFieldDefs.entity, entity)));
}

export async function setCustomFieldValue(orgId: string, fieldId: string, entityId: string, value: unknown) {
  const [row] = await db.insert(customFieldValues)
    .values({ orgId, fieldId, entityId, value: value as never })
    .onConflictDoUpdate({
      target: [customFieldValues.fieldId, customFieldValues.entityId],
      set: { value: value as never },
    })
    .returning();
  return row;
}

export async function recentProducts(orgId: string) {
  return db.select().from(products).where(eq(products.orgId, orgId)).orderBy(desc(products.createdAt)).limit(5);
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") { row.push(cell); cell = ""; }
    else if (char === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (char !== "\r") cell += char;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

export type ImportRow = {
  line: number;
  sku: string;
  name: string;
  cost: number;
  price: number;
  minStock: number;
  reorderPoint: number;
  errors: string[];
};

export function previewImport(text: string): ImportRow[] {
  const rows = parseCsv(text);
  const body = rows.slice(1);
  return body.filter((row) => row.some((cell) => cell.trim())).map((row, index) => {
    const errors: string[] = [];
    if (row.length < 2) errors.push("Faltan columnas");
    const cost = Number(row[2] ?? 0);
    const price = Number(row[3] ?? 0);
    const minStock = Number(row[4] ?? 0);
    const reorderPoint = Number(row[5] ?? 0);
    if (!row[0]?.trim()) errors.push("SKU obligatorio");
    if (!row[1]?.trim()) errors.push("Nombre obligatorio");
    for (const [label, value] of [["costo", cost], ["precio", price], ["mínimo", minStock], ["reorden", reorderPoint]] as const) {
      if (!Number.isFinite(value) || value < 0) errors.push(`${label} inválido`);
    }
    return {
      line: index + 2,
      sku: row[0]?.trim() ?? "",
      name: row[1]?.trim() ?? "",
      cost, price, minStock, reorderPoint, errors,
    };
  });
}

export async function commitImport(orgId: string, actorId: string | null, rows: ImportRow[]) {
  const invalid = rows.filter((row) => row.errors.length > 0);
  if (invalid.length > 0) return { error: "Hay filas inválidas" as const };

  const skus = rows.map((r) => r.sku);
  const existing = await db.select({ sku: products.sku, id: products.id })
    .from(products)
    .where(and(eq(products.orgId, orgId), inArray(products.sku, skus)));

  const existingSkus = new Set(existing.map((e) => e.sku));
  const toInsert = rows.filter((r) => !existingSkus.has(r.sku));

  if (toInsert.length === 0) return { inserted: 0 };

  const values = toInsert.map((row) => ({
    orgId,
    sku: row.sku,
    name: row.name,
    cost: String(row.cost),
    price: String(row.price),
    minStock: String(row.minStock),
    reorderPoint: String(row.reorderPoint),
    status: "active" as const,
    unit: "unit",
    trackLot: false,
    trackSerial: false,
    trackExpiry: false,
  }));

  const created = await db.insert(products)
    .values(values)
    .onConflictDoNothing({ target: [products.orgId, products.sku] })
    .returning({ id: products.id, sku: products.sku });

  if (created.length > 0) {
    for (const row of created) {
      const importRow = toInsert.find((r) => r.sku === row.sku);
      if (importRow) {
        await logAudit(db, orgId, actorId, "product.import", "product", row.id, null, importRow);
      }
    }
  }

  await invalidateOrgCache(orgId);
  return { inserted: created.length };
}
