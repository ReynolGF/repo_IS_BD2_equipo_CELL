export function formatNumber(value: number, maximumFractionDigits = 0): string {
  return new Intl.NumberFormat("es-CO", { maximumFractionDigits }).format(
    value,
  );
}
