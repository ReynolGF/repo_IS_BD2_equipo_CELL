/**
 * Formateo de tiempos relativos en español (`hace X min`, `hace X h`, `hace X d`) con respaldo en fecha absoluta.
 */

import { formatDate } from "./formatDate";

/**
 * Describe cuánto tiempo ha pasado desde una fecha.
 *
 * @param value - Fecha objetivo.
 * @param now - Instante de referencia (por defecto `new Date()`).
 * @returns Texto relativo (`hace unos segundos`, minutos, horas, días) o fecha formateada si supera 30 días.
 */
export function formatRelative(value: Date | string, now = new Date()): string {
  const date = value instanceof Date ? value : new Date(value);
  const diffMs = now.getTime() - date.getTime();
  const minutes = Math.max(0, Math.round(diffMs / 60_000));

  if (minutes < 1) return "hace unos segundos";
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 30) return `hace ${days} d`;
  return formatDate(date);
}
