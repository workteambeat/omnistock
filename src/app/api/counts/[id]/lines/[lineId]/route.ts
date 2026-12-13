import { NextResponse } from "next/server";
import { canWrite, forbidden, requireUser, unauthorized } from "@/lib/auth/require-user";
import { recordCount } from "@/modules/counts/service";

export const runtime = "nodejs";

export async function PATCH(request: Request, context: { params: Promise<{ id: string; lineId: string }> }) {
  const session = await requireUser();
  if (!session) return unauthorized();
  if (!canWrite(session.user.role)) return forbidden();
  const { id, lineId } = await context.params;
  const body = await request.json().catch(() => ({}));
  const result = await recordCount(session.user.orgId, session.user.id, id, lineId, Number(body.counted));
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json(result.line);
}
