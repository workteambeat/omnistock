import { NextResponse } from "next/server";
import { z } from "zod";
import { canWrite, forbidden, requireUser, unauthorized } from "@/lib/auth/require-user";
import { createPartner, listPartners, type PartnerType } from "@/modules/purchasing/partners";

export const runtime = "nodejs";

const schema = z.object({
  type: z.enum(["supplier", "customer"]),
  name: z.string().min(1).max(120),
  email: z.email().optional(),
  phone: z.string().max(40).optional(),
});

export async function GET(request: Request) {
  const session = await requireUser();
  if (!session) return unauthorized();
  const type = new URL(request.url).searchParams.get("type");
  const result = await listPartners(session.user.orgId, type === "supplier" || type === "customer" ? type as PartnerType : undefined);
  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const session = await requireUser();
  if (!session) return unauthorized();
  if (!canWrite(session.user.role)) return forbidden();
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  return NextResponse.json(await createPartner(session.user.orgId, session.user.id, parsed.data), { status: 201 });
}
