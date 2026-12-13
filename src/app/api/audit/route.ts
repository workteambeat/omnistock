import { NextResponse } from "next/server";
import { requireUser, unauthorized } from "@/lib/auth/require-user";
import { getAuditLogs } from "@/modules/audit/service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await requireUser();
  if (!session) return unauthorized();
  const params = new URL(request.url).searchParams;
  const logs = await getAuditLogs(session.user.orgId, {
    entity: params.get("entity") ?? undefined,
    entityId: params.get("entityId") ?? undefined,
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
    limit: Math.min(500, Math.max(1, Number(params.get("limit") ?? 100) || 100)),
  });
  return NextResponse.json(logs);
}
