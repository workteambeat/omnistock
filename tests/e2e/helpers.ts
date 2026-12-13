import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";

export function credentials() {
  const content = readFileSync(".env", "utf8");
  const env = Object.fromEntries(
    content.split("\n").filter((line) => line && !line.startsWith("#")).map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
    }),
  );
  return {
    email: process.env.ADMIN_EMAIL ?? env.ADMIN_EMAIL ?? "admin@omnistock.local",
    password: process.env.ADMIN_PASSWORD ?? env.ADMIN_PASSWORD ?? "",
  };
}

export async function login(page: Page) {
  const { email, password } = credentials();
  await page.goto("/login");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();

  // Wait for navigation with increased timeout
  try {
    await page.waitForURL(/\/dashboard/, { timeout: 30000 });
  } catch (error) {
    // If navigation fails, check if we're already on dashboard
    const url = page.url();
    if (!url.includes("/dashboard")) {
      throw error;
    }
  }
}

export async function expectUrl(page: Page, pattern: RegExp) {
  await page.waitForURL(pattern, { timeout: 30000 });
}
