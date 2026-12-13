import { NextResponse } from "next/server";
import { z } from "zod";
import { canWrite, forbidden, requireUser, unauthorized } from "@/lib/auth/require-user";
import { deletePartner, updatePartner } from "@/modules/purchasing/partners";

export const runtime = "nodejs";

const schema = z.object({
  type: z.enum(["supplier", "customer"]).optional(),
  name: z.string().min(1).max(120).optional(),
  email: z.email().nullable().optional(),
  phone: z.string().max(40).nullable().optional(),
});

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
  const session = await requireUser();
  if (!session) return unauthorized();
  if (!canWrite(session.user.role)) return forbidden();
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
  const patch = Object.fromEntries(Object.entries(parsed.data).filter(([, value]) => value !== undefined));
  const result = await updatePartner(session.user.orgId, session.user.id, (await context.params).id, patch);
  if (!result) return NextResponse.json({ error: "Socio no encontrado" }, { status: 404 });
  return NextResponse.json(result.row);
}

export async function DELETE(_request: Request, context: Context) {
  const session = await requireUser();
  if (!session) return unauthorized();
  if (!canWrite(session.user.role)) return forbidden();
  const result = await deletePartner(session.user.orgId, session.user.id, (await context.params).id);
  if (!result) return NextResponse.json({ error: "Socio no encontrado" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
