import { test, expect } from "@playwright/test";
import { login } from "./helpers";

test.describe("Flujos de trabajo completos", () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test("flujo completo: crear producto → registrar compra → recibir → verificar stock", async ({ page }) => {
    // 1. Crear producto
    await page.goto("/products");
    await expect(page.getByRole("heading", { name: "Productos", exact: true })).toBeVisible();

    const sku = `TEST-${Date.now()}`;
    await page.getByLabel("SKU (obligatorio)").fill(sku);
    await page.getByLabel("Nombre (obligatorio)").fill("Producto de prueba E2E");
    await page.getByLabel("Costo").fill("10.50");
    await page.getByLabel("Precio").fill("19.99");
    await page.getByRole("button", { name: "Guardar producto" }).click();

    await expect(page.getByText("Producto creado")).toBeVisible();

    // 2. Ir a compras y crear orden
    await page.goto("/purchases");
    await expect(page.getByRole("heading", { name: "Compras" })).toBeVisible();

    await page.getByLabel("Proveedor").selectOption({ index: 0 });
    await page.getByLabel("Almacén").selectOption({ index: 0 });
    await page.getByLabel("Producto").selectOption({ index: 0 });
    await page.getByLabel("Cantidad").fill("100");
    await page.getByRole("button", { name: "Crear orden" }).click();

    // 3. Activar orden
    await page.waitForTimeout(3000); // Wait for form submission and page refresh
    // Check if order was created by looking for the table
    await page.waitForSelector("table", { timeout: 10000 });
    // Use a more specific selector for the activate button
    const activateButton = page.locator("button").filter({ hasText: "Activar" }).first();
    await activateButton.waitFor({ state: "visible", timeout: 15000 });
    await activateButton.click();

    // 4. Recibir orden
    await page.getByRole("button", { name: "Recibir todo" }).first().click();
    await expect(page.getByText("Recibido")).toBeVisible();

    // 5. Verificar stock en movimientos
    await page.goto("/movements");
    await expect(page.getByRole("heading", { name: "Movimientos y kardex" })).toBeVisible();
    await expect(page.getByText("100")).toBeVisible();
  });

  test("flujo completo: crear venta → reservar → despachar → verificar salida", async ({ page }) => {
    // 1. Crear producto
    await page.goto("/products");
    const sku = `SALE-${Date.now()}`;
    await page.getByLabel("SKU (obligatorio)").fill(sku);
    await page.getByLabel("Nombre (obligatorio)").fill("Producto para venta");
    await page.getByLabel("Costo").fill("5.00");
    await page.getByLabel("Precio").fill("15.00");
    await page.getByRole("button", { name: "Guardar producto" }).click();

    // 2. Registrar entrada de stock
    await page.goto("/movements");
    await page.getByLabel("Tipo").selectOption("purchase");
    await page.getByLabel("Producto").selectOption({ label: `${sku} · Producto para venta` });
    await page.getByLabel("Cantidad").fill("50");
    await page.getByRole("button", { name: "Registrar movimiento" }).click();

    // 3. Crear orden de venta
    await page.goto("/sales");
    await page.getByLabel("Cliente").selectOption({ label: "Cliente Demo" });
    await page.getByLabel("Almacén").selectOption({ label: "Almacén Principal" });
    await page.getByLabel("Producto").selectOption({ label: `${sku} · Producto para venta` });
    await page.getByLabel("Cantidad").fill("20");
    await page.getByRole("button", { name: "Crear orden" }).click();

    // 4. Reservar stock
    await page.getByRole("button", { name: "Reservar" }).first().click();
    await expect(page.getByText("Reservado")).toBeVisible();

    // 5. Despachar
    await page.getByRole("button", { name: "Despachar" }).first().click();
    await expect(page.getByText("Despachado")).toBeVisible();

    // 6. Verificar salida de stock
    await page.goto("/movements");
    await expect(page.getByText("sale")).toBeVisible();
  });

  test("flujo completo: transferencia entre almacenes", async ({ page }) => {
    // 1. Crear producto
    await page.goto("/products");
    const sku = `TRANS-${Date.now()}`;
    await page.getByLabel("SKU (obligatorio)").fill(sku);
    await page.getByLabel("Nombre (obligatorio)").fill("Producto para transferencia");
    await page.getByLabel("Costo").fill("8.00");
    await page.getByLabel("Precio").fill("12.00");
    await page.getByRole("button", { name: "Guardar producto" }).click();

    // 2. Registrar entrada en almacén origen
    await page.goto("/movements");
    await page.getByLabel("Tipo").selectOption("purchase");
    await page.getByLabel("Producto").selectOption({ label: `${sku} · Producto para transferencia` });
    await page.getByLabel("Almacén").selectOption({ label: "Almacén Principal" });
    await page.getByLabel("Cantidad").fill("100");
    await page.getByRole("button", { name: "Registrar movimiento" }).click();

    // 3. Crear transferencia
    await page.goto("/transfers");
    await page.getByLabel("Almacén de origen").selectOption({ label: "Almacén Principal" });
    await page.getByLabel("Almacén de destino").selectOption({ label: "Almacén Secundario" });
    await page.getByLabel("Producto").selectOption({ label: `${sku} · Producto para transferencia` });
    await page.getByLabel("Cantidad").fill("30");
    await page.getByRole("button", { name: "Crear orden" }).click();

    // 4. Enviar transferencia
    await page.getByRole("button", { name: "Enviar" }).first().click();
    await expect(page.getByText("Enviado")).toBeVisible();

    // 5. Recibir transferencia
    await page.getByRole("button", { name: "Recibir todo" }).first().click();
    await expect(page.getByText("Recibido")).toBeVisible();

    // 6. Verificar movimientos en ambos almacenes
    await page.goto("/movements");
    await expect(page.getByText("adjustment_out")).toBeVisible();
    await expect(page.getByText("adjustment_in")).toBeVisible();
  });

  test("flujo completo: conteo de inventario y ajuste", async ({ page }) => {
    // 1. Crear producto
    await page.goto("/products");
    const sku = `COUNT-${Date.now()}`;
    await page.getByLabel("SKU (obligatorio)").fill(sku);
    await page.getByLabel("Nombre (obligatorio)").fill("Producto para conteo");
    await page.getByLabel("Costo").fill("3.00");
    await page.getByLabel("Precio").fill("7.00");
    await page.getByRole("button", { name: "Guardar producto" }).click();

    // 2. Registrar entrada
    await page.goto("/movements");
    await page.getByLabel("Tipo").selectOption("purchase");
    await page.getByLabel("Producto").selectOption({ label: `${sku} · Producto para conteo` });
    await page.getByLabel("Cantidad").fill("50");
    await page.getByRole("button", { name: "Registrar movimiento" }).click();

    // 3. Crear sesión de conteo
    await page.goto("/counts");
    await page.getByLabel("Almacén").selectOption({ label: "Almacén Principal" });
    await page.getByRole("button", { name: "Crear sesión" }).click();

    // 4. Registrar conteo con diferencia
    await page.getByLabel("Cantidad contada").fill("48"); // Diferencia de -2
    await page.getByRole("button", { name: "Registrar conteo" }).click();

    // 5. Aprobar conteo (genera ajuste)
    await page.getByRole("button", { name: "Aprobar conteo" }).click();
    await expect(page.getByText("Ajuste generado")).toBeVisible();

    // 6. Verificar ajuste en movimientos
    await page.goto("/movements");
    await expect(page.getByText("adjustment_out")).toBeVisible();
  });

  test("flujo completo: alertas de stock bajo", async ({ page }) => {
    // 1. Crear producto con stock mínimo
    await page.goto("/products");
    const sku = `ALERT-${Date.now()}`;
    await page.getByLabel("SKU (obligatorio)").fill(sku);
    await page.getByLabel("Nombre (obligatorio)").fill("Producto con alerta");
    await page.getByLabel("Costo").fill("2.00");
    await page.getByLabel("Precio").fill("5.00");
    await page.getByLabel("Stock mínimo").fill("10");
    await page.getByLabel("Punto de reorden").fill("5");
    await page.getByRole("button", { name: "Guardar producto" }).click();

    // 2. Registrar entrada con cantidad baja
    await page.goto("/movements");
    await page.getByLabel("Tipo").selectOption("purchase");
    await page.getByLabel("Producto").selectOption({ label: `${sku} · Producto con alerta` });
    await page.getByLabel("Cantidad").fill("8"); // Menor que stock mínimo
    await page.getByRole("button", { name: "Registrar movimiento" }).click();

    // 3. Verificar alerta generada
    await page.goto("/alerts");
    await expect(page.getByText("Stock bajo")).toBeVisible();
    await expect(page.getByText("Reposición")).toBeVisible();

    // 4. Reconocer alerta
    await page.getByRole("button", { name: "Reconocer" }).first().click();
    await expect(page.getByText("Reconocida")).toBeVisible();
  });

  test("flujo completo: escaneo de código de barras", async ({ page }) => {
    // 1. Crear producto con código de barras
    await page.goto("/products");
    const sku = `SCAN-${Date.now()}`;
    const barcode = `BAR-${Date.now()}`;
    await page.getByLabel("SKU (obligatorio)").fill(sku);
    await page.getByLabel("Nombre (obligatorio)").fill("Producto con barcode");
    await page.getByLabel("Código de barras").fill(barcode);
    await page.getByLabel("Costo").fill("1.00");
    await page.getByLabel("Precio").fill("3.00");
    await page.getByRole("button", { name: "Guardar producto" }).click();

    // 2. Ir a página de escaneo
    await page.goto("/scan");
    await expect(page.getByRole("heading", { name: "Escaneo de códigos" })).toBeVisible();

    // 3. Buscar por código manualmente
    await page.getByPlaceholder("Código de barras, QR o SKU...").fill(barcode);
    await page.getByRole("button", { name: "Buscar" }).click();

    // 4. Verificar redirección al producto
    await expect(page.getByRole("heading", { name: "Producto con barcode" })).toBeVisible();
  });

  test("flujo completo: exportar reportes", async ({ page }) => {
    // 1. Ir a reportes
    await page.goto("/reports");
    await expect(page.getByRole("heading", { name: "Reportes" })).toBeVisible();

    // 2. Filtrar por almacén
    await page.getByLabel("Almacén").selectOption({ label: "Almacén Principal" });
    await page.getByRole("button", { name: "Filtrar" }).click();

    // 3. Descargar existencias CSV
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("link", { name: "Descargar existencias (CSV)" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain("existencias.csv");

    // 4. Descargar kardex CSV
    const downloadPromise2 = page.waitForEvent("download");
    await page.getByRole("link", { name: "Descargar kardex (CSV)" }).click();
    const download2 = await downloadPromise2;
    expect(download2.suggestedFilename()).toContain("kardex.csv");
  });

  test("flujo completo: notificaciones in-app", async ({ page }) => {
    // 1. Crear producto con stock bajo
    await page.goto("/products");
    const sku = `NOTIF-${Date.now()}`;
    await page.getByLabel("SKU (obligatorio)").fill(sku);
    await page.getByLabel("Nombre (obligatorio)").fill("Producto para notificación");
    await page.getByLabel("Stock mínimo").fill("20");
    await page.getByRole("button", { name: "Guardar producto" }).click();

    // 2. Registrar entrada con cantidad baja
    await page.goto("/movements");
    await page.getByLabel("Tipo").selectOption("purchase");
    await page.getByLabel("Producto").selectOption({ label: `${sku} · Producto para notificación` });
    await page.getByLabel("Cantidad").fill("5");
    await page.getByRole("button", { name: "Registrar movimiento" }).click();

    // 3. Verificar notificación en campana
    await page.getByRole("button", { name: /Notificaciones/ }).click();
    await expect(page.getByText("Stock bajo")).toBeVisible();

    // 4. Marcar como leída
    await page.getByRole("button", { name: "Marcar todas como leídas" }).click();
    await expect(page.getByText("0 sin leer")).toBeVisible();
  });
});

test.describe("Accesibilidad y navegación por teclado", () => {
  test("navegación completa por teclado", async ({ page }) => {
    await login(page);

    // Tab navigation
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Ir al contenido principal" })).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Dashboard" })).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Productos" })).toBeFocused();

    // Navigate to products with Enter
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Productos" })).toBeVisible();

    // Form navigation
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("SKU (obligatorio)")).toBeFocused();

    // Submit form with Enter
    await page.getByLabel("SKU (obligatorio)").fill("KEYBOARD-TEST");
    await page.keyboard.press("Tab");
    await page.getByLabel("Nombre (obligatorio)").fill("Test teclado");
    await page.keyboard.press("Enter");
  });

  test("Command palette con Ctrl+K", async ({ page }) => {
    await login(page);

    // Open command palette
    await page.keyboard.press("Control+k");
    await expect(page.getByPlaceholder("Buscar acciones...")).toBeVisible();

    // Search for products
    await page.getByPlaceholder("Buscar acciones...").fill("productos");
    await expect(page.getByText("Ver Productos")).toBeVisible();

    // Navigate with arrows
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");

    // Verify navigation
    await expect(page.getByRole("heading", { name: "Productos" })).toBeVisible();
  });
});

test.describe("Rendimiento y carga", () => {
  test("carga de página principal en menos de 3 segundos", async ({ page }) => {
    await login(page);

    const startTime = Date.now();
    await page.goto("/dashboard");
    const loadTime = Date.now() - startTime;

    expect(loadTime).toBeLessThan(3000);
    await expect(page.getByRole("heading", { name: "Panel" })).toBeVisible();
  });

  test("tabla de productos carga en menos de 2 segundos", async ({ page }) => {
    await login(page);

    const startTime = Date.now();
    await page.goto("/products");
    const loadTime = Date.now() - startTime;

    expect(loadTime).toBeLessThan(2000);
    await expect(page.getByRole("table")).toBeVisible();
  });
});