import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { ProductForm } from "@/components/product-form";
import { requireUser } from "@/lib/auth/require-user";
import { getProduct, listCategories } from "@/modules/catalog/service";
import { getMovements } from "@/modules/movements/service";

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireUser();
  if (!session) redirect("/login");
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const product = await getProduct(session.user.orgId, id);
  if (!product) notFound();
  const categories = await listCategories(session.user.orgId);
  const tracking = await getMovements(session.user.orgId, { productId: id, pageSize: 20 });

  return (
    <section className="stack">
      <nav aria-label="Ruta de navegación"><Link href="/products">Volver a productos</Link></nav>
      <ProductForm
        categories={categories.map((category) => ({ id: category.id, name: category.name }))}
        product={{
          id: product.id,
          sku: product.sku,
          name: product.name,
          description: product.description ?? "",
          categoryId: product.categoryId ?? "",
          brand: product.brand ?? "",
          unit: product.unit,
          barcode: product.barcode ?? "",
          cost: Number(product.cost),
          price: Number(product.price),
          taxRate: Number(product.taxRate),
          status: product.status as "active" | "inactive" | "discontinued",
          minStock: Number(product.minStock),
          maxStock: Number(product.maxStock),
          reorderPoint: Number(product.reorderPoint),
          trackLot: product.trackLot,
          trackSerial: product.trackSerial,
          trackExpiry: product.trackExpiry,
        }}
      />
      <section className="card" aria-labelledby="lots-title">
        <h2 id="lots-title">Lotes, series y vencimientos</h2>
        <div className="table-wrapper" role="region" aria-labelledby="lots-title" tabIndex={0}>
          <table>
            <caption>Últimos movimientos con atributos de trazabilidad</caption>
            <thead><tr><th scope="col">Fecha</th><th scope="col">Tipo</th><th scope="col">Lote</th><th scope="col">Serie</th><th scope="col">Vencimiento</th><th scope="col">Cantidad</th></tr></thead>
            <tbody>
              {tracking.rows.length === 0 ? <tr><td colSpan={6}>Sin movimientos registrados.</td></tr> : tracking.rows.map((movement) => (
                <tr key={movement.id}>
                  <th scope="row" data-label="Fecha">{movement.createdAt.toISOString().slice(0, 16).replace("T", " ")}</th>
                  <td data-label="Tipo">{movement.type}</td>
                  <td data-label="Lote">{movement.lot ?? "—"}</td>
                  <td data-label="Serie">{movement.serialNumber ?? "—"}</td>
                  <td data-label="Vencimiento">{movement.expiryDate ?? "—"}</td>
                  <td data-label="Cantidad">{movement.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
