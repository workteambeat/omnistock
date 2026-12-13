"use client";

import { useRouter } from "next/navigation";
import { z } from "zod";
import { useZodForm } from "@/lib/forms/form-utils";
import { FormField } from "@/components/ui/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/lib/stores/toast-store";

export const stockSettingsSchema = z.object({
  allowNegativeStock: z.boolean().default(false),
});

export type StockSettingsValues = z.infer<typeof stockSettingsSchema>;

interface StockSettingsProps {
  initial: boolean;
  onSuccess?: () => void;
}

export function StockSettings({ initial, onSuccess }: StockSettingsProps) {
  const router = useRouter();

  const form = useZodForm<StockSettingsValues>(stockSettingsSchema, {
    defaultValues: {
      allowNegativeStock: initial,
    },
  });

  const { register, handleSubmit, watch, formState: { isSubmitting } } = form;

  async function onSubmit(values: StockSettingsValues) {
    try {
      const response = await fetch("/api/settings/stock", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ allowNegativeStock: values.allowNegativeStock }),
      });

      if (!response.ok) {
        toast.error("Error al guardar la configuración");
        return;
      }

      toast.success("Configuración guardada correctamente");
      router.refresh();
      onSuccess?.();
    } catch {
      toast.error("Error de conexión");
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-4"
      aria-labelledby="stock-settings-title"
      noValidate
    >
      <CardTitle id="stock-settings-title">Parámetros de stock</CardTitle>

      <FormField
        name="allowNegativeStock"
        control={form.control}
        label="Permitir saldos negativos"
        type="checkbox"
        description="Permite registrar salidas que dejen stock negativo"
      />

      <div className="flex items-center justify-end gap-3 pt-4 border-t">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Guardando..." : "Guardar"}
        </Button>
      </div>
    </form>
  );
}