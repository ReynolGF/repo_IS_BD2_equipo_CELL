/**
 * Utilidad de fecha local para valores `YYYY-MM-DD` (por ejemplo, `assignment_date` de la API).
 */

/**
 * Devuelve la fecha local de un instante en formato `YYYY-MM-DD`.
 *
 * Se usa en lugar de `toISOString().slice(0, 10)` para que la fecha de asignación coincida con
 * el día del usuario y no con el día UTC.
 *
 * @param date - Instante a formatear (por defecto `new Date()`).
 * @returns Fecha local en formato ISO corto (`AAAA-MM-DD`).
 */
export function localDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
