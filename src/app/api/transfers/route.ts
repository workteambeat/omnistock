import { NextResponse } from "next/server";
import { canWrite, forbidden, requireUser, unauthorized } from "@/lib/auth/require-user";
import { createTransfer, listTransfers } from "@/modules/transfers/service";

export const runtime = "nodejs";

export async function GET() {
  const session = await requireUser();
  if (!session) return unauthorized();
  return NextResponse.json(await listTransfers(session.user.orgId));
}

export async function POST(request: Request) {
  const session = await requireUser();
  if (!session) return unauthorized();
  if (!canWrite(session.user.role)) return forbidden();
  const result = await createTransfer(session.user.orgId, session.user.id, await request.json().catch(() => null));
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json(result, { status: 201 });
}
