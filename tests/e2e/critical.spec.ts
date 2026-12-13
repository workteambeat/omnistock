import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test("login, producto y movimiento", async ({ page }) => {
  await login(page);
  await expect(page.getByRole("heading", { name: "Panel" })).toBeVisible();

  const sku = `E2E-${Date.now()}`;
  await page.goto("/products");
  const productForm = page.getByRole("form", { name: "Nuevo producto" });
  await productForm.getByLabel("SKU (obligatorio)").fill(sku);
  await productForm.getByLabel("Nombre (obligatorio)").fill("Producto E2E");
  await productForm.getByRole("button", { name: "Guardar producto" }).click();
  await expect(productForm.getByRole("status")).toContainText("Producto creado.");

  await page.goto("/movements");
  const movementForm = page.getByRole("form", { name: "Nuevo movimiento" });
  await movementForm.getByLabel("Producto").selectOption({ label: `${sku} · Producto E2E` });
  await movementForm.getByLabel("Almacén").selectOption({ index: 1 });
  await movementForm.getByLabel("Cantidad").fill("2");
  await movementForm.getByRole("button", { name: "Registrar movimiento" }).click();
  await expect(movementForm.getByRole("status")).toContainText("Movimiento registrado.");
  await expect(page.getByRole("heading", { name: "Kardex", exact: true })).toBeVisible();
});
