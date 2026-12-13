import { NextResponse } from "next/server";
import { requireUser, unauthorized } from "@/lib/auth/require-user";
import { toCsv } from "@/modules/reports/export";
import { stockReport } from "@/modules/reports/stock";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await requireUser();
  if (!session) return unauthorized();
  const warehouseId = new URL(request.url).searchParams.get("warehouseId") ?? undefined;
  const rows = await stockReport(session.user.orgId, { warehouseId });
  const csv = toCsv(
    ["SKU", "Producto", "Almacén", "Lote", "Cantidad", "Reservado", "Disponible", "Costo medio", "Valor"],
    rows.map((row) => [row.sku, row.product, row.warehouse, row.lot, row.quantity, row.reserved, row.available, row.avgCost, row.value]),
  );
  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="existencias.csv"',
    },
  });
}
