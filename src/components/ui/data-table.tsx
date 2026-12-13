"use client";

import { ReactNode } from "react";
import { cn } from "./cn";

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
  className?: string;
  sortable?: boolean;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  caption?: string;
  emptyMessage?: string;
  loading?: boolean;
  className?: string;
  sortKey?: string;
  sortDirection?: "asc" | "desc";
  onSort?: (key: string) => void;
}

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  caption,
  emptyMessage = "No hay datos para mostrar.",
  loading = false,
  className,
  sortKey,
  sortDirection = "asc",
  onSort,
}: DataTableProps<T>) {
  return (
    <div className={cn("table-wrapper", className)} role="region" tabIndex={0}>
      <table>
        {caption && <caption>{caption}</caption>}
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={cn(col.sortable && "sortable", sortKey === col.key && `sort-${sortDirection}`)}
                aria-sort={sortKey === col.key ? (sortDirection === "asc" ? "ascending" : "descending") : undefined}
                onClick={col.sortable && onSort ? () => onSort(col.key) : undefined}
              >
                <div className="th-content">
                  {col.header}
                  {col.sortable && sortKey === col.key && (
                    <span aria-hidden="true">{sortDirection === "asc" ? "↑" : "↓"}</span>
                  )}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan={columns.length} className="loading-cell">Cargando...</td></tr>
          ) : data.length === 0 ? (
            <tr><td colSpan={columns.length} className="empty-cell">{emptyMessage}</td></tr>
          ) : (
            data.map((row) => (
              <tr key={keyExtractor(row)}>
                {columns.map((col) => (
                  <td key={col.key} data-label={col.header} className={col.className}>
                    {col.render ? col.render(row) : String((row as Record<string, unknown>)[col.key] ?? "")}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({
  currentPage,
  totalPages,
  baseUrl,
  totalItems,
}: {
  currentPage: number;
  totalPages: number;
  baseUrl: string;
  totalItems?: number;
}) {
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
    const start = Math.max(1, currentPage - 2);
    return start + i;
  }).filter((p) => p <= totalPages);

  return (
    <nav className="pagination" aria-label="Paginación">
      {currentPage > 1 && (
        <a href={`${baseUrl}?page=${currentPage - 1}`} className="pagination-btn" aria-label="Página anterior">
          ←
        </a>
      )}
      {pages.map((page) => (
        <a
          key={page}
          href={`${baseUrl}?page=${page}`}
          className={cn("pagination-btn", page === currentPage && "active")}
          aria-current={page === currentPage ? "page" : undefined}
        >
          {page}
        </a>
      ))}
      {currentPage < totalPages && (
        <a href={`${baseUrl}?page=${currentPage + 1}`} className="pagination-btn" aria-label="Página siguiente">
          →
        </a>
      )}
      {totalItems !== undefined && (
        <span className="pagination-info">{totalItems} resultados</span>
      )}
    </nav>
  );
}