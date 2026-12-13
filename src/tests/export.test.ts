import { describe, expect, it } from "vitest";
import { toCsv } from "@/modules/reports/export";

describe("exportación CSV", () => {
  it(" añade BOM y escapa comas, comillas y saltos de línea", () => {
    const csv = toCsv(["SKU", "Producto"], [["A-1", 'Lote "x", especial'], ["B-2", "línea\nnueva"]]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"Lote ""x"", especial"');
    expect(csv).toContain('"línea\nnueva"');
    expect(csv.endsWith("\r\n")).toBe(true);
  });
});
