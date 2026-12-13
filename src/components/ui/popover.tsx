"use client";

import * as PopoverPrimitive from "@radix-ui/react-popover";
import { cn } from "./cn";

export interface PopoverProps {
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  modal?: boolean;
}

export function Popover({ children, ...props }: PopoverProps) {
  return <PopoverPrimitive.Root {...props}>{children}</PopoverPrimitive.Root>;
}

export function PopoverTrigger({ children, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <PopoverPrimitive.Trigger className={className} {...props}>{children}</PopoverPrimitive.Trigger>;
}

export function PopoverPortal({ children }: { children: React.ReactNode }) {
  return <PopoverPrimitive.Portal>{children}</PopoverPrimitive.Portal>;
}

export function PopoverContent({
  className,
  sideOffset = 4,
  align = "center",
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { sideOffset?: number; align?: "start" | "center" | "end" }) {
  return (
    <PopoverPortal>
      <PopoverPrimitive.Content
        className={cn(
          "z-50 w-72 rounded-md border bg-popover p-4 text-popover-foreground shadow-md outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
          className
        )}
        sideOffset={sideOffset}
        align={align}
        {...props}
      />
    </PopoverPortal>
  );
}

export function PopoverClose({ children, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <PopoverPrimitive.Close className={className} {...props}>{children}</PopoverPrimitive.Close>;
}