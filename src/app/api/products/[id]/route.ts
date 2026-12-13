import { NextResponse } from "next/server";
import { z } from "zod";
import { canWrite, forbidden, requireUser, unauthorized } from "@/lib/auth/require-user";
import { fieldErrors, productSchema } from "@/lib/validation";
import { deleteProduct, updateProduct } from "@/modules/catalog/service";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Context) {
  const session = await requireUser();
  if (!session) return unauthorized();
  if (!canWrite(session.user.role)) return forbidden();

  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ error: "ID inválido" }, { status: 400 });

  const parsed = productSchema.partial().safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Datos inválidos", fields: fieldErrors(parsed.error) }, { status: 400 });
  }

  const row = await updateProduct(session.user.orgId, session.user.id, id, parsed.data);
  if (!row) return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
  return NextResponse.json(row);
}

export async function DELETE(_request: Request, { params }: Context) {
  const session = await requireUser();
  if (!session) return unauthorized();
  if (!canWrite(session.user.role)) return forbidden();

  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ error: "ID inválido" }, { status: 400 });

  const result = await deleteProduct(session.user.orgId, session.user.id, id);
  if (!result) return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
  return NextResponse.json(result);
}
