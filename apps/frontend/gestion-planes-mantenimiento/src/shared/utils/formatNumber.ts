/**
 * Formatea un número según la configuración regional `es-CO`.
 *
 * @param value - Número a formatear.
 * @param maximumFractionDigits - Máximo de decimales (0 por defecto).
 * @returns Representación localizada del número.
 */
export function formatNumber(value: number, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat("es-CO", { maximumFractionDigits }).format(
    value,
  );
}
