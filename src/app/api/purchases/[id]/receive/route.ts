import { NextResponse } from "next/server";
import { canWrite, forbidden, requireUser, unauthorized } from "@/lib/auth/require-user";
import { receivePurchaseOrder } from "@/modules/purchasing/receive";

export const runtime = "nodejs";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await requireUser();
  if (!session) return unauthorized();
  if (!canWrite(session.user.role)) return forbidden();
  const result = await receivePurchaseOrder(session.user.orgId, session.user.id, (await context.params).id, await request.json().catch(() => null));
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json(result);
}
