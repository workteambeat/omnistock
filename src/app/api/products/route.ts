import { NextResponse } from "next/server";
import { canWrite, forbidden, requireUser, unauthorized } from "@/lib/auth/require-user";
import { fieldErrors, productSchema } from "@/lib/validation";
import { createProduct, listProducts, getProductByBarcode } from "@/modules/catalog/service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await requireUser();
  if (!session) return unauthorized();

  const params = new URL(request.url).searchParams;
  const page = Number(params.get("page") ?? 1);
  const pageSize = Number(params.get("pageSize") ?? 20);
  const search = params.get("search") ?? undefined;
  const categoryId = params.get("categoryId") ?? undefined;
  const barcode = params.get("barcode") ?? undefined;

  // If barcode is provided, search by barcode
  if (barcode) {
    const product = await getProductByBarcode(session.user.orgId, barcode);
    if (!product) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
    }
    return NextResponse.json({ product });
  }

  const result = await listProducts(session.user.orgId, {
    page: Number.isFinite(page) ? page : 1,
    pageSize: Number.isFinite(pageSize) ? pageSize : 20,
    search,
    categoryId,
  });
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const session = await requireUser();
  if (!session) return unauthorized();
  if (!canWrite(session.user.role)) return forbidden();

  const parsed = productSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", fields: fieldErrors(parsed.error) }, { status: 400 });
  }

  const result = await createProduct(session.user.orgId, session.user.id, parsed.data);
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 409 });
  return NextResponse.json(result.row, { status: 201 });
}
