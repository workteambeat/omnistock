import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

describe("hash de contraseñas", () => {
  it("verifica la contraseña correcta", async () => {
    const hash = await hashPassword("clave-segura-123");
    expect(hash).toMatch(/^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
    expect(await verifyPassword("clave-segura-123", hash)).toBe(true);
  });

  it("rechaza una contraseña incorrecta y un formato inválido", async () => {
    const hash = await hashPassword("clave-segura-123");
    expect(await verifyPassword("otra-clave", hash)).toBe(false);
    expect(await verifyPassword("clave-segura-123", "no-valido")).toBe(false);
  });
});
