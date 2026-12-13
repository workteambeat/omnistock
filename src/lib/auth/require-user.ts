import { NextResponse } from "next/server";
import { getSessionUser, type SessionUser } from "./session";

export const ROLES = ["owner", "admin", "manager", "operator", "reader"] as const;
export type Role = (typeof ROLES)[number];

const WRITE_ROLES: Role[] = ["owner", "admin", "manager", "operator"];

export async function requireUser(): Promise<SessionUser | null> {
  return getSessionUser();
}

export function canWrite(role: string): boolean {
  return WRITE_ROLES.includes(role as Role);
}

export function unauthorized() {
  return NextResponse.json({ error: "No autenticado" }, { status: 401 });
}

export function forbidden() {
  return NextResponse.json({ error: "Sin permisos" }, { status: 403 });
}
