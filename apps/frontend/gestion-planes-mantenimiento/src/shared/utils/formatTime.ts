const timeFormatter = new Intl.DateTimeFormat("es-CO", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatTime(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return timeFormatter.format(date);
}
