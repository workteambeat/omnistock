import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";
import { SkeletonTable, SkeletonText } from "@/components/ui/skeleton";

export const dynamic = "force-dynamic";

async function ProductsHeader() {
  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">Catálogo</p>
        <h1>Productos</h1>
      </div>
    </header>
  );
}

async function ProductsSearch({ search }: { search?: string }) {
  return (
    <search>
      <form action="/products" method="get" className="actions">
        <div className="field">
          <label htmlFor="product-search">Buscar por nombre</label>
          <input id="product-search" name="q" type="search" defaultValue={search ?? ""} placeholder="Filtrar por nombre o SKU..." />
        </div>
        <button type="submit" className="btn btn-primary">
          <span className="icon-search" aria-hidden="true">🔍</span>
          Buscar
        </button>
      </form>
    </search>
  );
}

async function ProductsTableSection({ orgId, page, search }: { orgId: string; page: number; search?: string }) {
  const { ProductTable } = await import("@/components/product-table");
  const { listProducts } = await import("@/modules/catalog/service");

  const result = await listProducts(orgId, { page, pageSize: 20, search });

  return (
    <>
      <ProductTable rows={result.rows.map((row) => ({
        id: row.id, sku: row.sku, name: row.name, unit: row.unit,
        cost: row.cost, price: row.price, status: row.status,
      }))} />
      <nav aria-label="Paginación de productos" className="actions">
        {page > 1 && (
          <Link href={`/products?page=${page - 1}${search ? `&q=${encodeURIComponent(search)}` : ""}`} className="btn btn-secondary">
            Anterior
          </Link>
        )}
        <span className="pagination-info">
          Página {page} de {Math.max(1, Math.ceil(result.total / result.pageSize))} ({result.total} total)
        </span>
        {page * result.pageSize < result.total && (
          <Link href={`/products?page=${page + 1}${search ? `&q=${encodeURIComponent(search)}` : ""}`} className="btn btn-secondary">
            Siguiente
          </Link>
        )}
      </nav>
    </>
  );
}

async function ProductsForms({ orgId }: { orgId: string }) {
  const { ProductForm } = await import("@/components/product-form");
  const { ImportCsvForm } = await import("@/components/import-csv-form");
  const { listCategories } = await import("@/modules/catalog/service");

  const categories = await listCategories(orgId);

  return (
    <section className="stack" aria-labelledby="forms-heading">
      <h2 id="forms-heading" className="eyebrow">Acciones</h2>
      <ProductForm categories={categories.map((category) => ({ id: category.id, name: category.name }))} />
      <ImportCsvForm />
    </section>
  );
}

export default async function ProductsPage({
  searchParams,
}: { searchParams: Promise<{ page?: string; q?: string }> }) {
  const session = await requireUser();
  if (!session) redirect("/login");
  const orgId = session.user.orgId;

  const params = await searchParams;
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const search = params.q?.trim() || undefined;

  return (
    <section className="stack">
      <ProductsHeader />

      <Suspense fallback={<ProductsSearch search={search} />}>
        <ProductsSearch search={search} />
      </Suspense>

      <Suspense fallback={<SkeletonTable rows={5} columns={7} />}>
        <ProductsTableSection orgId={orgId} page={page} search={search} />
      </Suspense>

      <Suspense fallback={<SkeletonText lines={3} />}>
        <ProductsForms orgId={orgId} />
      </Suspense>
    </section>
  );
}