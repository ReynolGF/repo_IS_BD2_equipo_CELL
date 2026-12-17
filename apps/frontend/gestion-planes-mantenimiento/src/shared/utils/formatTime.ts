/**
 * Formateo de hora y minuto en `es-CO` con reloj de 24 horas.
 */

const timeFormatter = new Intl.DateTimeFormat("es-CO", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/**
 * Formatea la hora de una fecha.
 *
 * @param value - `Date` o cadena ISO.
 * @returns Hora y minuto en formato 24 h.
 */
export function formatTime(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return timeFormatter.format(date);
}
