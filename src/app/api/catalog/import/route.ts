import { NextResponse } from "next/server";
import { z } from "zod";
import { canWrite, forbidden, requireUser, unauthorized } from "@/lib/auth/require-user";
import { commitImport, previewImport } from "@/modules/catalog/service";

export const runtime = "nodejs";

const importRowSchema = z.object({
  line: z.number().int().positive(),
  sku: z.string(),
  name: z.string(),
  cost: z.number().min(0),
  price: z.number().min(0),
  minStock: z.number().min(0),
  reorderPoint: z.number().min(0),
  errors: z.array(z.string()),
});

const importRequestSchema = z.object({
  csv: z.string().max(1_000_000).optional(),
  rows: z.array(importRowSchema).max(1000).optional(),
  commit: z.boolean().default(false),
});

export async function POST(request: Request) {
  const session = await requireUser();
  if (!session) return unauthorized();
  if (!canWrite(session.user.role)) return forbidden();

  const parsed = importRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });

  const rows = parsed.data.csv !== undefined ? previewImport(parsed.data.csv) : parsed.data.rows;
  if (!rows) return NextResponse.json({ error: "Falta CSV o filas" }, { status: 400 });

  if (!parsed.data.commit) {
    return NextResponse.json({ rows, valid: rows.every((row) => row.errors.length === 0) });
  }
  if (rows.length === 0) return NextResponse.json({ error: "No hay filas para importar" }, { status: 400 });

  const result = await commitImport(session.user.orgId, session.user.id, rows);
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json(result);
}
