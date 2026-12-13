"use client";

import { Controller, ControllerProps, FieldPath, FieldValues } from "react-hook-form";
import { cn } from "./cn";
import { Label } from "./label";
import { Input } from "./input";
import { Textarea } from "./textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { Checkbox } from "./checkbox";

export interface FormFieldProps<T extends FieldValues> extends Omit<ControllerProps<T>, "name" | "control" | "render"> {
  name: FieldPath<T>;
  control: ReturnType<typeof import("react-hook-form").useForm<T>>["control"];
  label: string;
  description?: string;
  type?: "text" | "email" | "password" | "number" | "textarea" | "select" | "checkbox";
  placeholder?: string;
  disabled?: boolean;
  options?: Array<{ value: string; label: string }>;
  className?: string;
  inputClassName?: string;
  required?: boolean;
  rows?: number;
}

export function FormField<T extends FieldValues>({
  name,
  control,
  label,
  description,
  type = "text",
  placeholder,
  disabled,
  options,
  className,
  inputClassName,
  required,
  rows,
}: FormFieldProps<T>) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={name as string}>
        {label}
        {required && <span className="text-destructive ml-1" aria-hidden="true">*</span>}
      </Label>

      <Controller
        name={name}
        control={control}
        render={({ field }) => {
          const commonProps = {
            id: name as string,
            disabled,
            "aria-describedby": description ? `${name}-description` : undefined,
            className: cn(inputClassName),
          };

          switch (type) {
            case "textarea":
              return (
                <>
                  <Textarea
                    {...commonProps}
                    placeholder={placeholder}
                    rows={rows ?? 3}
                    value={field.value}
                    onChange={(e) => field.onChange(e.target.value)}
                    onBlur={field.onBlur}
                  />
                </>
              );
            case "select":
              return (
                <Select
                  {...commonProps}
                  value={field.value}
                  onValueChange={(value) => field.onChange(value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={placeholder} />
                  </SelectTrigger>
                  <SelectContent>
                    {options?.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              );
            case "checkbox":
              return (
                <div className="flex items-center space-x-2">
                  <Checkbox
                    {...commonProps}
                    checked={field.value}
                    onCheckedChange={field.onChange as (checked: boolean) => void}
                  />
                  <Label htmlFor={name as string} className="mb-0 cursor-pointer">
                    {label}
                  </Label>
                </div>
              );
            default:
              return (
                <Input
                  {...commonProps}
                  type={type}
                  placeholder={placeholder}
                  value={field.value}
                  onChange={(e) => field.onChange(e.target.value)}
                  onBlur={field.onBlur}
                />
              );
          }
        }}
      />

      {description && (
        <p id={`${name}-description`} className="text-sm text-muted-foreground">
          {description}
        </p>
      )}
    </div>
  );
}