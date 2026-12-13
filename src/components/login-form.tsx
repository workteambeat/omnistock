"use client";

import { useRouter } from "next/navigation";
import { z } from "zod";
import { useZodForm } from "@/lib/forms/form-utils";
import { FormField } from "@/components/ui/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/lib/stores/toast-store";
import { Icon } from "@/components/ui/icon";

export const loginSchema = z.object({
  email: z.string().email("Correo inválido"),
  password: z.string().min(1, "La contraseña es obligatoria"),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const router = useRouter();

  const form = useZodForm<LoginFormValues>(loginSchema, {
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const { register, handleSubmit, formState: { errors, isSubmitting, isValid } } = form;

  async function onSubmit(values: LoginFormValues) {
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (data.error) {
          toast.error(data.error);
        } else if (data.fields) {
          Object.entries(data.fields).forEach(([field, message]) => {
            toast.error(`${field}: ${message}`);
          });
        }
        return;
      }

      toast.success("Sesión iniciada correctamente");
      router.push("/dashboard");
      router.refresh();
    } catch {
      toast.error("No se pudo conectar con el servidor. Inténtalo de nuevo.");
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
    >
      <div className="space-y-4">
        <FormField
          name="email"
          control={form.control}
          label="Correo electrónico"
          required
          type="email"
          placeholder="tu@empresa.com"
          description="Correo con el que te registraste"
        />
        <FormField
          name="password"
          control={form.control}
          label="Contraseña"
          required
          type="password"
          placeholder="••••••••"
          description="Tu contraseña de acceso"
        />
      </div>

      {errors.form && (
        <div className="alert" role="alert">
          <Icon name="alerts" size={16} />
          <span>{errors.form.message}</span>
        </div>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting || !isValid}>
        {isSubmitting ? "Entrando..." : "Entrar"}
        {!isSubmitting && <Icon name="arrowRight" size={17} className="ml-2" />}
      </Button>
    </form>
  );
}