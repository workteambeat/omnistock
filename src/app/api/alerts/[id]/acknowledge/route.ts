import { NextResponse } from "next/server";
import { canWrite, forbidden, requireUser, unauthorized } from "@/lib/auth/require-user";
import { acknowledgeAlert } from "@/modules/alerts/service";

export const runtime = "nodejs";

export async function PATCH(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await requireUser();
  if (!session) return unauthorized();
  if (!canWrite(session.user.role)) return forbidden();
  const row = await acknowledgeAlert(session.user.orgId, (await context.params).id);
  if (!row) return NextResponse.json({ error: "Alerta no encontrada" }, { status: 404 });
  return NextResponse.json(row);
}
