import { movementSchema } from "@/lib/validation";

export { movementSchema };

export type MovementInput = ReturnType<typeof movementSchema.parse>;

export const INBOUND_TYPES = ["purchase", "customer_return", "production", "adjustment_in"] as const;
export const OUTBOUND_TYPES = ["sale", "consumption", "shrinkage", "supplier_return", "adjustment_out"] as const;

export function isInbound(type: string): boolean {
  return (INBOUND_TYPES as readonly string[]).includes(type);
}

export function isOutbound(type: string): boolean {
  return (OUTBOUND_TYPES as readonly string[]).includes(type);
}
