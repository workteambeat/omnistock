import { describe, expect, it } from "vitest";
import { createOrg } from "./helpers";
import { createLocation, listLocations, updateLocation } from "@/modules/warehouses/locations";
import { createWarehouse, deleteWarehouse, listWarehouses, updateWarehouse } from "@/modules/warehouses/warehouses";

function errorOf(result: unknown): string | undefined {
  if (typeof result === "object" && result !== null && "error" in result) {
    return String((result as { error: unknown }).error);
  }
  return undefined;
}

describe("almacenes y ubicaciones", () => {
  it("exige código único por organización y permite el mismo código en otra", async () => {
    const orgA = await createOrg();
    const orgB = await createOrg();
    const created = await createWarehouse(orgA, null, { name: "Principal", code: "MAIN" });
    expect("row" in created).toBe(true);
    expect(errorOf(await createWarehouse(orgA, null, { name: "Duplicado", code: "MAIN" }))).toBe("Código duplicado");
    expect("row" in await createWarehouse(orgB, null, { name: "Principal B", code: "MAIN" })).toBe(true);
    expect((await listWarehouses(orgA)).map((row) => row.code)).toEqual(["MAIN"]);
    if (!("row" in created)) return;
    const updated = await updateWarehouse(orgA, null, created.row.id, { name: "Central" });
    expect(updated && "row" in updated && updated.row?.name).toBe("Central");
  });

  it("rechaza ciclos y padres de otro almacén", async () => {
    const orgId = await createOrg();
    const first = await createWarehouse(orgId, null, { name: "A", code: "A" });
    const second = await createWarehouse(orgId, null, { name: "B", code: "B" });
    if (!("row" in first) || !("row" in second)) throw new Error("No se crearon los almacenes");

    const parent = await createLocation(orgId, null, {
      warehouseId: first.row.id, name: "Zona", code: "ZONA",
    });
    expect("row" in parent).toBe(true);
    if (!("row" in parent)) return;
    const child = await createLocation(orgId, null, {
      warehouseId: first.row.id, name: "Pasillo", code: "PAS", parentId: parent.row.id,
    });
    expect("row" in child).toBe(true);
    if (!("row" in child)) return;

    const crossed = await createLocation(orgId, null, {
      warehouseId: second.row.id, name: "Fuera", code: "OUT", parentId: parent.row.id,
    });
    expect(errorOf(crossed)).toBe("La ubicación padre debe pertenecer al mismo almacén");

    const cycle = await updateLocation(orgId, null, parent.row.id, { parentId: child.row.id });
    expect(errorOf(cycle)).toBe("Relación de ubicaciones inválida");
    expect((await listLocations(orgId, first.row.id)).length).toBe(2);
  });

  it("permite borrar un almacén sin movimientos", async () => {
    const orgId = await createOrg();
    const warehouse = await createWarehouse(orgId, null, { name: "Sin saldos", code: "FREE" });
    if (!("row" in warehouse)) throw new Error("No se creó el almacén");
    expect((await deleteWarehouse(orgId, null, warehouse.row.id))).toEqual({ deleted: true });
    expect((await listWarehouses(orgId)).length).toBe(0);
  });
});
