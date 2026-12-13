"use client";

import { useRouter } from "next/navigation";
import { z } from "zod";
import { useZodForm } from "@/lib/forms/form-utils";
import { FormField } from "@/components/ui/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/lib/stores/toast-store";

export const movementSchema = z.object({
  type: z.enum([
    "purchase",
    "sale",
    "adjustment_in",
    "adjustment_out",
    "customer_return",
    "supplier_return",
    "production",
    "consumption",
    "shrinkage",
    "transfer_out",
    "transfer_in",
  ]),
  productId: z.string().uuid("Producto inválido"),
  warehouseId: z.string().uuid("Almacén inválido"),
  locationId: z.string().uuid("Ubicación inválida").optional().nullable(),
  quantity: z.number().min(0.0001, "La cantidad debe ser mayor a 0"),
  unitCost: z.number().min(0, "El costo no puede ser negativo").optional().nullable(),
  lot: z.string().max(50, "Máximo 50 caracteres").optional().nullable(),
  serialNumber: z.string().max(100, "Máximo 100 caracteres").optional().nullable(),
  expiryDate: z.string().optional().nullable(),
  note: z.string().max(500, "Máximo 500 caracteres").optional().nullable(),
});

export type MovementFormValues = z.infer<typeof movementSchema>;

interface MovementFormProps {
  products: { id: string; name: string; sku: string }[];
  warehouses: { id: string; name: string }[];
  locations?: { id: string; name: string }[];
  initialData?: Partial<MovementFormValues>;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const typeOptions = [
  { value: "purchase", label: "Entrada de compra" },
  { value: "adjustment_in", label: "Ajuste de entrada" },
  { value: "production", label: "Producción" },
  { value: "customer_return", label: "Devolución de cliente" },
  { value: "supplier_return", label: "Devolución a proveedor" },
  { value: "sale", label: "Salida de venta" },
  { value: "consumption", label: "Consumo" },
  { value: "shrinkage", label: "Merma" },
  { value: "adjustment_out", label: "Ajuste de salida" },
];

const inboundTypes = ["purchase", "adjustment_in", "production", "customer_return", "supplier_return", "transfer_in"];

export function MovementForm({ products, warehouses, locations = [], initialData, onSuccess, onCancel }: MovementFormProps) {
  const router = useRouter();

  const form = useZodForm<MovementFormValues>(movementSchema, {
    defaultValues: {
      type: "purchase",
      productId: "",
      warehouseId: "",
      locationId: "",
      quantity: 1,
      unitCost: 0,
      lot: "",
      serialNumber: "",
      expiryDate: "",
      note: "",
      ...initialData,
    },
  });

  const { register, handleSubmit, watch, setError, formState: { errors, isSubmitting, isValid } } = form;

  const type = watch("type");
  const isInbound = inboundTypes.includes(type);

  async function onSubmit(values: MovementFormValues) {
    try {
      const response = await fetch("/api/movements", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      });

      const body = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (body.fields) {
          Object.entries(body.fields).forEach(([field, message]) => {
            setError(field as keyof MovementFormValues, { type: "server", message: message as string });
          });
        }
        toast.error(body.error ?? "No se pudo registrar el movimiento");
        return;
      }

      toast.success("Movimiento registrado correctamente");
      router.refresh();
      onSuccess?.();
      form.reset();
    } catch (err) {
      toast.error("Error de conexión");
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-6"
      aria-labelledby="movement-form-title"
      noValidate
    >
      <div className="flex items-center justify-between">
        <CardTitle id="movement-form-title">Nuevo movimiento</CardTitle>
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancelar
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <FormField
          name="type"
          control={form.control}
          label="Tipo"
          required
          type="select"
          options={typeOptions}
        />
        <FormField
          name="productId"
          control={form.control}
          label="Producto"
          required
          type="select"
          placeholder="Seleccionar producto"
          options={[
            { value: "", label: "Selecciona un producto" },
            ...products.map((p) => ({ value: p.id, label: `${p.sku} · ${p.name}` })),
          ]}
        />
        <FormField
          name="warehouseId"
          control={form.control}
          label="Almacén"
          required
          type="select"
          placeholder="Seleccionar almacén"
          options={[
            { value: "", label: "Selecciona un almacén" },
            ...warehouses.map((w) => ({ value: w.id, label: w.name })),
          ]}
        />
        <FormField
          name="locationId"
          control={form.control}
          label="Ubicación"
          type="select"
          placeholder="Seleccionar ubicación (opcional)"
          options={[
            { value: "", label: "Sin ubicación específica" },
            ...locations.map((l) => ({ value: l.id, label: l.name })),
          ]}
        />
        <FormField
          name="quantity"
          control={form.control}
          label="Cantidad"
          required
          type="number"
          placeholder="1"
          inputClassName="text-right"
        />
        <FormField
          name="unitCost"
          control={form.control}
          label="Costo unitario"
          type="number"
          placeholder="0.00"
          inputClassName="text-right"
          description={isInbound ? "Requerido para entradas para calcular costo promedio" : "Opcional"}
        />
        <FormField
          name="lot"
          control={form.control}
          label="Lote"
          placeholder="Número de lote"
          description="Requerido si el producto tiene seguimiento por lote"
        />
        <FormField
          name="serialNumber"
          control={form.control}
          label="Número de serie"
          placeholder="Número de serie único"
          description="Requerido si el producto tiene seguimiento por serie"
        />
        <FormField
          name="expiryDate"
          control={form.control}
          label="Fecha de vencimiento"
          placeholder="YYYY-MM-DD"
          description="Requerido si el producto tiene seguimiento por vencimiento"
        />
        <FormField
          name="note"
          control={form.control}
          label="Nota"
          type="textarea"
          placeholder="Observaciones del movimiento..."
          className="md:col-span-2 lg:col-span-4"
        />
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t">
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancelar
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting || !isValid}>
          {isSubmitting ? "Registrando..." : "Registrar movimiento"}
        </Button>
      </div>
    </form>
  );
}