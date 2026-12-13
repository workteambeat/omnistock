import { NextResponse } from "next/server";
import { canWrite, forbidden, requireUser, unauthorized } from "@/lib/auth/require-user";
import { evaluateAlerts, listAlerts } from "@/modules/alerts/service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await requireUser();
  if (!session) return unauthorized();
  const params = new URL(request.url).searchParams;
  const acknowledged = params.get("acknowledged");
  return NextResponse.json(await listAlerts(session.user.orgId, {
    type: params.get("type") ?? undefined,
    acknowledged: acknowledged === "true" ? true : acknowledged === "false" ? false : undefined,
  }));
}

export async function POST() {
  const session = await requireUser();
  if (!session) return unauthorized();
  if (!canWrite(session.user.role)) return forbidden();
  const created = await evaluateAlerts(session.user.orgId);
  return NextResponse.json({ created: created.length, alerts: created }, { status: 201 });
}
