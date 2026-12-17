/**
 * Formateo de fecha y hora en español (`es-CO`) con reloj de 24 horas.
 */

const dateTimeFormatter = new Intl.DateTimeFormat("es-CO", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/**
 * Formatea fecha y hora legibles en `es-CO`.
 *
 * @param value - `Date` o cadena ISO.
 * @returns Texto con día, mes, año, hora y minuto (24 h).
 */
export function formatDateTime(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return dateTimeFormatter.format(date);
}
