"use client";

import * as SeparatorPrimitive from "@radix-ui/react-separator";
import { cn } from "./cn";

export function Separator({ className, orientation = "horizontal", decorative = true, ...props }: React.ComponentPropsWithoutRef<typeof SeparatorPrimitive.Root>) {
  return (
    <SeparatorPrimitive.Root
      className={cn(
        "shrink-0 bg-border",
        orientation === "horizontal" ? "h-[1px] w-full" : "h-full w-[1px]",
        className
      )}
      orientation={orientation}
      decorative={decorative}
      {...props}
    />
  );
}