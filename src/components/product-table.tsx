import { ProductRowActions } from "./product-row-actions";

type ProductRow = {
  id: string;
  sku: string;
  name: string;
  unit: string;
  cost: string;
  price: string;
  status: string;
};

export function ProductTable({ rows }: { rows: ProductRow[] }) {
  return (
    <div className="table-wrapper" role="region" aria-labelledby="products-caption" tabIndex={0}>
      <table>
        <caption id="products-caption">Productos registrados</caption>
        <thead>
          <tr>
            <th scope="col">SKU</th>
            <th scope="col">Nombre</th>
            <th scope="col">Unidad</th>
            <th scope="col">Costo</th>
            <th scope="col">Precio</th>
            <th scope="col">Estado</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr><td colSpan={7}>Todavía no hay productos. Crea el primero con el formulario.</td></tr>
          ) : rows.map((row) => (
            <tr key={row.id}>
              <th scope="row" data-label="SKU">{row.sku}</th>
              <td data-label="Nombre">{row.name}</td>
              <td data-label="Unidad">{row.unit}</td>
              <td data-label="Costo">{row.cost}</td>
              <td data-label="Precio">{row.price}</td>
              <td data-label="Estado">{row.status}</td>
              <td data-label="Acciones"><ProductRowActions id={row.id} name={row.name} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
