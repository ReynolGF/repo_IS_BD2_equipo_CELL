/**
 * Formateo de fechas en español (`es-CO`), día/mes/año corto.
 */

const dateFormatter = new Intl.DateTimeFormat("es-CO", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

/**
 * Formatea una fecha como día, mes corto y año en `es-CO`.
 *
 * @param value - `Date` o cadena ISO convertible a fecha.
 * @returns Texto formateado (por ejemplo `16 dic 2026`).
 */
export function formatDate(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return dateFormatter.format(date);
}
