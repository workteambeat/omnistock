"use client";

import { useRouter } from "next/navigation";
import { z } from "zod";
import { useZodForm } from "@/lib/forms/form-utils";
import { FormField } from "@/components/ui/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/lib/stores/toast-store";

export const productSchema = z.object({
  sku: z.string().min(1, "El SKU es obligatorio").max(50, "Máximo 50 caracteres"),
  name: z.string().min(1, "El nombre es obligatorio").max(200, "Máximo 200 caracteres"),
  description: z.string().max(2000, "Máximo 2000 caracteres").optional(),
  categoryId: z.string().optional().nullable(),
  brand: z.string().max(100, "Máximo 100 caracteres").optional(),
  unit: z.string().min(1, "La unidad es obligatoria").max(20, "Máximo 20 caracteres"),
  barcode: z.string().max(50, "Máximo 50 caracteres").optional(),
  cost: z.number().min(0, "El costo no puede ser negativo").default(0),
  price: z.number().min(0, "El precio no puede ser negativo").default(0),
  taxRate: z.number().min(0, "El impuesto no puede ser negativo").max(100, "Máximo 100%").default(0),
  status: z.enum(["active", "inactive", "discontinued"]).default("active"),
  minStock: z.number().min(0, "El stock mínimo no puede ser negativo").default(0),
  maxStock: z.number().min(0, "El stock máximo no puede ser negativo").default(0),
  reorderPoint: z.number().min(0, "El punto de reorden no puede ser negativo").default(0),
  trackLot: z.boolean().default(false),
  trackSerial: z.boolean().default(false),
  trackExpiry: z.boolean().default(false),
});

export type ProductFormValues = z.infer<typeof productSchema>;

interface ProductFormProps {
  categories: { id: string; name: string }[];
  product?: ProductFormValues & { id?: string };
  onSuccess?: () => void;
  onCancel?: () => void;
}

const statusOptions = [
  { value: "active", label: "Activo" },
  { value: "inactive", label: "Inactivo" },
  { value: "discontinued", label: "Descontinuado" },
];

export function ProductForm({ categories, product, onSuccess, onCancel }: ProductFormProps) {
  const router = useRouter();
  const isEditing = !!product;

  const form = useZodForm<ProductFormValues>(productSchema, {
    defaultValues: {
      sku: "",
      name: "",
      description: "",
      categoryId: "",
      brand: "",
      unit: "unit",
      barcode: "",
      cost: 0,
      price: 0,
      taxRate: 0,
      status: "active",
      minStock: 0,
      maxStock: 0,
      reorderPoint: 0,
      trackLot: false,
      trackSerial: false,
      trackExpiry: false,
      ...product,
    },
  });

  const { register, handleSubmit, watch, setError, formState: { errors, isSubmitting, isValid } } = form;

  const trackLot = watch("trackLot");
  const trackSerial = watch("trackSerial");
  const trackExpiry = watch("trackExpiry");

  async function onSubmit(values: ProductFormValues) {
    try {
      const response = await fetch(isEditing ? `/api/products/${product!.id}` : "/api/products", {
        method: isEditing ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      });

      const body = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (body.fields) {
          Object.entries(body.fields).forEach(([field, message]) => {
            setError(field as keyof ProductFormValues, { type: "server", message: message as string });
          });
        }
        toast.error(body.error ?? "No se pudo guardar el producto");
        return;
      }

      toast.success(isEditing ? "Producto actualizado correctamente" : "Producto creado correctamente");
      router.refresh();
      onSuccess?.();
      if (!isEditing) form.reset();
    } catch (err) {
      toast.error("Error de conexión");
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-6"
      aria-labelledby={isEditing ? "edit-product-title" : "new-product-title"}
      noValidate
    >
      <div className="flex items-center justify-between">
        <CardTitle id={isEditing ? "edit-product-title" : "new-product-title"}>
          {isEditing ? "Editar producto" : "Nuevo producto"}
        </CardTitle>
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancelar
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <FormField
          name="sku"
          control={form.control}
          label="SKU"
          required
          placeholder="Ej: PROD-001"
          description="Identificador único del producto"
        />
        <FormField
          name="name"
          control={form.control}
          label="Nombre"
          required
          placeholder="Nombre del producto"
          description="Nombre comercial del producto"
        />
        <FormField
          name="categoryId"
          control={form.control}
          label="Categoría"
          type="select"
          placeholder="Seleccionar categoría"
          options={[
            { value: "", label: "Sin categoría" },
            ...categories.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
        <FormField
          name="brand"
          control={form.control}
          label="Marca"
          placeholder="Marca del producto"
        />
        <FormField
          name="unit"
          control={form.control}
          label="Unidad de medida"
          required
          placeholder="Ej: unidad, kg, m, caja"
        />
        <FormField
          name="barcode"
          control={form.control}
          label="Código de barras"
          placeholder="Código EAN/UPC"
        />
        <FormField
          name="cost"
          control={form.control}
          label="Costo"
          type="number"
          placeholder="0.00"
          inputClassName="text-right"
        />
        <FormField
          name="price"
          control={form.control}
          label="Precio de venta"
          type="number"
          placeholder="0.00"
          inputClassName="text-right"
        />
        <FormField
          name="taxRate"
          control={form.control}
          label="Impuesto (%)"
          type="number"
          placeholder="21"
          inputClassName="text-right"
        />
        <FormField
          name="minStock"
          control={form.control}
          label="Stock mínimo"
          type="number"
          placeholder="0"
          inputClassName="text-right"
        />
        <FormField
          name="maxStock"
          control={form.control}
          label="Stock máximo"
          type="number"
          placeholder="0"
          inputClassName="text-right"
        />
        <FormField
          name="reorderPoint"
          control={form.control}
          label="Punto de reorden"
          type="number"
          placeholder="0"
          inputClassName="text-right"
        />
        <FormField
          name="status"
          control={form.control}
          label="Estado"
          type="select"
          options={statusOptions}
        />
        <FormField
          name="description"
          control={form.control}
          label="Descripción"
          type="textarea"
          placeholder="Descripción del producto..."
          className="md:col-span-2 lg:col-span-3"
        />
      </div>

      <Card className="border-t pt-4">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Seguimiento especial</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-6">
            <FormField
              name="trackLot"
              control={form.control}
              label="Por lote"
              type="checkbox"
              description="Rastrear productos por número de lote"
            />
            <FormField
              name="trackSerial"
              control={form.control}
              label="Por serie"
              type="checkbox"
              description="Rastrear productos por número de serie único"
            />
            <FormField
              name="trackExpiry"
              control={form.control}
              label="Con vencimiento"
              type="checkbox"
              description="Los productos tienen fecha de caducidad"
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-3 pt-4 border-t">
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancelar
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting || !isValid}>
          {isSubmitting ? "Guardando..." : isEditing ? "Actualizar producto" : "Crear producto"}
        </Button>
      </div>
    </form>
  );
}