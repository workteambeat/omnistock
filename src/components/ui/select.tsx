"use client";

import * as SelectPrimitive from "@radix-ui/react-select";
import { cn } from "./cn";
import { Icon } from "./icon";
import { type IconName } from "./icon";

export interface SelectProps {
  children: React.ReactNode;
  value?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function Select({ children, value, onValueChange, disabled, ...props }: SelectProps) {
  return <SelectPrimitive.Root value={value} onValueChange={onValueChange} disabled={disabled} {...props}>{children}</SelectPrimitive.Root>;
}

export function SelectTrigger({
  className,
  placeholder,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { placeholder?: string }) {
  return (
    <SelectPrimitive.Trigger
      className={cn(
        "flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1",
        className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Value placeholder={placeholder} />
    </SelectPrimitive.Trigger>
  );
}

export function SelectValue({ placeholder, children }: { placeholder?: string; children?: React.ReactNode }) {
  return <SelectPrimitive.Value placeholder={placeholder}>{children}</SelectPrimitive.Value>;
}

export function SelectContent({
  className,
  position = "popper",
  sideOffset = 4,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { position?: SelectPrimitive.SelectContentProps["position"]; sideOffset?: number }) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        className={cn(
          "relative z-50 max-h-96 min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
          className
        )}
        position={position}
        sideOffset={sideOffset}
        {...props}
      />
    </SelectPrimitive.Portal>
  );
}

export function SelectGroup({ children, className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <SelectPrimitive.Group className={cn("relative", className)} {...props}>{children}</SelectPrimitive.Group>;
}

export function SelectLabel({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <SelectPrimitive.Label className={cn("px-2 py-1.5 text-sm font-semibold", className)} {...props} />;
}

export function SelectSeparator({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <SelectPrimitive.Separator className={cn("h-px bg-border", className)} {...props} />;
}

export interface SelectItemProps extends Omit<React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>, "onSelect"> {
  value: string;
  icon?: IconName;
  disabled?: boolean;
}

export function SelectItem({ className, value, icon, disabled, children, ...props }: SelectItemProps) {
  return (
    <SelectPrimitive.Item
      className={cn(
        "relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        className
      )}
      value={value}
      disabled={disabled}
      {...props}
    >
      {icon && <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center"><Icon name={icon} size={14} /></span>}
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator>
        <Icon name="check" size={13} />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

export function SelectScrollUpButton({ className, ...props }: Omit<React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollUpButton>, "children">) {
  return (
    <SelectPrimitive.ScrollUpButton className={cn("flex cursor-default items-center justify-center py-1", className)} {...props}>
      <Icon name="chevronUp" size={14} />
    </SelectPrimitive.ScrollUpButton>
  );
}

export function SelectScrollDownButton({ className, ...props }: Omit<React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollDownButton>, "children">) {
  return (
    <SelectPrimitive.ScrollDownButton className={cn("flex cursor-default items-center justify-center py-1", className)} {...props}>
      <Icon name="chevronDown" size={14} />
    </SelectPrimitive.ScrollDownButton>
  );
}