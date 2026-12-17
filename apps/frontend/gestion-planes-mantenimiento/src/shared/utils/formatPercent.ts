/**
 * Formateo de porcentajes reutilizando `formatNumber`.
 */

import { formatNumber } from "./formatNumber";

/**
 * Formatea un valor numérico como porcentaje.
 *
 * @param value - Valor porcentual (0-100).
 * @param maximumFractionDigits - Máximo de decimales (0 por defecto).
 * @returns Texto como `85%` o `85,5%`.
 */
export function formatPercent(
  value: number,
  maximumFractionDigits = 0,
): string {
  return `${formatNumber(value, maximumFractionDigits)}%`;
}
