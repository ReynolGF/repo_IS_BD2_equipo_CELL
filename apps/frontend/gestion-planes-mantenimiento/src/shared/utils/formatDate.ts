export function formatDate(value: Date | string): string {
  const dateFormatter = new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const date = value instanceof Date ? value : new Date(value);

  return dateFormatter.format(date);
}
