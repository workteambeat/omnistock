import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/require-user";
import { evaluateAlertsForOrg } from "@/modules/jobs/alert-evaluator";

export async function POST() {
  const session = await requireUser();
  if (!session) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const orgId = session.user.orgId;

  try {
    const result = await evaluateAlertsForOrg(orgId);
    return NextResponse.json({ result });
  } catch (error) {
    console.error("Error evaluating alerts:", error);
    return NextResponse.json({ error: "Error al evaluar alertas" }, { status: 500 });
  }
}

// Allow unauthenticated access for cron jobs (with secret)
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  // If CRON_SECRET is set, require it for unauthenticated access
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    // Try to get session for regular user access
    const session = await requireUser();
    if (!session) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    // Use session's org
    const orgId = session.user.orgId;
    const result = await evaluateAlertsForOrg(orgId);
    return NextResponse.json({ result });
  }

  // Cron job: evaluate all orgs
  const { evaluateAlertsForAllOrgs } = await import("@/modules/jobs/alert-evaluator");
  const results = await evaluateAlertsForAllOrgs();

  return NextResponse.json({
    success: true,
    results,
    totalOrgs: results.length,
    successfulOrgs: results.filter((r) => r.success).length,
    totalAlerts: results.reduce((sum, r) => sum + r.alertsCreated, 0),
  });
}