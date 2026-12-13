import { NextResponse } from "next/server";
import { canWrite, forbidden, requireUser, unauthorized } from "@/lib/auth/require-user";
import { setPurchaseOrderStatus } from "@/modules/purchasing/orders";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await requireUser();
  if (!session) return unauthorized();
  if (!canWrite(session.user.role)) return forbidden();
  const body = await request.json().catch(() => ({}));
  const result = await setPurchaseOrderStatus(session.user.orgId, session.user.id, (await context.params).id, String(body.status ?? ""));
  if (!result) return NextResponse.json({ error: "Orden no encontrada" }, { status: 404 });
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json(result.row);
}
