import { NextResponse } from "next/server";
import { canWrite, forbidden, requireUser, unauthorized } from "@/lib/auth/require-user";
import { fieldErrors, movementSchema } from "@/lib/validation";
import { applyMovement, getMovements } from "@/modules/movements/service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await requireUser();
  if (!session) return unauthorized();
  const params = new URL(request.url).searchParams;
  const result = await getMovements(session.user.orgId, {
    productId: params.get("productId") ?? undefined,
    warehouseId: params.get("warehouseId") ?? undefined,
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
    page: Number(params.get("page") ?? 1),
    pageSize: Number(params.get("pageSize") ?? 20),
  });
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const session = await requireUser();
  if (!session) return unauthorized();
  if (!canWrite(session.user.role)) return forbidden();

  const parsed = movementSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", fields: fieldErrors(parsed.error) }, { status: 400 });
  }
  const result = await applyMovement(session.user.orgId, session.user.id, parsed.data);
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json(result.row, { status: 201 });
}

export async function PATCH() {
  return NextResponse.json({ error: "El kardex es inmutable" }, { status: 405, headers: { Allow: "GET, POST" } });
}

export async function DELETE() {
  return NextResponse.json({ error: "El kardex es inmutable" }, { status: 405, headers: { Allow: "GET, POST" } });
}
