import "../env";
import { eq } from "drizzle-orm";
import { hashPassword } from "../auth/password";
import { db, migrate } from "./client";
import { organizations, products, stockBalances, users, warehouses } from "./schema";

async function seed() {
  await migrate();

  const email = process.env.ADMIN_EMAIL ?? "admin@omnistock.local";
  const password = process.env.ADMIN_PASSWORD ?? "change-me";

  const existing = await db.select().from(organizations).where(eq(organizations.name, "Demo S.A."));
  if (existing.length > 0) {
    console.log("Seed ya aplicado: Demo S.A.");
    return;
  }

  const [org] = await db.insert(organizations).values({
    name: "Demo S.A.",
    currency: "EUR",
    timezone: "Europe/Madrid",
    locale: "es",
    businessType: "retail",
  }).returning();

  await db.insert(users).values({
    orgId: org.id,
    email,
    name: "Administrador",
    passwordHash: await hashPassword(password),
    role: "owner",
  });

  const [main] = await db.insert(warehouses).values({
    orgId: org.id, name: "Almacén principal", code: "MAIN",
  }).returning();
  const [secondary] = await db.insert(warehouses).values({
    orgId: org.id, name: "Sucursal norte", code: "NORTH",
  }).returning();

  const demoProducts = [
    { sku: "DEMO-001", name: "Laptop 14\"", cost: "650", price: "999", minStock: "3", reorderPoint: "5" },
    { sku: "DEMO-002", name: "Mouse inalámbrico", cost: "8", price: "19.9", minStock: "10", reorderPoint: "20" },
    { sku: "DEMO-003", name: "Teclado mecánico", cost: "35", price: "69", minStock: "5", reorderPoint: "10" },
  ];

  for (const item of demoProducts) {
    const [product] = await db.insert(products).values({ orgId: org.id, ...item }).returning();
    await db.insert(stockBalances).values({
      orgId: org.id,
      productId: product.id,
      variantId: null,
      warehouseId: main.id,
      locationId: null,
      lot: "",
      quantity: "25",
      reserved: "0",
      avgCost: item.cost,
    });
  }

  console.log(`Seed aplicado: ${demoProducts.length} productos, 2 almacenes, usuario ${email}`);
  console.log(`Almacenes: ${main.id} / ${secondary.id}`);
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Error al sembrar:", error);
    process.exit(1);
  });
