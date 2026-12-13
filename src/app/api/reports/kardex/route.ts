import { NextResponse } from "next/server";
import { requireUser, unauthorized } from "@/lib/auth/require-user";
import { toCsv } from "@/modules/reports/export";
import { kardexReport } from "@/modules/reports/kardex";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await requireUser();
  if (!session) return unauthorized();
  const params = new URL(request.url).searchParams;
  const rows = await kardexReport(session.user.orgId, {
    productId: params.get("productId") ?? undefined,
    warehouseId: params.get("warehouseId") ?? undefined,
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
  });
  const csv = toCsv(
    ["Fecha", "Tipo", "Producto", "Almacén", "Cantidad", "Costo", "Lote", "Serie", "Vencimiento"],
    rows.map((row) => [row.date, row.type, row.productId, row.warehouseId, row.quantity, row.unitCost, row.lot, row.serialNumber, row.expiryDate]),
  );
  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="kardex.csv"',
    },
  });
}
