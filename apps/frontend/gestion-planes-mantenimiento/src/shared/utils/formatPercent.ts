import { formatNumber } from "./formatNumber";

export function formatPercent(
  value: number,
  maximumFractionDigits = 0,
): string {
  return `${formatNumber(value, maximumFractionDigits)}%`;
}
