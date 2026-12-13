"use client";

import { useRouter } from "next/navigation";
import { z } from "zod";
import { useZodForm } from "@/lib/forms/form-utils";
import { FormField } from "@/components/ui/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/lib/stores/toast-store";
import { Icon } from "@/components/ui/icon";

export const registerSchema = z.object({
  orgName: z.string().min(2, "El nombre de la empresa debe tener al menos 2 caracteres").max(100),
  name: z.string().min(2, "Tu nombre debe tener al menos 2 caracteres").max(100),
  email: z.string().email("Correo inválido"),
  password: z.string().min(10, "La contraseña debe tener al menos 10 caracteres").max(128),
  currency: z.string().default("EUR"),
  timezone: z.string().default("Europe/Madrid"),
  locale: z.string().default("es"),
  businessType: z.string().default("retail"),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;

const currencyOptions = [
  { value: "EUR", label: "EUR (€)" },
  { value: "USD", label: "USD ($)" },
  { value: "MXN", label: "MXN ($)" },
  { value: "COP", label: "COP ($)" },
  { value: "ARS", label: "ARS ($)" },
  { value: "PEN", label: "PEN (S/)" },
  { value: "CLP", label: "CLP ($)" },
];

const localeOptions = [
  { value: "es", label: "Español" },
  { value: "en", label: "English" },
];

const businessTypeOptions = [
  { value: "retail", label: "Comercio minorista" },
  { value: "wholesale", label: "Mayorista" },
  { value: "manufacturing", label: "Fabricación" },
  { value: "services", label: "Servicios" },
  { value: "other", label: "Otro" },
];

export function RegisterForm() {
  const router = useRouter();

  const form = useZodForm<RegisterFormValues>(registerSchema, {
    defaultValues: {
      orgName: "",
      name: "",
      email: "",
      password: "",
      currency: "EUR",
      timezone: "Europe/Madrid",
      locale: "es",
      businessType: "retail",
    },
  });

  const { register, handleSubmit, formState: { errors, isSubmitting, isValid } } = form;

  async function onSubmit(values: RegisterFormValues) {
    try {
      const response = await fetch("/api/auth/register", {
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

      toast.success("Empresa creada correctamente");
      router.push("/onboarding");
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
          name="orgName"
          control={form.control}
          label="Nombre de la empresa"
          required
          placeholder="Mi Empresa S.L."
        />
        <FormField
          name="name"
          control={form.control}
          label="Tu nombre"
          required
          placeholder="Juan Pérez"
        />
        <FormField
          name="email"
          control={form.control}
          label="Correo electrónico"
          required
          type="email"
          placeholder="juan@empresa.com"
        />
        <FormField
          name="password"
          control={form.control}
          label="Contraseña"
          required
          type="password"
          placeholder="Mínimo 10 caracteres"
          description="Mínimo 10 caracteres"
        />
        <FormField
          name="currency"
          control={form.control}
          label="Moneda"
          required
          type="select"
          options={currencyOptions}
        />
        <FormField
          name="timezone"
          control={form.control}
          label="Zona horaria"
          required
          placeholder="Europe/Madrid"
        />
        <FormField
          name="locale"
          control={form.control}
          label="Idioma"
          required
          type="select"
          options={localeOptions}
        />
        <FormField
          name="businessType"
          control={form.control}
          label="Tipo de negocio"
          required
          type="select"
          options={businessTypeOptions}
        />
      </div>

      {errors.form && (
        <div className="alert" role="alert">
          <Icon name="alerts" size={16} />
          <span>{errors.form.message}</span>
        </div>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting || !isValid}>
        {isSubmitting ? "Creando empresa..." : "Crear empresa"}
        {!isSubmitting && <Icon name="arrowRight" size={17} className="ml-2" />}
      </Button>
    </form>
  );
}