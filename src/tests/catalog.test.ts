import { describe, expect, it } from "vitest";
import { previewImport } from "@/modules/catalog/service";

describe("importación CSV de catálogo", () => {
  it("valida filas y separa errores por línea", () => {
    const csv = "sku,name,cost,price,min_stock,reorder_point\nA-1,Producto A,10,20,2,5\n,Bad,,x,-1,0\n";
    const rows = previewImport(csv);
    expect(rows).toHaveLength(2);
    expect(rows[0].errors).toEqual([]);
    expect(rows[0].sku).toBe("A-1");
    expect(rows[1].errors).toContain("SKU obligatorio");
    expect(rows[1].errors).toContain("precio inválido");
    expect(rows[1].errors).toContain("mínimo inválido");
  });

  it("acepta comillas y coma dentro de un campo", () => {
    const csv = 'sku,name,cost,price,min_stock,reorder_point\nA-2,"Producto, especial",1,2,0,0\n';
    const rows = previewImport(csv);
    expect(rows[0].name).toBe("Producto, especial");
    expect(rows[0].errors).toEqual([]);
  });
});
