"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useZodForm } from "@/lib/forms/form-utils";
import { FormField } from "@/components/ui/form-field";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/lib/stores/toast-store";
import { cn } from "@/components/ui/cn";

export type TradingOption = { id: string; label: string };
export type TradingMode = "purchases" | "sales" | "transfers";

const orderSchema = (mode: TradingMode) => z.object({
  partnerId: z.string().uuid("Socio inválido").optional().nullable(),
  warehouseId: z.string().uuid("Almacén inválido"),
  toWarehouseId: z.string().uuid("Almacén de destino inválido").optional().nullable(),
  productId: z.string().uuid("Producto inválido"),
  quantity: z.number().min(0.0001, "La cantidad debe ser mayor a 0"),
  price: z.number().min(0, "El precio no puede ser negativo").default(0),
});

export type OrderFormValues = z.infer<ReturnType<typeof orderSchema>>;

interface OrderFormProps {
  mode: TradingMode;
  products: TradingOption[];
  warehouses: TradingOption[];
  partners: TradingOption[];
  onSuccess?: () => void;
  onCancel?: () => void;
}

const titles = {
  purchases: "Nueva orden de compra",
  sales: "Nueva orden de venta",
  transfers: "Nueva transferencia",
};

const partnerLabels = {
  purchases: "Proveedor",
  sales: "Cliente",
  transfers: "",
};

export function OrderForm({ mode, products, warehouses, partners, onSuccess, onCancel }: OrderFormProps) {
  const router = useRouter();
  const isTransfer = mode === "transfers";
  const partnerLabel = partnerLabels[mode];

  const form = useZodForm<OrderFormValues>(orderSchema(mode), {
    defaultValues: {
      partnerId: "",
      warehouseId: "",
      toWarehouseId: "",
      productId: "",
      quantity: 1,
      price: 0,
    },
  });

  const { register, handleSubmit, watch, setError, formState: { errors, isSubmitting, isValid } } = form;

  async function onSubmit(values: OrderFormValues) {
    try {
      const payload = isTransfer
        ? {
            fromWarehouseId: values.warehouseId,
            toWarehouseId: values.toWarehouseId,
            items: [{ productId: values.productId, quantity: values.quantity }],
          }
        : {
            partnerId: values.partnerId || undefined,
            warehouseId: values.warehouseId,
            items: [{
              productId: values.productId,
              quantity: values.quantity,
              ...(mode === "purchases"
                ? { unitCost: values.price }
                : { unitPrice: values.price }),
            }],
          };

      const response = await fetch(`/api/${mode}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });

      const body = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (body.fields) {
          Object.entries(body.fields).forEach(([field, message]) => {
            setError(field as keyof OrderFormValues, { type: "server", message: message as string });
          });
        }
        toast.error(body.error ?? "No se pudo crear la orden");
        return;
      }

      toast.success("Orden creada correctamente");
      router.refresh();
      onSuccess?.();
      form.reset();
    } catch {
      toast.error("Error de conexión");
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-6"
      aria-labelledby={`${mode}-form-title`}
      noValidate
    >
      <div className="flex items-center justify-between">
        <CardTitle id={`${mode}-form-title`}>{titles[mode]}</CardTitle>
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancelar
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {!isTransfer && (
          <FormField
            name="partnerId"
            control={form.control}
            label={partnerLabel}
            type="select"
            placeholder={`Seleccionar ${partnerLabel.toLowerCase()}`}
            options={[
              { value: "", label: `Sin ${partnerLabel.toLowerCase()}` },
              ...partners.map((p) => ({ value: p.id, label: p.label })),
            ]}
          />
        )}
        <FormField
          name="warehouseId"
          control={form.control}
          label={isTransfer ? "Almacén de origen" : "Almacén"}
          required
          type="select"
          placeholder="Seleccionar almacén"
          options={[
            { value: "", label: "Selecciona un almacén" },
            ...warehouses.map((w) => ({ value: w.id, label: w.label })),
          ]}
        />
        {isTransfer && (
          <FormField
            name="toWarehouseId"
            control={form.control}
            label="Almacén de destino"
            required
            type="select"
            placeholder="Seleccionar almacén de destino"
            options={[
              { value: "", label: "Selecciona un almacén" },
              ...warehouses.map((w) => ({ value: w.id, label: w.label })),
            ]}
          />
        )}
        <FormField
          name="productId"
          control={form.control}
          label="Producto"
          required
          type="select"
          placeholder="Seleccionar producto"
          options={[
            { value: "", label: "Selecciona un producto" },
            ...products.map((p) => ({ value: p.id, label: p.label })),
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
        {!isTransfer && (
          <FormField
            name="price"
            control={form.control}
            label={mode === "purchases" ? "Costo unitario" : "Precio unitario"}
            type="number"
            placeholder="0.00"
            inputClassName="text-right"
          />
        )}
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t">
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancelar
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting || !isValid}>
          {isSubmitting ? "Creando..." : "Crear orden"}
        </Button>
      </div>
    </form>
  );
}

export function ActionButton({
  endpoint,
  label,
  body,
  method = "POST",
}: {
  endpoint: string;
  label: string;
  body?: unknown;
  method?: "POST" | "PATCH";
}) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function act() {
    setState("loading");
    setMessage("Procesando...");
    try {
      const response = await fetch(endpoint, {
        method,
        headers: { "content-type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        setState("success");
        setMessage("Hecho");
        router.refresh();
      } else {
        setState("error");
        setMessage(data.error ?? "Error");
      }
    } catch {
      setState("error");
      setMessage("Error de conexión");
    }
  }

  const isLoading = state === "loading";

  return (
    <span className="flex items-center gap-2">
      <Button onClick={act} disabled={isLoading} variant="secondary" size="sm">
        {label}
      </Button>
      <span className={cn("text-sm", state === "success" && "text-green-600", state === "error" && "text-red-600")}>
        {message}
      </span>
    </span>
  );
}