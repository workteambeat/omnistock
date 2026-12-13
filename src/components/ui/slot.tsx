"use client";

import * as SlotPrimitive from "@radix-ui/react-slot";
import { cn } from "./cn";

export function Slot({ className, children, ...props }: React.ComponentPropsWithoutRef<typeof SlotPrimitive.Slot>) {
  return <SlotPrimitive.Slot className={cn(className)} {...props}>{children}</SlotPrimitive.Slot>;
}