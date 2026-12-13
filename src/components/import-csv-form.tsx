"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useZodForm } from "@/lib/forms/form-utils";
import { FormField } from "@/components/ui/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/lib/stores/toast-store";

export const importSchema = z.object({
  csv: z.string().min(1, "El contenido CSV es obligatorio"),
  commit: z.boolean().default(false),
});

export type ImportFormValues = z.infer<typeof importSchema>;

interface PreviewRow {
  line: number;
  sku: string;
  name: string;
  errors: string[];
}

interface ImportCsvFormProps {
  onSuccess?: () => void;
}

export function ImportCsvForm({ onSuccess }: ImportCsvFormProps) {
  const router = useRouter();
  const [previewRows, setPreviewRows] = useState<PreviewRow[]>([]);
  const [previewValid, setPreviewValid] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);

  const form = useZodForm<ImportFormValues>(importSchema, {
    defaultValues: {
      csv: "",
      commit: false,
    },
  });

  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting, isValid } } = form;

  const csv = watch("csv");

  async function onPreview(values: ImportFormValues) {
    setIsPreviewing(true);
    try {
      const response = await fetch("/api/catalog/import", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ csv: values.csv, commit: false }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        toast.error(data.error ?? "No se pudo procesar el CSV");
        setPreviewRows([]);
        setPreviewValid(false);
        return;
      }

      setPreviewRows(data.rows ?? []);
      setPreviewValid(data.valid ?? false);
      toast.success(data.valid ? "Vista previa correcta. Puedes importar." : "Corrige los errores antes de importar.");
    } catch {
      toast.error("Error de conexión");
    } finally {
      setIsPreviewing(false);
    }
  }

  async function onSubmit(values: ImportFormValues) {
    try {
      const response = await fetch("/api/catalog/import", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ csv: values.csv, commit: true }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        toast.error(data.error ?? "No se pudo importar el CSV");
        return;
      }

      toast.success(`Importadas ${data.inserted ?? 0} filas correctamente`);
      setPreviewRows([]);
      setValue("csv", "");
      router.refresh();
      onSuccess?.();
    } catch {
      toast.error("Error de conexión");
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-6"
      aria-labelledby="import-title"
      noValidate
    >
      <CardTitle id="import-title">Importar productos desde CSV</CardTitle>
      <p className="text-muted-foreground">
        Columnas requeridas: sku, name. Opcionales: cost, price, min_stock, reorder_point, category, unit, barcode, description, track_lot, track_serial, track_expiry
      </p>

      <FormField
        name="csv"
        control={form.control}
        label="Contenido del CSV"
        required
        type="textarea"
        placeholder="sku,name,cost,price,min_stock,reorder_point&#10;PROD-001,Producto 1,10.00,25.00,5,10&#10;PROD-002,Producto 2,15.00,30.00,3,8"
        rows={6}
        className="font-mono text-sm"
      />

      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          variant="secondary"
          onClick={() => form.handleSubmit(onPreview)()}
          disabled={isPreviewing || !csv.trim() || !isValid}
        >
          {isPreviewing ? "Generando vista previa..." : "Vista previa"}
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting || !previewValid || !isValid}
        >
          {isSubmitting ? "Importando..." : "Importar"}
        </Button>
      </div>

      {previewRows.length > 0 && (
        <Card className="mt-4">
          <CardHeader>
            <CardTitle className="text-base">
              Vista previa ({previewRows.length} filas)
              <span className={`ml-2 text-xs px-2 py-0.5 rounded ${previewValid ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
                {previewValid ? "Válido" : "Con errores"}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="table-wrapper" role="region" aria-label="Vista previa de importación" tabIndex={0}>
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th scope="col" className="text-left p-2 text-sm font-medium">Línea</th>
                    <th scope="col" className="text-left p-2 text-sm font-medium">SKU</th>
                    <th scope="col" className="text-left p-2 text-sm font-medium">Nombre</th>
                    <th scope="col" className="text-left p-2 text-sm font-medium">Errores</th>
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((row) => (
                    <tr key={row.line} className="border-b border-border/50">
                      <th scope="row" className="p-2 text-sm">{row.line}</th>
                      <td className="p-2 text-sm font-mono">{row.sku}</td>
                      <td className="p-2 text-sm">{row.name}</td>
                      <td className="p-2 text-sm text-red-600">{row.errors.join(", ") || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {errors.csv && (
        <p className="text-sm text-red-600" role="alert">{errors.csv.message}</p>
      )}
    </form>
  );
}