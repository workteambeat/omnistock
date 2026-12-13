"use client";

import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { cn } from "./cn";
import { Icon } from "./icon";
import { type IconName } from "./icon";

export interface AccordionProps {
  children: React.ReactNode;
  className?: string;
  type?: "single" | "multiple";
  value?: string | string[];
  onValueChange?: (value: string | string[]) => void;
  collapsible?: boolean;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const AccordionRoot = AccordionPrimitive.Root as any;

export function Accordion({ children, className, type = "single", value, onValueChange, collapsible }: AccordionProps) {
  return (
    <AccordionRoot
      className={className}
      type={type}
      value={value}
      onValueChange={onValueChange}
      collapsible={collapsible}
    >
      {children}
    </AccordionRoot>
  );
}

export function AccordionItem({ className, value, ...props }: React.HTMLAttributes<HTMLDivElement> & { value: string }) {
  return <AccordionPrimitive.Item value={value} className={cn("border-b", className)} {...props} />;
}

export function AccordionTrigger({ className, children, icon, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { icon?: IconName }) {
  return (
    <AccordionPrimitive.Header className={className}>
      <AccordionPrimitive.Trigger
        className={cn(
          "flex flex-1 items-center justify-between py-4 font-medium transition-all hover:underline [&[data-state=open]>svg]:rotate-180",
          className
        )}
        {...props}
      >
        {children}
        <Icon name={icon ?? "chevronDown"} size={18} className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}

export function AccordionContent({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <AccordionPrimitive.Content
      className={cn("overflow-hidden text-sm transition-all data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down", className)}
      {...props}
    >
      <div className="pb-4">{children}</div>
    </AccordionPrimitive.Content>
  );
}