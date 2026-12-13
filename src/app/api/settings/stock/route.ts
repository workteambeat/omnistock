import { NextResponse } from "next/server";
import { canWrite, forbidden, requireUser, unauthorized } from "@/lib/auth/require-user";
import { getStockSettings, setStockSettings } from "@/modules/organizations/settings";

export const runtime = "nodejs";

export async function GET() {
  const session = await requireUser();
  if (!session) return unauthorized();
  return NextResponse.json(await getStockSettings(session.user.orgId));
}

export async function PATCH(request: Request) {
  const session = await requireUser();
  if (!session) return unauthorized();
  if (!canWrite(session.user.role)) return forbidden();
  const body = await request.json().catch(() => ({}));
  return NextResponse.json(await setStockSettings(session.user.orgId, session.user.id, Boolean(body.allowNegativeStock)));
}
