import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/require-user";
import { abcAnalysis, coverageReport } from "@/modules/reports/abc-analysis";

export async function GET(request: NextRequest) {
  const session = await requireUser();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const orgId = session.user.orgId;
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") ?? "abc";

  try {
    if (type === "abc") {
      const from = searchParams.get("from") ?? undefined;
      const to = searchParams.get("to") ?? undefined;
      const limit = Number(searchParams.get("limit") ?? 100);

      const result = await abcAnalysis(orgId, { from, to, limit });
      return NextResponse.json(result);
    }

    if (type === "coverage") {
      const days = Number(searchParams.get("days") ?? 30);
      const warehouseId = searchParams.get("warehouseId") ?? undefined;

      const result = await coverageReport(orgId, { days, warehouseId });
      return NextResponse.json({ items: result });
    }

    return NextResponse.json({ error: "Tipo de reporte inválido" }, { status: 400 });
  } catch (error) {
    console.error("Error generating report:", error);
    return NextResponse.json({ error: "Error al generar reporte" }, { status: 500 });
  }
}