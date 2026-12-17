/**
 * Obtiene las iniciales de un nombre.
 *
 * @param name - Nombre completo.
 * @returns Una o dos iniciales en mayúsculas.
 */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
