import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import styles from "#/shared/styles/components.module.css";

export interface Column<T> {
  key: string;
  header: string;
  accessor: (row: T) => string | number | Date | null | undefined;
  render?: (row: T) => ReactNode;
  sortable?: boolean;
  align?: "left" | "right" | "center";
  width?: string;
}

interface DataTableProps<T> {
  rows: T[];
  columns: Column<T>[];
  getRowId: (row: T) => string;
  caption: string;
  initialSort?: { key: string; direction: "asc" | "desc" };
  emptyMessage?: string;
  className?: string;
}

type SortState = { key: string; direction: "asc" | "desc" } | null;

function compareValues(
  a: string | number | Date | null | undefined,
  b: string | number | Date | null | undefined,
) {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), "es", {
    numeric: true,
    sensitivity: "base",
  });
}

/**
 * Tabla accesible con orden local. Con datos paginados el orden debe resolverse
 * en servidor; la UI lo advierte cuando el contrato lo confirme.
 */
export function DataTable<T>({
  rows,
  columns,
  getRowId,
  caption,
  initialSort,
  emptyMessage = "No hay registros para los filtros seleccionados.",
  className,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<SortState>(initialSort ?? null);

  const sortedRows = useMemo(() => {
    if (!sort) return rows;
    const column = columns.find((item) => item.key === sort.key);
    if (!column) return rows;
    return [...rows].sort((a, b) => {
      const result = compareValues(column.accessor(a), column.accessor(b));
      return sort.direction === "asc" ? result : -result;
    });
  }, [rows, sort, columns]);

  const toggleSort = (key: string) => {
    setSort((current) => {
      if (current?.key === key) {
        return { key, direction: current.direction === "asc" ? "desc" : "asc" };
      }
      return { key, direction: "asc" };
    });
  };

  return (
    <div className={[styles.tableWrap, className].filter(Boolean).join(" ")}>
      <table className={styles.table}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => {
              const isSorted = sort?.key === column.key;
              const ariaSort = isSorted
                ? sort?.direction === "asc"
                  ? "ascending"
                  : "descending"
                : "none";
              return (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={column.sortable ? ariaSort : undefined}
                  className={
                    column.align === "right"
                      ? styles.alignRight
                      : column.align === "center"
                        ? styles.alignCenter
                        : undefined
                  }
                  style={column.width ? { width: column.width } : undefined}
                >
                  {column.sortable ? (
                    <button
                      type="button"
                      className={styles.sortButton}
                      onClick={() => toggleSort(column.key)}
                      aria-label={`Ordenar por ${column.header}`}
                    >
                      {column.header}
                      {isSorted ? (
                        sort?.direction === "asc" ? (
                          <ArrowUp size={13} aria-hidden="true" />
                        ) : (
                          <ArrowDown size={13} aria-hidden="true" />
                        )
                      ) : (
                        <ArrowUpDown
                          size={13}
                          className={styles.sortIcon}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sortedRows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className={styles.tableEmpty}>
                <div className={styles.emptyState}>
                  <p className={styles.emptyText}>{emptyMessage}</p>
                </div>
              </td>
            </tr>
          ) : (
            sortedRows.map((row) => (
              <tr key={getRowId(row)} className="print-avoid-break">
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={
                      column.align === "right"
                        ? styles.alignRight
                        : column.align === "center"
                          ? styles.alignCenter
                          : undefined
                    }
                  >
                    {column.render
                      ? column.render(row)
                      : String(column.accessor(row) ?? "—")}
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
