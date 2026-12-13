import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, UseFormReturn, FieldValues } from 'react-hook-form';
import { z } from 'zod';

export function createZodResolver<T extends z.ZodTypeAny>(schema: T) {
  return zodResolver(schema);
}

export interface FormFieldConfig<T extends FieldValues> {
  name: keyof T;
  label: string;
  type?: 'text' | 'email' | 'password' | 'number' | 'select' | 'checkbox' | 'textarea' | 'date';
  placeholder?: string;
  disabled?: boolean;
  options?: Array<{ value: string; label: string }>;
  className?: string;
}

export function useZodForm<T extends FieldValues>(
  schema: z.ZodSchema<T>,
  options?: Parameters<typeof useForm<T>>[0]
): UseFormReturn<T> {
  return useForm<T>({
    resolver: zodResolver(schema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    ...options,
  });
}

export function formatZodError(error: z.ZodError): Record<string, string> {
  const formatted: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.join('.');
    if (!formatted[path] || issue.code === 'invalid_type') {
      formatted[path] = issue.message;
    }
  }
  return formatted;
}

export function getFieldError(errors: Record<string, { message?: string }>, name: string): string | undefined {
  return errors[name]?.message;
}

export function hasFieldError(errors: Record<string, { message?: string }>, name: string): boolean {
  return !!errors[name];
}