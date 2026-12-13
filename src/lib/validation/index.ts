import { z } from "zod";

export const registerSchema = z.object({
  orgName: z.string().min(2).max(120),
  currency: z.string().length(3).default("EUR"),
  timezone: z.string().min(1).default("UTC"),
  locale: z.enum(["es", "en"]).default("es"),
  businessType: z.string().min(1).default("retail"),
  name: z.string().min(2).max(120),
  email: z.email(),
  password: z.string().min(10).max(128),
});

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export const productSchema = z.object({
  sku: z.string().min(1).max(64),
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  categoryId: z.uuid().optional(),
  brand: z.string().max(100).optional(),
  unit: z.string().min(1).default("unit"),
  barcode: z.string().max(64).optional(),
  cost: z.coerce.number().min(0).default(0),
  price: z.coerce.number().min(0).default(0),
  taxRate: z.coerce.number().min(0).default(0),
  status: z.enum(["active", "inactive", "discontinued"]).default("active"),
  trackLot: z.boolean().default(false),
  trackSerial: z.boolean().default(false),
  trackExpiry: z.boolean().default(false),
  minStock: z.coerce.number().min(0).default(0),
  maxStock: z.coerce.number().min(0).default(0),
  reorderPoint: z.coerce.number().min(0).default(0),
});

export const movementSchema = z.object({
  type: z.enum(["purchase", "customer_return", "production", "adjustment_in", "sale", "consumption", "shrinkage", "supplier_return", "adjustment_out"]),
  productId: z.uuid(),
  variantId: z.uuid().optional(),
  warehouseId: z.uuid(),
  locationId: z.uuid().optional(),
  quantity: z.coerce.number().positive(),
  unitCost: z.coerce.number().min(0).default(0),
  lot: z.string().max(64).optional(),
  serialNumber: z.string().max(64).optional(),
  expiryDate: z.iso.date().optional(),
  referenceType: z.string().max(32).optional(),
  referenceId: z.uuid().optional(),
  note: z.string().max(1000).optional(),
});

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    result[key] ??= issue.message;
  }
  return result;
}
