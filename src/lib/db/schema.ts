import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const amount = (name: string) => numeric(name, { precision: 18, scale: 4 });
const created = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();

export const organizations = pgTable("organizations", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  currency: text("currency").notNull().default("EUR"),
  timezone: text("timezone").notNull().default("UTC"),
  locale: text("locale").notNull().default("es"),
  businessType: text("business_type").notNull().default("retail"),
  allowNegativeStock: boolean("allow_negative_stock").notNull().default(false),
  createdAt: created(),
});

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    email: text("email").notNull(),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: text("role").notNull().default("operator"),
    createdAt: created(),
  },
  (t) => [uniqueIndex("users_org_email_uq").on(t.orgId, t.email)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: created(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    actorId: uuid("actor_id"),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    before: jsonb("before"),
    after: jsonb("after"),
    createdAt: created(),
  },
  (t) => [index("audit_org_created_idx").on(t.orgId, t.createdAt)],
);

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    name: text("name").notNull(),
    parentId: uuid("parent_id"),
    createdAt: created(),
  },
  (t) => [index("categories_org_idx").on(t.orgId)],
);

export const products = pgTable(
  "products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    sku: text("sku").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    categoryId: uuid("category_id").references(() => categories.id),
    brand: text("brand"),
    unit: text("unit").notNull().default("unit"),
    barcode: text("barcode"),
    imageUrl: text("image_url"),
    cost: amount("cost").notNull().default("0"),
    price: amount("price").notNull().default("0"),
    taxRate: amount("tax_rate").notNull().default("0"),
    status: text("status").notNull().default("active"),
    trackLot: boolean("track_lot").notNull().default(false),
    trackSerial: boolean("track_serial").notNull().default(false),
    trackExpiry: boolean("track_expiry").notNull().default(false),
    minStock: amount("min_stock").notNull().default("0"),
    maxStock: amount("max_stock").notNull().default("0"),
    reorderPoint: amount("reorder_point").notNull().default("0"),
    createdAt: created(),
  },
  (t) => [
    uniqueIndex("products_org_sku_uq").on(t.orgId, t.sku),
    index("products_org_name_idx").on(t.orgId, t.name),
    index("products_org_status_idx").on(t.orgId, t.status),
  ],
);

export const productVariants = pgTable(
  "product_variants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull(),
    name: text("name").notNull(),
    attributes: jsonb("attributes").$type<Record<string, string>>().notNull().default({}),
  },
  (t) => [uniqueIndex("variants_org_sku_uq").on(t.orgId, t.sku)],
);

export const productKits = pgTable(
  "product_kits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    kitId: uuid("kit_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    componentId: uuid("component_id").notNull().references(() => products.id),
    quantity: amount("quantity").notNull(),
  },
  (t) => [uniqueIndex("product_kits_uq").on(t.orgId, t.kitId, t.componentId)],
);

export const customFieldDefs = pgTable(
  "custom_field_defs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    entity: text("entity").notNull(),
    name: text("name").notNull(),
    type: text("type").notNull(),
    options: jsonb("options").$type<string[]>(),
    required: boolean("required").notNull().default(false),
  },
  (t) => [uniqueIndex("custom_fields_org_entity_name_uq").on(t.orgId, t.entity, t.name)],
);

export const customFieldValues = pgTable(
  "custom_field_values",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    fieldId: uuid("field_id").notNull().references(() => customFieldDefs.id, { onDelete: "cascade" }),
    entityId: uuid("entity_id").notNull(),
    value: jsonb("value").notNull(),
  },
  (t) => [uniqueIndex("custom_values_field_entity_uq").on(t.fieldId, t.entityId)],
);

export const warehouses = pgTable(
  "warehouses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    name: text("name").notNull(),
    code: text("code").notNull(),
  },
  (t) => [uniqueIndex("warehouses_org_code_uq").on(t.orgId, t.code)],
);

export const locations = pgTable(
  "locations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    warehouseId: uuid("warehouse_id").notNull().references(() => warehouses.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    code: text("code").notNull(),
    parentId: uuid("parent_id"),
  },
  (t) => [uniqueIndex("locations_org_code_uq").on(t.orgId, t.code)],
);

export const partners = pgTable(
  "partners",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    type: text("type").notNull(),
    name: text("name").notNull(),
    email: text("email"),
    phone: text("phone"),
    createdAt: created(),
  },
  (t) => [index("partners_org_type_idx").on(t.orgId, t.type)],
);

export const movements = pgTable(
  "movements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    type: text("type").notNull(),
    productId: uuid("product_id").notNull().references(() => products.id),
    variantId: uuid("variant_id").references(() => productVariants.id),
    warehouseId: uuid("warehouse_id").notNull().references(() => warehouses.id),
    locationId: uuid("location_id").references(() => locations.id),
    quantity: amount("quantity").notNull(),
    unitCost: amount("unit_cost").notNull().default("0"),
    lot: text("lot"),
    serialNumber: text("serial_number"),
    expiryDate: date("expiry_date", { mode: "string" }),
    referenceType: text("reference_type"),
    referenceId: uuid("reference_id"),
    note: text("note"),
    createdBy: uuid("created_by").references(() => users.id),
    createdAt: created(),
  },
  (t) => [
    index("movements_org_product_idx").on(t.orgId, t.productId, t.createdAt),
    index("movements_org_warehouse_idx").on(t.orgId, t.warehouseId),
    index("movements_org_ref_idx").on(t.orgId, t.referenceType, t.referenceId),
    index("movements_org_created_idx").on(t.orgId, t.createdAt),
  ],
);

export const stockBalances = pgTable(
  "stock_balances",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    productId: uuid("product_id").notNull().references(() => products.id),
    variantId: uuid("variant_id"),
    warehouseId: uuid("warehouse_id").notNull().references(() => warehouses.id),
    locationId: uuid("location_id"),
    lot: text("lot").notNull().default(""),
    quantity: amount("quantity").notNull().default("0"),
    reserved: amount("reserved").notNull().default("0"),
    avgCost: amount("avg_cost").notNull().default("0"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("stock_unique_bucket").on(
      t.orgId, t.productId, t.variantId, t.warehouseId, t.locationId, t.lot,
    ),
    index("stock_org_product_idx").on(t.orgId, t.productId),
    index("stock_org_product_wh_idx").on(t.orgId, t.productId, t.warehouseId),
    index("stock_org_wh_qty_idx").on(t.orgId, t.warehouseId, t.quantity),
  ],
);

export const purchaseOrders = pgTable(
  "purchase_orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    number: text("number").notNull(),
    partnerId: uuid("partner_id").references(() => partners.id),
    warehouseId: uuid("warehouse_id").references(() => warehouses.id),
    status: text("status").notNull().default("draft"),
    createdAt: created(),
  },
  (t) => [uniqueIndex("po_org_number_uq").on(t.orgId, t.number)],
);

export const purchaseOrderItems = pgTable("purchase_order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orgId: uuid("org_id").notNull().references(() => organizations.id),
  orderId: uuid("order_id").notNull().references(() => purchaseOrders.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id),
  variantId: uuid("variant_id"),
  quantity: amount("quantity").notNull(),
  received: amount("received").notNull().default("0"),
  unitCost: amount("unit_cost").notNull().default("0"),
}, (t) => [index("poi_org_order_product_idx").on(t.orgId, t.orderId, t.productId)]);

export const salesOrders = pgTable(
  "sales_orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    number: text("number").notNull(),
    partnerId: uuid("partner_id").references(() => partners.id),
    warehouseId: uuid("warehouse_id").references(() => warehouses.id),
    status: text("status").notNull().default("draft"),
    createdAt: created(),
  },
  (t) => [uniqueIndex("so_org_number_uq").on(t.orgId, t.number)],
);

export const salesOrderItems = pgTable("sales_order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orgId: uuid("org_id").notNull().references(() => organizations.id),
  orderId: uuid("order_id").notNull().references(() => salesOrders.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id),
  variantId: uuid("variant_id"),
  quantity: amount("quantity").notNull(),
  reserved: amount("reserved").notNull().default("0"),
  dispatched: amount("dispatched").notNull().default("0"),
  unitPrice: amount("unit_price").notNull().default("0"),
}, (t) => [index("soi_org_order_product_idx").on(t.orgId, t.orderId, t.productId)]);

export const transfers = pgTable(
  "transfers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    number: text("number").notNull(),
    fromWarehouseId: uuid("from_warehouse_id").notNull().references(() => warehouses.id),
    toWarehouseId: uuid("to_warehouse_id").notNull().references(() => warehouses.id),
    status: text("status").notNull().default("draft"),
    createdAt: created(),
  },
  (t) => [uniqueIndex("transfers_org_number_uq").on(t.orgId, t.number)],
);

export const transferItems = pgTable("transfer_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orgId: uuid("org_id").notNull().references(() => organizations.id),
  transferId: uuid("transfer_id").notNull().references(() => transfers.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id),
  variantId: uuid("variant_id"),
  quantity: amount("quantity").notNull(),
  received: amount("received").notNull().default("0"),
});

export const countSessions = pgTable(
  "count_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    warehouseId: uuid("warehouse_id").notNull().references(() => warehouses.id),
    status: text("status").notNull().default("open"),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdAt: created(),
  },
  (t) => [index("counts_org_idx").on(t.orgId, t.createdAt)],
);

export const countLines = pgTable("count_lines", {
  id: uuid("id").primaryKey().defaultRandom(),
  orgId: uuid("org_id").notNull().references(() => organizations.id),
  sessionId: uuid("session_id").notNull().references(() => countSessions.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id),
  variantId: uuid("variant_id"),
  locationId: uuid("location_id").references(() => locations.id),
  lot: text("lot"),
  expected: amount("expected").notNull().default("0"),
  counted: amount("counted").notNull().default("0"),
});

export const alerts = pgTable(
  "alerts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    type: text("type").notNull(),
    productId: uuid("product_id").references(() => products.id),
    warehouseId: uuid("warehouse_id").references(() => warehouses.id),
    message: text("message").notNull(),
    acknowledged: boolean("acknowledged").notNull().default(false),
    createdAt: created(),
  },
  (t) => [
    index("alerts_org_type_idx").on(t.orgId, t.type, t.acknowledged),
    index("alerts_org_type_ack_created_idx").on(t.orgId, t.type, t.acknowledged, t.createdAt),
  ],
);

// M7: Webhooks, API Keys, Webhook Deliveries
export const webhooks = pgTable(
  "webhooks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    url: text("url").notNull(),
    events: jsonb("events").$type<string[]>().notNull().default([]),
    secret: text("secret"),
    active: boolean("active").notNull().default(true),
    createdAt: created(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("webhooks_org_idx").on(t.orgId),
    uniqueIndex("webhooks_org_url_uq").on(t.orgId, t.url),
  ],
);

export const apiKeys = pgTable(
  "api_keys",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    name: text("name").notNull(),
    keyHash: text("key_hash").notNull(),
    prefix: text("prefix").notNull(), // First 8 chars for display
    permissions: jsonb("permissions").$type<string[]>().notNull().default([]),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    createdAt: created(),
  },
  (t) => [
    index("api_keys_org_idx").on(t.orgId),
    index("api_keys_prefix_idx").on(t.prefix),
  ],
);

export const webhookDeliveries = pgTable(
  "webhook_deliveries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").notNull().references(() => organizations.id),
    webhookId: uuid("webhook_id").notNull().references(() => webhooks.id, { onDelete: "cascade" }),
    event: text("event").notNull(),
    payload: jsonb("payload").notNull(),
    status: text("status").notNull().default("pending"), // pending, success, failed
    attempt: integer("attempt").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(5),
    nextRetryAt: timestamp("next_retry_at", { withTimezone: true }),
    responseStatus: integer("response_status"),
    responseBody: text("response_body"),
    error: text("error"),
    createdAt: created(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    index("webhook_deliveries_org_idx").on(t.orgId),
    index("webhook_deliveries_webhook_idx").on(t.webhookId),
    index("webhook_deliveries_status_idx").on(t.status, t.nextRetryAt),
    index("webhook_deliveries_created_idx").on(t.createdAt),
  ],
);

export const schema = {
  organizations, users, sessions, auditLogs, categories, products, productVariants, productKits,
  customFieldDefs, customFieldValues, warehouses, locations, partners, movements,
  stockBalances, purchaseOrders, purchaseOrderItems, salesOrders, salesOrderItems,
  transfers, transferItems, countSessions, countLines, alerts,
  webhooks, apiKeys, webhookDeliveries,
};
